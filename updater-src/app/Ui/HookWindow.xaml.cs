using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Input;
using SurvivalPlusUpdater.Core;
using SurvivalPlusUpdater.Launchers;

namespace SurvivalPlusUpdater.Ui
{
    /// <summary>
    /// Ao clicar em Jogar (chamado pelo agente Java). Em dia ou sem internet: sai em silêncio e o jogo abre. Com versão
    /// nova: esta janelinha atualiza, com Cancelar (o jogo abre na versão atual). Código de saída 3 = o jogo precisa
    /// fechar (NeoForge de outra versão).
    /// </summary>
    public partial class HookWindow : Window
    {
        public const int Reopen = 3;

        private readonly string gameDir;
        private readonly InstanceState state;
        private readonly string latest;
        private readonly string runningNeoForge;
        private readonly bool alreadyUpdated;
        private readonly CancellationTokenSource cts = new CancellationTokenSource();
        private readonly TaskCompletionSource<int> done = new TaskCompletionSource<int>();
        private bool finished;

        /// <param name="jvmFile">As propriedades do Java gravadas pelo agente (jvm.txt).</param>
        /// <param name="neoforgeArg">--neoforge=X, se dado (teste); senão vem do jvm.txt.</param>
        /// <param name="alreadyUpdated">Este já é o Updater novo, reaberto pelo antigo: não confere de novo.</param>
        public static async Task<int> Run(string gameDir, string jvmFile, string neoforgeArg, bool agent, bool alreadyUpdated)
        {
            gameDir = Path.GetFullPath(gameDir);
            Log.Init(Path.Combine(InstanceState.DirOf(gameDir), "updater.log"));
            Log.Echo = agent;
            Hook.CleanupOld(AppInfo.ExePath);
            var state = InstanceState.Load(gameDir);
            if (state == null)
            {
                Log.Info("instância sem registro do Updater; o jogo abre sem conferir.");
                return 0;
            }
            var jvm = JvmInfo.Load(jvmFile);
            var runningNeoForge = neoforgeArg ?? jvm?.NeoForgeVersion();
            Log.Info("Updater " + AppInfo.Version + (alreadyUpdated ? " (recém-atualizado)" : "") + "; o jogo abre o NeoForge " + (runningNeoForge ?? "(não identificado)") + ".");
            Hook.MarkRun(gameDir);
            try { Hook.InstallFiles(gameDir); } catch (Exception e) { Log.Info("cópia do Updater: " + e.Message); }

            string latest;
            try
            {
                latest = await PackSource.LatestVersion(CancellationToken.None, TimeSpan.FromSeconds(5));
            }
            catch (Exception e)
            {
                Log.Info("sem resposta do GitHub (" + e.Message + "); o jogo abre no Survival Plus " + state.Version + ".");
                return 0;
            }
            bool loaderWrong = runningNeoForge != null && state.NeoForge != null && runningNeoForge != state.NeoForge;
            if (latest == state.Version && !loaderWrong)
            {
                Log.Info("Survival Plus " + state.Version + " em dia.");
                if (!alreadyUpdated) await DailySelfUpdate(gameDir);
                return 0;
            }
            Log.Info(latest == state.Version
                ? "o jogo abre o NeoForge " + runningNeoForge + ", e o pack usa o " + state.NeoForge + "."
                : "versão nova: " + state.Version + " -> " + latest);
            var w = new HookWindow(gameDir, state, latest, runningNeoForge, alreadyUpdated);
            w.Show();
            w.Activate();
            return await w.done.Task;
        }

        /// <summary>No máximo uma vez por dia, com o pack em dia: procura versão nova do próprio Updater.</summary>
        private static async Task DailySelfUpdate(string gameDir)
        {
            if (App.NoSelfUpdate) return;
            try
            {
                var state = InstanceState.Load(gameDir);
                if (state == null) return;
                if (DateTime.TryParse(state.LastSelfCheck, null, System.Globalization.DateTimeStyles.RoundtripKind, out var last)
                    && DateTime.UtcNow - last.ToUniversalTime() < TimeSpan.FromHours(20)) return;
                state.LastSelfCheck = InstanceState.Now();
                state.Save(gameDir);
                using (var cts = new CancellationTokenSource(TimeSpan.FromSeconds(25)))
                {
                    var info = await SelfUpdate.Check(App.Dl, cts.Token, TimeSpan.FromSeconds(4));
                    if (info != null) await SelfUpdate.Apply(App.Dl, info, AppInfo.ExePath, cts.Token);
                }
            }
            catch (Exception e)
            {
                Log.Info("autoatualização: " + e.Message);
            }
        }

