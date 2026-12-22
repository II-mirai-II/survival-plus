using System.Collections.Generic;
using System.Text.RegularExpressions;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>
    /// options.txt do Minecraft. Port de Mirai Launcher/src/shared/graphics.ts (readOption, setOption, readList):
    /// o resultado precisa sair igual, letra por letra (testes de paridade em testes/).
    /// </summary>
    public static class Options
    {
        private static readonly Regex LineBreak = new Regex("\r?\n", RegexOptions.CultureInvariant);

        public static string[] Lines(string text) => LineBreak.Split(text);

        public static string Read(string text, string key)
        {
            foreach (var line in Lines(text)) if (line.StartsWith(key + ":", System.StringComparison.Ordinal)) return line.Substring(key.Length + 1);
            return null;
        }

        public static string Set(string text, string key, string value)
        {
            var t = text.Replace("\r\n", "\n");
            if (t.EndsWith("\n", System.StringComparison.Ordinal)) t = t.Substring(0, t.Length - 1);
            var raw = t.Split('\n');
            var lines = new List<string>();
            for (int i = 0; i < raw.Length; i++) if (raw[i].Length != 0 || i < raw.Length - 1) lines.Add(raw[i]);
            int idx = lines.FindIndex(l => l.StartsWith(key + ":", System.StringComparison.Ordinal));
            if (idx >= 0) lines[idx] = key + ":" + value;
            else lines.Add(key + ":" + value);
            return string.Join("\n", lines) + "\n";
        }

        /// <summary>Lista JSON numa linha (resourcePacks:[...]). null = linha ausente; [] = ilegível.</summary>
        public static List<string> ReadList(string text, string key)
        {
            var raw = Read(text, key);
            if (raw == null) return null;
            var list = new List<string>();
            if (Json.TryParseStrict(raw, out var v) && v is List<object> a)
                foreach (var x in a) if (x is string s) list.Add(s);
            return list;
        }
    }
}
