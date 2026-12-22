using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace SurvivalPlusUpdater.Core
{
    public sealed class SyncProgress
    {
        public string Text;
        public long Done;
        public long Total;
        public double Fraction => Total > 0 ? Math.Min(1, (double)Done / Total) : 0;
    }

    public sealed class DuplicateMod
    {
        public string PlayerJar;
        public string PackJar;
        public string ModId;
    }

    public sealed class SyncResult
    {
        public string FromVersion;
        public string ToVersion;
        public bool Fresh;
        public int Added;
        public int Updated;
        public int Removed;
        /// <summary>Arquivos do jogador que ficaram como estavam (configs "primeira" diferentes do pack, ou editadas).</summary>
        public List<string> KeptYours = new List<string>();
        public List<string> PlayerMods = new List<string>();
        public List<DuplicateMod> Duplicates = new List<DuplicateMod>();
        public List<string> DisabledKept = new List<string>();
        public List<string> Notes = new List<string>();
        public string BackupDir;

        public bool ChangedAnything => Added + Updated + Removed > 0;

        /// <summary>Resumo curto em pt-BR para a tela.</summary>
        public string Summary()
        {
            var parts = new List<string>();
            if (Fresh) parts.Add(Added + " arquivos instalados");
            else
            {
                if (Added > 0) parts.Add(Added + (Added == 1 ? " arquivo novo" : " arquivos novos"));
                if (Updated > 0) parts.Add(Updated + (Updated == 1 ? " atualizado" : " atualizados"));
                if (Removed > 0) parts.Add(Removed + (Removed == 1 ? " removido (guardado no backup)" : " removidos (guardados no backup)"));
                if (parts.Count == 0) parts.Add("nada a mudar, já estava em dia");
            }
            var head = (FromVersion != null && FromVersion != ToVersion ? FromVersion + " → " + ToVersion + ": " : ToVersion + ": ") + string.Join(", ", parts) + ".";
            var kept = new List<string>();
            if (PlayerMods.Count > 0) kept.Add(PlayerMods.Count + (PlayerMods.Count == 1 ? " mod seu" : " mods seus"));
            if (KeptYours.Count > 0) kept.Add(KeptYours.Count + (KeptYours.Count == 1 ? " configuração sua" : " configurações suas"));
            if (DisabledKept.Count > 0) kept.Add(DisabledKept.Count + (DisabledKept.Count == 1 ? " mod que você desligou" : " mods que você desligou"));
            return kept.Count > 0 ? head + " Mantidos: " + string.Join(", ", kept) + "." : head;
        }
    }

    /// <summary>Arquivo travado (o jogo aberto, quase sempre): nada foi trocado.</summary>
    public sealed class FileLockedException : IOException
    {
        public FileLockedException(string path, Exception inner) : base("Arquivo em uso: " + path, inner) { Path = path; }
        public string Path { get; }
    }

    public sealed class SyncOptions
    {
        public string GameDir;
        public PackRelease Pack;
        public Downloader Downloader;
        public string Launcher;
        /// <summary>Pasta com arquivos já baixados (mesmo caminho relativo): usada se o sha1 conferir. Só para teste.</summary>
        public string LocalSource;
        public IProgress<SyncProgress> Progress;
        public CancellationToken Cancel;
        public int Concurrency = 6;
    }

    /// <summary>
    /// Leva uma pasta de jogo à versão do pack, com a regra do Mirai Launcher (SyncPlanner) e sem estado pela
    /// metade: baixa e confere tudo em .survival-plus/baixando, guarda em .survival-plus/backup o que vai sair ou ser
    /// trocado, e só então move. Qualquer falha antes do fim desfaz pelo backup.
    /// </summary>
    public static class Syncer
    {
        private const int BackupsKept = 2;

        public static async Task<SyncResult> Run(SyncOptions o)
        {
            var gameDir = Path.GetFullPath(o.GameDir);
            var pack = o.Pack;
            Directory.CreateDirectory(gameDir);
            var spDir = InstanceState.DirOf(gameDir);
            Directory.CreateDirectory(spDir);
            Log.Init(Path.Combine(spDir, "updater.log"));
            Log.Info("sincronizando " + gameDir + " com " + pack.Name + " " + pack.Version);

            var state = InstanceState.Load(gameDir);
            var modsDir = Path.Combine(gameDir, "mods");
            bool fresh = state == null && (!Directory.Exists(modsDir) || !Directory.EnumerateFiles(modsDir).Any());
            // Sem options.txt antes: o do pack entra agora, já com as teclas e os texture packs desta versão.
            bool optionsFresh = !File.Exists(Path.Combine(gameDir, "options.txt"));
            var result = new SyncResult { FromVersion = state?.Version, ToVersion = pack.Version, Fresh = fresh };
            void Report(string text, long done = 0, long total = 0) => o.Progress?.Report(new SyncProgress { Text = text, Done = done, Total = total });

            // ---- o que há na pasta
            Report("Conferindo os arquivos da instância…");
            var hashes = new HashCache(gameDir);
            var presentPacksBefore = ListResourcePacks(gameDir);
            var previous = state?.Files ?? await Task.Run(() => Synthesize(gameDir, pack, hashes), o.Cancel).ConfigureAwait(false);
            if (state == null) Log.Info("sem estado: " + previous.Count + " arquivos reconhecidos como do pack");

            var local = new Dictionary<string, LocalFile>();
            var planFiles = new List<PackFile>();
            var disabledUpdates = new List<PackFile>();
            await Task.Run(() =>
            {
                foreach (var f in pack.Files)
                {
                    o.Cancel.ThrowIfCancellationRequested();
                    var lf = hashes.Inspect(f.Path, f.Size);
                    local[f.Path] = lf;
                    // Mod desligado pelo jogador (Prism e Modrinth renomeiam para .jar.disabled): continua desligado.
                    if (!lf.Exists && IsJar(f.Path) && hashes.Inspect(f.Path + ".disabled", null).Exists)
                    {
                        result.DisabledKept.Add(FileName(f.Path));
                        if (hashes.Inspect(f.Path + ".disabled", f.Size).Sha1 != f.Sha1) disabledUpdates.Add(f);
                        continue;
                    }
                    planFiles.Add(f);
                }
                foreach (var p in previous.Keys)
                    if (!local.ContainsKey(p)) local[p] = hashes.Inspect(p, null);
            }, o.Cancel).ConfigureAwait(false);

            var plan = SyncPlanner.Plan(planFiles, previous, local);

            // Mod do pack que o jogador desligou e que o pack trocou de versão: a versão nova entra desligada.
            var inPack = new HashSet<string>(pack.Files.Select(f => f.Path), StringComparer.OrdinalIgnoreCase);
            var disabledOld = new List<string>();
            var disabledModIds = new HashSet<string>();
            foreach (var kv in previous)
            {
                if (inPack.Contains(kv.Key) || !IsJar(kv.Key)) continue;
                var cur = local.TryGetValue(kv.Key, out var l) ? l : null;
                if (cur != null && cur.Exists) continue;
                var dis = hashes.Inspect(kv.Key + ".disabled", null);
                if (!dis.Exists || dis.Sha1 != kv.Value) continue;
                disabledOld.Add(kv.Key + ".disabled");
                foreach (var id in ModIds.Read(FileUtil.ResolveInside(gameDir, kv.Key + ".disabled"))) disabledModIds.Add(id);
            }

            foreach (var f in planFiles)
                if (f.FirstOnly && local[f.Path].Exists && local[f.Path].Sha1 != f.Sha1) result.KeptYours.Add(f.Path);
            foreach (var p in plan.Kept)
                if (!inPack.Contains(p)) result.KeptYours.Add(p);

            // ---- baixar e conferir tudo antes de mexer em qualquer coisa
            var staging = Path.Combine(spDir, "baixando");
            TryDeleteDir(staging);
            Directory.CreateDirectory(staging);
            var toFetch = plan.Download.Concat(disabledUpdates).ToList();
            long total = toFetch.Sum(f => Math.Max(0, f.Size));
            long done = 0;
            int filesDone = 0;
            Report(toFetch.Count == 0 ? "Tudo em dia." : "Baixando " + toFetch.Count + " arquivos…", 0, total);
            try
            {
                using (var gate = new SemaphoreSlim(Math.Max(1, o.Concurrency)))
                {
                    var tasks = toFetch.Select(async f =>
                    {
                        await gate.WaitAsync(o.Cancel).ConfigureAwait(false);
                        try
                        {
                            var dest = FileUtil.ResolveInside(staging, f.Path);
                            Directory.CreateDirectory(Path.GetDirectoryName(dest));
                            if (f.Content != null)
                            {
                                File.WriteAllBytes(dest, f.Content);
                                Interlocked.Add(ref done, f.Content.Length);
                            }
                            else if (!TryLocalSource(o.LocalSource, f, dest, ref done))
                            {
                                if (o.Downloader == null) throw new IOException("Sem conexão para baixar " + f.Path);
                                await o.Downloader.DownloadFile(f.Urls, dest, f.Sha1, f.Sha512, f.Size, n => Interlocked.Add(ref done, n), o.Cancel).ConfigureAwait(false);
                            }
                            var n2 = Interlocked.Increment(ref filesDone);
                            Report("Baixando (" + n2 + " de " + toFetch.Count + "): " + FileName(f.Path), Interlocked.Read(ref done), total);
                        }
                        finally
                        {
                            gate.Release();
                        }
                    }).ToList();
                    await Task.WhenAll(tasks).ConfigureAwait(false);
                }
            }
            catch
            {
                TryDeleteDir(staging);
                throw;
            }
            if (o.Cancel.IsCancellationRequested)
            {
                TryDeleteDir(staging);
                o.Cancel.ThrowIfCancellationRequested();
            }

            // Versão nova de um mod que o jogador desligou: vai para o lugar já desligada.
            var placeDisabled = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            if (disabledModIds.Count > 0)
                foreach (var f in plan.Download.Where(f => IsJar(f.Path) && !local[f.Path].Exists))
                    if (ModIds.Read(FileUtil.ResolveInside(staging, f.Path)).Any(disabledModIds.Contains))
                    {
                        placeDisabled.Add(f.Path);
                        result.DisabledKept.Add(FileName(f.Path));
                    }

            // ---- trocar: primeiro o que sai vai para o backup, depois o novo entra
            Report("Instalando…", total, total);
            var stamp = (state?.Version ?? (fresh ? "nova" : "anterior")) + "_" + DateTime.Now.ToString("yyyyMMdd-HHmmss");
            var backupRoot = Path.Combine(spDir, "backup", stamp);
            var toBackup = new List<string>();
            foreach (var f in plan.Download) if (local[f.Path].Exists) toBackup.Add(f.Path);
            toBackup.AddRange(plan.Remove);
            toBackup.AddRange(disabledOld);
            foreach (var f in disabledUpdates) toBackup.Add(f.Path + ".disabled");

            var backedUp = new List<string>();
            var placed = new List<string>();
            try
            {
                foreach (var rel in toBackup)
                {
                    var from = FileUtil.ResolveInside(gameDir, rel);
                    if (!File.Exists(from)) continue;
                    var to = FileUtil.ResolveInside(backupRoot, rel);
                    Directory.CreateDirectory(Path.GetDirectoryName(to));
                    MoveOrLocked(from, to, rel);
                    backedUp.Add(rel);
                }
                foreach (var f in plan.Download.Concat(disabledUpdates))
                {
                    var src = FileUtil.ResolveInside(staging, f.Path);
                    var rel = disabledUpdates.Contains(f) || placeDisabled.Contains(f.Path) ? f.Path + ".disabled" : f.Path;
                    var dest = FileUtil.ResolveInside(gameDir, rel);
                    Directory.CreateDirectory(Path.GetDirectoryName(dest));
                    MoveOrLocked(src, dest, rel);
                    placed.Add(rel);
                }
            }
            catch (Exception e)
            {
                Log.Info("falha ao trocar os arquivos, desfazendo: " + e.Message);
                foreach (var rel in placed) TryDelete(FileUtil.ResolveInside(gameDir, rel));
                foreach (var rel in backedUp)
                {
                    try
                    {
                        var dest = FileUtil.ResolveInside(gameDir, rel);
                        Directory.CreateDirectory(Path.GetDirectoryName(dest));
                        File.Move(FileUtil.ResolveInside(backupRoot, rel), dest);
                    }
                    catch (Exception e2)
                    {
                        Log.Info("não deu para devolver " + rel + " do backup: " + e2.Message);
                    }
                }
                TryDeleteDir(staging);
                TryDeleteDir(backupRoot);
                throw;
            }

            foreach (var rel in plan.Remove.Concat(disabledOld)) FileUtil.PruneEmptyDirs(gameDir, Path.GetDirectoryName(FileUtil.ResolveInside(gameDir, rel)));
            TryDeleteDir(staging);
            if (backedUp.Count > 0) result.BackupDir = backupRoot;
            else TryDeleteDir(backupRoot);
            PruneBackups(Path.Combine(spDir, "backup"));

            foreach (var f in plan.Download)
            {
                if (local[f.Path].Exists) result.Updated++;
                else result.Added++;
            }
            result.Updated += disabledUpdates.Count;
            result.Removed = plan.Remove.Count + disabledOld.Count;

            // ---- novo estado
            var downloaded = new HashSet<string>(plan.Download.Select(f => f.Path));
            var managed = SyncPlanner.Managed(planFiles, previous, local, downloaded);
            foreach (var f in disabledUpdates) managed[f.Path] = f.Sha1;
            foreach (var f in pack.Files.Where(f => !planFiles.Contains(f) && !disabledUpdates.Contains(f))) managed[f.Path] = f.Sha1; // desligados já iguais
            var newState = state ?? new InstanceState();
            newState.Version = pack.Version;
            newState.Commit = pack.Commit;
            newState.Minecraft = pack.Minecraft;
            newState.NeoForge = pack.NeoForge;
            newState.Launcher = o.Launcher ?? newState.Launcher;
            newState.Files = managed;
            newState.SyncedAt = InstanceState.Now();
            newState.UpdaterVersion = AppInfo.Version;

            // ---- options.txt: teclas e texture packs (a mesma regra que o launcher aplica a cada Jogar)
            try
            {
                ApplyOptions(gameDir, pack, newState, optionsFresh, presentPacksBefore, result);
            }
            catch (Exception e)
            {
                Log.Info("teclas/texture packs: " + e.Message);
            }

            // ---- mods do jogador
            FindPlayerMods(gameDir, pack, previous, result);

            newState.Save(gameDir);
            Log.Info(result.Summary());
            Report("Pronto.", total, total);
            return result;
        }

        // ------------------------------------------------------------------ estado reconstruído

        /// <summary>
        /// Instância sem estado (importada só pelo .mrpack, ou de antes do Updater): conta como "instalado por nós" todo
        /// arquivo cujo sha1 já foi publicado para aquele caminho, e todo jar com sha1 de algum jar já publicado.
        /// </summary>
        public static Dictionary<string, string> Synthesize(string gameDir, PackRelease pack, HashCache hashes)
        {
            var prev = new Dictionary<string, string>();
            foreach (var kv in pack.Known)
            {
                if (!FileUtil.IsSafeRelativePath(kv.Key)) continue;
                var lf = hashes.Inspect(kv.Key, null);
                if (lf.Exists && lf.Sha1 != null && kv.Value.Contains(lf.Sha1)) { prev[kv.Key] = lf.Sha1; continue; }
                if (!IsJar(kv.Key) || lf.Exists) continue;
                var dis = hashes.Inspect(kv.Key + ".disabled", null);
                if (dis.Exists && dis.Sha1 != null && kv.Value.Contains(dis.Sha1)) prev[kv.Key] = dis.Sha1;
            }
            var mods = Path.Combine(gameDir, "mods");
            if (Directory.Exists(mods))
            {
                var taken = new HashSet<string>(prev.Keys, StringComparer.OrdinalIgnoreCase);
                foreach (var file in Directory.EnumerateFiles(mods))
                {
                    var name = Path.GetFileName(file);
                    var rel = "mods/" + name;
                    var enabledRel = rel.EndsWith(".disabled", StringComparison.OrdinalIgnoreCase) ? rel.Substring(0, rel.Length - ".disabled".Length) : rel;
                    if (!IsJar(enabledRel) || taken.Contains(enabledRel) || !FileUtil.IsSafeRelativePath(rel)) continue;
                    var sha = hashes.Inspect(rel, null).Sha1;
                    if (sha != null && pack.KnownJarHashes.Contains(sha))
                    {
                        prev[enabledRel] = sha;
                        taken.Add(enabledRel);
                    }
                }
            }
            return prev;
        }

        // ------------------------------------------------------------------ options.txt

        private static void ApplyOptions(string gameDir, PackRelease pack, InstanceState st, bool fresh, List<string> presentPacksBefore, SyncResult result)
        {
            var optionsPath = Path.Combine(gameDir, "options.txt");
            var text = FileUtil.ReadText(optionsPath);
            if (text == null) return;
            var original = text;

            var map = pack.Keybinds;
            if (map != null)
            {
                int? rev = st.KeysRevision;
                var applied = st.KeysApplied;
                if (rev == null)
                {
                    var mirai = InstanceState.MiraiKeysRecord(gameDir);
                    if (mirai != null) { rev = mirai.Value.revision; applied = mirai.Value.applied; }
                }
                if (rev == null && fresh)
                {
                    // Instalação nova: o options.txt do pack já tem o mapa desta revisão.
                    rev = map.Revision;
                    applied = map.Keys;
                }
                if (rev != map.Revision)
                {
                    var current = Keybinds.Read(text);
                    Dictionary<string, string> previous;
                    if (applied != null) previous = applied;
                    else
                    {
                        // Sem registro: a revisão instalada é a que mais bate com o options.txt.
                        var guess = Keybinds.GuessRevision(current, pack.KeybindsHistory);
                        previous = guess != null ? pack.KeybindsHistory[guess.Value] : (map.Baseline ?? new Dictionary<string, string>());
                        if (guess != null) Log.Info("teclas: options.txt parece a revisão " + guess);
                    }
                    var plan = Keybinds.PlanKeys(current, map.Keys, previous, map.Rules);
                    foreach (var kv in plan.Set) text = Options.Set(text, "key_" + kv.Key, kv.Value);
                    if (plan.Set.Count > 0) result.Notes.Add(plan.Set.Count == 1 ? "1 tecla do pack aplicada." : plan.Set.Count + " teclas do pack aplicadas.");
                    if (plan.Kept.Count > 0) result.Notes.Add(plan.Kept.Count == 1 ? "1 tecla que você trocou continua sua." : plan.Kept.Count + " teclas que você trocou continuam suas.");
                    if (plan.UnboundActions.Count > 0) result.Notes.Add("Ficaram sem tecla (conflito com as suas): " + string.Join(", ", plan.UnboundActions) + ".");
                }
                st.KeysRevision = map.Revision;
                st.KeysApplied = map.Keys;
            }

            // Texture packs do pack: liga uma vez cada; o que o jogador desligou não volta.
            var present = new HashSet<string>(ListResourcePacks(gameDir), StringComparer.Ordinal);
            var packs = pack.ResourcePacks.Select(FileName).Where(present.Contains).ToList();
            if (packs.Count > 0)
            {
                List<string> offered = st.OfferedPacks;
                if (offered == null)
                    offered = (fresh ? pack.ResourcePacks.Select(FileName) : presentPacksBefore).Select(ResourcePacks.BaseName).Distinct().ToList();
                var incompatible = new HashSet<string>();
                var format = ResourcePacks.Format(pack.Minecraft);
                if (format != null)
                    foreach (var f in packs)
                    {
                        var meta = ReadZipText(Path.Combine(gameDir, "resourcepacks", f), "pack.mcmeta");
                        if (meta != null && !ResourcePacks.IsCompatible(meta, format.Value)) incompatible.Add(f);
                    }
                var r = ResourcePacks.Apply(text, packs, offered, ResourcePacks.BaseList, incompatible);
                text = r.Text;
                st.OfferedPacks = r.Offered;
                foreach (var id in r.Added) result.Notes.Add("Texture pack ligado: " + id.Substring(5) + ".");
            }

            if (text != original) FileUtil.WriteAtomic(optionsPath, text);
        }

        // ------------------------------------------------------------------ mods do jogador

        private static void FindPlayerMods(string gameDir, PackRelease pack, Dictionary<string, string> previous, SyncResult result)
        {
            var mods = Path.Combine(gameDir, "mods");
            if (!Directory.Exists(mods)) return;
            var ours = new HashSet<string>(pack.Files.Select(f => f.Path).Concat(previous.Keys), StringComparer.OrdinalIgnoreCase);
            var playerJars = Directory.EnumerateFiles(mods, "*.jar").Where(f => !ours.Contains("mods/" + Path.GetFileName(f))).ToList();
            result.PlayerMods = playerJars.Select(Path.GetFileName).OrderBy(x => x, StringComparer.OrdinalIgnoreCase).ToList();
            if (playerJars.Count == 0) return;

            var packIds = new Dictionary<string, string>();
            foreach (var f in pack.Files.Where(f => IsJar(f.Path)))
            {
                var full = FileUtil.ResolveInside(gameDir, f.Path);
                if (!File.Exists(full)) continue;
                foreach (var id in ModIds.Read(full)) packIds[id] = FileName(f.Path);
            }
            foreach (var jar in playerJars)
                foreach (var id in ModIds.Read(jar))
                    if (packIds.TryGetValue(id, out var packJar))
                        result.Duplicates.Add(new DuplicateMod { PlayerJar = Path.GetFileName(jar), PackJar = packJar, ModId = id });
        }

        /// <summary>Tira um mod do jogador de mods/ (para mods-desativados/), quando ele repete um mod do pack.</summary>
        public static void MovePlayerJar(string gameDir, string jarName)
        {
            var from = Path.Combine(gameDir, "mods", jarName);
            var dir = Path.Combine(gameDir, "mods-desativados");
            Directory.CreateDirectory(dir);
            var to = Path.Combine(dir, jarName);
            if (File.Exists(to)) File.Delete(to);
            File.Move(from, to);
        }

        // ------------------------------------------------------------------ utilidades

        private static bool IsJar(string path) => path.EndsWith(".jar", StringComparison.OrdinalIgnoreCase);
        private static string FileName(string path) => path.Substring(path.LastIndexOf('/') + 1);

        private static List<string> ListResourcePacks(string gameDir)
        {
            var dir = Path.Combine(gameDir, "resourcepacks");
            if (!Directory.Exists(dir)) return new List<string>();
            return Directory.EnumerateFileSystemEntries(dir).Select(Path.GetFileName).ToList();
        }

        private static string ReadZipText(string zipPath, string entryName)
        {
            try
            {
                using (var zip = ZipFile.OpenRead(zipPath))
                {
                    var e = zip.GetEntry(entryName);
                    if (e == null) return null;
                    using (var r = new StreamReader(e.Open(), new UTF8Encoding(false))) return r.ReadToEnd();
                }
            }
            catch
            {
                return null;
            }
        }

        private static bool TryLocalSource(string sourceDir, PackFile f, string dest, ref long done)
        {
            if (string.IsNullOrEmpty(sourceDir)) return false;
            try
            {
                var src = FileUtil.ResolveInside(sourceDir, f.Path);
                if (!File.Exists(src) || new FileInfo(src).Length != f.Size || FileUtil.Sha1File(src) != f.Sha1) return false;
                File.Copy(src, dest, true);
                Interlocked.Add(ref done, f.Size);
                return true;
            }
            catch
            {
                return false;
            }
        }

        private static void MoveOrLocked(string from, string to, string rel)
        {
            try
            {
                if (File.Exists(to)) File.Delete(to);
                File.Move(from, to);
            }
            catch (IOException e)
            {
                throw new FileLockedException(rel, e);
            }
            catch (UnauthorizedAccessException e)
            {
                throw new FileLockedException(rel, e);
            }
        }

        private static void PruneBackups(string backupDir)
        {
            try
            {
                if (!Directory.Exists(backupDir)) return;
                foreach (var old in new DirectoryInfo(backupDir).GetDirectories().OrderByDescending(d => d.CreationTimeUtc).Skip(BackupsKept))
                    TryDeleteDir(old.FullName);
            }
            catch { }
        }

        private static void TryDelete(string path)
        {
            try { if (File.Exists(path)) File.Delete(path); } catch { }
        }

        public static void TryDeleteDir(string path)
        {
            try { if (Directory.Exists(path)) Directory.Delete(path, true); } catch { }
        }
    }

    /// <summary>sha1 de arquivos da instância, calculado uma vez por caminho em cada sincronização.</summary>
    public sealed class HashCache
    {
        private readonly string root;
        private readonly ConcurrentDictionary<string, string> sha = new ConcurrentDictionary<string, string>(StringComparer.OrdinalIgnoreCase);

        public HashCache(string gameDir) { root = gameDir; }

        /// <summary>Mesma ideia do inspect do launcher: sha1 só quando o tamanho confere com o esperado.</summary>
        public LocalFile Inspect(string rel, long? expectedSize)
        {
            string full;
            try { full = FileUtil.ResolveInside(root, rel); }
            catch { return LocalFile.Missing; }
            if (Directory.Exists(full)) return new LocalFile { Exists = true };
            var info = new FileInfo(full);
            if (!info.Exists) return LocalFile.Missing;
            if (expectedSize != null && expectedSize >= 0 && info.Length != expectedSize) return new LocalFile { Exists = true, Size = info.Length };
            string h;
            try { h = sha.GetOrAdd(rel, _ => FileUtil.Sha1File(full)); }
            catch (IOException e) when (!(e is FileNotFoundException) && !(e is DirectoryNotFoundException)) { throw new FileLockedException(rel, e); }
            catch (UnauthorizedAccessException e) { throw new FileLockedException(rel, e); }
            return new LocalFile { Exists = true, Size = info.Length, Sha1 = h };
        }
    }
}
