using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>
    /// Mapa de teclas do pack (client.keybinds) sobre o options.txt do jogador. Port fiel de
    /// Mirai Launcher/src/shared/keybinds.ts (testes de paridade em testes/).
    ///
    /// Regra (P = tecla atual do jogador, B = o que o pack aplicou da última vez ou, na primeira vez, o padrão antigo
    /// do pack, N = mapa novo):
    ///  - P igual a B: o jogador não mexeu, recebe N;
    ///  - P diferente de B e o pack mudou a ação (N diferente de B): o mapa novo tem prioridade, recebe N;
    ///  - P diferente de B e o pack não mudou a ação: fica P, a menos que P bata com a tecla de outra ação no mesmo
    ///    contexto. Aí recebe N; se N já for outra tecla do jogador, fica sem tecla.
    /// </summary>
    public static class Keybinds
    {
        public const string Unbound = "key.keyboard.unknown";

        public sealed class Rules
        {
            public List<string> GuiOnly = new List<string>();
            public List<string> VehicleOnly = new List<string>();
            public List<string> Shared = new List<string>();
        }

        public sealed class Plan
        {
            /// <summary>Ação -> tecla a gravar (só o que muda), na ordem do mapa.</summary>
            public Dictionary<string, string> Set = new Dictionary<string, string>();
            public List<string> Kept = new List<string>();
            public List<string> Overridden = new List<string>();
            public List<string> Conflicts = new List<string>();
            public List<string> UnboundActions = new List<string>();
        }

        public static string Context(string action, Rules rules)
        {
            if (rules.Shared.Any(p => action.StartsWith(p, StringComparison.Ordinal))) return "shared";
            if (rules.GuiOnly.Any(p => action.StartsWith(p, StringComparison.Ordinal))) return "gui";
            if (rules.VehicleOnly.Any(p => action.StartsWith(p, StringComparison.Ordinal))) return "vehicle";
            return "world";
        }

        private static readonly Regex NoneSuffix = new Regex(":NONE\\z", RegexOptions.CultureInvariant);

        /// <summary>"key.keyboard.b:NONE" e "key.keyboard.b" são a mesma tecla.</summary>
        public static string Normalize(string value) => NoneSuffix.Replace(JsTrim(value), "");

        /// <summary>String.prototype.trim do JavaScript (espaços e quebras de linha, inclusive Unicode).</summary>
        public static string JsTrim(string s) => s.Trim(' ', '\t', '\n', '\v', '\f', '\r', '\u00A0', '\u1680', '\u2000', '\u2001', '\u2002', '\u2003', '\u2004',
            '\u2005', '\u2006', '\u2007', '\u2008', '\u2009', '\u200A', '\u2028', '\u2029', '\u202F', '\u205F', '\u3000', '\uFEFF');

        /// <summary>Linhas key_ do options.txt: ação -> tecla.</summary>
        public static Dictionary<string, string> Read(string options)
        {
            var map = new Dictionary<string, string>();
            foreach (var line in Options.Lines(options))
            {
                if (!line.StartsWith("key_", StringComparison.Ordinal)) continue;
                int i = line.IndexOf(':');
                if (i <= 4) continue;
                map[line.Substring(4, i - 4)] = Normalize(line.Substring(i + 1));
            }
            return map;
        }

        public static Plan PlanKeys(Dictionary<string, string> current, Dictionary<string, string> target, Dictionary<string, string> previous, Rules rules)
        {
            var final = new Dictionary<string, string>();
            var custom = new HashSet<string>();
            var overridden = new List<string>();
            foreach (var kv in target)
            {
                var action = kv.Key;
                var n = Normalize(kv.Value);
                string p = current.TryGetValue(action, out var cp) ? Normalize(cp) : null;
                string b = previous.TryGetValue(action, out var bp) ? Normalize(bp) : null;
                if (p == null || b == null || p == b || p == n)
                {
                    final[action] = n;
                }
                else if (n != b)
                {
                    final[action] = n;
                    overridden.Add(action);
                }
                else
                {
                    final[action] = p;
                    custom.Add(action);
                }
            }

            var conflicts = new List<string>();
            var unbound = new List<string>();
            string SlotOf(string action, string key)
            {
                var ctx = Context(action, rules);
                return key == Unbound || ctx == "shared" ? null : ctx + "|" + key;
            }

            for (bool changed = true; changed;)
            {
                changed = false;
                var owners = new Dictionary<string, List<string>>();
                foreach (var kv in final)
                {
                    var slot = SlotOf(kv.Key, kv.Value);
                    if (slot == null) continue;
                    if (!owners.TryGetValue(slot, out var list)) owners[slot] = list = new List<string>();
                    list.Add(kv.Key);
                }
                foreach (var actions in owners.Values)
                {
                    if (actions.Count < 2) continue;
                    foreach (var action in actions)
                    {
                        if (!custom.Contains(action)) continue;
                        custom.Remove(action);
                        var n = Normalize(target[action]);
                        var slot = SlotOf(action, n);
                        bool taken = slot != null && owners.TryGetValue(slot, out var others) && others.Any(o => o != action && custom.Contains(o));
                        final[action] = taken ? Unbound : n;
                        (taken ? unbound : conflicts).Add(action);
                        changed = true;
                    }
                }
            }

            var plan = new Plan();
            foreach (var kv in final)
            {
                if (!current.TryGetValue(kv.Key, out var cur) || Normalize(cur) != kv.Value) plan.Set[kv.Key] = kv.Value;
            }
            plan.Kept = custom.OrderBy(x => x, StringComparer.Ordinal).ToList();
            plan.Overridden = overridden.OrderBy(x => x, StringComparer.Ordinal).ToList();
            plan.Conflicts = conflicts.OrderBy(x => x, StringComparer.Ordinal).ToList();
            plan.UnboundActions = unbound.OrderBy(x => x, StringComparer.Ordinal).ToList();
            return plan;
        }

        /// <summary>
        /// Sem registro (instância importada só pelo .mrpack): a revisão cujo mapa mais bate com o options.txt é a
        /// que foi instalada. Empate fica com a mais nova. null = sem histórico.
        /// </summary>
        public static int? GuessRevision(Dictionary<string, string> current, IDictionary<int, Dictionary<string, string>> history)
        {
            int? best = null;
            int bestScore = -1;
            foreach (var kv in history.OrderBy(x => x.Key))
            {
                int score = kv.Value.Count(a => current.TryGetValue(a.Key, out var p) && p == Normalize(a.Value));
                if (score >= bestScore) { bestScore = score; best = kv.Key; }
            }
            return best;
        }
    }
}