        private HookWindow(string gameDir, InstanceState state, string latest, string runningNeoForge, bool alreadyUpdated)
        {
            this.gameDir = gameDir;
            this.state = state;
            this.latest = latest;
            this.runningNeoForge = runningNeoForge;
            this.alreadyUpdated = alreadyUpdated;
            InitializeComponent();
            App.OffScreen(this);
            Logo.Source = Branding.Icon;
            Icon = Branding.Icon;
            MouseLeftButtonDown += (s, e) => { if (e.ButtonState == MouseButtonState.Pressed) try { DragMove(); } catch { } };
            Closed += (s, e) => Finish(0);
            SourceInitialized += (s, e) => Native.RoundCorners(this);
            Loaded += async (s, e) => await Start();
        }

        private void Finish(int code)
        {
            if (finished) return;
            finished = true;
            Log.Info(code == Reopen ? "o jogo vai fechar para abrir de novo." : "o jogo abre agora.");
            done.TrySetResult(code);
            try { Close(); } catch { }
        }

        private void SetButtons(params System.Windows.Controls.Button[] buttons)
        {
            Buttons.Children.Clear();
            foreach (var b in buttons) Buttons.Children.Add(b);
        }

        private async Task Start()
        {
            if (latest == state.Version)
            {
                ShowLoaderProblem(state.NeoForge);
                return;
            }
            Versions.Text = (state.Version ?? "?") + "  →  " + latest;
            SetButtons(Build.Btn("Cancelar", "GhostButton", () =>
            {
                Status.Text = "Cancelando… o jogo abre na versão atual.";
                cts.Cancel();
            }));
            try
            {
                if (!alreadyUpdated && !App.NoSelfUpdate && await UpdateSelfFirst()) return;
                Status.Text = "Baixando a lista do pack…";
                var pack = await PackSource.Load(App.Dl, cts.Token);
                var progress = new Progress<SyncProgress>(p =>
                {
                    Bar.Value = p.Fraction;
                    Status.Text = p.Total > 0 && p.Done < p.Total && p.Text.StartsWith("Baixando", StringComparison.Ordinal)
                        ? p.Text + "  " + FileUtil.FormatMb(p.Done) + " de " + FileUtil.FormatMb(p.Total) + " MB"
                        : p.Text;
                });
                var result = await Syncer.Run(new SyncOptions
                {
                    GameDir = gameDir,
                    Pack = pack,
                    Downloader = App.Dl,
                    Launcher = state.Launcher,
                    LocalSource = App.LocalSource,
                    Progress = progress,
                    Cancel = cts.Token
                });
                Bar.Value = 1;
                foreach (var d in result.Duplicates)
                {
                    int choice = await Ask(
                        "Você pôs o mod **" + d.PlayerJar + "**, e o pack já traz o mesmo mod (" + d.PackJar + "). Com os dois, o jogo não abre.",
                        "Desativar o meu", "Manter os dois");
                    if (choice == 0)
                    {
                        Syncer.MovePlayerJar(gameDir, d.PlayerJar);
                        Log.Info("mod repetido desativado: " + d.PlayerJar);
                    }
                }
                var neo = runningNeoForge ?? state.NeoForge;
                if (neo != null && pack.NeoForge != neo)
                {
                    ShowLoaderProblem(pack.NeoForge);
                    return;
                }
                Heading.Text = "Survival Plus atualizado";
                Versions.Text = result.Summary();
                Versions.TextWrapping = TextWrapping.Wrap;
                Status.Text = "Pronto! Abrindo o jogo…";
                Extra.Children.Clear();
                SetButtons();
                await Task.Delay(1800);
                Finish(0);
            }
            catch (OperationCanceledException)
            {
                Log.Info("atualização cancelada pelo jogador.");
                Finish(0);
            }
            catch (FileLockedException e)
            {
                ShowError("Um arquivo do pack está em uso (" + e.Path + "). Nada foi trocado.");
            }
            catch (UpdaterTooOldException e)
            {
                Log.Info(e.Message + " Sem Updater novo disponível agora.");
                ShowError(e.Message + " Não deu para atualizar o Survival Plus Updater agora: confira a internet e abra o jogo de novo mais tarde.");
            }
            catch (Exception e)
            {
                Log.Info("falha ao atualizar: " + e);
                ShowError(e.Message);
            }
        }

