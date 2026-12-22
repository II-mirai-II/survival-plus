using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using SurvivalPlusUpdater.Core;

namespace SurvivalPlusUpdater.Launchers
{
    /// <summary>
    /// O Updater se atualiza pelo Release "updater" do GitHub (updater.json com versão, sha256 e tamanho):
    /// <list type="number">
    /// <item>baixa o .exe novo ao lado do atual (SurvivalPlusUpdater.novo.exe), conferindo o sha256;</item>
    /// <item>abre o novo com --autoteste e confere se ele responde com a versão prometida (um .exe quebrado nunca entra);</item>
    /// <item>troca: o .exe em uso é renomeado para .old.exe (o Windows deixa) e apagado na próxima vez.</item>
    /// </list>
    /// O download é do próprio programa, sem a marca "baixado da internet", então o .exe novo abre sem aviso do Windows.
    /// </summary>
    public static class SelfUpdate
    {
        public sealed class Info
        {
            public string Version;
            public string Sha256;
            public long Size;
        }

        /// <summary>Só para teste: SPU_TESTE_ATUALIZACAO=pasta com updater.json e o .exe, no lugar do Release.</summary>
        public static readonly string TestFeed = Environment.GetEnvironmentVariable("SPU_TESTE_ATUALIZACAO");

        /// <summary>Versão mais nova que esta, ou null (em dia, sem Release ou sem internet: tudo vira null).</summary>
        public static async Task<Info> Check(Downloader dl, CancellationToken ct, TimeSpan timeout)
        {
            try
            {
                var text = TestFeed != null
                    ? File.ReadAllText(Path.Combine(TestFeed, "updater.json"))
                    : await dl.GetString(GitHub.UpdaterJsonUrl, ct, timeout).ConfigureAwait(false);
                var doc = Json.Parse(text);
                var info = new Info { Version = Json.Str(doc, "version"), Sha256 = (Json.Str(doc, "sha256") ?? "").ToLowerInvariant(), Size = Json.Long(doc, "size") ?? -1 };
                if (string.IsNullOrEmpty(info.Version) || info.Sha256.Length != 64) return null;
                if (AppInfo.CompareVersions(info.Version, AppInfo.Version) <= 0) return null;
                Log.Info("Survival Plus Updater " + info.Version + " disponível (este é o " + AppInfo.Version + ").");
                return info;
            }
            catch (Exception e)
            {
                Log.Info("autoatualização: sem resposta (" + e.Message + ")");
                return null;
            }
        }

        public static string NewExe(string exe) => Path.Combine(Path.GetDirectoryName(exe), Path.GetFileNameWithoutExtension(exe) + ".novo.exe");

        /// <summary>Baixa, testa e troca. Se qualquer passo falhar, o .exe atual fica como estava.</summary>
        public static async Task Apply(Downloader dl, Info info, string exe, CancellationToken ct)
        {
            var tmp = NewExe(exe);
            try
            {
                if (TestFeed != null)
                {
                    var data = File.ReadAllBytes(Path.Combine(TestFeed, GitHub.UpdaterExeName));
                    if (FileUtil.Sha256(data) != info.Sha256) throw new InvalidDataException("o .exe do feed de teste não bate com o sha256 do updater.json");
                    File.WriteAllBytes(tmp, data);
                }
                else
                {
                    await dl.DownloadFile(new[] { GitHub.UpdaterExeUrl }, tmp, null, null, info.Size, null, ct, info.Sha256).ConfigureAwait(false);
                }
                var reported = await Task.Run(() => SelfTest(tmp), ct).ConfigureAwait(false);
                if (reported != info.Version)
                    throw new InvalidDataException("a versão nova não passou no teste (" + (reported == null ? "não abriu" : "respondeu " + reported) + "); fica a " + AppInfo.Version + ".");
                Hook.Swap(exe, tmp);
                Log.Info("Survival Plus Updater atualizado: " + AppInfo.Version + " -> " + info.Version);
            }
            finally
            {
                try { if (File.Exists(tmp)) File.Delete(tmp); } catch { }
            }
        }

        /// <summary>Abre o .exe com --autoteste (sem janela) e devolve a versão que ele diz ter, ou null.</summary>
        public static string SelfTest(string exe)
        {
            try
            {
                var psi = new ProcessStartInfo(exe, "--autoteste")
                {
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardOutput = true,
                    StandardOutputEncoding = Encoding.UTF8,
                    WorkingDirectory = Path.GetDirectoryName(exe)
                };
                using (var p = Process.Start(psi))
                {
                    var output = p.StandardOutput.ReadToEndAsync();
                    if (!p.WaitForExit(30000))
                    {
                        try { p.Kill(); } catch { }
                        Log.Info("autoteste: o .exe novo não respondeu em 30 s.");
                        return null;
                    }
                    var text = output.Result ?? "";
                    var m = Regex.Match(text, @"SurvivalPlusUpdater (\S+)");
                    if (p.ExitCode != 0 || !m.Success)
                    {
                        Log.Info("autoteste: saiu com " + p.ExitCode + ": " + text.Trim());
                        return null;
                    }
                    return m.Groups[1].Value;
                }
            }
            catch (Exception e)
            {
                Log.Info("autoteste: " + e.Message);
                return null;
            }
        }

        /// <summary>O que o --autoteste confere: o agente embutido, o JSON e as telas carregam. Devolve o código de saída.</summary>
        public static int RunSelfTest(Action loadUi)
        {
            var output = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)) { AutoFlush = true };
            try
            {
                if (Hook.AgentBytes().Length == 0) throw new InvalidDataException("agente vazio");
                if (Json.Long(Json.Parse("{\"a\":1}"), "a") != 1) throw new InvalidDataException("JSON");
                loadUi?.Invoke();
                output.WriteLine("SurvivalPlusUpdater " + AppInfo.Version);
                return 0;
            }
            catch (Exception e)
            {
                output.WriteLine("ERRO " + e.Message);
                return 1;
            }
        }

        /// <summary>
        /// Abre o .exe (já trocado) com os mesmos argumentos, mais --atualizado, repassa a saída dele e devolve o código
        /// de saída: o agente Java, que espera por este processo, recebe o resultado do novo.
        /// </summary>
        public static int RunAgain(string exe, IEnumerable<string> args)
        {
            var list = args.Where(a => a != "--atualizado").Concat(new[] { "--atualizado" }).ToList();
            Log.Info("abrindo o Survival Plus Updater novo.");
            var psi = new ProcessStartInfo(exe, CommandLine.Join(list))
            {
                UseShellExecute = false,
                RedirectStandardOutput = true,
                StandardOutputEncoding = Encoding.UTF8,
                WorkingDirectory = Directory.GetCurrentDirectory()
            };
            using (var p = Process.Start(psi))
            {
                string line;
                while ((line = p.StandardOutput.ReadLine()) != null) Console.WriteLine(line);
                p.WaitForExit();
                return p.ExitCode;
            }
        }
    }
}
