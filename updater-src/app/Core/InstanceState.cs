using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>
    /// .survival-plus/estado.json da instância: a versão instalada, os arquivos que o Updater instalou (caminho ->
    /// sha1, a mesma ideia do .mirai-pack-state.json do launcher) e os registros das teclas e dos texture packs.
    /// </summary>
    public sealed class InstanceState
    {
        public const string DirName = ".survival-plus";
        public const string FileName = "estado.json";

        public string Version;
        public string Commit;
        public string Minecraft;
        public string NeoForge;
        public string Launcher;
        public string SyncedAt;
        public string UpdaterVersion;
        public string LastSelfCheck;
        public Dictionary<string, string> Files = new Dictionary<string, string>();
        public int? KeysRevision;
        public Dictionary<string, string> KeysApplied;
        public List<string> OfferedPacks;

        public static string DirOf(string gameDir) => Path.Combine(gameDir, DirName);
        public static string PathOf(string gameDir) => Path.Combine(gameDir, DirName, FileName);
        public static bool Exists(string gameDir) => File.Exists(PathOf(gameDir));

        public static InstanceState Load(string gameDir)
        {
            var text = FileUtil.ReadText(PathOf(gameDir));
            if (text == null) return null;
            var o = Json.TryParse(text);
            if (Json.Obj(o) == null) return null;
            var s = new InstanceState
            {
                Version = Json.Str(o, "version"),
                Commit = Json.Str(o, "commit"),
                Minecraft = Json.Str(o, "minecraft"),
                NeoForge = Json.Str(o, "neoforge"),
                Launcher = Json.Str(o, "launcher"),
                SyncedAt = Json.Str(o, "syncedAt"),
                UpdaterVersion = Json.Str(o, "updaterVersion"),
                LastSelfCheck = Json.Str(o, "lastSelfCheck"),
                Files = Json.StringMap(o, "files") ?? new Dictionary<string, string>(),
                KeysApplied = Json.StringMap(Json.Get(o, "keys"), "applied"),
                OfferedPacks = Json.Get(o, "offeredPacks") is List<object> ? Json.Strings(o, "offeredPacks") : null
            };
            var rev = Json.Long(Json.Get(o, "keys"), "revision");
            if (rev != null) s.KeysRevision = (int)rev.Value;
            return s;
        }

        public void Save(string gameDir)
        {
            var o = new Dictionary<string, object>
            {
                ["formatVersion"] = 1L,
                ["version"] = Version,
                ["commit"] = Commit,
                ["minecraft"] = Minecraft,
                ["neoforge"] = NeoForge,
                ["launcher"] = Launcher,
                ["syncedAt"] = SyncedAt,
                ["updaterVersion"] = UpdaterVersion,
                ["lastSelfCheck"] = LastSelfCheck,
                ["files"] = Files.OrderBy(k => k.Key, StringComparer.Ordinal).ToDictionary(k => k.Key, k => (object)k.Value)
            };
            if (KeysRevision != null)
                o["keys"] = new Dictionary<string, object> { ["revision"] = (long)KeysRevision.Value, ["applied"] = KeysApplied ?? new Dictionary<string, string>() };
            if (OfferedPacks != null) o["offeredPacks"] = OfferedPacks;
            FileUtil.WriteAtomic(PathOf(gameDir), Json.Write(o));
        }

        /// <summary>Registro de teclas do Mirai Launcher (instância copiada de lá): .mirai-keys.json.</summary>
        public static (int revision, Dictionary<string, string> applied)? MiraiKeysRecord(string gameDir)
        {
            var o = Json.TryParse(FileUtil.ReadText(Path.Combine(gameDir, ".mirai-keys.json")));
            var rev = Json.Long(o, "revision");
            var applied = Json.StringMap(o, "applied");
            return rev != null && applied != null ? ((int)rev.Value, applied) : ((int, Dictionary<string, string>)?)null;
        }

        public static string Now() => DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ");
    }
}
