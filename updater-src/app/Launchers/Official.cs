using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using SurvivalPlusUpdater.Core;

namespace SurvivalPlusUpdater.Launchers
{
    /// <summary>
    /// Minecraft original (o launcher oficial): perfis em launcher_profiles.json (e no _microsoft_store, na versão da
    /// loja). Instalar = instalador oficial do NeoForge (--install-client) mais um perfil "Survival Plus" com a pasta do
    /// jogo separada. O Updater só edita os perfis com o launcher fechado, e guarda uma cópia antes.
    /// </summary>
    public static class Official
    {
        public const string ProfileId = "survival-plus";
        private static readonly string[] ProfileFileNames = { "launcher_profiles.json", "launcher_profiles_microsoft_store.json" };
        public const string DefaultArgsTail = "-XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1NewSizePercent=20 -XX:G1ReservePercent=20 -XX:MaxGCPauseMillis=50 -XX:G1HeapRegionSize=32M";

        public static IEnumerable<string> ProfileFilesIn(string mcDir) =>
            ProfileFileNames.Select(f => Path.Combine(mcDir, f)).Where(File.Exists);

        public static string DefaultGameDir => Path.Combine(AppInfo.AppData, "Survival Plus");
        public static string VersionId(string neoforge) => "neoforge-" + neoforge;
        public static string JavaArgs(int memoryMb) => "-Xmx" + memoryMb + "M " + DefaultArgsTail;

        private static Dictionary<string, object> Profiles(object doc) => Json.Obj(Json.Get(doc, "profiles"));

        /// <summary>Uma instância por pasta de jogo; entre perfis com a mesma pasta, vale o que usa o NeoForge.</summary>
        public static IEnumerable<Instance> Instances(string mcDir)
        {
            var byDir = new Dictionary<string, Instance>(StringComparer.OrdinalIgnoreCase);
            foreach (var file in ProfileFilesIn(mcDir))
            {
                Dictionary<string, object> profiles;
                try { profiles = Profiles(Json.Parse(FileUtil.ReadText(file))); }
                catch { continue; }
                if (profiles == null) continue;
                foreach (var kv in profiles)
                {
                    var p = Json.Obj(kv.Value);
                    if (p == null) continue;
                    var gameDir = Json.Str(p, "gameDir");
                    try { gameDir = string.IsNullOrWhiteSpace(gameDir) ? mcDir : Path.GetFullPath(gameDir); }
                    catch { continue; }
                    var version = Json.Str(p, "lastVersionId") ?? "";
                    var loader = version.StartsWith("neoforge-", StringComparison.Ordinal) ? version.Substring("neoforge-".Length) : null;
                    if (byDir.TryGetValue(gameDir, out var have))
                    {
                        if (have.ProfileId == kv.Key && !have.ProfileFiles.Contains(file)) have.ProfileFiles.Add(file);
                        if (have.LoaderVersion != null || loader == null) continue;
                    }
                    var name = Json.Str(p, "name");
                    if (string.IsNullOrWhiteSpace(name))
                    {
                        var type = Json.Str(p, "type");
                        name = type == "latest-release" ? "Última versão" : type == "latest-snapshot" ? "Último snapshot" : kv.Key;
                    }
                    var inst = Detection.Make(LauncherKind.Official, gameDir, gameDir, name);
                    inst.LauncherRoot = mcDir;
                    inst.ProfileId = kv.Key;
                    inst.ProfileFiles.Add(file);
                    inst.LoaderVersion = loader;
                    byDir[gameDir] = inst;
                }
            }
            return byDir.Values;
        }

        private static Dictionary<string, object> Profile(string file, string id) => Json.Obj(Json.Get(Profiles(Json.Parse(FileUtil.ReadText(file))), id));

        public static bool HookEnabled(Instance i)
        {
            try
            {
                return i.ProfileId != null && i.ProfileFiles.Count > 0 && Hook.HasAgent(Json.Str(Profile(i.ProfileFiles[0], i.ProfileId), "javaArgs"));
            }
            catch
            {
                return false;
            }
        }

