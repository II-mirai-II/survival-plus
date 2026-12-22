using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

namespace SurvivalPlusUpdater.Core
{
    /// <summary>
    /// Downloads só por https e só nos sites do pack (GitHub, Modrinth, NeoForge, Adoptium), com o hash conferido
    /// antes de o arquivo ir para o lugar. Sem o hash certo, o arquivo é descartado.
    /// </summary>
    public sealed class Downloader : IDisposable
    {
        public static readonly HashSet<string> AllowedHosts = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "github.com",
            "objects.githubusercontent.com",
            "release-assets.githubusercontent.com",
            "raw.githubusercontent.com",
            "cdn.modrinth.com",
            "api.modrinth.com",
            "maven.neoforged.net",
            "api.adoptium.net"
        };

        private readonly HttpClient http;
        private static readonly TimeSpan StallTimeout = TimeSpan.FromSeconds(60);

        public Downloader()
        {
            ServicePointManager.DefaultConnectionLimit = Math.Max(ServicePointManager.DefaultConnectionLimit, 16);
            var handler = new HttpClientHandler { AllowAutoRedirect = true, AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate };
            http = new HttpClient(handler) { Timeout = Timeout.InfiniteTimeSpan };
            http.DefaultRequestHeaders.UserAgent.ParseAdd("SurvivalPlusUpdater/" + AppInfo.Version);
        }

        public static bool IsAllowed(Uri uri) => uri != null && uri.Scheme == Uri.UriSchemeHttps && AllowedHosts.Contains(uri.Host);

        private static void Check(Uri uri)
        {
            if (!IsAllowed(uri)) throw new IOException("Endereço fora dos sites do pack: " + uri);
        }

        public async Task<byte[]> GetBytes(string url, CancellationToken ct, TimeSpan? timeout = null)
        {
            var uri = new Uri(url);
            Check(uri);
            using (var cts = CancellationTokenSource.CreateLinkedTokenSource(ct))
            {
                cts.CancelAfter(timeout ?? TimeSpan.FromMinutes(2));
                using (var res = await http.GetAsync(uri, HttpCompletionOption.ResponseContentRead, cts.Token).ConfigureAwait(false))
                {
                    Check(res.RequestMessage.RequestUri);
                    if (!res.IsSuccessStatusCode) throw new IOException("HTTP " + (int)res.StatusCode + " em " + url);
                    return await res.Content.ReadAsByteArrayAsync().ConfigureAwait(false);
                }
            }
        }

        public async Task<string> GetString(string url, CancellationToken ct, TimeSpan? timeout = null) =>
            System.Text.Encoding.UTF8.GetString(await GetBytes(url, ct, timeout).ConfigureAwait(false));