        /// <summary>
        /// Antes de aplicar um pack novo, o próprio Updater: o pack pode depender de um ajuste nele. Com versão nova, ele
        /// se troca e abre o novo com os mesmos argumentos, que segue daqui com a janela dele. true = o novo já terminou,
        /// e o código de saída dele já foi entregue ao jogo.
        /// </summary>
        private async Task<bool> UpdateSelfFirst()
        {
            Status.Text = "Conferindo o Survival Plus Updater…";
            var info = await SelfUpdate.Check(App.Dl, cts.Token, TimeSpan.FromSeconds(5));
            if (info == null) return false;
            Status.Text = "Atualizando o Survival Plus Updater para " + info.Version + "…";
            try
            {
                await SelfUpdate.Apply(App.Dl, info, AppInfo.ExePath, cts.Token);
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception e)
            {
                Log.Info("autoatualização: " + e.Message + " Segue com o Updater " + AppInfo.Version + ".");
                return false;
            }
            Hide();
            int code;
            try
            {
                code = await Task.Run(() => SelfUpdate.RunAgain(AppInfo.ExePath, App.StartArgs));
            }
            catch (Exception e)
            {
                Log.Info("não abriu o Updater novo (" + e.Message + "); segue com este.");
                Show();
                return false;
            }
            Finish(code);
            return true;
        }

        private void ShowError(string message)
        {
            Heading.Text = "Não deu para atualizar";
            Heading.Foreground = Build.Br("Danger");
            Status.Text = "O jogo abre na versão atual (" + state.Version + ").";
            Extra.Children.Clear();
            Extra.Children.Add(Build.Text(message, "MutedText", top: 6));
            if (Log.FilePath != null) Extra.Children.Add(Build.Text("Registro: " + Log.FilePath, "SmallText", top: 6));
            SetButtons(Build.Btn("Abrir o jogo", "PrimaryButton", () => Finish(0)));
        }

        private Task<int> Ask(string text, params string[] options)
        {
            var tcs = new TaskCompletionSource<int>();
            Extra.Children.Clear();
            Extra.Children.Add(Build.Rich(text, "Body", top: 10));
            var buttons = options.Select((label, i) => Build.Btn(label, i == 0 ? "PrimaryButton" : "SecondaryButton", () => tcs.TrySetResult(i), i == 0 ? 0 : 8)).ToArray();
            SetButtons(buttons);
            return tcs.Task.ContinueWith(t =>
            {
                Extra.Children.Clear();
                SetButtons();
                return t.Result;
            }, TaskScheduler.FromCurrentSynchronizationContext());
        }

        /// <summary>O pack pede outra versão do NeoForge. O Updater ajusta sozinho no Prism e no original (com o launcher fechado).</summary>
        private void ShowLoaderProblem(string packNeoForge)
        {
            var kind = state.Launcher;
            Heading.Text = "Falta trocar o NeoForge";
            Versions.Text = "O Survival Plus agora usa o NeoForge " + packNeoForge + (runningNeoForge != null ? ", e este perfil abre o " + runningNeoForge : "") + ".";
            Versions.TextWrapping = TextWrapping.Wrap;
            Bar.Visibility = Visibility.Collapsed;
            Status.Text = "Com a versão errada o jogo não abre.";
            Extra.Children.Clear();
            var buttons = new System.Windows.Controls.Button[0];
            if (kind == "prism" || kind == "original")
            {
                Extra.Children.Add(Build.Text(kind == "prism"
                    ? "O jogo vai fechar. Feche também o Prism Launcher, e o Survival Plus Updater troca a versão sozinho."
                    : "O jogo vai fechar. Feche também o Minecraft Launcher, e o Survival Plus Updater instala o NeoForge novo sozinho.", "Body", top: 10));
                buttons = new[]
                {
                    Build.Btn("Fechar o jogo e ajustar", "PrimaryButton", () =>
                    {
                        try
                        {
                            Process.Start(new ProcessStartInfo(Hook.ExeIn(gameDir), "--instancia \"" + gameDir + "\"") { UseShellExecute = false, WorkingDirectory = gameDir });
                        }
                        catch (Exception e) { Log.Info("não abriu o Updater: " + e.Message); }
                        Finish(Reopen);
                    })
                };
            }
            else
            {
                string how;
                switch (kind)
                {
                    case "curseforge": how = "No CurseForge: no perfil, clique em ⋯ > **Editar perfil** e troque a versão do NeoForge para **" + packNeoForge + "**."; break;
                    case "modrinth": how = "No Modrinth App: nas configurações da instância, em **Instalação**, troque a versão do NeoForge para **" + packNeoForge + "**."; break;
                    default: how = "No seu launcher, troque a versão do NeoForge desta instância para **" + packNeoForge + "**."; break;
                }
                Extra.Children.Add(Build.Rich(how, "Body", top: 10));
                buttons = new[] { Build.Btn("Fechar o jogo", "PrimaryButton", () => Finish(Reopen)) };
            }
            SetButtons(buttons.Concat(new[] { Build.Btn("Abrir assim mesmo", "GhostButton", () => Finish(0), 8) }).ToArray());
        }
    }
}
