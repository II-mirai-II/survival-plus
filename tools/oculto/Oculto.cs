// Abre um programa numa área de trabalho separada do Windows ("MiraiTestes"), que ninguém vê: as janelas dele e dos
// filhos dele não aparecem na tela, não tomam o foco e não recebem o mouse nem o teclado do usuário.
//
//   oculto.exe <programa> [argumentos]     repassa a saída e o código de saída; ao morrer, leva os filhos junto
//
// Regra do usuário (26/12/2026): todo teste do Claude roda assim. O som quem tira é quem chama (tools/lib/janela.mjs).
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Text;

static class Oculto
{
    const string AREA = "MiraiTestes";

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    struct STARTUPINFO
    {
        public int cb; public string lpReserved, lpDesktop, lpTitle;
        public int dwX, dwY, dwXSize, dwYSize, dwXCountChars, dwYCountChars, dwFillAttribute, dwFlags;
        public short wShowWindow, cbReserved2; public IntPtr lpReserved2, hStdInput, hStdOutput, hStdError;
    }
    [StructLayout(LayoutKind.Sequential)] struct PROCESS_INFORMATION { public IntPtr hProcess, hThread; public int pid, tid; }
    [StructLayout(LayoutKind.Sequential)]
    struct JOBLIMIT
    {
        public long a, b; public uint LimitFlags; public UIntPtr c, d; public uint e; public UIntPtr f; public uint g, h;
        public ulong i1, i2, i3, i4, i5, i6; public UIntPtr j, k, l, m;
    }
    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern IntPtr CreateDesktopW(string nome, IntPtr a, IntPtr b, int flags, uint acesso, IntPtr s);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern bool CreateProcessW(string app, StringBuilder linha, IntPtr pa, IntPtr ta, bool herda, uint flags, IntPtr env, string dir, ref STARTUPINFO si, out PROCESS_INFORMATION pi);
    [DllImport("kernel32.dll")] static extern IntPtr GetStdHandle(int n);
    [DllImport("kernel32.dll")] static extern bool SetHandleInformation(IntPtr h, uint mask, uint flags);
    [DllImport("kernel32.dll")] static extern IntPtr CreateJobObjectW(IntPtr a, IntPtr n);
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool SetInformationJobObject(IntPtr j, int c, ref JOBLIMIT i, int len);
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool AssignProcessToJobObject(IntPtr j, IntPtr p);
    [DllImport("kernel32.dll")] static extern int ResumeThread(IntPtr t);
    [DllImport("kernel32.dll")] static extern uint WaitForSingleObject(IntPtr h, uint ms);
    [DllImport("kernel32.dll")] static extern bool GetExitCodeProcess(IntPtr p, out int c);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr GetCommandLineW();

    static int Main(string[] args)
    {
        if (args.Length == 0) { Console.Error.WriteLine("uso: oculto.exe <programa> [argumentos]"); return 2; }
        // A linha original, sem o nosso próprio nome: refazer as aspas estragaria argumentos do Java.
        string l = Marshal.PtrToStringUni(GetCommandLineW());
        int i = 0;
        if (l[0] == '"') i = l.IndexOf('"', 1) + 1; else while (i < l.Length && l[i] != ' ' && l[i] != '\t') i++;
        string linha = l.Substring(i).TrimStart(' ', '\t');

        IntPtr area = CreateDesktopW(AREA, IntPtr.Zero, IntPtr.Zero, 0, 0x10000000 /* GENERIC_ALL */, IntPtr.Zero);
        if (area == IntPtr.Zero) { Console.Error.WriteLine("oculto: não criei a área de trabalho: " + new Win32Exception().Message); return 2; }
        IntPtr job = CreateJobObjectW(IntPtr.Zero, IntPtr.Zero);
        var lim = new JOBLIMIT { LimitFlags = 0x2000 /* KILL_ON_JOB_CLOSE */ };
        SetInformationJobObject(job, 9, ref lim, Marshal.SizeOf(lim));

        var si = new STARTUPINFO { lpDesktop = "WinSta0\\" + AREA, dwFlags = 0x100 /* USESTDHANDLES */ };
        si.cb = Marshal.SizeOf(si);
        si.hStdInput = GetStdHandle(-10); si.hStdOutput = GetStdHandle(-11); si.hStdError = GetStdHandle(-12);
        foreach (var h in new[] { si.hStdInput, si.hStdOutput, si.hStdError }) SetHandleInformation(h, 1, 1);
        PROCESS_INFORMATION pi;
        if (!CreateProcessW(null, new StringBuilder(linha), IntPtr.Zero, IntPtr.Zero, true, 0x4 | 0x08000000 /* SUSPENDED | NO_WINDOW */, IntPtr.Zero, null, ref si, out pi))
        { Console.Error.WriteLine("oculto: não abri " + linha + ": " + new Win32Exception().Message); return 2; }
        AssignProcessToJobObject(job, pi.hProcess);
        ResumeThread(pi.hThread);
        WaitForSingleObject(pi.hProcess, 0xFFFFFFFF);
        int c; GetExitCodeProcess(pi.hProcess, out c);
        return c;
    }
}
