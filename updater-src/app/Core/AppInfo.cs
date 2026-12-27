using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;

namespace SurvivalPlusUpdater.Core
{
    public static class AppInfo
    {
        public const string Name = "Survival Plus Updater";
        /// <summary>Nome da cópia que fica em cada instância (.survival-plus/).</summary>
        public const string ExeName = "SurvivalPlusUpdater.exe";
        public const string AgentName = "agente.jar";

        public static string Version
        {
            get
            {
                var v = Assembly.GetExecutingAssembly().GetName().Version;
                return v.Major + "." + v.Minor + "." + v.Build;
            }
        }

        public static string ExePath => Assembly.GetExecutingAssembly().Location;

        /// <summary>Pasta temporária do Updater (downloads de instalação, Java para o NeoForge).</summary>
        public static string TempDir => Path.Combine(Path.GetTempPath(), "Survival Plus Updater");

        /// <summary>Só para teste: SPU_TESTE_RAIZ troca o perfil do usuário por uma pasta (launchers falsos).</summary>
        public static readonly string TestRoot = Environment.GetEnvironmentVariable("SPU_TESTE_RAIZ");

        public static string AppData => TestRoot != null ? Path.Combine(TestRoot, "AppData", "Roaming") : Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
        public static string LocalAppData => TestRoot != null ? Path.Combine(TestRoot, "AppData", "Local") : Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        public static string UserProfile => TestRoot ?? Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        public static string Desktop => TestRoot != null ? Path.Combine(TestRoot, "Desktop") : Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);

        /// <summary>Compara versões "1.9.0" e "1.10.2" (partes numéricas; o resto por texto).</summary>
        public static int CompareVersions(string a, string b)
        {
            var pa = (a ?? "").Split('.', '-', '+');
            var pb = (b ?? "").Split('.', '-', '+');
            for (int i = 0; i < Math.Max(pa.Length, pb.Length); i++)
            {
                var x = i < pa.Length ? pa[i] : "0";
                var y = i < pb.Length ? pb[i] : "0";
                if (int.TryParse(x, out var nx) && int.TryParse(y, out var ny))
                {
                    if (nx != ny) return nx.CompareTo(ny);
                }
                else
                {
                    int c = string.CompareOrdinal(x, y);
                    if (c != 0) return c;
                }
            }
            return 0;
        }
    }

    /// <summary>RAM e processos.</summary>
    public static class SystemInfo
    {
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Auto)]
        private class MemoryStatusEx
        {
            public uint dwLength = (uint)Marshal.SizeOf(typeof(MemoryStatusEx));
            public uint dwMemoryLoad;
            public ulong ullTotalPhys;
            public ulong ullAvailPhys;
            public ulong ullTotalPageFile;
            public ulong ullAvailPageFile;
            public ulong ullTotalVirtual;
            public ulong ullAvailVirtual;
            public ulong ullAvailExtendedVirtual;
        }

        [DllImport("kernel32.dll", CharSet = CharSet.Auto, SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool GlobalMemoryStatusEx([In, Out] MemoryStatusEx buffer);

        public static ulong TotalRamBytes()
        {
            var m = new MemoryStatusEx();
            return GlobalMemoryStatusEx(m) ? m.ullTotalPhys : 8UL * 1024 * 1024 * 1024;
        }

        private const ulong GiB = 1024UL * 1024 * 1024;

        /// <summary>RAM máxima do jogo (MB). Mesma regra do launcher (src/shared/memory.ts).</summary>
        public static int AutoMemoryMb(ulong totalBytes)
        {
            if (totalBytes < 7 * GiB) return 3072;
            if (totalBytes < 11 * GiB) return 4096;
            if (totalBytes < 15 * GiB) return 5120;
            return 6144;
        }

        /// <summary>Nomes (sem .exe) dos processos abertos dentre os pedidos.</summary>
        public static List<string> Running(params string[] names)
        {
            var found = new List<string>();
            foreach (var n in names)
            {
                try
                {
                    var procs = Process.GetProcessesByName(n);
                    if (procs.Length > 0) found.Add(n);
                    foreach (var p in procs) p.Dispose();
                }
                catch { }
            }
            return found;
        }
    }

    /// <summary>Log em texto: .survival-plus/updater.log da instância, ou na pasta temporária.</summary>
    public static class Log
    {
        private static readonly object Gate = new object();
        private static string path;
        private static bool echo;

        /// <summary>
        /// Também escreve na saída padrão (o log do launcher, quando chamado pelo agente). Em UTF-8, que é como os
        /// launchers leem a saída do jogo.
        /// </summary>
        public static bool Echo
        {
            get => echo;
            set
            {
                if (value && !echo)
                {
                    try { Console.SetOut(new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)) { AutoFlush = true }); } catch { }
                }
                echo = value;
            }
        }

        public static void Init(string file)
        {
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(file));
                var info = new FileInfo(file);
                if (info.Exists && info.Length > 512 * 1024)
                {
                    var old = file + ".old";
                    if (File.Exists(old)) File.Delete(old);
                    File.Move(file, old);
                }
                path = file;
            }
            catch
            {
                path = null;
            }
        }

        public static string FilePath => path;

        public static void Info(string message)
        {
            var line = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " " + message;
            if (echo)
            {
                try { Console.WriteLine("[Survival Plus Updater] " + message); } catch { }
            }
            if (path == null) return;
            lock (Gate)
            {
                try { File.AppendAllText(path, line + Environment.NewLine, new UTF8Encoding(false)); } catch { }
            }
        }
    }
}
