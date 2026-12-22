using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>
    /// Texture packs do pack ligados no options.txt. Port fiel de Mirai Launcher/src/shared/graphics.ts
    /// (packBaseName, resourcePackFormat, isPackCompatible, applyResourcePacks); testes de paridade em testes/.
    /// </summary>
    public static class ResourcePacks
    {
        /// <summary>Lista inicial do options.txt quando o jogo ainda não gravou a dele.</summary>
        public static readonly string[] BaseList = { "vanilla", "mod_resources" };

        public sealed class Result
        {
            public string Text;
            public List<string> Offered = new List<string>();
            public List<string> Added = new List<string>();
            public List<KeyValuePair<string, string>> Renamed = new List<KeyValuePair<string, string>>();
        }

        // Os regex do JavaScript são ASCII: \w e \d viram classes explícitas (no .NET eles pegam letras acentuadas).
        private static readonly Regex ZipExt = new Regex("\\.[Zz][Ii][Pp]\\z", RegexOptions.CultureInvariant);
        private static readonly Regex VersionPart = new Regex("(?<![A-Za-z])[vrVR]?[0-9][A-Za-z0-9_.+§-]*", RegexOptions.CultureInvariant);
        private static readonly Regex NonLetter = new Regex("[^A-Za-z]", RegexOptions.CultureInvariant);

        /// <summary>Nome sem extensão e sem versão: "ComplementaryReimagined_r5.10.1.zip" -> "complementaryreimagined".</summary>
        public static string BaseName(string file)
        {
            var s = ZipExt.Replace(file, "", 1);
            s = VersionPart.Replace(s, "");
            s = NonLetter.Replace(s, "");
            return s.ToLowerInvariant();
        }

        public static int? Format(string minecraft)
        {
            switch (minecraft)
            {
                case "1.21": return 34;
                case "1.21.1": return 34;
                default: return null;
            }
        }

        /// <summary>Mesma regra do jogo: pack_format ou a faixa supported_formats. Ilegível = compatível.</summary>
        public static bool IsCompatible(string mcmeta, int format)
        {
            try
            {
                var text = mcmeta.Length > 0 && mcmeta[0] == '\uFEFF' ? mcmeta.Substring(1) : mcmeta;
                var root = Json.Parse(text);
                if (root == null) return true; // JSON.parse("null").pack: TypeError, cai no catch
                var pack = Json.Get(root, "pack");
                // pack ausente ou null vira {}; texto, número ou lista não têm essas propriedades (undefined).
                var packObj = pack as Dictionary<string, object> ?? new Dictionary<string, object>();
                object sf = Json.Get(packObj, "supported_formats");
                object pf = Json.Get(packObj, "pack_format");
                double[] range = null;
                if (sf is long || sf is double) range = new[] { JsNumber(sf), JsNumber(sf) };
                else if (sf is List<object> arr && arr.Count == 2) range = new[] { JsNumber(arr[0]), JsNumber(arr[1]) };
                else if (sf is Dictionary<string, object> o) range = new[] { Prop(o, "min_inclusive"), Prop(o, "max_inclusive") };
                else if (sf is List<object>) range = new[] { double.NaN, double.NaN }; // lista de outro tamanho é objeto no JS
                else if (pf is long || pf is double) range = new[] { JsNumber(pf), JsNumber(pf) };
                if (range == null || range.Any(n => double.IsNaN(n) || double.IsInfinity(n))) return true;
                return format >= range[0] && format <= range[1];
            }
            catch
            {
                return true;
            }
        }

        /// <summary>Number(o.key): propriedade ausente é undefined (NaN); null explícito é 0.</summary>
        private static double Prop(Dictionary<string, object> o, string key) => o.TryGetValue(key, out var v) ? JsNumber(v) : double.NaN;

        /// <summary>Number(x) do JavaScript para os valores que o JSON produz (null é 0).</summary>
        public static double JsNumber(object v)
        {
            switch (v)
            {
                case null: return 0;
                case long l: return l;
                case double d: return d;
                case bool b: return b ? 1 : 0;
                case string s: return StringToNumber(s);
                case List<object> a: return StringToNumber(JsToString(a)); // Number([5]) é Number("5")
                default: return double.NaN; // objeto: "[object Object]"
            }
        }

        private static string JsToString(object v)
        {
            switch (v)
            {
                case null: return "";
                case string s: return s;
                case bool b: return b ? "true" : "false";
                case long l: return l.ToString(System.Globalization.CultureInfo.InvariantCulture);
                case double d: return d.ToString("R", System.Globalization.CultureInfo.InvariantCulture);
                case List<object> a: return string.Join(",", a.Select(JsToString));
                default: return "[object Object]";
            }
        }

        private static double StringToNumber(string s)
        {
            var t = Keybinds.JsTrim(s);
            if (t.Length == 0) return 0;
            if (t == "Infinity" || t == "+Infinity") return double.PositiveInfinity;
            if (t == "-Infinity") return double.NegativeInfinity;
            if (t.Length > 2 && t[0] == '0' && (t[1] == 'x' || t[1] == 'X'))
                return long.TryParse(t.Substring(2), System.Globalization.NumberStyles.AllowHexSpecifier, System.Globalization.CultureInfo.InvariantCulture, out var hx) ? hx : double.NaN;
            if (!Regex.IsMatch(t, "^[+-]?([0-9]+\\.?[0-9]*|\\.[0-9]+)([eE][+-]?[0-9]+)?$")) return double.NaN;
            return double.TryParse(t, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var d) ? d : double.NaN;
        }

        /// <summary>
        /// Liga os texture packs do pack no options.txt, uma vez cada. O que o jogador já desligou não volta; o que
        /// trocou de versão (nome do arquivo) troca no lugar. Só os de outra versão (`incompatible`) entram em
        /// incompatibleResourcePacks.
        /// </summary>
        public static Result Apply(string text, IList<string> packs, IList<string> offered, IList<string> baseList, ISet<string> incompatible = null)
        {
            incompatible = incompatible ?? new HashSet<string>();
            var current = Options.ReadList(text, "resourcePacks");
            var list = current ?? new List<string>(baseList);
            var accepted = Options.ReadList(text, "incompatibleResourcePacks") ?? new List<string>();
            var offeredOrder = new List<string>();
            var offeredSet = new HashSet<string>();
            void Offer(string b) { if (offeredSet.Add(b)) offeredOrder.Add(b); }
            foreach (var o in offered) Offer(o);
            var added = new List<string>();
            var renamed = new List<KeyValuePair<string, string>>();
            foreach (var file in packs)
            {
                var id = "file/" + file;
                var b = BaseName(file);
                if (list.Contains(id))
                {
                    Offer(b);
                    continue;
                }
                int old = list.FindIndex(x => x.StartsWith("file/", StringComparison.Ordinal) && BaseName(x.Substring(5)) == b);
                if (old >= 0)
                {
                    renamed.Add(new KeyValuePair<string, string>(list[old], id));
                    list[old] = id;
                }
                else if (!offeredSet.Contains(b))
                {
                    list.Add(id);
                    added.Add(id);
                }
                else continue;
                Offer(b);
            }

            var before = Json.Stringify(accepted);
            var ours = new HashSet<string>(packs.Select(f => "file/" + f));
            var stale = new HashSet<string>(renamed.Select(r => r.Key));
            var nextAccepted = accepted.Where(id => !stale.Contains(id) && !(ours.Contains(id) && !incompatible.Contains(id.Length >= 5 ? id.Substring(5) : ""))).ToList();
            foreach (var file in packs)
            {
                var id = "file/" + file;
                if (incompatible.Contains(file) && list.Contains(id) && !nextAccepted.Contains(id)) nextAccepted.Add(id);
            }
            bool acceptedChanged = Json.Stringify(nextAccepted) != before;
            var outText = text;
            if (added.Count > 0 || renamed.Count > 0) outText = Options.Set(outText, "resourcePacks", Json.Stringify(list));
            if (acceptedChanged) outText = Options.Set(outText, "incompatibleResourcePacks", Json.Stringify(nextAccepted));
            return new Result { Text = outText, Offered = offeredOrder, Added = added, Renamed = renamed };
        }
    }
}
