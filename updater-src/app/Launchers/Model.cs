using System;
using System.Collections.Generic;
using SurvivalPlusUpdater.Core;

namespace SurvivalPlusUpdater.Launchers
{
    public enum LauncherKind { Prism, Modrinth, Official, CurseForge, ATLauncher, GDLauncher, Outro }

    /// <summary>Um launcher que pode receber o Survival Plus (cartões de "Instalar em…").</summary>
    public sealed class LauncherInfo
    {
        public LauncherKind Kind;
        public bool Installed;
        /// <summary>Prism: pasta de dados (com prismlauncher.cfg). Original: a .minecraft. CurseForge: a pasta de perfis.</summary>
        public string Root;
        public string Name => LauncherNames.Name(Kind);
        public string DownloadUrl => LauncherNames.DownloadUrl(Kind);
    }

    /// <summary>Uma instância (Prism), perfil (Modrinth, original, CurseForge) ou pasta de jogo encontrada no PC.</summary>
    public sealed class Instance
    {
        public LauncherKind Kind;
        public string Name;
        /// <summary>A pasta do jogo: onde ficam mods/, config/ e options.txt.</summary>
        public string GameDir;
        /// <summary>Prism: a pasta com o instance.cfg. CurseForge: a pasta com o minecraftinstance.json. Outros: a pasta do jogo.</summary>
        public string InstanceDir;
        /// <summary>Prism: pasta de dados do Prism. Original: a .minecraft.</summary>
        public string LauncherRoot;
        /// <summary>Original: id do perfil e os arquivos de perfis onde ele está.</summary>
        public string ProfileId;
        public List<string> ProfileFiles = new List<string>();
        public InstanceState State;
        /// <summary>Tem as marcas do Survival Plus (estado, lista de skins do pack ou os mods do grupo).</summary>
        public bool IsSurvivalPlus;
        /// <summary>CurseForge: perfil personalizado vazio, pronto para receber o pack.</summary>
        public bool IsEmpty;
        /// <summary>Versão do NeoForge configurada no launcher, quando dá para ler.</summary>
        public string LoaderVersion;
        public string MinecraftVersion;

        public string LauncherName => LauncherNames.Name(Kind);
        public string Key => (GameDir ?? "").TrimEnd('\\', '/').ToLowerInvariant();
        public override string ToString() => LauncherName + ": " + Name + " (" + GameDir + ")";
    }

    public static class LauncherNames
    {
        public static string Name(LauncherKind k)
        {
            switch (k)
            {
                case LauncherKind.Prism: return "Prism Launcher";
                case LauncherKind.Modrinth: return "Modrinth App";
                case LauncherKind.Official: return "Minecraft original";
                case LauncherKind.CurseForge: return "CurseForge";
                case LauncherKind.ATLauncher: return "ATLauncher";
                case LauncherKind.GDLauncher: return "GDLauncher";
                default: return "Outro launcher";
            }
        }

        public static string Id(LauncherKind k)
        {
            switch (k)
            {
                case LauncherKind.Prism: return "prism";
                case LauncherKind.Modrinth: return "modrinth";
                case LauncherKind.Official: return "original";
                case LauncherKind.CurseForge: return "curseforge";
                case LauncherKind.ATLauncher: return "atlauncher";
                case LauncherKind.GDLauncher: return "gdlauncher";
                default: return "outro";
            }
        }

        public static string DownloadUrl(LauncherKind k)
        {
            switch (k)
            {
                case LauncherKind.Prism: return "https://prismlauncher.org/download/windows/";
                case LauncherKind.Modrinth: return "https://modrinth.com/app";
                case LauncherKind.Official: return "https://www.minecraft.net/download";
                case LauncherKind.CurseForge: return "https://www.curseforge.com/download/app";
                default: return null;
            }
        }

        /// <summary>Processos do launcher que precisam estar fechados para o Updater editar os arquivos dele.</summary>
        public static string[] Processes(LauncherKind k)
        {
            switch (k)
            {
                case LauncherKind.Prism: return new[] { "prismlauncher", "polymc", "multimc" };
                case LauncherKind.Official: return new[] { "MinecraftLauncher", "Minecraft" };
                default: return new string[0];
            }
        }
    }
}
