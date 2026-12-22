using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;
using SurvivalPlusUpdater.Core;

namespace SurvivalPlusUpdater.Launchers
{
    public enum HookState
    {
        /// <summary>O Updater ligou sozinho (Prism, Minecraft original).</summary>
        On,
        /// <summary>Dá para ligar sozinho, mas está desligado.</summary>
        Off,
        /// <summary>Launcher onde o jogador cola a linha (Modrinth, outros) ou usa o atalho (CurseForge); nunca rodou.</summary>
        Manual,
        /// <summary>Já rodou ao abrir o jogo (launchers sem como conferir o argumento).</summary>
        Seen
    }

    /// <summary>
    /// "Atualizar ao clicar em Jogar": a cópia do Updater e o agente Java dentro da instância (.survival-plus/), mais o
    /// argumento da JVM que chama o agente.
    /// </summary>
    public static class Hook
    {
        public const string AgentArg = "-javaagent:.survival-plus/agente.jar";
        private const string LastRunFile = "ultimo-gancho.txt";

        public static string ExeIn(string gameDir) => Path.Combine(InstanceState.DirOf(gameDir), AppInfo.ExeName);
        public static string AgentIn(string gameDir) => Path.Combine(InstanceState.DirOf(gameDir), AppInfo.AgentName);
        public static bool HasAgent(string args) => args != null && args.IndexOf(AgentArg, StringComparison.Ordinal) >= 0;

        public static string AddAgent(string args)
        {
            args = (args ?? "").Trim();
            if (HasAgent(args)) return args;
            return args.Length == 0 ? AgentArg : args + " " + AgentArg;
        }

        public static string RemoveAgent(string args)
        {
            return string.Join(" ", (args ?? "").Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries).Where(a => a != AgentArg));
        }

