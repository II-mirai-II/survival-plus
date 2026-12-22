using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using SurvivalPlusUpdater.Core;

namespace SurvivalPlusUpdater.Launchers
{
    /// <summary>
    /// Prism Launcher (e PolyMC/MultiMC, mesmo formato): instance.cfg e mmc-pack.json por instância, prismlauncher.cfg
    /// na pasta de dados. O Updater só edita esses arquivos com o Prism fechado (ele regrava o instance.cfg ao fechar).
    /// </summary>
    public static class Prism
    {
        private static readonly string[] CfgNames = { "prismlauncher.cfg", "polymc.cfg", "multimc.cfg" };
        public const string IconKey = "survivalplus";

        public static string CfgPath(string root) =>
            CfgNames.Select(c => Path.Combine(root, c)).FirstOrDefault(File.Exists) ?? Path.Combine(root, CfgNames[0]);

        private static string DirSetting(string root, string key, string fallback)
        {
            string v = null;
            try { v = IniFile.Load(CfgPath(root)).Get(key); } catch { }
            if (string.IsNullOrWhiteSpace(v)) v = fallback;
            return Path.GetFullPath(Path.IsPathRooted(v) ? v : Path.Combine(root, v));
        }

        public static string InstancesDir(string root) => DirSetting(root, "InstanceDir", "instances");
        public static string IconsDir(string root) => DirSetting(root, "IconsDir", "icons");

        public static string GlobalJvmArgs(string root)
        {
            try { return root == null ? "" : IniFile.Load(CfgPath(root)).Get("JvmArgs") ?? ""; }
            catch { return ""; }
        }

        public static IEnumerable<Instance> Instances(string root)
        {
            foreach (var dir in Detection.SubDirs(InstancesDir(root)))
            {
                if (!File.Exists(Path.Combine(dir, "instance.cfg"))) continue;
                yield return FromInstanceDir(dir, root);
            }
        }

        /// <summary>O Prism usa .minecraft nas instâncias antigas e minecraft nas novas.</summary>
        public static string GameDirOf(string instanceDir)
        {
            var dot = Path.Combine(instanceDir, ".minecraft");
            return Directory.Exists(dot) ? dot : Path.Combine(instanceDir, "minecraft");
        }

        public static Instance FromInstanceDir(string instanceDir, string root)
        {
            string name = Path.GetFileName(instanceDir);
            try { name = IniFile.Load(Path.Combine(instanceDir, "instance.cfg")).Get("name") ?? name; } catch { }
            var i = Detection.Make(LauncherKind.Prism, GameDirOf(instanceDir), instanceDir, name);
            i.LauncherRoot = root;
            ReadComponents(i);
            return i;
        }

        private static void ReadComponents(Instance i)
        {
            try
            {
                var pack = Json.Parse(FileUtil.ReadText(Path.Combine(i.InstanceDir, "mmc-pack.json")));
                foreach (var c in Json.Arr(Json.Get(pack, "components")) ?? new List<object>())
                {
                    var uid = Json.Str(c, "uid");
                    if (uid == "net.minecraft") i.MinecraftVersion = Json.Str(c, "version");
                    if (uid == "net.neoforged") i.LoaderVersion = Json.Str(c, "version");
                }
            }
            catch { }
        }

        public static bool HookEnabled(Instance i)
        {
            try
            {
                var cfg = IniFile.Load(Path.Combine(i.InstanceDir, "instance.cfg"));
                return cfg.GetBool("OverrideJavaArgs") && Hook.HasAgent(cfg.Get("JvmArgs"));
            }
            catch
            {
                return false;
            }
        }

        /// <summary>
        /// Liga o agente: argumentos próprios da instância (OverrideJavaArgs), partindo dos que ela já usava (os dela ou os
        /// globais do Prism), mais o -javaagent.
        /// </summary>
        public static void EnableHook(Instance i)
        {
            var path = Path.Combine(i.InstanceDir, "instance.cfg");
            var cfg = IniFile.Load(path);
            var args = cfg.GetBool("OverrideJavaArgs") ? cfg.Get("JvmArgs") : GlobalJvmArgs(i.LauncherRoot);
            cfg.Set("OverrideJavaArgs", "true");
            cfg.Set("JvmArgs", Hook.AddAgent(args));
            cfg.Save();
        }