        /// <summary>Edita o perfil em todos os arquivos de perfis em que ele aparece, com uma cópia de cada antes.</summary>
        private static void EditProfiles(IEnumerable<string> files, Action<Dictionary<string, object>> edit)
        {
            foreach (var file in files)
            {
                var doc = Json.Obj(Json.Parse(FileUtil.ReadText(file))) ?? new Dictionary<string, object>();
                if (!(Json.Get(doc, "profiles") is Dictionary<string, object> profiles))
                {
                    profiles = new Dictionary<string, object>();
                    doc["profiles"] = profiles;
                }
                edit(profiles);
                File.Copy(file, file + ".antes-survival-plus", true);
                FileUtil.WriteAtomic(file, Json.Write(doc) + "\n");
            }
        }

        public static void EnableHook(Instance i)
        {
            if (i.ProfileId == null) throw new InvalidOperationException("Perfil do Minecraft original não encontrado.");
            EditProfiles(i.ProfileFiles, profiles =>
            {
                var p = Json.Obj(Json.Get(profiles, i.ProfileId));
                if (p == null) return;
                var args = Json.Str(p, "javaArgs");
                // Sem javaArgs o launcher usa os padrões dele; ao gravar, eles têm de ir junto (senão a memória cai).
                if (string.IsNullOrWhiteSpace(args)) args = JavaArgs(SystemInfo.AutoMemoryMb(SystemInfo.TotalRamBytes()));
                p["javaArgs"] = Hook.AddAgent(args);
            });
        }

        public static void SetLoader(Instance i, string neoforge)
        {
            EditProfiles(i.ProfileFiles, profiles =>
            {
                var p = Json.Obj(Json.Get(profiles, i.ProfileId));
                if (p != null) p["lastVersionId"] = VersionId(neoforge);
            });
            i.LoaderVersion = neoforge;
        }

        /// <summary>Perfil "Survival Plus" apontando para a pasta do jogo, já com a memória e o agente.</summary>
        public static Instance CreateProfile(string mcDir, string gameDir, string name, string neoforge, int memoryMb, string iconDataUrl)
        {
            var files = ProfileFilesIn(mcDir).ToList();
            if (files.Count == 0) throw new InvalidOperationException("Abra o Minecraft Launcher uma vez (e entre com a sua conta) antes de instalar.");
            gameDir = Path.GetFullPath(gameDir);
            string id = ProfileId;
            // Um perfil "survival-plus" de outra pasta fica: este ganha outro id.
            var existing = Instances(mcDir).Where(x => x.ProfileId != null).ToDictionary(x => x.ProfileId, x => x.Key);
            for (int n = 2; existing.TryGetValue(id, out var dir) && dir != gameDir.ToLowerInvariant(); n++) id = ProfileId + "-" + n;
            var now = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");
            EditProfiles(files, profiles =>
            {
                var p = Json.Obj(Json.Get(profiles, id)) ?? new Dictionary<string, object> { ["created"] = now };
                p["gameDir"] = gameDir;
                if (iconDataUrl != null) p["icon"] = iconDataUrl;
                p["javaArgs"] = Hook.AddAgent(JavaArgs(memoryMb));
                p["lastUsed"] = now;
                p["lastVersionId"] = VersionId(neoforge);
                p["name"] = name;
                p["type"] = "custom";
                profiles[id] = p;
            });
            return Instances(mcDir).First(x => x.ProfileId == id);
        }

        // ------------------------------------------------------------------ NeoForge

        public static bool NeoForgeInstalled(string mcDir, string neoforge)
        {
            var id = VersionId(neoforge);
            return File.Exists(Path.Combine(mcDir, "versions", id, id + ".json"));
        }

        public static string InstallerUrl(string neoforge) =>
            "https://maven.neoforged.net/releases/net/neoforged/neoforge/" + neoforge + "/neoforge-" + neoforge + "-installer.jar";

