using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>Monta a linha de comando do Windows a partir de argumentos soltos (para reabrir o Updater igual).</summary>
    public static class CommandLine
    {
        public static string Join(IEnumerable<string> args) => string.Join(" ", args.Select(Quote));

        /// <summary>
        /// Regra do CommandLineToArgvW: aspas só quando precisa; barras antes de aspas são dobradas, e as do fim também,
        /// para não escaparem a aspa de fechamento ("C:\pasta\" quebraria).
        /// </summary>
        public static string Quote(string arg)
        {
            if (arg == null) return "\"\"";
            if (arg.Length > 0 && arg.IndexOfAny(new[] { ' ', '\t', '\n', '\v', '"' }) < 0) return arg;
            var sb = new StringBuilder("\"");
            int slashes = 0;
            foreach (char c in arg)
            {
                if (c == '\\')
                {
                    slashes++;
                    continue;
                }
                if (c == '"')
                {
                    sb.Append('\\', slashes * 2 + 1);
                    sb.Append('"');
                }
                else
                {
                    sb.Append('\\', slashes);
                    sb.Append(c);
                }
                slashes = 0;
            }
            sb.Append('\\', slashes * 2);
            sb.Append('"');
            return sb.ToString();
        }
    }
}
