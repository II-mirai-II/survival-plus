using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using SurvivalPlusUpdater.Core;

namespace SurvivalPlusUpdater.Launchers
{
    /// <summary>
    /// Procura os launchers e as instâncias só nas pastas conhecidas de cada launcher (nunca varre o disco), mais as
    /// pastas que o jogador indicar em "Procurar pasta…".
    /// </summary>
    public static class Detection
    {
        /// <summary>Pastas do Prism portátil ou fora do padrão, indicadas pelo jogador nesta sessão.</summary>
        public static readonly List<string> ExtraPrismRoots = new List<string>();
        /// <summary>Pastas de jogo indicadas pelo jogador nesta sessão.</summary>
        public static readonly List<string> ExtraGameDirs = new List<string>();

        private static string AppData => AppInfo.AppData;

        public static string MinecraftDir => Path.Combine(AppData, ".minecraft");
        public static string CurseForgeInstances => Path.Combine(AppInfo.UserProfile, "curseforge", "minecraft", "Instances");
        public static IEnumerable<string> ModrinthProfileDirs => new[]
        {
            Path.Combine(AppData, "ModrinthApp", "profiles"),
            Path.Combine(AppData, "com.modrinth.theseus", "profiles")
        };

        private static readonly string[] PrismCfgNames = { "prismlauncher.cfg", "polymc.cfg", "multimc.cfg" };

        public static IEnumerable<string> PrismRoots()
        {
            var list = new List<string> { Path.Combine(AppData, "PrismLauncher"), Path.Combine(AppData, "PolyMC") };
            list.AddRange(ExtraPrismRoots);
            return list.Where(r => IsPrismRoot(r) || Directory.Exists(Path.Combine(r, "instances")))
                .Distinct(StringComparer.OrdinalIgnoreCase);
        }

        /// <summary>Pasta de dados de um Prism: com o .cfg, ou um Prism portátil que ainda não foi aberto (exe + portable.txt).</summary>
        public static bool IsPrismRoot(string dir) =>
            PrismCfgNames.Any(c => File.Exists(Path.Combine(dir, c)))
            || (File.Exists(Path.Combine(dir, "portable.txt")) && (File.Exists(Path.Combine(dir, "prismlauncher.exe")) || File.Exists(Path.Combine(dir, "polymc.exe"))));

        // ------------------------------------------------------------------ launchers

