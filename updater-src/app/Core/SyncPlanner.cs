using System;
using System.Collections.Generic;
using System.Linq;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>Estado de um arquivo local (sha1 só quando o tamanho confere com o esperado).</summary>
    public sealed class LocalFile
    {
        public bool Exists;
        public long? Size;
        public string Sha1;

        public static readonly LocalFile Missing = new LocalFile { Exists = false };
    }

    public sealed class SyncPlan
    {
        public List<PackFile> Download = new List<PackFile>();
        /// <summary>Arquivos instalados antes que saíram do pack e estão intactos.</summary>
        public List<string> Remove = new List<string>();
        /// <summary>Já atualizados ou protegidos ("primeira", ou editados pelo jogador).</summary>
        public List<string> Kept = new List<string>();
    }

    /// <summary>
    /// Port fiel de planSync e da conta de "gerenciados" do Mirai Launcher
    /// (src/main/modpack-core.ts e src/main/modpack-sync.ts). Testes de paridade em testes/.
    /// </summary>
    public static class SyncPlanner
    {
        private static LocalFile Get(IDictionary<string, LocalFile> local, string path) => local.TryGetValue(path, out var l) ? l : null;

        public static SyncPlan Plan(IList<PackFile> files, IDictionary<string, string> previous, IDictionary<string, LocalFile> local)
        {
            var plan = new SyncPlan();
            // O Windows não diferencia maiúsculas: "A.jar" -> "a.jar" é o mesmo arquivo no disco.
            var inManifest = new HashSet<string>(files.Select(f => f.Path.ToLowerInvariant()));

            foreach (var file in files)
            {
                var current = Get(local, file.Path);
                if (current == null || !current.Exists) plan.Download.Add(file);
                else if (file.FirstOnly) plan.Kept.Add(file.Path);
                else if (current.Sha1 == file.Sha1) plan.Kept.Add(file.Path);
                else plan.Download.Add(file);
            }

            foreach (var kv in previous ?? new Dictionary<string, string>())
            {
                if (inManifest.Contains(kv.Key.ToLowerInvariant())) continue;
                var current = Get(local, kv.Key);
                if (current != null && current.Exists && current.Sha1 == kv.Value) plan.Remove.Add(kv.Key);
                else if (current != null && current.Exists) plan.Kept.Add(kv.Key);
            }
            return plan;
        }

        /// <summary>Quem passa a ser "nosso" depois da sincronização (o que baixamos e o que já estava igual).</summary>
        public static Dictionary<string, string> Managed(IList<PackFile> files, IDictionary<string, string> previous, IDictionary<string, LocalFile> local, ISet<string> downloaded)
        {
            var managed = new Dictionary<string, string>();
            foreach (var file in files)
            {
                var cur = Get(local, file.Path);
                string prevSha = previous != null && previous.TryGetValue(file.Path, out var p) ? p : null;
                if (downloaded.Contains(file.Path)) managed[file.Path] = file.Sha1;
                else if (prevSha != null && cur?.Sha1 == prevSha) managed[file.Path] = prevSha;
                else if (!file.FirstOnly && cur?.Sha1 == file.Sha1) managed[file.Path] = file.Sha1;
            }
            return managed;
        }
    }
}
