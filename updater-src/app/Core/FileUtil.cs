using System;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>Hashes, caminhos seguros e gravação atômica.</summary>
    public static class FileUtil
    {
        public static string Hex(byte[] hash)
        {
            var sb = new StringBuilder(hash.Length * 2);
            foreach (var b in hash) sb.Append(b.ToString("x2"));
            return sb.ToString();
        }

        public static string Sha1(byte[] data) { using (var h = SHA1.Create()) return Hex(h.ComputeHash(data)); }
        public static string Sha256(byte[] data) { using (var h = SHA256.Create()) return Hex(h.ComputeHash(data)); }
        public static string Sha512(byte[] data) { using (var h = SHA512.Create()) return Hex(h.ComputeHash(data)); }

        public static string HashFile(string path, HashAlgorithm algo)
        {
            using (algo)
            using (var s = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete, 1 << 16))
                return Hex(algo.ComputeHash(s));
        }

        public static string Sha1File(string path) => HashFile(path, SHA1.Create());
        public static string Sha256File(string path) => HashFile(path, SHA256.Create());
        public static string Sha512File(string path) => HashFile(path, SHA512.Create());

        private static readonly Regex Drive = new Regex("^[A-Za-z]:", RegexOptions.CultureInvariant);
        private static readonly char[] Forbidden = { '<', '>', ':', '"', '|', '?', '*', '\0', '\\' };

        /// <summary>
        /// Caminho relativo seguro (mesma regra do isSafeRelativePath do launcher): sem absoluto, sem "..", sem
        /// unidade (C:), sem barra invertida e sem os caracteres que o Windows não aceita em nomes.
        /// </summary>
        public static bool IsSafeRelativePath(string path)
        {
            if (string.IsNullOrEmpty(path) || path.IndexOfAny(Forbidden) >= 0) return false;
            if (path.StartsWith("/", StringComparison.Ordinal) || Drive.IsMatch(path)) return false;
            var segments = path.Split('/');
            if (segments.Any(s => s.Length == 0 || s == "." || s == ".." || s.EndsWith(".", StringComparison.Ordinal) || s.EndsWith(" ", StringComparison.Ordinal))) return false;
            return true;
        }

        /// <summary>Resolve `rel` (com /) dentro de `baseDir`, garantindo que o resultado não escape dele.</summary>
        public static string ResolveInside(string baseDir, string rel)
        {
            if (!IsSafeRelativePath(rel)) throw new InvalidDataException("Caminho inseguro no pack: " + rel);
            var root = Path.GetFullPath(baseDir).TrimEnd('\\');
            var full = Path.GetFullPath(Path.Combine(root, rel.Replace('/', '\\')));
            if (!full.StartsWith(root + "\\", StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("Caminho fora da pasta: " + rel);
            return full;
        }

        /// <summary>Caminho relativo com / a partir de `baseDir`.</summary>
        public static string Relative(string baseDir, string full)
        {
            var root = Path.GetFullPath(baseDir).TrimEnd('\\') + "\\";
            var f = Path.GetFullPath(full);
            if (!f.StartsWith(root, StringComparison.OrdinalIgnoreCase)) return null;
            return f.Substring(root.Length).Replace('\\', '/');
        }

        /// <summary>Grava pelo arquivo temporário e troca no fim: quem lê nunca vê o arquivo pela metade.</summary>
        public static void WriteAtomic(string path, byte[] data)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path));
            var tmp = path + ".tmp-" + Guid.NewGuid().ToString("N").Substring(0, 8);
            File.WriteAllBytes(tmp, data);
            if (File.Exists(path)) File.Replace(tmp, path, null, true);
            else File.Move(tmp, path);
        }

        public static void WriteAtomic(string path, string text) => WriteAtomic(path, new UTF8Encoding(false).GetBytes(text));

        public static string ReadText(string path)
        {
            try { return File.Exists(path) ? File.ReadAllText(path, new UTF8Encoding(false)) : null; }
            catch (IOException) { return null; }
            catch (UnauthorizedAccessException) { return null; }
        }

        /// <summary>Apaga subpastas vazias a partir de `fromDir`, sem chegar às de primeiro nível (mods/, config/).</summary>
        public static void PruneEmptyDirs(string root, string fromDir)
        {
            var r = Path.GetFullPath(root).TrimEnd('\\');
            var dir = Path.GetFullPath(fromDir).TrimEnd('\\');
            while (dir.StartsWith(r + "\\", StringComparison.OrdinalIgnoreCase) &&
                   !string.Equals(Path.GetDirectoryName(dir), r, StringComparison.OrdinalIgnoreCase))
            {
                try
                {
                    if (!Directory.Exists(dir) || Directory.EnumerateFileSystemEntries(dir).Any()) return;
                    Directory.Delete(dir);
                }
                catch { return; }
                dir = Path.GetDirectoryName(dir);
            }
        }

        public static string FormatMb(long bytes) => (bytes / 1048576.0).ToString(bytes < 10 * 1048576 ? "0.0" : "0");
    }
}