        /// <summary>
        /// Instalador oficial do NeoForge, sem janela (--install-client). Ele mesmo baixa o Minecraft e as bibliotecas,
        /// e precisa do launcher_profiles.json (o launcher tem de ter sido aberto uma vez).
        /// </summary>
        public static async Task InstallNeoForge(string mcDir, string neoforge, Downloader dl, Action<string> status, CancellationToken ct)
        {
            if (!ProfileFilesIn(mcDir).Any()) throw new InvalidOperationException("Abra o Minecraft Launcher uma vez (e entre com a sua conta) antes de instalar.");
            var java = FindJava() ?? await DownloadJava(dl, status, ct).ConfigureAwait(false);
            status("Baixando o instalador do NeoForge " + neoforge + "…");
            var work = Path.Combine(AppInfo.TempDir, "neoforge");
            Directory.CreateDirectory(work);
            var url = InstallerUrl(neoforge);
            var sha1 = (await dl.GetString(url + ".sha1", ct, TimeSpan.FromSeconds(30)).ConfigureAwait(false)).Trim().Split(' ')[0].ToLowerInvariant();
            if (sha1.Length != 40) throw new IOException("O site do NeoForge não informou o hash do instalador.");
            var jar = Path.Combine(work, "neoforge-" + neoforge + "-installer.jar");
            await dl.DownloadFile(new[] { url }, jar, sha1, null, -1, null, ct).ConfigureAwait(false);

            status("Instalando o NeoForge " + neoforge + " (o instalador baixa o Minecraft, pode levar alguns minutos)…");
            var psi = new ProcessStartInfo(java)
            {
                Arguments = "-jar \"" + jar + "\" --install-client \"" + mcDir.TrimEnd('\\') + "\"",
                WorkingDirectory = work,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8
            };
            Log.Info("NeoForge: " + psi.FileName + " " + psi.Arguments);
            var tail = new Queue<string>();
            int lines = 0;
            using (var p = new Process { StartInfo = psi, EnableRaisingEvents = true })
            {
                var done = new TaskCompletionSource<int>();
                p.Exited += (s, e) => done.TrySetResult(0);
                DataReceivedEventHandler onLine = (s, e) =>
                {
                    if (e.Data == null) return;
                    // O instalador escreve milhares de linhas: só as últimas ficam, para o erro.
                    lock (tail)
                    {
                        lines++;
                        tail.Enqueue(e.Data);
                        while (tail.Count > 15) tail.Dequeue();
                    }
                };
                p.OutputDataReceived += onLine;
                p.ErrorDataReceived += onLine;
                p.Start();
                p.BeginOutputReadLine();
                p.BeginErrorReadLine();
                using (ct.Register(() => { try { if (!p.HasExited) p.Kill(); } catch { } }))
                {
                    var finished = await Task.WhenAny(done.Task, Task.Delay(TimeSpan.FromMinutes(15))).ConfigureAwait(false);
                    if (finished != done.Task)
                    {
                        try { p.Kill(); } catch { }
                        throw new TimeoutException("O instalador do NeoForge demorou demais.");
                    }
                }
                p.WaitForExit();
                ct.ThrowIfCancellationRequested();
                if (p.ExitCode != 0 || !NeoForgeInstalled(mcDir, neoforge))
                {
                    string last;
                    lock (tail) last = string.Join("\n", tail);
                    Log.Info("NeoForge: o instalador falhou (código " + p.ExitCode + "). Últimas linhas:\n" + last);
                    throw new IOException("O instalador do NeoForge falhou (código " + p.ExitCode + ").\n" + last);
                }
                Log.Info("NeoForge " + neoforge + " instalado (" + lines + " linhas do instalador; o log dele fica em " + Path.Combine(work, "installer.log") + ").");
            }
        }

        // ------------------------------------------------------------------ Java

