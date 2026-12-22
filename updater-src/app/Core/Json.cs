using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>
    /// JSON mínimo, sem dependências: objeto vira Dictionary&lt;string, object&gt; (na ordem do arquivo), lista vira
    /// List&lt;object&gt;, número vira long (inteiro) ou double. A escrita compacta sai igual ao JSON.stringify do
    /// JavaScript (o launcher compara textos do options.txt gerados assim).
    /// </summary>
    public static class Json
    {
        public static object Parse(string text)
        {
            if (text == null) throw new FormatException("JSON vazio");
            var p = new Parser(text);
            p.SkipWs();
            var value = p.ReadValue();
            p.SkipWs();
            if (!p.AtEnd) throw new FormatException("JSON: texto sobrando na posição " + p.Pos);
            return value;
        }

        /// <summary>Lê sem lançar erro: null se não for JSON válido.</summary>
        public static object TryParse(string text)
        {
            try { return Parse(text); } catch { return null; }
        }

        /// <summary>Como o JSON.parse: diz se o texto é JSON válido (o valor pode ser null).</summary>
        public static bool TryParseStrict(string text, out object value)
        {
            try { value = Parse(text.TrimStart('\uFEFF').Trim(' ', '\t', '\n', '\r')); return true; }
            catch { value = null; return false; }
        }

        public static string Write(object value, bool indent = true)
        {
            var sb = new StringBuilder();
            WriteValue(sb, value, indent, 0);
            if (indent) sb.Append('\n');
            return sb.ToString();
        }

        // ------------------------------------------------------------------ atalhos de leitura

        public static Dictionary<string, object> Obj(object v) => v as Dictionary<string, object>;
        public static List<object> Arr(object v) => v as List<object>;

        public static object Get(object obj, string key)
        {
            var d = Obj(obj);
            return d != null && d.TryGetValue(key, out var v) ? v : null;
        }

        public static string Str(object obj, string key) => Get(obj, key) as string;

        public static long? Long(object obj, string key)
        {
            var v = Get(obj, key);
            if (v is long l) return l;
            if (v is double d && Math.Abs(d - Math.Round(d)) < 1e-9) return (long)Math.Round(d);
            return null;
        }

        public static List<string> Strings(object obj, string key)
        {
            var list = new List<string>();
            if (Get(obj, key) is List<object> a) foreach (var x in a) if (x is string s) list.Add(s);
            return list;
        }

        /// <summary>Objeto chave -> texto (só as entradas cujo valor é texto).</summary>
        public static Dictionary<string, string> StringMap(object obj, string key)
        {
            var src = Obj(key == null ? obj : Get(obj, key));
            if (src == null) return null;
            var map = new Dictionary<string, string>();
            foreach (var kv in src) if (kv.Value is string s) map[kv.Key] = s;
            return map;
        }

        // ------------------------------------------------------------------ leitura

        private sealed class Parser
        {
            private readonly string s;
            public int Pos;

            public Parser(string text)
            {
                s = text;
                Pos = text.Length > 0 && text[0] == '\uFEFF' ? 1 : 0;
            }

            public bool AtEnd => Pos >= s.Length;

            public void SkipWs()
            {
                while (Pos < s.Length && (s[Pos] == ' ' || s[Pos] == '\t' || s[Pos] == '\n' || s[Pos] == '\r')) Pos++;
            }

            private FormatException Error(string what) => new FormatException("JSON: " + what + " na posição " + Pos);

            public object ReadValue()
            {
                if (AtEnd) throw Error("fim inesperado");
                char c = s[Pos];
                switch (c)
                {
                    case '{': return ReadObject();
                    case '[': return ReadArray();
                    case '"': return ReadString();
                    case 't': Expect("true"); return true;
                    case 'f': Expect("false"); return false;
                    case 'n': Expect("null"); return null;
                    default:
                        if (c == '-' || (c >= '0' && c <= '9')) return ReadNumber();
                        throw Error("caractere inesperado '" + c + "'");
                }
            }

            private void Expect(string word)
            {
                if (string.CompareOrdinal(s, Pos, word, 0, word.Length) != 0) throw Error("esperava " + word);
                Pos += word.Length;
            }

            private Dictionary<string, object> ReadObject()
            {
                var d = new Dictionary<string, object>();
                Pos++;
                SkipWs();
                if (Pos < s.Length && s[Pos] == '}') { Pos++; return d; }
                while (true)
                {
                    SkipWs();
                    if (AtEnd || s[Pos] != '"') throw Error("esperava nome entre aspas");
                    var key = ReadString();
                    SkipWs();
                    if (AtEnd || s[Pos] != ':') throw Error("esperava ':'");
                    Pos++;
                    SkipWs();
                    d[key] = ReadValue();
                    SkipWs();
                    if (AtEnd) throw Error("objeto sem fim");
                    if (s[Pos] == ',') { Pos++; continue; }
                    if (s[Pos] == '}') { Pos++; return d; }
                    throw Error("esperava ',' ou '}'");
                }
            }

            private List<object> ReadArray()
            {
                var list = new List<object>();
                Pos++;
                SkipWs();
                if (Pos < s.Length && s[Pos] == ']') { Pos++; return list; }
                while (true)
                {
                    SkipWs();
                    list.Add(ReadValue());
                    SkipWs();
                    if (AtEnd) throw Error("lista sem fim");
                    if (s[Pos] == ',') { Pos++; continue; }
                    if (s[Pos] == ']') { Pos++; return list; }
                    throw Error("esperava ',' ou ']'");
                }
            }

            private string ReadString()
            {
                Pos++; // aspas
                var sb = new StringBuilder();
                while (true)
                {
                    if (AtEnd) throw Error("texto sem fim");
                    char c = s[Pos++];
                    if (c == '"') return sb.ToString();
                    if (c != '\\') { sb.Append(c); continue; }
                    if (AtEnd) throw Error("escape sem fim");
                    char e = s[Pos++];
                    switch (e)
                    {
                        case '"': sb.Append('"'); break;
                        case '\\': sb.Append('\\'); break;
                        case '/': sb.Append('/'); break;
                        case 'b': sb.Append('\b'); break;
                        case 'f': sb.Append('\f'); break;
                        case 'n': sb.Append('\n'); break;
                        case 'r': sb.Append('\r'); break;
                        case 't': sb.Append('\t'); break;
                        case 'u':
                            if (Pos + 4 > s.Length) throw Error("\\u incompleto");
                            sb.Append((char)int.Parse(s.Substring(Pos, 4), NumberStyles.HexNumber, CultureInfo.InvariantCulture));
                            Pos += 4;
                            break;
                        default: throw Error("escape inválido \\" + e);
                    }
                }
            }

            private object ReadNumber()
            {
                int start = Pos;
                if (s[Pos] == '-') Pos++;
                while (Pos < s.Length && char.IsDigit(s[Pos])) Pos++;
                bool isInt = true;
                if (Pos < s.Length && s[Pos] == '.')
                {
                    isInt = false;
                    Pos++;
                    while (Pos < s.Length && char.IsDigit(s[Pos])) Pos++;
                }
                if (Pos < s.Length && (s[Pos] == 'e' || s[Pos] == 'E'))
                {
                    isInt = false;
                    Pos++;
                    if (Pos < s.Length && (s[Pos] == '+' || s[Pos] == '-')) Pos++;
                    while (Pos < s.Length && char.IsDigit(s[Pos])) Pos++;
                }
                var text = s.Substring(start, Pos - start);
                if (isInt && long.TryParse(text, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out var l)) return l;
                if (double.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out var d)) return d;
                throw Error("número inválido '" + text + "'");
            }
        }

        // ------------------------------------------------------------------ escrita

        private static void WriteValue(StringBuilder sb, object v, bool indent, int depth)
        {
            switch (v)
            {
                case null: sb.Append("null"); return;
                case string str: WriteString(sb, str); return;
                case bool b: sb.Append(b ? "true" : "false"); return;
                case int i: sb.Append(i.ToString(CultureInfo.InvariantCulture)); return;
                case long l: sb.Append(l.ToString(CultureInfo.InvariantCulture)); return;
                case double d: sb.Append(FormatDouble(d)); return;
                case float f: sb.Append(FormatDouble(f)); return;
                case decimal m: sb.Append(m.ToString(CultureInfo.InvariantCulture)); return;
                case IDictionary<string, object> obj: WriteObject(sb, obj, indent, depth); return;
                case IDictionary<string, string> sobj:
                    var copy = new Dictionary<string, object>();
                    foreach (var kv in sobj) copy[kv.Key] = kv.Value;
                    WriteObject(sb, copy, indent, depth);
                    return;
                case IEnumerable list: WriteArray(sb, list, indent, depth); return;
                default: WriteString(sb, v.ToString()); return;
            }
        }

        private static string FormatDouble(double d)
        {
            if (double.IsNaN(d) || double.IsInfinity(d)) return "null";
            if (Math.Abs(d - Math.Round(d)) < 1e-9 && Math.Abs(d) < 1e15) return ((long)Math.Round(d)).ToString(CultureInfo.InvariantCulture);
            return d.ToString("R", CultureInfo.InvariantCulture);
        }

        private static void NewLine(StringBuilder sb, bool indent, int depth)
        {
            if (!indent) return;
            sb.Append('\n');
            sb.Append(' ', depth * 2);
        }

        private static void WriteObject(StringBuilder sb, IDictionary<string, object> obj, bool indent, int depth)
        {
            if (obj.Count == 0) { sb.Append("{}"); return; }
            sb.Append('{');
            bool first = true;
            foreach (var kv in obj)
            {
                if (!first) sb.Append(',');
                first = false;
                NewLine(sb, indent, depth + 1);
                WriteString(sb, kv.Key);
                sb.Append(indent ? ": " : ":");
                WriteValue(sb, kv.Value, indent, depth + 1);
            }
            NewLine(sb, indent, depth);
            sb.Append('}');
        }

        private static void WriteArray(StringBuilder sb, IEnumerable list, bool indent, int depth)
        {
            var items = new List<object>();
            foreach (var x in list) items.Add(x);
            if (items.Count == 0) { sb.Append("[]"); return; }
            sb.Append('[');
            for (int i = 0; i < items.Count; i++)
            {
                if (i > 0) sb.Append(',');
                NewLine(sb, indent, depth + 1);
                WriteValue(sb, items[i], indent, depth + 1);
            }
            NewLine(sb, indent, depth);
            sb.Append(']');
        }

        /// <summary>Igual ao JSON.stringify: só aspas, barra invertida e controles são escapados.</summary>
        public static void WriteString(StringBuilder sb, string s)
        {
            sb.Append('"');
            foreach (char c in s)
            {
                switch (c)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\b': sb.Append("\\b"); break;
                    case '\f': sb.Append("\\f"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        if (c < 0x20) sb.Append("\\u").Append(((int)c).ToString("x4", CultureInfo.InvariantCulture));
                        else sb.Append(c);
                        break;
                }
            }
            sb.Append('"');
        }

        public static string Stringify(IEnumerable<string> list)
        {
            var sb = new StringBuilder();
            WriteArray(sb, list, false, 0);
            return sb.ToString();
        }
    }
}
