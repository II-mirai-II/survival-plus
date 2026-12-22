using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using SurvivalPlusUpdater.Core;

namespace SurvivalPlusUpdater.Launchers
{
    /// <summary>
    /// CurseForge: cada perfil é uma pasta com minecraftinstance.json, e a pasta é a do jogo. Num perfil personalizado o
    /// app não apaga nem troca o que não instalou, então o Updater preenche um perfil vazio que o jogador cria
    /// (1.21.1 com o NeoForge do pack) e o mantém atualizado mexendo direto nos arquivos.
    /// </summary>
    public static class CurseForge
    {
        public static IEnumerable<Instance> Instances(string instancesDir)
        {
            foreach (var dir in Detection.SubDirs(instancesDir))
            {
                if (!File.Exists(Path.Combine(dir, "minecraftinstance.json"))) continue;
                yield return FromDir(dir);
            }
        }

        public static Instance FromDir(string dir)
        {
            object doc = null;
            try { doc = Json.Parse(FileUtil.ReadText(Path.Combine(dir, "minecraftinstance.json"))); } catch { }
            var name = Json.Str(doc, "name") ?? Path.GetFileName(dir);
            var i = Detection.Make(LauncherKind.CurseForge, dir, dir, name);
            i.MinecraftVersion = Json.Str(doc, "gameVersion");
            var loader = Json.Get(doc, "baseModLoader");
            var loaderName = Json.Str(loader, "name") ?? "";
            if (loaderName.StartsWith("neoforge", StringComparison.OrdinalIgnoreCase))
            {
                i.LoaderVersion = Json.Str(loader, "forgeVersion");
                if (string.IsNullOrEmpty(i.LoaderVersion) && loaderName.Length > "neoforge-".Length) i.LoaderVersion = loaderName.Substring("neoforge-".Length);
            }
            var addons = Json.Arr(Json.Get(doc, "installedAddons"));
            i.IsEmpty = !i.IsSurvivalPlus && (addons == null || addons.Count == 0) && !Detection.HasMods(dir);
            return i;
        }

        public static bool UsesNeoForge(Instance i) => i.LoaderVersion != null;

        /// <summary>Perfil vazio que serve para o pack: mesma versão do Minecraft e NeoForge (de qualquer versão; o Updater avisa se for outra).</summary>
        public static bool FitsPack(Instance i, PackRelease pack) => i.IsEmpty && UsesNeoForge(i) && i.MinecraftVersion == pack.Minecraft;
    }

    /// <summary>
    /// Modrinth App: os perfis ficam em profiles/ e as configurações (inclusive os argumentos do Java) num banco SQLite
    /// do app, que o Updater não edita. Instalar = abrir o .mrpack no próprio app e depois "adotar" o perfil criado.
    /// </summary>
    public static class Modrinth
    {
        public static HashSet<string> Snapshot()
        {
            var set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var dir in Detection.ModrinthProfileDirs) foreach (var d in Detection.SubDirs(dir)) set.Add(d);
            return set;
        }

        [System.Runtime.InteropServices.DllImport("shlwapi.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
        private static extern int AssocQueryString(int flags, int str, string assoc, string extra, System.Text.StringBuilder outBuf, ref int outLen);

        /// <summary>Programa que abre .mrpack com dois cliques, ou null. Só é usado se for o Modrinth App.</summary>
        public static string MrpackHandler()
        {
            try
            {
                var sb = new System.Text.StringBuilder(1024);
                int len = sb.Capacity;
                // ASSOCF_INIT_IGNOREUNKNOWN (sem associação = erro, em vez da janela "Abrir com"); ASSOCSTR_EXECUTABLE
                if (AssocQueryString(0x400, 2, ".mrpack", "open", sb, ref len) != 0) return null;
                var exe = sb.ToString();
                return exe.Length == 0 ? null : exe;
            }
            catch
            {
                return null;
            }
        }

        public static bool AppOpensMrpack()
        {
            var exe = MrpackHandler();
            return exe != null && exe.IndexOf("modrinth", StringComparison.OrdinalIgnoreCase) >= 0;
        }

        public static string WriteMrpack(PackRelease pack)
        {
            if (pack.Mrpack == null) throw new InvalidOperationException("O .mrpack não está disponível.");
            Directory.CreateDirectory(AppInfo.TempDir);
            var path = Path.Combine(AppInfo.TempDir, "Survival Plus " + pack.Version + ".mrpack");
            File.WriteAllBytes(path, pack.Mrpack);
            return path;
        }

        /// <summary>
        /// Perfil novo (que não estava em `before`) já com o pack inteiro: as marcas do Survival Plus e todos os mods do
        /// pack baixados. null enquanto o app ainda importa.
        /// </summary>
        public static Instance FindImported(HashSet<string> before, PackRelease pack)
        {
            var modsInPack = pack.Files.Count(f => f.Path.StartsWith("mods/", StringComparison.OrdinalIgnoreCase) && f.Path.EndsWith(".jar", StringComparison.OrdinalIgnoreCase));
            foreach (var dir in Snapshot().Where(d => !before.Contains(d)))
            {
                if (!Detection.LooksLikeSurvivalPlus(dir)) continue;
                int jars;
                try { jars = Directory.EnumerateFiles(Path.Combine(dir, "mods"), "*.jar").Count(); }
                catch { continue; }
                if (jars < modsInPack) continue;
                return Detection.Make(LauncherKind.Modrinth, dir, dir, Path.GetFileName(dir));
            }
            return null;
        }
    }
}