        public static List<LauncherInfo> FindLaunchers()
        {
            var prismRoot = PrismRoots().FirstOrDefault();
            bool prismExe = File.Exists(Path.Combine(AppInfo.LocalAppData, "Programs", "PrismLauncher", "prismlauncher.exe"));
            var mcDir = MinecraftDir;
            bool official = Official.ProfileFilesIn(mcDir).Any()
                || File.Exists(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Minecraft Launcher", "MinecraftLauncher.exe"));
            var modrinth = ModrinthProfileDirs.FirstOrDefault(d => Directory.Exists(Path.GetDirectoryName(d)));
            var cf = Path.GetDirectoryName(CurseForgeInstances);
            return new List<LauncherInfo>
            {
                new LauncherInfo { Kind = LauncherKind.Prism, Installed = prismRoot != null || prismExe, Root = prismRoot ?? Path.Combine(AppData, "PrismLauncher") },
                new LauncherInfo { Kind = LauncherKind.Modrinth, Installed = modrinth != null, Root = modrinth },
                new LauncherInfo { Kind = LauncherKind.Official, Installed = official, Root = mcDir },
                new LauncherInfo { Kind = LauncherKind.CurseForge, Installed = Directory.Exists(cf), Root = CurseForgeInstances },
            };
        }

        // ------------------------------------------------------------------ instâncias

        /// <summary>Todas as instâncias dos launchers conhecidos (do Survival Plus ou não), sem repetir a pasta do jogo.</summary>
        public static List<Instance> FindInstances()
        {
            var all = new List<Instance>();
            void Safe(Action a)
            {
                try { a(); } catch (Exception e) { Log.Info("detecção: " + e.Message); }
            }
            foreach (var root in PrismRoots()) Safe(() => all.AddRange(Prism.Instances(root)));
            foreach (var dir in ModrinthProfileDirs) Safe(() => all.AddRange(SubDirs(dir).Select(d => Make(LauncherKind.Modrinth, d, d, Path.GetFileName(d)))));
            Safe(() => all.AddRange(Official.Instances(MinecraftDir)));
            Safe(() => all.AddRange(CurseForge.Instances(CurseForgeInstances)));
            Safe(() => all.AddRange(SubDirs(Path.Combine(AppData, "ATLauncher", "instances")).Select(d => Make(LauncherKind.ATLauncher, d, d, Path.GetFileName(d)))));
            Safe(() => all.AddRange(SubDirs(Path.Combine(AppData, "gdlauncher_next", "instances")).Select(d => Make(LauncherKind.GDLauncher, d, d, Path.GetFileName(d)))));
            Safe(() => all.AddRange(SubDirs(Path.Combine(AppData, "gdlauncher_carbon", "data", "instances"))
                .Where(d => Directory.Exists(Path.Combine(d, "instance")))
                .Select(d => Make(LauncherKind.GDLauncher, Path.Combine(d, "instance"), d, Path.GetFileName(d)))));
            foreach (var d in ExtraGameDirs) Safe(() => { var c = Classify(d); if (c != null) all.Add(c); });

            var seen = new HashSet<string>();
            var result = new List<Instance>();
            foreach (var i in all)
            {
                if (i == null || !seen.Add(i.Key)) continue;
                if (IsMiraiLauncher(i.GameDir)) continue;
                result.Add(i);
            }
            return result;
        }

        public static IEnumerable<string> SubDirs(string dir)
        {
            if (!Directory.Exists(dir)) return Enumerable.Empty<string>();
            try { return Directory.GetDirectories(dir).OrderBy(d => d, StringComparer.OrdinalIgnoreCase).ToList(); }
            catch { return Enumerable.Empty<string>(); }
        }

        public static Instance Make(LauncherKind kind, string gameDir, string instanceDir, string name)
        {
            var i = new Instance { Kind = kind, GameDir = Path.GetFullPath(gameDir), InstanceDir = instanceDir, Name = name };
            Fill(i);
            return i;
        }

        /// <summary>Estado e marcas do Survival Plus.</summary>
        public static void Fill(Instance i)
        {
            try { i.State = InstanceState.Load(i.GameDir); } catch { i.State = null; }
            i.IsSurvivalPlus = i.State != null || LooksLikeSurvivalPlus(i.GameDir);
        }

        /// <summary>Marcas de uma instância do Survival Plus feita sem o Updater (pelo .mrpack ou à mão).</summary>
        public static bool LooksLikeSurvivalPlus(string gameDir)
        {
            if (File.Exists(InstanceState.PathOf(gameDir))) return true;
            if (File.Exists(Path.Combine(gameDir, "CustomSkinLoader", "ExtraList", "SurvivalPlus.json"))) return true;
            var mods = Path.Combine(gameDir, "mods");
            if (!Directory.Exists(mods)) return false;
            try
            {
                var names = Directory.EnumerateFiles(mods, "*.jar").Select(f => Path.GetFileName(f).ToLowerInvariant()).ToList();
                return names.Any(n => n.StartsWith("souldebt", StringComparison.Ordinal)) && names.Any(n => n.StartsWith("dynamicportals", StringComparison.Ordinal));
            }
            catch
            {
                return false;
            }
        }

        /// <summary>Instâncias do próprio Mirai Launcher ficam com ele.</summary>
        public static bool IsMiraiLauncher(string gameDir)
        {
            if (File.Exists(Path.Combine(gameDir, ".mirai-pack-state.json"))) return true;
            var mirai = Path.Combine(AppData, "MiraiLauncher") + "\\";
            return (gameDir + "\\").StartsWith(mirai, StringComparison.OrdinalIgnoreCase);
        }

        public static bool HasMods(string gameDir)
        {
            var mods = Path.Combine(gameDir, "mods");
            try { return Directory.Exists(mods) && Directory.EnumerateFiles(mods, "*.jar").Any(); }
            catch { return false; }
        }

        /// <summary>
        /// "Procurar pasta…": de que launcher é a pasta indicada. null = é a pasta de dados de um Prism (entra em
        /// ExtraPrismRoots e as instâncias dele aparecem na lista).
        /// </summary>
        public static Instance Classify(string dir)
        {
            dir = Path.GetFullPath(dir).TrimEnd('\\');
            if (IsPrismRoot(dir))
            {
                if (!ExtraPrismRoots.Contains(dir, StringComparer.OrdinalIgnoreCase)) ExtraPrismRoots.Add(dir);
                return null;
            }
            // Prism: a pasta da instância (instance.cfg) ou a pasta do jogo dentro dela.
            if (File.Exists(Path.Combine(dir, "instance.cfg"))) return Prism.FromInstanceDir(dir, RootOfPrismInstance(dir));
            var parent = Path.GetDirectoryName(dir);
            var leaf = Path.GetFileName(dir);
            if (parent != null && (leaf == "minecraft" || leaf == ".minecraft") && File.Exists(Path.Combine(parent, "instance.cfg")))
                return Prism.FromInstanceDir(parent, RootOfPrismInstance(parent));
            if (File.Exists(Path.Combine(dir, "minecraftinstance.json"))) return CurseForge.FromDir(dir);
            if (ModrinthProfileDirs.Any(p => string.Equals(Path.GetDirectoryName(dir), p, StringComparison.OrdinalIgnoreCase)))
                return Make(LauncherKind.Modrinth, dir, dir, leaf);
            var official = Official.Instances(MinecraftDir).FirstOrDefault(i => i.Key == dir.ToLowerInvariant());
            if (official != null) return official;
            return Make(LauncherKind.Outro, dir, dir, leaf);
        }

        private static string RootOfPrismInstance(string instanceDir)
        {
            var instances = Path.GetDirectoryName(instanceDir);
            var root = instances == null ? null : Path.GetDirectoryName(instances);
            if (root != null && IsPrismRoot(root)) return root;
            return PrismRoots().FirstOrDefault(r => string.Equals(Prism.InstancesDir(r), instances, StringComparison.OrdinalIgnoreCase));
        }
    }
}
