using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>Um arquivo do pack: baixado (Urls) ou embutido no .mrpack (Content, de overrides/).</summary>
    public sealed class PackFile
    {
        public string Path;
        public string Sha1;
        public string Sha512;
        public long Size;
        public List<string> Urls = new List<string>();
        public byte[] Content;
        /// <summary>"primeira": só grava se faltar (overwrite:false do mirai-pack.json). Senão é "sempre".</summary>
        public bool FirstOnly;

        public override string ToString() => Path;
    }

    public sealed class KeybindsMap
    {
        public int Revision;
        public Dictionary<string, string> Keys = new Dictionary<string, string>();
        public Dictionary<string, string> Baseline;
        public Keybinds.Rules Rules = new Keybinds.Rules();
    }

    /// <summary>
    /// O pack pede um Survival Plus Updater mais novo que este (formato novo do survival-plus.json, ou minUpdater acima
    /// desta versão). Quem recebe tenta se atualizar pelo Release "updater" antes de seguir.
    /// </summary>
    public sealed class UpdaterTooOldException : Exception
    {
        public string Needed { get; }

        public UpdaterTooOldException(string needed)
            : base(needed != null
                ? "Esta versão do Survival Plus precisa do Survival Plus Updater " + needed + " ou mais novo, e este é o " + AppInfo.Version + "."
                : "Esta versão do Survival Plus precisa de um Survival Plus Updater mais novo que o " + AppInfo.Version + ".")
        {
            Needed = needed;
        }
    }

    /// <summary>
    /// Uma versão do Survival Plus, lida do .mrpack do Release (modrinth.index.json, overrides/ e o survival-plus.json
    /// gravado pelo tools/mrpack-export.mjs).
    /// </summary>
    public sealed class PackRelease
    {
        /// <summary>Formato do survival-plus.json que este Updater entende. Um maior pede um Updater mais novo.</summary>
        public const int FormatVersion = 1;

        public string Name;
        public string Version;
        public string Commit;
        public string Minecraft;
        public string NeoForge;
        public List<PackFile> Files = new List<PackFile>();
        public KeybindsMap Keybinds;
        public Dictionary<int, Dictionary<string, string>> KeybindsHistory = new Dictionary<int, Dictionary<string, string>>();
        /// <summary>Caminhos dos texture packs ligados por padrão (resourcepacks/x.zip).</summary>
        public List<string> ResourcePacks = new List<string>();
        /// <summary>Caminho -> sha1 já publicados (qualquer versão). Reconhece o que é do pack numa instância sem estado.</summary>
        public Dictionary<string, HashSet<string>> Known = new Dictionary<string, HashSet<string>>(StringComparer.OrdinalIgnoreCase);
        /// <summary>O .mrpack original (para entregar ao Modrinth App na instalação).</summary>
        public byte[] Mrpack;

        private HashSet<string> knownJars;

        /// <summary>sha1 de todo jar de mods/ já publicado, em qualquer caminho (mod que trocou de nome de arquivo).</summary>
        public HashSet<string> KnownJarHashes
        {
            get
            {
                if (knownJars != null) return knownJars;
                knownJars = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                foreach (var kv in Known)
                    if (kv.Key.StartsWith("mods/", StringComparison.OrdinalIgnoreCase) && kv.Key.EndsWith(".jar", StringComparison.OrdinalIgnoreCase))
                        knownJars.UnionWith(kv.Value);
                return knownJars;
            }
        }

        /// <summary>
        /// Só a versão do pack, sem conferir o formato nem o Updater mínimo: o equivalente local do nome da tag do Release
        /// (o Updater compara a versão antes de decidir se se atualiza).
        /// </summary>
        public static string PeekVersion(byte[] data)
        {
            using (var zip = new ZipArchive(new MemoryStream(data), ZipArchiveMode.Read))
            {
                var meta = zip.GetEntry("survival-plus.json");
                var v = meta != null ? Json.Str(Json.Parse(ReadEntry(meta)), "version") : null;
                if (v != null) return v;
                var index = zip.GetEntry("modrinth.index.json") ?? throw new InvalidDataException("O arquivo não é um .mrpack (falta o modrinth.index.json).");
                return Json.Str(Json.Parse(ReadEntry(index)), "versionId");
            }
        }

        public static PackRelease FromMrpack(byte[] data)
        {
            using (var zip = new ZipArchive(new MemoryStream(data), ZipArchiveMode.Read))
            {
                var indexEntry = zip.GetEntry("modrinth.index.json") ?? throw new InvalidDataException("O arquivo baixado não é um .mrpack (falta o modrinth.index.json).");
                var metaEntry = zip.GetEntry("survival-plus.json") ?? throw new InvalidDataException("Este .mrpack é de uma versão do Survival Plus feita antes do Updater (falta o survival-plus.json).");
                var index = Json.Parse(ReadEntry(indexEntry));
                var meta = Json.Parse(ReadEntry(metaEntry));
                var format = Json.Long(meta, "formatVersion");
                var minUpdater = Json.Str(meta, "minUpdater");
                if (format == null || format < 1) throw new InvalidDataException("O survival-plus.json do .mrpack não diz o formato.");
                if (format > FormatVersion) throw new UpdaterTooOldException(minUpdater);
                if (minUpdater != null && AppInfo.CompareVersions(minUpdater, AppInfo.Version) > 0) throw new UpdaterTooOldException(minUpdater);

                var pack = new PackRelease
                {
                    Name = Json.Str(meta, "name") ?? Json.Str(index, "name") ?? "Survival Plus",
                    Version = Json.Str(meta, "version") ?? Json.Str(index, "versionId"),
                    Commit = Json.Str(meta, "commit"),
                    Minecraft = Json.Str(Json.Get(index, "dependencies"), "minecraft") ?? Json.Str(meta, "minecraft"),
                    NeoForge = Json.Str(Json.Get(index, "dependencies"), "neoforge") ?? Json.Str(meta, "neoforge"),
                    Mrpack = data
                };
                if (string.IsNullOrEmpty(pack.Version) || string.IsNullOrEmpty(pack.Minecraft)) throw new InvalidDataException("O .mrpack não diz a versão do pack ou do Minecraft.");

                foreach (var raw in Json.Arr(Json.Get(index, "files")) ?? new List<object>())
                {
                    var path = Json.Str(raw, "path");
                    if (!FileUtil.IsSafeRelativePath(path ?? "")) throw new InvalidDataException("Caminho inseguro no .mrpack: " + path);
                    if (Json.Str(Json.Get(raw, "env"), "client") == "unsupported") continue;
                    var hashes = Json.Get(raw, "hashes");
                    var f = new PackFile
                    {
                        Path = path,
                        Sha1 = (Json.Str(hashes, "sha1") ?? "").ToLowerInvariant(),
                        Sha512 = (Json.Str(hashes, "sha512") ?? "").ToLowerInvariant(),
                        Size = Json.Long(raw, "fileSize") ?? -1
                    };
                    if (f.Sha1.Length != 40) throw new InvalidDataException("Arquivo sem sha1 no .mrpack: " + path);
                    foreach (var u in Json.Strings(raw, "downloads"))
                        if (Uri.TryCreate(u, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps) f.Urls.Add(u);
                    if (f.Urls.Count == 0) throw new InvalidDataException("Arquivo sem link https no .mrpack: " + path);
                    pack.Files.Add(f);
                }

                var rules = Json.StringMap(meta, "rules") ?? new Dictionary<string, string>();
                foreach (var entry in zip.Entries)
                {
                    if (!entry.FullName.StartsWith("overrides/", StringComparison.Ordinal) || entry.FullName.EndsWith("/", StringComparison.Ordinal)) continue;
                    var path = entry.FullName.Substring("overrides/".Length);
                    if (!FileUtil.IsSafeRelativePath(path)) throw new InvalidDataException("Caminho inseguro no .mrpack: " + path);
                    byte[] content;
                    using (var s = entry.Open())
                    using (var ms = new MemoryStream())
                    {
                        s.CopyTo(ms);
                        content = ms.ToArray();
                    }
                    pack.Files.Add(new PackFile
                    {
                        Path = path,
                        Content = content,
                        Size = content.Length,
                        Sha1 = FileUtil.Sha1(content),
                        FirstOnly = !rules.TryGetValue(path, out var rule) || rule != "sempre"
                    });
                }

                var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                foreach (var f in pack.Files)
                    if (!seen.Add(f.Path)) throw new InvalidDataException("Arquivo repetido no .mrpack: " + f.Path);

                var client = Json.Get(meta, "client");
                pack.ResourcePacks = Json.Strings(client, "resourcePacks");
                pack.Keybinds = ParseKeybinds(Json.Get(client, "keybinds"));
                var history = Json.Obj(Json.Get(meta, "keybindsHistory"));
                if (history != null)
                    foreach (var kv in history)
                        if (int.TryParse(kv.Key, out var rev) && Json.StringMap(kv.Value, null) is Dictionary<string, string> keys) pack.KeybindsHistory[rev] = keys;

                var known = Json.Obj(Json.Get(meta, "known"));
                if (known != null)
                    foreach (var kv in known)
                    {
                        var set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                        if (kv.Value is List<object> list) foreach (var h in list) if (h is string s && s.Length == 40) set.Add(s.ToLowerInvariant());
                        if (set.Count > 0) pack.Known[kv.Key] = set;
                    }
                // O que está no pack agora também conta como "nosso".
                foreach (var f in pack.Files)
                {
                    if (!pack.Known.TryGetValue(f.Path, out var set)) pack.Known[f.Path] = set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                    set.Add(f.Sha1);
                }
                return pack;
            }
        }

        private static KeybindsMap ParseKeybinds(object raw)
        {
            var rev = Json.Long(raw, "revision");
            var keys = Json.StringMap(raw, "keys");
            if (rev == null || rev < 1 || keys == null || keys.Count == 0) return null;
            return new KeybindsMap
            {
                Revision = (int)rev.Value,
                Keys = keys,
                Baseline = Json.StringMap(raw, "baseline"),
                Rules = new Keybinds.Rules
                {
                    GuiOnly = Json.Strings(raw, "guiOnly"),
                    VehicleOnly = Json.Strings(raw, "vehicleOnly"),
                    Shared = Json.Strings(raw, "shared")
                }
            };
        }

        private static string ReadEntry(ZipArchiveEntry e)
        {
            using (var s = e.Open())
            using (var r = new StreamReader(s, new UTF8Encoding(false)))
                return r.ReadToEnd();
        }

        public long DownloadBytes(IEnumerable<PackFile> files) => files.Where(f => f.Content == null).Sum(f => Math.Max(0, f.Size));
    }
}