        /// <summary>
        /// Baixa para `dest` (pelo .part) e confere tamanho, sha1 e sha512 quando informados. Tenta cada link até 3
        /// vezes. `onBytes` recebe os bytes novos (pode ser negativo: o que uma tentativa falha tinha contado).
        /// </summary>
        public async Task DownloadFile(IList<string> urls, string dest, string sha1, string sha512, long size, Action<long> onBytes, CancellationToken ct, string sha256 = null)
        {
            Exception last = null;
            for (int attempt = 0; attempt < 3; attempt++)
            {
                foreach (var url in urls)
                {
                    ct.ThrowIfCancellationRequested();
                    long counted = 0;
                    var part = dest + ".part";
                    try
                    {
                        var uri = new Uri(url);
                        Check(uri);
                        Directory.CreateDirectory(Path.GetDirectoryName(dest));
                        using (var res = await http.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, ct).ConfigureAwait(false))
                        {
                            Check(res.RequestMessage.RequestUri);
                            if (!res.IsSuccessStatusCode) throw new IOException("HTTP " + (int)res.StatusCode + " em " + url);
                            using (var input = await res.Content.ReadAsStreamAsync().ConfigureAwait(false))
                            using (var output = new FileStream(part, FileMode.Create, FileAccess.Write, FileShare.None, 1 << 16))
                            {
                                var buffer = new byte[1 << 16];
                                while (true)
                                {
                                    int n;
                                    using (var stall = CancellationTokenSource.CreateLinkedTokenSource(ct))
                                    {
                                        stall.CancelAfter(StallTimeout);
                                        n = await input.ReadAsync(buffer, 0, buffer.Length, stall.Token).ConfigureAwait(false);
                                    }
                                    if (n == 0) break;
                                    await output.WriteAsync(buffer, 0, n, ct).ConfigureAwait(false);
                                    counted += n;
                                    onBytes?.Invoke(n);
                                }
                            }
                        }
                        var info = new FileInfo(part);
                        if (size >= 0 && info.Length != size) throw new IOException("Tamanho diferente do esperado em " + Path.GetFileName(dest));
                        if (!string.IsNullOrEmpty(sha1) && FileUtil.Sha1File(part) != sha1.ToLowerInvariant()) throw new IOException("sha1 diferente do esperado em " + Path.GetFileName(dest));
                        if (!string.IsNullOrEmpty(sha512) && FileUtil.Sha512File(part) != sha512.ToLowerInvariant()) throw new IOException("sha512 diferente do esperado em " + Path.GetFileName(dest));
                        if (!string.IsNullOrEmpty(sha256) && FileUtil.Sha256File(part) != sha256.ToLowerInvariant()) throw new IOException("sha256 diferente do esperado em " + Path.GetFileName(dest));
                        if (string.IsNullOrEmpty(sha1) && string.IsNullOrEmpty(sha512) && string.IsNullOrEmpty(sha256)) throw new IOException("Download sem hash para conferir: " + url);
                        if (File.Exists(dest)) File.Delete(dest);
                        File.Move(part, dest);
                        return;
                    }
                    catch (OperationCanceledException) when (ct.IsCancellationRequested)
                    {
                        TryDelete(part);
                        throw;
                    }
                    catch (Exception e)
                    {
                        last = e;
                        TryDelete(part);
                        if (counted != 0) onBytes?.Invoke(-counted);
                        Log.Info("download falhou (" + (attempt + 1) + "): " + url + ": " + e.Message);
                    }
                }
                await Task.Delay(TimeSpan.FromSeconds(attempt == 0 ? 1 : 4), ct).ConfigureAwait(false);
            }
            throw new IOException("Não deu para baixar " + Path.GetFileName(dest) + ": " + last?.Message, last);
        }

        private static void TryDelete(string path)
        {
            try { if (File.Exists(path)) File.Delete(path); } catch { }
        }

        public void Dispose() => http.Dispose();
    }

    /// <summary>O Release do Survival Plus no GitHub.</summary>
    public static class GitHub
    {
        public const string Repo = "II-mirai-II/survival-plus";
        public const string MrpackName = "Survival-Plus.mrpack";
        public const string UpdaterTag = "updater";
        public const string UpdaterExeName = "Survival-Plus-Updater.exe";

        public static string MrpackUrl(string tag) => "https://github.com/" + Repo + "/releases/download/" + Uri.EscapeDataString(tag) + "/" + MrpackName;
        public static string UpdaterJsonUrl => "https://github.com/" + Repo + "/releases/download/" + UpdaterTag + "/updater.json";
        public static string UpdaterExeUrl => "https://github.com/" + Repo + "/releases/download/" + UpdaterTag + "/" + UpdaterExeName;
        public static string LatestPage => "https://github.com/" + Repo + "/releases/latest";

        /// <summary>
        /// Tag do Release mais recente, pelo redirecionamento de /releases/latest (não conta no limite da API do GitHub).
        /// </summary>
        public static async Task<string> LatestTag(CancellationToken ct, TimeSpan timeout)
        {
            var handler = new HttpClientHandler { AllowAutoRedirect = false };
            using (var http = new HttpClient(handler) { Timeout = Timeout.InfiniteTimeSpan })
            using (var cts = CancellationTokenSource.CreateLinkedTokenSource(ct))
            {
                cts.CancelAfter(timeout);
                http.DefaultRequestHeaders.UserAgent.ParseAdd("SurvivalPlusUpdater/" + AppInfo.Version);
                using (var res = await http.GetAsync(LatestPage, HttpCompletionOption.ResponseHeadersRead, cts.Token).ConfigureAwait(false))
                {
                    var location = res.Headers.Location?.ToString() ?? "";
                    const string marker = "/releases/tag/";
                    int i = location.IndexOf(marker, StringComparison.Ordinal);
                    if (i < 0) throw new IOException("O GitHub não informou a versão mais nova (HTTP " + (int)res.StatusCode + ").");
                    return Uri.UnescapeDataString(location.Substring(i + marker.Length).Split('?', '#')[0]);
                }
            }
        }

        public static string VersionOfTag(string tag) => tag != null && tag.StartsWith("v", StringComparison.OrdinalIgnoreCase) ? tag.Substring(1) : tag;
    }

    /// <summary>De onde vem o pack: o Release mais recente ou um .mrpack local (--mrpack=, para teste).</summary>
    public static class PackSource
    {
        public static string LocalMrpack;

        public static async Task<string> LatestVersion(CancellationToken ct, TimeSpan timeout)
        {
            if (LocalMrpack != null) return PackRelease.PeekVersion(File.ReadAllBytes(LocalMrpack));
            return GitHub.VersionOfTag(await GitHub.LatestTag(ct, timeout).ConfigureAwait(false));
        }

        public static async Task<PackRelease> Load(Downloader dl, CancellationToken ct)
        {
            if (LocalMrpack != null) return PackRelease.FromMrpack(File.ReadAllBytes(LocalMrpack));
            var tag = await GitHub.LatestTag(ct, TimeSpan.FromSeconds(15)).ConfigureAwait(false);
            var data = await dl.GetBytes(GitHub.MrpackUrl(tag), ct, TimeSpan.FromMinutes(3)).ConfigureAwait(false);
            var pack = PackRelease.FromMrpack(data);
            if (pack.Version != GitHub.VersionOfTag(tag)) Log.Info("aviso: a tag " + tag + " traz o pack " + pack.Version);
            return pack;
        }
    }
}