        public static byte[] AgentBytes()
        {
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(AppInfo.AgentName))
            {
                if (s == null) throw new InvalidOperationException("Este Updater foi compilado sem o agente Java.");
                using (var ms = new MemoryStream())
                {
                    s.CopyTo(ms);
                    return ms.ToArray();
                }
            }
        }

        /// <summary>
        /// Grava a cópia do Updater e o agente em .survival-plus/. A cópia é escrita byte a byte (não com File.Copy,
        /// que levaria junto a marca "baixado da internet"), por isso abre sem aviso do Windows. Uma cópia mais nova
        /// (que já se atualizou sozinha) fica.
        /// </summary>
        public static void InstallFiles(string gameDir)
        {
            var dir = InstanceState.DirOf(gameDir);
            Directory.CreateDirectory(dir);
            var me = Path.GetFullPath(AppInfo.ExePath);
            var exe = ExeIn(gameDir);
            if (!string.Equals(Path.GetFullPath(exe), me, StringComparison.OrdinalIgnoreCase))
            {
                bool write = true;
                if (File.Exists(exe))
                {
                    var theirs = FileVersion(exe);
                    int cmp = AppInfo.CompareVersions(theirs, AppInfo.Version);
                    if (cmp > 0) write = false;
                    else if (cmp == 0 && FileUtil.Sha256File(exe) == FileUtil.Sha256File(me)) write = false;
                }
                if (write) ReplaceExe(exe, File.ReadAllBytes(me));
            }
            var agent = AgentBytes();
            var agentPath = AgentIn(gameDir);
            if (!File.Exists(agentPath) || FileUtil.Sha256File(agentPath) != FileUtil.Sha256(agent))
            {
                try { FileUtil.WriteAtomic(agentPath, agent); }
                catch (IOException e) { Log.Info("agente em uso, fica o anterior: " + e.Message); }
                catch (UnauthorizedAccessException e) { Log.Info("agente em uso, fica o anterior: " + e.Message); }
            }
        }

        /// <summary>Troca um .exe pelos bytes dados, mesmo em uso.</summary>
        public static void ReplaceExe(string exe, byte[] data)
        {
            var tmp = SelfUpdate.NewExe(exe);
            File.WriteAllBytes(tmp, data);
            Swap(exe, tmp);
        }

        /// <summary>
        /// Põe o arquivo novo no lugar do .exe. Um programa aberto não pode ser apagado, mas pode ser renomeado: o em uso
        /// vira .old.exe e sai na próxima vez (CleanupOld). Se o novo não entrar, o antigo volta.
        /// </summary>
        public static void Swap(string exe, string newFile)
        {
            var old = OldExe(exe);
            bool moved = false;
            if (File.Exists(exe))
            {
                try { if (File.Exists(old)) File.Delete(old); } catch { }
                try { File.Delete(exe); }
                catch (Exception)
                {
                    File.Move(exe, old);
                    moved = true;
                }
            }
            try
            {
                File.Move(newFile, exe);
            }
            catch
            {
                if (moved && !File.Exists(exe)) try { File.Move(old, exe); } catch { }
                throw;
            }
        }

        public static string OldExe(string exe) => Path.Combine(Path.GetDirectoryName(exe), Path.GetFileNameWithoutExtension(exe) + ".old.exe");

        /// <summary>
        /// Apaga o .old.exe da troca anterior e sobras de download. Em segundo plano e com novas tentativas: logo depois
        /// de uma troca, o processo antigo ainda está fechando e segura o arquivo por um instante.
        /// </summary>
        public static void CleanupOld(string exe)
        {
            foreach (var f in new[] { SelfUpdate.NewExe(exe), exe + ".novo" })
                try { if (File.Exists(f)) File.Delete(f); } catch { }
            var old = OldExe(exe);
            System.Threading.Tasks.Task.Run(async () =>
            {
                for (int i = 0; i < 20; i++)
                {
                    try
                    {
                        if (File.Exists(old)) File.Delete(old);
                        return;
                    }
                    catch { }
                    await System.Threading.Tasks.Task.Delay(500).ConfigureAwait(false);
                }
            });
        }

        public static string FileVersion(string exe)
        {
            try
            {
                var v = FileVersionInfo.GetVersionInfo(exe);
                return v.FileMajorPart + "." + v.FileMinorPart + "." + v.FileBuildPart;
            }
            catch
            {
                return "0";
            }
        }

        public static void MarkRun(string gameDir)
        {
            try { File.WriteAllText(Path.Combine(InstanceState.DirOf(gameDir), LastRunFile), InstanceState.Now()); } catch { }
        }

        public static DateTime? LastRun(string gameDir)
        {
            var f = Path.Combine(InstanceState.DirOf(gameDir), LastRunFile);
            return File.Exists(f) ? File.GetLastWriteTime(f) : (DateTime?)null;
        }

        public static bool FilesPresent(string gameDir) => File.Exists(ExeIn(gameDir)) && File.Exists(AgentIn(gameDir));

        public static HookState State(Instance inst)
        {
            bool files = FilesPresent(inst.GameDir);
            switch (inst.Kind)
            {
                case LauncherKind.Prism:
                    return files && Prism.HookEnabled(inst) ? HookState.On : HookState.Off;
                case LauncherKind.Official:
                    return files && Official.HookEnabled(inst) ? HookState.On : HookState.Off;
                default:
                    return files && LastRun(inst.GameDir) != null ? HookState.Seen : HookState.Manual;
            }
        }

        /// <summary>Liga onde o Updater pode editar o launcher. false = o jogador precisa colar a linha.</summary>
        public static bool CanEnableItself(LauncherKind k) => k == LauncherKind.Prism || k == LauncherKind.Official;

        public static void Enable(Instance inst)
        {
            InstallFiles(inst.GameDir);
            if (inst.Kind == LauncherKind.Prism) Prism.EnableHook(inst);
            else if (inst.Kind == LauncherKind.Official) Official.EnableHook(inst);
        }

        // ------------------------------------------------------------------ atalho (CurseForge)

        public static string DesktopShortcutPath(string name) =>
            Path.Combine(AppInfo.Desktop, name + ".lnk");

        /// <summary>Atalho na Área de Trabalho para a cópia do Updater da instância (CurseForge não tem argumento por perfil).</summary>
        public static string CreateShortcut(Instance inst, string name)
        {
            InstallFiles(inst.GameDir);
            var lnk = DesktopShortcutPath(name);
            Directory.CreateDirectory(Path.GetDirectoryName(lnk));
            var link = (IShellLinkW)new ShellLink();
            try
            {
                var exe = ExeIn(inst.GameDir);
                link.SetPath(exe);
                link.SetArguments("--instancia \"" + inst.GameDir + "\"");
                link.SetWorkingDirectory(inst.GameDir);
                link.SetDescription("Confere e atualiza o Survival Plus (" + inst.LauncherName + ")");
                link.SetIconLocation(exe, 0);
                ((IPersistFile)link).Save(lnk, true);
            }
            finally
            {
                Marshal.FinalReleaseComObject(link);
            }
            return lnk;
        }

        [ComImport, Guid("00021401-0000-0000-C000-000000000046")]
        private class ShellLink { }

        [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("000214F9-0000-0000-C000-000000000046")]
        private interface IShellLinkW
        {
            void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszFile, int cchMaxPath, IntPtr pfd, int fFlags);
            void GetIDList(out IntPtr ppidl);
            void SetIDList(IntPtr pidl);
            void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszName, int cchMaxName);
            void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string pszName);
            void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszDir, int cchMaxPath);
            void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string pszDir);
            void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszArgs, int cchMaxPath);
            void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string pszArgs);
            void GetHotkey(out short pwHotkey);
            void SetHotkey(short wHotkey);
            void GetShowCmd(out int piShowCmd);
            void SetShowCmd(int iShowCmd);
            void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszIconPath, int cchIconPath, out int piIcon);
            void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string pszIconPath, int iIcon);
            void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string pszPathRel, int dwReserved);
            void Resolve(IntPtr hwnd, int fFlags);
            void SetPath([MarshalAs(UnmanagedType.LPWStr)] string pszFile);
        }
    }
}
