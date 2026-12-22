using System;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using SurvivalPlusUpdater.Core;
using SurvivalPlusUpdater.Launchers;
using SurvivalPlusUpdater.Ui;

namespace SurvivalPlusUpdater
{
    /// <summary>
    /// Modos:
    /// <list type="bullet">
    /// <item>sem argumentos: a janela principal (instâncias encontradas e "Instalar em…");</item>
    /// <item>--instancia &lt;pasta&gt;: a janela principal só com essa instância (atalho do CurseForge, ajuste do NeoForge);</item>
    /// <item>--sincronizar &lt;pasta&gt; --agente [--jvm=arquivo]: chamado pelo agente Java ao clicar em Jogar
    /// (--atualizado: já é o Updater novo, reaberto depois de se atualizar);</item>
    /// <item>--autoteste: confere se este .exe abre e escreve a versão (a autoatualização testa o .exe novo assim);</item>
    /// <item>--testar-sincronizacao &lt;pasta&gt;: sincroniza sem janela e escreve o resumo (testes).</item>
    /// </list>
    /// Para teste: --mrpack=&lt;arquivo&gt; (pack local), --fonte-local=&lt;pasta&gt; (copia os arquivos de uma instância pronta em
    /// vez de baixar), --sem-autoatualizacao e a variável SPU_TESTE_ATUALIZACAO (feed local da autoatualização).
    /// </summary>
    public partial class App : Application
    {
        public static readonly Downloader Dl = new Downloader();
        public static string LocalSource;
        public static bool NoSelfUpdate;
        /// <summary>Os argumentos desta execução, para o Updater se reabrir igual depois de se atualizar.</summary>
        public static string[] StartArgs = new string[0];
        /// <summary>Só para teste: --captura=arquivo.png desenha a janela fora da tela e grava a imagem.</summary>
        public static string Capture;
        private static Task<PackRelease> packTask;

        /// <summary>O pack mais novo, baixado uma vez por sessão (de novo se a anterior falhou).</summary>
        public static Task<PackRelease> Pack()
        {
            if (packTask == null || packTask.IsFaulted || packTask.IsCanceled) packTask = PackSource.Load(Dl, CancellationToken.None);
            return packTask;
        }

        public static void ForgetPack() => packTask = null;

        private static string Arg(string[] args, string name)
        {
            int i = Array.IndexOf(args, name);
            return i >= 0 && i + 1 < args.Length ? args[i + 1] : null;
        }

        private static string Opt(string[] args, string prefix) =>
            args.FirstOrDefault(a => a.StartsWith(prefix, StringComparison.Ordinal))?.Substring(prefix.Length);

        protected override async void OnStartup(StartupEventArgs e)
        {
            base.OnStartup(e);
            var args = e.Args;
            StartArgs = args;
            if (args.Contains("--autoteste"))
            {
                Shutdown(SelfUpdate.RunSelfTest(() => new MainWindow(null).Close()));
                return;
            }
            DispatcherUnhandledException += (s, ex) =>
            {
                Log.Info("erro inesperado: " + ex.Exception);
                ex.Handled = true;
                if (args.Contains("--agente")) Shutdown(0); // nunca segurar o jogo por causa do Updater
            };

            var mrpack = Opt(args, "--mrpack=") ?? Environment.GetEnvironmentVariable("SPU_TESTE_MRPACK");
            if (mrpack != null) PackSource.LocalMrpack = Path.GetFullPath(mrpack);
            var local = Opt(args, "--fonte-local=");
            if (local != null) LocalSource = Path.GetFullPath(local);
            // Com um pack local (teste), só se atualiza com o feed local de teste, nunca pelo GitHub.
            NoSelfUpdate = args.Contains("--sem-autoatualizacao") || (mrpack != null && SelfUpdate.TestFeed == null);
            Capture = Opt(args, "--captura=");
            if (Capture != null) StartCapture(int.TryParse(Opt(args, "--captura-ms="), out var ms) ? ms : 4000);
            var photos = Opt(args, "--fotos=");
            if (photos != null)
            {
                Capture = Capture ?? "";
                StartPhotos(photos);
            }

            try
            {
                var sync = Arg(args, "--sincronizar");
                if (sync != null)
                {
                    int code = await HookWindow.Run(sync, Opt(args, "--jvm="), Opt(args, "--neoforge="), args.Contains("--agente"), args.Contains("--atualizado"));
                    Shutdown(code);
                    return;
                }
                var test = Arg(args, "--testar-sincronizacao");
                if (test != null)
                {
                    Shutdown(await TestSync(test));
                    return;
                }
            }
            catch (Exception ex)
            {
                Log.Info("falha: " + ex);
                Shutdown(0);
                return;
            }

            Log.Init(Path.Combine(AppInfo.TempDir, "updater.log"));
            Hook.CleanupOld(AppInfo.ExePath);
            var window = new MainWindow(Arg(args, "--instancia"));
            window.Closed += (s, ev) => Shutdown(0);
            window.Show();
        }