        /// <summary>Cria a instância vazia (instance.cfg, mmc-pack.json e ícone). Os arquivos do pack vêm depois, pelo Syncer.</summary>
        public static Instance Create(string root, string name, PackRelease pack, int memoryMb, byte[] iconPng)
        {
            var instances = InstancesDir(root);
            Directory.CreateDirectory(instances);
            var folder = UniqueDir(instances, SafeName(name));
            Directory.CreateDirectory(folder);
            Directory.CreateDirectory(Path.Combine(folder, "minecraft"));

            var cfg = IniFile.New(Path.Combine(folder, "instance.cfg"));
            cfg.Set("ConfigVersion", "1.2");
            cfg.Set("InstanceType", "OneSix");
            cfg.Set("name", Path.GetFileName(folder) == SafeName(name) ? name : Path.GetFileName(folder));
            cfg.Set("iconKey", iconPng != null ? IconKey : "default");
            cfg.Set("OverrideMemory", "true");
            cfg.Set("MinMemAlloc", "512");
            cfg.Set("MaxMemAlloc", memoryMb.ToString());
            cfg.Set("OverrideJavaArgs", "true");
            cfg.Set("JvmArgs", Hook.AddAgent(GlobalJvmArgs(root)));
            cfg.Set("notes", "Instalado pelo Survival Plus Updater, que confere e atualiza o pack sozinho ao clicar em Jogar.");
            cfg.Save();

            WriteComponents(folder, pack.Minecraft, pack.NeoForge);
            if (iconPng != null)
            {
                var icons = IconsDir(root);
                Directory.CreateDirectory(icons);
                File.WriteAllBytes(Path.Combine(icons, IconKey + ".png"), iconPng);
            }
            return FromInstanceDir(folder, root);
        }

        private static void WriteComponents(string folder, string minecraft, string neoforge)
        {
            var doc = new Dictionary<string, object>
            {
                ["components"] = new List<object>
                {
                    new Dictionary<string, object> { ["important"] = true, ["uid"] = "net.minecraft", ["version"] = minecraft },
                    new Dictionary<string, object> { ["uid"] = "net.neoforged", ["version"] = neoforge }
                },
                ["formatVersion"] = 1L
            };
            FileUtil.WriteAtomic(Path.Combine(folder, "mmc-pack.json"), Json.Write(doc) + "\n");
        }

        /// <summary>Troca a versão do NeoForge (o Prism recalcula o resto ao abrir a instância).</summary>
        public static void SetLoader(Instance i, string neoforge)
        {
            var path = Path.Combine(i.InstanceDir, "mmc-pack.json");
            var doc = Json.Obj(Json.Parse(FileUtil.ReadText(path)));
            var comps = Json.Arr(Json.Get(doc, "components"));
            if (comps == null) throw new InvalidDataException("mmc-pack.json sem componentes.");
            var neo = comps.Select(Json.Obj).FirstOrDefault(c => Json.Str(c, "uid") == "net.neoforged");
            if (neo == null) throw new InvalidDataException("Esta instância não usa o NeoForge.");
            foreach (var k in neo.Keys.Where(k => k.StartsWith("cached", StringComparison.Ordinal)).ToList()) neo.Remove(k);
            neo["version"] = neoforge;
            FileUtil.WriteAtomic(path, Json.Write(doc) + "\n");
            i.LoaderVersion = neoforge;
        }

        public static string SafeName(string name)
        {
            var bad = Path.GetInvalidFileNameChars();
            var s = new string((name ?? "").Select(c => bad.Contains(c) ? '_' : c).ToArray()).Trim().TrimEnd('.');
            return s.Length == 0 ? "Survival Plus" : s;
        }

        public static string UniqueDir(string parent, string name)
        {
            var dir = Path.Combine(parent, name);
            for (int n = 2; Directory.Exists(dir) || File.Exists(dir); n++) dir = Path.Combine(parent, name + " (" + n + ")");
            return dir;
        }
    }
}
