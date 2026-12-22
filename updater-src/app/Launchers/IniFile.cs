using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using SurvivalPlusUpdater.Core;

namespace SurvivalPlusUpdater.Launchers
{
    /// <summary>
    /// Os .cfg do Prism (instance.cfg, prismlauncher.cfg): "chave=valor", com ou sem a seção [General]. Edita só as
    /// chaves pedidas e mantém o resto do arquivo como estava. Valores entre aspas seguem a regra do QSettings.
    /// </summary>
    public sealed class IniFile
    {
        private readonly List<string> lines;
        /// <summary>A quebra de linha do arquivo lido; arquivo novo usa a do Windows, como o próprio Prism grava.</summary>
        private readonly string newLine;
        public string Path { get; }

        private IniFile(string path, List<string> lines, string newLine)
        {
            Path = path;
            this.lines = lines;
            this.newLine = newLine;
        }

        public static IniFile Load(string path)
        {
            if (!File.Exists(path)) return New(path);
            var text = FileUtil.ReadText(path);
            bool lf = text.IndexOf('\n') >= 0 && text.IndexOf("\r\n", StringComparison.Ordinal) < 0;
            return new IniFile(path, text.Replace("\r\n", "\n").Split('\n').ToList(), lf ? "\n" : "\r\n");
        }

        public static IniFile New(string path) => new IniFile(path, new List<string> { "[General]" }, "\r\n");

        private bool InGeneral(int index)
        {
            for (int i = index; i >= 0; i--)
            {
                var t = lines[i].Trim();
                if (t.StartsWith("[", StringComparison.Ordinal) && t.EndsWith("]", StringComparison.Ordinal))
                    return string.Equals(t, "[General]", StringComparison.OrdinalIgnoreCase);
            }
            return true; // sem seção (formato antigo do MultiMC) = General
        }

        private int Find(string key)
        {
            for (int i = 0; i < lines.Count; i++)
            {
                int eq = lines[i].IndexOf('=');
                if (eq <= 0) continue;
                if (lines[i].Substring(0, eq).Trim() == key && InGeneral(i)) return i;
            }
            return -1;
        }

        public string Get(string key)
        {
            int i = Find(key);
            if (i < 0) return null;
            var raw = lines[i].Substring(lines[i].IndexOf('=') + 1).Trim();
            return Unquote(raw);
        }

        public bool GetBool(string key) => string.Equals(Get(key), "true", StringComparison.OrdinalIgnoreCase);

        public void Set(string key, string value)
        {
            var line = key + "=" + Quote(value ?? "");
            int i = Find(key);
            if (i >= 0)
            {
                lines[i] = line;
                return;
            }
            // Entra no fim da seção General (ou do arquivo, se não houver seções).
            int at = lines.Count;
            int general = lines.FindIndex(l => string.Equals(l.Trim(), "[General]", StringComparison.OrdinalIgnoreCase));
            if (general >= 0)
            {
                at = lines.Count;
                for (int j = general + 1; j < lines.Count; j++)
                {
                    var t = lines[j].Trim();
                    if (t.StartsWith("[", StringComparison.Ordinal) && t.EndsWith("]", StringComparison.Ordinal)) { at = j; break; }
                }
                while (at > general + 1 && lines[at - 1].Trim().Length == 0) at--;
            }
            else
            {
                while (at > 0 && lines[at - 1].Trim().Length == 0) at--;
            }
            lines.Insert(at, line);
        }

        public void Save()
        {
            var text = string.Join(newLine, lines.Select(l => l.TrimEnd('\r'))).TrimEnd('\r', '\n') + newLine;
            FileUtil.WriteAtomic(Path, text);
        }

        /// <summary>Aspas só quando o QSettings precisaria delas (vírgula vira lista, ; e # comentário, \ escape).</summary>
        public static string Quote(string value)
        {
            bool needs = value.Length > 0 && (char.IsWhiteSpace(value[0]) || char.IsWhiteSpace(value[value.Length - 1]))
                || value.IndexOfAny(new[] { ',', ';', '"', '\\', '#', '\n', '\r', '\t' }) >= 0;
            if (!needs) return value;
            var sb = new StringBuilder("\"");
            foreach (var c in value)
            {
                switch (c)
                {
                    case '\\': sb.Append("\\\\"); break;
                    case '"': sb.Append("\\\""); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default: sb.Append(c); break;
                }
            }
            return sb.Append('"').ToString();
        }

        public static string Unquote(string raw)
        {
            if (raw.Length < 2 || raw[0] != '"' || raw[raw.Length - 1] != '"') return raw;
            var sb = new StringBuilder();
            for (int i = 1; i < raw.Length - 1; i++)
            {
                char c = raw[i];
                if (c == '\\' && i + 1 < raw.Length - 1)
                {
                    char n = raw[++i];
                    switch (n)
                    {
                        case 'n': sb.Append('\n'); break;
                        case 'r': sb.Append('\r'); break;
                        case 't': sb.Append('\t'); break;
                        default: sb.Append(n); break;
                    }
                }
                else sb.Append(c);
            }
            return sb.ToString();
        }
    }
}