        /// <summary>Janela fora da tela (modo captura).</summary>
        public static void OffScreen(Window w)
        {
            if (Capture == null) return;
            w.WindowStartupLocation = WindowStartupLocation.Manual;
            w.Left = -32000;
            w.Top = -32000;
            w.ShowActivated = false;
            w.ShowInTaskbar = false;
        }

        private void StartCapture(int delayMs)
        {
            var timer = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromMilliseconds(delayMs) };
            timer.Tick += (s, e) =>
            {
                timer.Stop();
                Snapshot(Capture);
                Environment.Exit(0);
            };
            timer.Start();
        }

        /// <summary>
        /// Só para teste (--fotos=pasta): a janela fica fora da tela e, quando aparece o arquivo "pedido" na pasta, a
        /// janela de cima é gravada no PNG com o nome escrito nele. Os testes clicam pela automação de interface.
        /// </summary>
        private void StartPhotos(string dir)
        {
            Directory.CreateDirectory(dir);
            var request = Path.Combine(dir, "pedido");
            var timer = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromMilliseconds(250) };
            timer.Tick += (s, e) =>
            {
                if (!File.Exists(request)) return;
                string name;
                try { name = File.ReadAllText(request).Trim(); File.Delete(request); }
                catch { return; }
                Snapshot(Path.Combine(dir, name + ".png"));
            };
            timer.Start();
        }

        private void Snapshot(string file)
        {
            try
            {
                var w = Windows.OfType<Window>().LastOrDefault(x => x.IsVisible);
                if (!(w?.Content is FrameworkElement root)) return;
                const double scale = 1.25;
                var rtb = new System.Windows.Media.Imaging.RenderTargetBitmap((int)(root.ActualWidth * scale), (int)(root.ActualHeight * scale), 96 * scale, 96 * scale, System.Windows.Media.PixelFormats.Pbgra32);
                var dv = new System.Windows.Media.DrawingVisual();
                using (var dc = dv.RenderOpen())
                {
                    var box = new Rect(0, 0, root.ActualWidth, root.ActualHeight);
                    dc.DrawRectangle(w.Background, null, box);
                    dc.DrawRectangle(new System.Windows.Media.VisualBrush(root), null, box);
                }
                rtb.Render(dv);
                var enc = new System.Windows.Media.Imaging.PngBitmapEncoder();
                enc.Frames.Add(System.Windows.Media.Imaging.BitmapFrame.Create(rtb));
                var tmp = file + ".tmp";
                using (var f = File.Create(tmp)) enc.Save(f);
                if (File.Exists(file)) File.Delete(file);
                File.Move(tmp, file);
            }
            catch (Exception ex)
            {
                File.WriteAllText(file + ".erro.txt", ex.ToString());
            }
        }

        /// <summary>Sincroniza sem janela (para os testes de ponta a ponta) e escreve o resumo na saída.</summary>
        private static async Task<int> TestSync(string dir)
        {
            Log.Echo = true;
            try
            {
                var pack = await PackSource.Load(Dl, CancellationToken.None);
                var result = await Syncer.Run(new SyncOptions
                {
                    GameDir = dir,
                    Pack = pack,
                    Downloader = Dl,
                    Launcher = "teste",
                    LocalSource = LocalSource
                });
                Launchers.Hook.InstallFiles(dir); // como o Updater deixa a instância: com a cópia dele e o agente
                Console.WriteLine(result.Summary());
                foreach (var d in result.Duplicates) Console.WriteLine("repetido: " + d.PlayerJar + " = " + d.PackJar + " (" + d.ModId + ")");
                return 0;
            }
            catch (Exception e)
            {
                Console.WriteLine("ERRO: " + e);
                return 1;
            }
        }
    }
}