        /// <summary>Um Java 21 que já esteja no PC: o do próprio launcher, o de outros launchers ou o JAVA_HOME.</summary>
        public static string FindJava()
        {
            var mojang = Path.Combine("runtime", "java-runtime-delta", "windows-x64", "java-runtime-delta");
            var homes = new List<string>
            {
                Path.Combine(Detection.MinecraftDir, mojang),
                Path.Combine(AppInfo.LocalAppData, "Packages", "Microsoft.4297127D64EC6_8wekyb3d8bbwe", "LocalCache", "Local", mojang),
                Path.Combine(AppInfo.UserProfile, "curseforge", "minecraft", "Install", mojang)
            };
            foreach (var root in Detection.PrismRoots()) homes.AddRange(Detection.SubDirs(Path.Combine(root, "java")));
            homes.AddRange(Detection.SubDirs(Path.Combine(AppInfo.AppData, "ModrinthApp", "meta", "java_versions")));
            homes.AddRange(Detection.SubDirs(Path.Combine(AppInfo.TempDir, "java21")));
            var env = Environment.GetEnvironmentVariable("JAVA_HOME");
            if (!string.IsNullOrWhiteSpace(env)) homes.Add(env);
            foreach (var home in homes)
            {
                var exe = Path.Combine(home, "bin", "java.exe");
                if (File.Exists(exe) && (home.IndexOf("java-runtime-delta", StringComparison.OrdinalIgnoreCase) >= 0 || JavaMajor(home) >= 21)) return exe;
            }
            return null;
        }

        private static int JavaMajor(string home)
        {
            try
            {
                var release = Path.Combine(home, "release");
                if (!File.Exists(release)) return 0;
                foreach (var line in File.ReadAllLines(release))
                {
                    if (!line.StartsWith("JAVA_VERSION=", StringComparison.Ordinal)) continue;
                    var v = line.Substring("JAVA_VERSION=".Length).Trim('"');
                    var first = v.Split('.', '_', '+', '-')[0];
                    if (first == "1") first = v.Split('.')[1];
                    return int.TryParse(first, out var n) ? n : 0;
                }
            }
            catch { }
            return 0;
        }

        /// <summary>Sem Java no PC: o JRE 21 do Eclipse Temurin (Adoptium), conferido pelo sha256, na pasta temporária.</summary>
        public static async Task<string> DownloadJava(Downloader dl, Action<string> status, CancellationToken ct)
        {
            status("Baixando o Java 21 (Eclipse Temurin)…");
            var api = "https://api.adoptium.net/v3/assets/latest/21/hotspot?architecture=x64&image_type=jre&os=windows&vendor=eclipse";
            var list = Json.Arr(Json.Parse(await dl.GetString(api, ct, TimeSpan.FromSeconds(30)).ConfigureAwait(false)));
            var pkg = list?.Select(a => Json.Obj(Json.Get(Json.Get(a, "binary"), "package")))
                .FirstOrDefault(p => p != null && (Json.Str(p, "name") ?? "").EndsWith(".zip", StringComparison.OrdinalIgnoreCase));
            if (pkg == null) throw new IOException("Não deu para achar o Java 21 para baixar.");
            var link = Json.Str(pkg, "link");
            var sha256 = Json.Str(pkg, "checksum");
            var size = Json.Long(pkg, "size") ?? -1;
            if (string.IsNullOrEmpty(sha256) || sha256.Length != 64) throw new IOException("O Adoptium não informou o hash do Java.");
            var zip = Path.Combine(AppInfo.TempDir, "java21.zip");
            await dl.DownloadFile(new[] { link }, zip, null, null, size, null, ct, sha256).ConfigureAwait(false);
            var target = Path.Combine(AppInfo.TempDir, "java21");
            var tmp = target + ".tmp";
            Syncer.TryDeleteDir(tmp);
            ZipFile.ExtractToDirectory(zip, tmp);
            Syncer.TryDeleteDir(target);
            Directory.Move(tmp, target);
            File.Delete(zip);
            var java = Detection.SubDirs(target).Select(h => Path.Combine(h, "bin", "java.exe")).FirstOrDefault(File.Exists);
            if (java == null) throw new IOException("O Java baixado veio incompleto.");
            return java;
        }
    }
}
