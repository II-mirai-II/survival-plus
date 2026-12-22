using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>
    /// As propriedades do Java que está abrindo o jogo, gravadas pelo agente em .survival-plus/jvm.txt ("chave=valor",
    /// uma por linha, com \\, \n e \r escapados). O agente só repassa: quem decide o que fazer com elas é este .exe, que
    /// se atualiza sozinho. O agente fica preso pelo Java enquanto o jogo roda e quase nunca pode ser trocado.
    /// </summary>
    public sealed class JvmInfo
    {
        private readonly Dictionary<string, string> props;

        private JvmInfo(Dictionary<string, string> props)
        {
            this.props = props;
        }

        public string Get(string key) => props.TryGetValue(key, out var v) ? v : null;

        public int Count => props.Count;

        public static JvmInfo Load(string path)
        {
            try
            {
                return path != null && File.Exists(path) ? Parse(File.ReadAllText(path, new UTF8Encoding(false))) : null;
            }
            catch (Exception e)
            {
                Log.Info("jvm.txt: " + e.Message);
                return null;
            }
        }

        public static JvmInfo Parse(string text)
        {
            var props = new Dictionary<string, string>(StringComparer.Ordinal);
            foreach (var line in (text ?? "").Split('\n'))
            {
                int eq = line.IndexOf('=');
                if (eq <= 0) continue;
                props[Unescape(line.Substring(0, eq))] = Unescape(line.Substring(eq + 1));
            }
            return new JvmInfo(props);
        }

        private static string Unescape(string s)
        {
            if (s.IndexOf('\\') < 0) return s;
            var sb = new StringBuilder(s.Length);
            for (int i = 0; i < s.Length; i++)
            {
                char c = s[i];
                if (c != '\\' || i + 1 >= s.Length) { sb.Append(c); continue; }
                char n = s[++i];
                sb.Append(n == 'n' ? '\n' : n == 'r' ? '\r' : n);
            }
            return sb.ToString();
        }

        private static readonly Regex Arg = new Regex(@"--fml\.neoForgeVersion[ =]([0-9][0-9A-Za-z.+-]*)", RegexOptions.CultureInvariant);
        private static readonly Regex Lib = new Regex(@"neoforged[/\\]neoforge[/\\]([0-9][0-9A-Za-z.+-]*)[/\\]", RegexOptions.CultureInvariant);

        /// <summary>
        /// Versão do NeoForge que está abrindo: pelos argumentos do jogo (Minecraft original, CurseForge) ou pelo caminho
        /// da biblioteca do NeoForge (Prism, que passa os argumentos por outro canal). null se não der para saber.
        /// </summary>
        public string NeoForgeVersion()
        {
            var m = Arg.Match(Get("sun.java.command") ?? "");
            if (m.Success) return m.Groups[1].Value;
            m = Lib.Match((Get("java.class.path") ?? "") + ";" + (Get("jdk.module.path") ?? ""));
            return m.Success ? m.Groups[1].Value : null;
        }
    }
}
