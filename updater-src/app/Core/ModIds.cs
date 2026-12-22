using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Text.RegularExpressions;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>modId dos mods de um jar (só das tabelas [[mods]] do neoforge.mods.toml, não das dependências).</summary>
    public static class ModIds
    {
        private static readonly Regex ModIdLine = new Regex("^\\s*modId\\s*=\\s*[\"']([^\"']+)[\"']", RegexOptions.CultureInvariant);
        private static readonly Regex Header = new Regex("^\\s*\\[\\[?\\s*([^\\]]+?)\\s*\\]\\]?", RegexOptions.CultureInvariant);

        public static List<string> Read(string jarPath)
        {
            var ids = new List<string>();
            try
            {
                using (var zip = ZipFile.OpenRead(jarPath))
                {
                    var entry = zip.GetEntry("META-INF/neoforge.mods.toml") ?? zip.GetEntry("META-INF/mods.toml");
                    if (entry == null) return ids;
                    using (var r = new StreamReader(entry.Open()))
                    {
                        string table = null;
                        string line;
                        while ((line = r.ReadLine()) != null)
                        {
                            var h = Header.Match(line);
                            if (h.Success && line.TrimStart().StartsWith("[", StringComparison.Ordinal)) { table = h.Groups[1].Value; continue; }
                            if (table != "mods") continue;
                            var m = ModIdLine.Match(line);
                            if (m.Success && !ids.Contains(m.Groups[1].Value)) ids.Add(m.Groups[1].Value);
                        }
                    }
                }
            }
            catch (Exception e) when (e is IOException || e is InvalidDataException || e is UnauthorizedAccessException)
            {
                // jar quebrado: o NeoForge reclama dele sozinho
            }
            return ids;
        }
    }
}
