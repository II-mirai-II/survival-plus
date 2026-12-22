using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using SurvivalPlusUpdater.Core;
using SurvivalPlusUpdater.Launchers;
using static SurvivalPlusUpdater.Ui.Build;

namespace SurvivalPlusUpdater.Ui
{
    /// <summary>
    /// Janela principal: as instâncias do Survival Plus encontradas no PC (atualizar, ligar a atualização ao clicar em
    /// Jogar) e os cartões de "Instalar em…" (Prism, Modrinth App, Minecraft original, CurseForge).
    /// </summary>
    public partial class MainWindow : Window
    {
        private readonly string focusDir;
        private string latest;
        private bool offline;
        private bool busy;
        private List<Instance> instances = new List<Instance>();
        private List<LauncherInfo> launchers = new List<LauncherInfo>();

        public MainWindow(string focusDir)
        {
            this.focusDir = string.IsNullOrWhiteSpace(focusDir) ? null : Path.GetFullPath(focusDir.Trim('"'));
            InitializeComponent();
            App.OffScreen(this);
            Logo.Source = Branding.Icon;
            Icon = Branding.Icon;
            MinButton.Click += (s, e) => WindowState = WindowState.Minimized;
            MaxButton.Click += (s, e) => WindowState = WindowState == WindowState.Maximized ? WindowState.Normal : WindowState.Maximized;
            CloseButton.Click += (s, e) => Close();
            BrowseButton.Click += async (s, e) => await Browse();
            SourceInitialized += (s, e) => Native.RoundCorners(this);
            StateChanged += (s, e) =>
            {
                // Maximizada, a janela sem borda passa da tela pela borda de redimensionar.
                var b = SystemParameters.WindowResizeBorderThickness;
                Frame.Margin = WindowState == WindowState.Maximized ? new Thickness(b.Left + 1, b.Top + 1, b.Right + 1, b.Bottom + 1) : new Thickness(0);
            };
            Loaded += async (s, e) => await Init();
        }

        // ================================================================== início e lista

        private async Task Init()
        {
            if (focusDir != null)
            {
                InstallSection.Visibility = Visibility.Collapsed;
                BrowseButton.Visibility = Visibility.Collapsed;
                InstancesLabel.Text = "INSTÂNCIA";
            }
            var latestTask = CheckLatest();
            var selfTask = App.NoSelfUpdate ? Task.FromResult<SelfUpdate.Info>(null) : SelfUpdate.Check(App.Dl, CancellationToken.None, TimeSpan.FromSeconds(10));
            await Refresh();
            RefreshCopies();
            await latestTask;
            // O Updater primeiro: o pack novo pode depender de um ajuste nele.
            if (await OfferSelfUpdate(await selfTask)) return;
            if (focusDir != null)
            {
                var inst = instances.FirstOrDefault();
                if (inst != null && (NeedsUpdate(inst) || LoaderMismatch(inst) || !HookOk(inst))) await UpdateFlow(inst);
            }
        }

        private async Task CheckLatest()
        {
            try
            {
                latest = await PackSource.LatestVersion(CancellationToken.None, TimeSpan.FromSeconds(12));
                offline = false;
                Subtitle.Text = "Versão mais nova do Survival Plus: " + latest;
            }
            catch (Exception e)
            {
                Log.Info("versão mais nova: " + e.Message);
                offline = true;
                Subtitle.Text = "Sem conexão com o GitHub: não deu para ver a versão mais nova.";
                AddBanner("Sem conexão com o GitHub. Confira a internet e tente de novo.", "Warn", "Tentar de novo", async b =>
                {
                    Banners.Children.Remove(b);
                    await CheckLatest();
                });
            }
            Render();
        }

        private async Task Refresh()
        {
            var found = await Task.Run(() => (Detection.FindInstances(), Detection.FindLaunchers()));
            launchers = found.Item2;
            if (focusDir != null)
            {
                var key = focusDir.TrimEnd('\\').ToLowerInvariant();
                var one = found.Item1.FirstOrDefault(i => i.Key == key) ?? await Task.Run(() => Detection.Classify(focusDir));
                instances = one == null ? new List<Instance>() : new List<Instance> { one };
            }
            else
            {
                instances = found.Item1.Where(i => i.IsSurvivalPlus).ToList();
            }
            Render();
        }

        private bool NeedsUpdate(Instance i) => latest != null && i.State?.Version != latest;
        private static bool LoaderMismatch(Instance i) => i.LoaderVersion != null && i.State?.NeoForge != null && i.LoaderVersion != i.State.NeoForge;
        private static bool HookOk(Instance i) => Hook.State(i) != HookState.Off;

        private void Render()
        {
            InstancesPanel.Children.Clear();
            if (instances.Count == 0)
            {
                var empty = new Border { Style = Res<Style>("Card") };
                empty.Child = new StackPanel
                {
                    Children =
                    {
                        Text("Nenhuma instância do Survival Plus neste PC.", "Body"),
                        Text(focusDir != null
                            ? "A pasta " + focusDir + " não tem mais o Survival Plus."
                            : "Instale abaixo, ou use \"Procurar pasta…\" se o seu launcher fica num lugar diferente.", "MutedText", top: 4)
                    }
                };
                InstancesPanel.Children.Add(empty);
            }
            foreach (var inst in instances) InstancesPanel.Children.Add(InstanceCard(inst));

            InstallPanel.Children.Clear();
            foreach (var l in launchers) InstallPanel.Children.Add(InstallCard(l));
        }

        private FrameworkElement InstanceCard(Instance inst)
        {
            var card = new Border { Style = Res<Style>("Card"), Margin = new Thickness(0, 0, 0, 12) };
            var grid = new Grid();
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            card.Child = grid;

            var left = new StackPanel();
            var title = Row(Chip(inst.LauncherName), Text(inst.Name, "H2"));
            ((FrameworkElement)title.Children[1]).Margin = new Thickness(10, 0, 0, 0);
            ((TextBlock)title.Children[1]).VerticalAlignment = VerticalAlignment.Center;
            left.Children.Add(title);
            var path = Text(inst.GameDir, "SmallText", top: 6);
            path.TextWrapping = TextWrapping.NoWrap;
            path.TextTrimming = TextTrimming.CharacterEllipsis;
            path.ToolTip = inst.GameDir;
            left.Children.Add(path);

            // versão
            var ver = inst.State?.Version;
            var status = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 12, 0, 0) };
            status.Children.Add(Text(ver == null ? "Instalado sem o Updater" : "Versão " + ver, "Body"));
            UIElement chip = null;
            if (LoaderMismatch(inst)) chip = Chip("NeoForge " + inst.LoaderVersion + " (o pack usa " + inst.State.NeoForge + ")", "Danger", "DangerSoft", "Danger");
            else if (latest != null && ver == latest) chip = Chip("em dia", "Ok", "OkSoft", "Ok");
            else if (latest != null) chip = Chip("nova: " + latest, "Warn", "WarnSoft", "Warn");
            if (chip != null)
            {
                ((FrameworkElement)chip).Margin = new Thickness(10, 0, 0, 0);
                status.Children.Add(chip);
            }
            left.Children.Add(status);

            // atualização ao clicar em Jogar
            var hook = new WrapPanel { Margin = new Thickness(0, 8, 0, 0) };
            switch (Hook.State(inst))
            {
                case HookState.On:
                    hook.Children.Add(Text("✓ Atualiza sozinho ao clicar em Jogar", "SmallText", "Ok"));
                    break;
                case HookState.Seen:
                    var when = Hook.LastRun(inst.GameDir);
                    hook.Children.Add(Text("✓ Conferiu o pack ao abrir o jogo" + (when != null ? " em " + when.Value.ToString("dd/MM 'às' HH:mm") : ""), "SmallText", "Ok"));
                    break;
                case HookState.Off:
                    hook.Children.Add(Text("A atualização ao clicar em Jogar está desligada.  ", "SmallText", "Warn"));
                    hook.Children.Add(Btn("Ligar", "LinkButton", async () => await EnableHookFlow(inst)));
                    break;
                default:
                    hook.Children.Add(Text(inst.Kind == LauncherKind.CurseForge
                        ? "No CurseForge, atualize pelo atalho antes de jogar.  "
                        : "Para atualizar sozinho ao clicar em Jogar:  ", "SmallText"));
                    hook.Children.Add(Btn(inst.Kind == LauncherKind.CurseForge ? "criar o atalho" : "como ligar", "LinkButton", async () => await ManualHookFlow(inst)));
                    break;
            }
            left.Children.Add(hook);
            grid.Children.Add(left);

            var right = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(16, 0, 0, 0) };
            right.Children.Add(Btn("Abrir pasta", "GhostButton", () => OpenFolder(inst.GameDir)));
            bool needs = ver == null || NeedsUpdate(inst) || LoaderMismatch(inst);
            var action = Btn(NeedsUpdate(inst) || ver == null ? "Atualizar" : LoaderMismatch(inst) ? "Ajustar" : "Conferir arquivos",
                needs ? "PrimaryButton" : "SecondaryButton", async () => await UpdateFlow(inst), 8);
            action.IsEnabled = !offline || PackSource.LocalMrpack != null;
            action.ToolTip = needs ? null : "Confere os arquivos do pack e troca o que estiver diferente";
            right.Children.Add(action);
            Grid.SetColumn(right, 1);
            grid.Children.Add(right);
            return card;
        }

        private static string InstallBlurb(LauncherKind k)
        {
            switch (k)
            {
                case LauncherKind.Prism: return "Cria a instância pronta, já com a atualização ao clicar em Jogar ligada.";
                case LauncherKind.Modrinth: return "O Modrinth App importa o pack; depois você cola uma linha para ligar a atualização ao clicar em Jogar.";
                case LauncherKind.Official: return "Instala o NeoForge e cria o perfil Survival Plus, numa pasta separada do seu Minecraft.";
                case LauncherKind.CurseForge: return "Você cria um perfil vazio no CurseForge, e o Updater o preenche com o pack.";
                default: return "";
            }
        }

        private FrameworkElement InstallCard(LauncherInfo l)
        {
            var card = new Border { Style = Res<Style>("Card"), Margin = new Thickness(6), Padding = new Thickness(18) };
            var dock = new DockPanel { LastChildFill = false };
            card.Child = dock;
            var top = new StackPanel();
            top.Children.Add(Text(l.Name, "H2"));
            top.Children.Add(l.Installed ? Chip("encontrado", "Ok", "OkSoft", "Ok") : Chip("não encontrado"));
            ((FrameworkElement)top.Children[1]).Margin = new Thickness(0, 8, 0, 0);
            top.Children.Add(Text(InstallBlurb(l.Kind), "SmallText", top: 10));
            DockPanel.SetDock(top, Dock.Top);
            dock.Children.Add(top);
            Button b;
            if (l.Installed) b = Btn("Instalar aqui", "PrimaryButton", async () => await InstallFlow(l));
            else b = Btn("Baixar o " + l.Name, "SecondaryButton", () => OpenUrl(l.DownloadUrl));
            b.Margin = new Thickness(0, 16, 0, 0);
            b.HorizontalAlignment = HorizontalAlignment.Stretch;
            if (l.Installed) b.IsEnabled = !offline || PackSource.LocalMrpack != null;
            DockPanel.SetDock(b, Dock.Bottom);
            dock.Children.Add(b);
            return card;
        }

        private void AddBanner(string text, string tone, string action, Action<Border> onAction)
        {
            var border = new Border
            {
                CornerRadius = new CornerRadius(12),
                BorderThickness = new Thickness(1),
                BorderBrush = Br(tone),
                Background = Br(tone + "Soft"),
                Padding = new Thickness(16, 10, 10, 10),
                Margin = new Thickness(0, 0, 0, 18)
            };
            var grid = new Grid();
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            var t = Text(text, "Body");
            t.VerticalAlignment = VerticalAlignment.Center;
            grid.Children.Add(t);
            var buttons = Row();
            if (action != null) buttons.Children.Add(Btn(action, "SecondaryButton", () => onAction(border)));
            buttons.Children.Add(Btn("✕", "GhostButton", () => Banners.Children.Remove(border), 4));
            Grid.SetColumn(buttons, 1);
            grid.Children.Add(buttons);
            border.Child = grid;
            Banners.Children.Add(border);
        }

        /// <summary>
        /// A cópia do Updater e o agente de cada instância do Survival Plus ficam iguais aos deste .exe (só para cima: uma
        /// cópia mais nova fica). Com o jogo fechado é a única hora em que o agente pode ser trocado.
        /// </summary>
        private void RefreshCopies()
        {
            var managed = instances.Where(i => i.State != null).Select(i => i.GameDir).ToList();
            Task.Run(() =>
            {
                foreach (var dir in managed)
                {
                    try { Hook.InstallFiles(dir); }
                    catch (Exception e) { Log.Info("cópia do Updater em " + dir + ": " + e.Message); }
                }
            });
        }

        /// <summary>
        /// Versão nova do Updater: parado, ele se atualiza sozinho e se reabre igual (como o Mirai Launcher, antes do
        /// menu). No meio de uma instalação, só avisa, com o botão Atualizar. true = a janela vai fechar (reabrindo).
        /// </summary>
        private async Task<bool> OfferSelfUpdate(SelfUpdate.Info info)
        {
            if (info == null) return false;
            if (!busy && OverlayRoot.Visibility != Visibility.Visible) return await ApplySelfUpdate(info, null);
            AddBanner("Há uma versão nova do Survival Plus Updater (" + info.Version + ").", "Accent", "Atualizar", async b => await ApplySelfUpdate(info, b));
            return false;
        }

        private async Task<bool> ApplySelfUpdate(SelfUpdate.Info info, Border banner)
        {
            if (busy) return false;
            busy = true;
            if (banner != null) Banners.Children.Remove(banner);
            AddBanner("Atualizando o Survival Plus Updater para " + info.Version + "…", "Accent", null, null);
            var status = (Border)Banners.Children[Banners.Children.Count - 1];
            try
            {
                await SelfUpdate.Apply(App.Dl, info, AppInfo.ExePath, CancellationToken.None);
                Process.Start(new ProcessStartInfo(AppInfo.ExePath, CommandLine.Join(App.StartArgs)) { UseShellExecute = false, WorkingDirectory = Directory.GetCurrentDirectory() });
                Close();
                return true;
            }
            catch (Exception e)
            {
                Log.Info("autoatualização: " + e.Message);
                Banners.Children.Remove(status);
                AddBanner("Não deu para atualizar o Survival Plus Updater: " + e.Message, "Danger", null, null);
                busy = false;
                return false;
            }
        }

        // ================================================================== janela por cima

        private void ShowOverlay(string title)
        {
            OverlayTitle.Text = title;
            OverlayBody.Children.Clear();
            OverlayButtons.Children.Clear();
            OverlayRoot.Visibility = Visibility.Visible;
        }

        private void HideOverlay() => OverlayRoot.Visibility = Visibility.Collapsed;

        private void Body(params UIElement[] items)
        {
            foreach (var i in items) OverlayBody.Children.Add(i);
        }

        private void SetButtons(params Button[] buttons)
        {
            OverlayButtons.Children.Clear();
            for (int i = 0; i < buttons.Length; i++)
            {
                if (i > 0) buttons[i].Margin = new Thickness(8, 0, 0, 0);
                OverlayButtons.Children.Add(buttons[i]);
            }
        }

        private Task<int> Ask(params string[] labels)
        {
            var tcs = new TaskCompletionSource<int>();
            SetButtons(labels.Select((l, i) => Btn(l, l == "Cancelar" ? "GhostButton" : i == 0 ? "PrimaryButton" : "SecondaryButton", () => tcs.TrySetResult(i))).ToArray());
            return tcs.Task;
        }

        private sealed class ProgressView
        {
            public ProgressBar Bar;
            public TextBlock Status;
            public CancellationTokenSource Cts = new CancellationTokenSource();
        }

        /// <summary>Barra de progresso, texto e Cancelar na janela por cima.</summary>
        private ProgressView ShowProgress(string title, string first)
        {
            ShowOverlay(title);
            var v = new ProgressView { Bar = new ProgressBar { Margin = new Thickness(0, 10, 0, 0) }, Status = Text(first, "SmallText", top: 8) };
            v.Status.TextTrimming = TextTrimming.CharacterEllipsis;
            v.Status.TextWrapping = TextWrapping.NoWrap;
            Body(v.Bar, v.Status);
            SetButtons(Btn("Cancelar", "GhostButton", () =>
            {
                v.Status.Text = "Cancelando…";
                v.Cts.Cancel();
            }));
            return v;
        }

        private void SetStatus(ProgressView v, string text) => Dispatcher.BeginInvoke(new Action(() => v.Status.Text = text));

        private async Task<bool> Guard(Func<Task> work)
        {
            if (busy) return false;
            busy = true;
            try
            {
                await work();
                return true;
            }
            catch (OperationCanceledException)
            {
                HideOverlay();
                return false;
            }
            catch (Exception e)
            {
                Log.Info("falha: " + e);
                ShowError(e);
                return false;
            }
            finally
            {
                busy = false;
                await Refresh();
            }
        }

        private void ShowError(Exception e)
        {
            ShowOverlay("Não deu certo");
            if (e is FileLockedException fl)
                Body(Text("Um arquivo está em uso (" + fl.Path + "). Feche o jogo e tente de novo. Nada foi trocado.", "Body"));
            else if (e is UnauthorizedAccessException)
                Body(Text("O Windows não deixou gravar na pasta. Se o \"Acesso controlado a pastas\" do Windows Defender estiver ligado, libere o Survival Plus Updater nele, ou escolha outra pasta.", "Body"),
                    Text(e.Message, "SmallText", top: 8));
            else
                Body(Text(e.Message, "Body"));
            if (Log.FilePath != null) Body(Text("Registro: " + Log.FilePath, "SmallText", top: 12));
            SetButtons(Btn("Fechar", "PrimaryButton", HideOverlay));
        }

        private async Task<PackRelease> LoadPack(ProgressView v)
        {
            v.Status.Text = "Baixando a lista do Survival Plus…";
            var pack = await App.Pack();
            v.Cts.Token.ThrowIfCancellationRequested();
            return pack;
        }

        private async Task<SyncResult> Sync(Instance inst, PackRelease pack, ProgressView v)
        {
            var progress = new Progress<SyncProgress>(p =>
            {
                v.Bar.Value = p.Fraction;
                v.Status.Text = p.Total > 0 && p.Done < p.Total && p.Text.StartsWith("Baixando", StringComparison.Ordinal)
                    ? p.Text + "  " + FileUtil.FormatMb(p.Done) + " de " + FileUtil.FormatMb(p.Total) + " MB"
                    : p.Text;
            });
            var result = await Syncer.Run(new SyncOptions
            {
                GameDir = inst.GameDir,
                Pack = pack,
                Downloader = App.Dl,
                Launcher = LauncherNames.Id(inst.Kind),
                LocalSource = App.LocalSource,
                Progress = progress,
                Cancel = v.Cts.Token
            });
            v.Bar.Value = 1;
            Detection.Fill(inst);
            return result;
        }

        /// <summary>Espera o launcher fechar (ele regrava os próprios arquivos ao fechar). false = o jogador desistiu.</summary>
        private async Task<bool> WaitClosed(LauncherKind kind, string why)
        {
            var procs = LauncherNames.Processes(kind);
            if (SystemInfo.Running(procs).Count == 0) return true;
            var name = LauncherNames.Name(kind);
            ShowOverlay("Feche o " + name);
            Body(Text(why + " Feche o " + name + " (e o jogo, se estiver aberto); o Updater continua sozinho.", "Body"),
                Text("Esperando o " + name + " fechar…", "SmallText", top: 12));
            var cancel = new TaskCompletionSource<bool>();
            SetButtons(Btn("Cancelar", "GhostButton", () => cancel.TrySetResult(false)));
            while (SystemInfo.Running(procs).Count > 0)
            {
                if (await Task.WhenAny(cancel.Task, Task.Delay(1000)) == cancel.Task)
                {
                    HideOverlay();
                    return false;
                }
            }
            return true;
        }

        // ================================================================== atualizar

        private Task UpdateFlow(Instance inst) => Guard(async () =>
        {
            var oldNeoForge = inst.State?.NeoForge;
            var v = ShowProgress("Atualizando " + inst.Name, "Conferindo…");
            var pack = await LoadPack(v);
            var result = await Sync(inst, pack, v);
            var notes = await AfterSync(inst, pack, result, oldNeoForge);
            ShowDone(inst, result.Summary(), notes, result);
        });

        /// <summary>
        /// Depois de sincronizar: mods repetidos, a cópia do Updater, a atualização ao clicar em Jogar e a versão do
        /// NeoForge no launcher. Devolve avisos para o resumo.
        /// </summary>
        private async Task<List<UIElement>> AfterSync(Instance inst, PackRelease pack, SyncResult result, string oldNeoForge)
        {
            var notes = new List<UIElement>();
            foreach (var d in result.Duplicates)
            {
                ShowOverlay("Mod repetido");
                Body(Rich("Você pôs o mod **" + d.PlayerJar + "**, e o pack já traz o mesmo mod (" + d.PackJar + "). Com os dois, o jogo não abre."),
                    Text("Desativar move o seu para a pasta mods-desativados, de onde dá para voltar.", "SmallText", top: 8));
                if (await Ask("Desativar o meu", "Manter os dois") == 0) Syncer.MovePlayerJar(inst.GameDir, d.PlayerJar);
                else notes.Add(Text("O mod " + d.PlayerJar + " repete um do pack: o jogo não vai abrir com os dois.", "Body", "Warn", top: 6));
            }

            Hook.InstallFiles(inst.GameDir);

            bool prismOrOfficial = inst.Kind == LauncherKind.Prism || inst.Kind == LauncherKind.Official;
            bool hookOff = prismOrOfficial && Hook.State(inst) == HookState.Off;
            bool loaderOff = false;
            if (inst.Kind == LauncherKind.Prism)
            {
                Detection.Fill(inst);
                var fresh = Prism.FromInstanceDir(inst.InstanceDir, inst.LauncherRoot);
                loaderOff = fresh.LoaderVersion != null && fresh.LoaderVersion != pack.NeoForge;
            }
            else if (inst.Kind == LauncherKind.Official)
            {
                loaderOff = inst.ProfileId != null && inst.LoaderVersion != pack.NeoForge;
            }

            if (hookOff || loaderOff)
            {
                var what = loaderOff ? "trocar a versão do NeoForge" : "ligar a atualização ao clicar em Jogar";
                if (await WaitClosed(inst.Kind, "Falta " + what + ", e isso fica num arquivo do " + inst.LauncherName + "."))
                {
                    var v = ShowProgress("Ajustando o " + inst.LauncherName, "…");
                    if (hookOff) Hook.Enable(inst);
                    if (loaderOff && inst.Kind == LauncherKind.Prism)
                    {
                        Prism.SetLoader(inst, pack.NeoForge);
                        notes.Add(Text("A instância agora usa o NeoForge " + pack.NeoForge + ".", "Body", top: 6));
                    }
                    else if (loaderOff)
                    {
                        if (!Official.NeoForgeInstalled(inst.LauncherRoot, pack.NeoForge))
                            await Official.InstallNeoForge(inst.LauncherRoot, pack.NeoForge, App.Dl, s => SetStatus(v, s), v.Cts.Token);
                        Official.SetLoader(inst, pack.NeoForge);
                        notes.Add(Text("O perfil agora usa o NeoForge " + pack.NeoForge + ".", "Body", top: 6));
                    }
                }
                else
                {
                    notes.Add(Text("Ficou faltando " + what + ": feche o " + inst.LauncherName + " e clique em Atualizar de novo.", "Body", "Warn", top: 6));
                }
            }
            else if (!prismOrOfficial)
            {
                bool wrong = inst.LoaderVersion != null ? inst.LoaderVersion != pack.NeoForge : oldNeoForge != null && oldNeoForge != pack.NeoForge;
                if (wrong) notes.Add(LoaderInstructions(inst, pack.NeoForge));
            }
            return notes;
        }

        private UIElement LoaderInstructions(Instance inst, string neoforge)
        {
            string how;
            switch (inst.Kind)
            {
                case LauncherKind.CurseForge: how = "No CurseForge: no perfil, clique em ⋯ > **Editar perfil** e troque a versão do NeoForge para **" + neoforge + "**."; break;
                case LauncherKind.Modrinth: how = "No Modrinth App: nas configurações da instância, em **Instalação**, troque a versão do NeoForge para **" + neoforge + "**."; break;
                default: how = "No seu launcher, troque a versão do NeoForge desta instância para **" + neoforge + "**."; break;
            }
            var p = new StackPanel { Margin = new Thickness(0, 10, 0, 0) };
            p.Children.Add(Text("Falta trocar o NeoForge", "Body", "Warn"));
            p.Children.Add(Rich("O Survival Plus usa o NeoForge " + neoforge + ". " + how, "MutedText", top: 2));
            return p;
        }

        private void ShowDone(Instance inst, string summary, List<UIElement> notes, SyncResult result)
        {
            ShowOverlay(result != null && result.Fresh ? "Pronto! O Survival Plus está instalado" : "Pronto!");
            Body(Text(summary, "Body"));
            if (result != null && result.KeptYours.Count > 0)
                Body(Text("Ficaram como você deixou: " + string.Join(", ", result.KeptYours.Take(6)) + (result.KeptYours.Count > 6 ? " e mais " + (result.KeptYours.Count - 6) : "") + ".", "SmallText", top: 6));
            if (result?.BackupDir != null)
                Body(Text("O que saiu ficou guardado em " + result.BackupDir + ".", "SmallText", top: 4));
            foreach (var n in notes) Body(n);
            var state = Hook.State(inst);
            if (state == HookState.Manual) Body(ManualHookPanel(inst));
            else if (state == HookState.On) Body(Text("✓ Daqui em diante ele se atualiza sozinho ao clicar em Jogar.", "Body", "Ok", top: 12));
            var close = Btn("Fechar", "PrimaryButton", () =>
            {
                HideOverlay();
                if (focusDir != null) Close();
            });
            SetButtons(Btn("Abrir pasta", "GhostButton", () => OpenFolder(inst.GameDir)), close);
        }

        // ================================================================== atualização ao clicar em Jogar

        private Task EnableHookFlow(Instance inst) => Guard(async () =>
        {
            if (!await WaitClosed(inst.Kind, "Para ligar a atualização ao clicar em Jogar, o Updater edita um arquivo do " + inst.LauncherName + ".")) return;
            Hook.Enable(inst);
            ShowOverlay("Pronto!");
            Body(Text("✓ " + inst.Name + " agora se atualiza sozinho ao clicar em Jogar.", "Body", "Ok"));
            SetButtons(Btn("Fechar", "PrimaryButton", HideOverlay));
        });

        private Task ManualHookFlow(Instance inst) => Guard(async () =>
        {
            await Task.Run(() => Hook.InstallFiles(inst.GameDir));
            ShowOverlay(inst.Kind == LauncherKind.CurseForge ? "Atalho para atualizar" : "Atualizar ao clicar em Jogar");
            Body(ManualHookPanel(inst));
            SetButtons(Btn("Fechar", "PrimaryButton", HideOverlay));
        });

        /// <summary>Launchers em que o Updater não edita os argumentos do Java: a linha para colar, ou o atalho (CurseForge).</summary>
        private FrameworkElement ManualHookPanel(Instance inst)
        {
            var p = new StackPanel { Margin = new Thickness(0, 14, 0, 0) };
            if (inst.Kind == LauncherKind.CurseForge)
            {
                p.Children.Add(Text("Atualizar antes de jogar", "Body", "Accent"));
                p.Children.Add(Rich("O CurseForge não deixa programas ligarem a atualização ao clicar em Jogar. No lugar, use um atalho: antes de jogar, abra **Atualizar o Survival Plus** na Área de Trabalho. Ele confere a versão e atualiza em segundos.", "MutedText", top: 4));
                var label = Text("", "SmallText", "Ok", top: 6);
                var make = Btn("Criar atalho na Área de Trabalho", "SecondaryButton", () =>
                {
                    try
                    {
                        var lnk = Hook.CreateShortcut(inst, "Atualizar o Survival Plus");
                        label.Text = "✓ Atalho criado: " + lnk;
                    }
                    catch (Exception e)
                    {
                        label.Foreground = Br("Danger");
                        label.Text = "Não deu para criar o atalho: " + e.Message;
                    }
                });
                make.Margin = new Thickness(0, 10, 0, 0);
                make.HorizontalAlignment = HorizontalAlignment.Left;
                p.Children.Add(make);
                p.Children.Add(label);
                return p;
            }
            p.Children.Add(Text("Ligar a atualização ao clicar em Jogar", "Body", "Accent"));
            string where;
            switch (inst.Kind)
            {
                case LauncherKind.Modrinth:
                    where = "No Modrinth App, abra a instância **" + inst.Name + "**, clique no botão de configurações (⚙) e vá em **Java e memória**. Marque **Argumentos Java personalizados** e cole no fim do campo:";
                    break;
                case LauncherKind.ATLauncher:
                    where = "No ATLauncher, nas configurações desta instância, procure **Argumentos do Java** e cole no fim do campo:";
                    break;
                default:
                    where = "Nas configurações desta instância no seu launcher, procure **argumentos do Java** (JVM arguments) e cole no fim do campo:";
                    break;
            }
            p.Children.Add(Rich(where, "MutedText", top: 4));
            p.Children.Add(CopyLine(Hook.AgentArg));
            p.Children.Add(Text("Se o campo já tiver algo, deixe e cole depois, separado por um espaço. A linha vale só para esta instância. Sem ela, é só abrir este programa para atualizar.", "SmallText", top: 2));
            return p;
        }

        // ================================================================== instalar

        private Task InstallFlow(LauncherInfo l)
        {
            switch (l.Kind)
            {
                case LauncherKind.Prism: return InstallPrism(l);
                case LauncherKind.Official: return InstallOfficial(l);
                case LauncherKind.Modrinth: return InstallModrinth();
                case LauncherKind.CurseForge: return InstallCurseForge(l);
                default: return Task.CompletedTask;
            }
        }

        /// <summary>Primeira instalação numa instância nova: se der errado, a pasta criada sai.</summary>
        private async Task<SyncResult> FirstSync(Instance inst, PackRelease pack, ProgressView v, string createdDir)
        {
            try
            {
                return await Sync(inst, pack, v);
            }
            catch
            {
                if (createdDir != null) Syncer.TryDeleteDir(createdDir);
                throw;
            }
        }

        private Task InstallPrism(LauncherInfo l) => Guard(async () =>
        {
            var v = ShowProgress("Instalar no Prism Launcher", "…");
            var pack = await LoadPack(v);
            if (!await WaitClosed(LauncherKind.Prism, "O Updater vai criar a instância, e o Prism regrava a lista ao fechar.")) return;
            v = ShowProgress("Instalando no Prism Launcher", "Criando a instância…");
            var inst = Prism.Create(l.Root, "Survival Plus", pack, SystemInfo.AutoMemoryMb(SystemInfo.TotalRamBytes()), Branding.IconPng(256));
            var result = await FirstSync(inst, pack, v, inst.InstanceDir);
            var notes = await AfterSync(inst, pack, result, null);
            notes.Insert(0, Rich("Abra o Prism Launcher: a instância **" + inst.Name + "** está na lista. Na primeira vez, o Prism baixa o Minecraft e o NeoForge.", "Body", top: 10));
            ShowDone(inst, result.Summary(), notes, result);
        });

        private Task InstallOfficial(LauncherInfo l) => Guard(async () =>
        {
            var mc = l.Root;
            var v = ShowProgress("Instalar no Minecraft original", "…");
            var pack = await LoadPack(v);
            if (!Official.ProfileFilesIn(mc).Any())
            {
                ShowOverlay("Abra o Minecraft Launcher uma vez");
                Body(Text("O Minecraft Launcher ainda não foi aberto neste PC (ou nesta conta do Windows). Abra-o, entre com a sua conta, feche e tente de novo.", "Body"));
                SetButtons(Btn("Fechar", "PrimaryButton", HideOverlay));
                return;
            }
            var dir = Official.DefaultGameDir;
            if (Directory.Exists(dir) && !Detection.LooksLikeSurvivalPlus(dir) && Directory.EnumerateFileSystemEntries(dir).Any())
                dir = Prism.UniqueDir(Path.GetDirectoryName(dir), Path.GetFileName(dir));
            while (true)
            {
                ShowOverlay("Instalar no Minecraft original");
                Body(Text("O Updater instala o NeoForge " + pack.NeoForge + " e cria o perfil Survival Plus. O pack fica numa pasta só dele, separada do seu Minecraft:", "Body"));
                var pathText = Text(dir, "Body", "Accent", top: 10);
                Body(pathText);
                Body(Text("A memória do jogo fica em " + (SystemInfo.AutoMemoryMb(SystemInfo.TotalRamBytes()) / 1024.0).ToString("0.#") + " GB, pela RAM deste PC.", "SmallText", top: 10));
                int choice = await Ask("Instalar", "Trocar pasta…", "Cancelar");
                if (choice == 2) { HideOverlay(); return; }
                if (choice == 1)
                {
                    var picked = FolderPicker.Pick(this, "Pasta do Survival Plus", Path.GetDirectoryName(dir));
                    if (picked != null) dir = picked;
                    continue;
                }
                break;
            }
            if (!await WaitClosed(LauncherKind.Official, "O Updater vai editar os perfis do Minecraft Launcher, e ele regrava os perfis ao fechar.")) return;
            v = ShowProgress("Instalando no Minecraft original", "…");
            if (!Official.NeoForgeInstalled(mc, pack.NeoForge))
                await Official.InstallNeoForge(mc, pack.NeoForge, App.Dl, s => SetStatus(v, s), v.Cts.Token);
            bool created = !Directory.Exists(dir);
            Directory.CreateDirectory(dir);
            var inst = Official.CreateProfile(mc, dir, "Survival Plus", pack.NeoForge, SystemInfo.AutoMemoryMb(SystemInfo.TotalRamBytes()), Branding.IconDataUrl(128));
            var result = await FirstSync(inst, pack, v, created ? dir : null);
            var notes = await AfterSync(inst, pack, result, null);
            notes.Insert(0, Rich("Abra o Minecraft Launcher, escolha o perfil **Survival Plus** (ao lado do botão Jogar) e clique em Jogar.", "Body", top: 10));
            ShowDone(inst, result.Summary(), notes, result);
        });

        private Task InstallModrinth() => Guard(async () =>
        {
            var v = ShowProgress("Instalar no Modrinth App", "…");
            var pack = await LoadPack(v);
            var before = Modrinth.Snapshot();
            var file = Modrinth.WriteMrpack(pack);
            bool opened = false;
            if (Modrinth.AppOpensMrpack())
            {
                try
                {
                    Process.Start(new ProcessStartInfo(file) { UseShellExecute = true });
                    opened = true;
                }
                catch (Exception e)
                {
                    Log.Info("o Modrinth App não abriu o .mrpack: " + e.Message);
                }
            }
            else Log.Info(".mrpack abre com: " + (Modrinth.MrpackHandler() ?? "nenhum programa"));
            ShowOverlay("Instalar no Modrinth App");
            if (opened)
                Body(Rich("O Modrinth App abriu a instalação do Survival Plus. Confirme lá em **Instalar** e espere ele baixar os mods.", "Body"));
            else
                Body(Rich("Abra o Modrinth App e arraste para a janela dele o arquivo **" + Path.GetFileName(file) + "**.", "Body"),
                    Row(Btn("Mostrar o arquivo", "SecondaryButton", () =>
                    {
                        try { Process.Start("explorer.exe", "/select,\"" + file + "\""); } catch { }
                    })));
            var waiting = Text("Esperando o Modrinth App terminar… (o Updater continua sozinho)", "SmallText", top: 14);
            Body(waiting);
            var cancel = new TaskCompletionSource<int>();
            SetButtons(Btn("Cancelar", "GhostButton", () => cancel.TrySetResult(0)));
            Instance found = null;
            int lastJars = -1, stable = 0;
            while (true)
            {
                if (await Task.WhenAny(cancel.Task, Task.Delay(2000)) == cancel.Task) { HideOverlay(); return; }
                var candidate = await Task.Run(() => Modrinth.FindImported(before, pack));
                if (candidate == null) continue;
                int jars = Directory.EnumerateFiles(Path.Combine(candidate.GameDir, "mods"), "*.jar").Count();
                stable = jars == lastJars ? stable + 1 : 0;
                lastJars = jars;
                if (stable >= 2) { found = candidate; break; }
            }
            v = ShowProgress("Conferindo a instância do Modrinth App", "…");
            var result = await Sync(found, pack, v);
            var notes = await AfterSync(found, pack, result, null);
            ShowDone(found, "O Survival Plus " + pack.Version + " está no Modrinth App, na instância " + found.Name + ".", notes, result);
        });

        private Task InstallCurseForge(LauncherInfo l) => Guard(async () =>
        {
            var v = ShowProgress("Instalar no CurseForge", "…");
            var pack = await LoadPack(v);
            var known = new HashSet<string>(CurseForge.Instances(l.Root).Select(i => i.Key));
            ShowOverlay("Instalar no CurseForge");
            Body(Rich("1. No CurseForge, abra **Minecraft** e clique em **Criar perfil personalizado** (Create Custom Profile).", "Body"),
                Rich("2. Nome: **Survival Plus**. Versão: **Minecraft " + pack.Minecraft + "**, com o carregador **NeoForge " + pack.NeoForge + "**.", "Body", top: 6),
                Rich("3. Clique em **Criar** e espere o perfil aparecer. O Updater acha o perfil sozinho:", "Body", top: 6));
            var list = new StackPanel { Margin = new Thickness(0, 12, 0, 0) };
            Body(list);
            var pick = new TaskCompletionSource<Instance>();
            SetButtons(Btn("Cancelar", "GhostButton", () => pick.TrySetResult(null)));
            Instance chosen;
            while (true)
            {
                var empties = await Task.Run(() => CurseForge.Instances(l.Root).Where(i => CurseForge.FitsPack(i, pack)).ToList());
                list.Children.Clear();
                if (empties.Count == 0) list.Children.Add(Text("Nenhum perfil vazio com Minecraft " + pack.Minecraft + " e NeoForge ainda…", "SmallText"));
                foreach (var e in empties.OrderByDescending(i => !known.Contains(i.Key)))
                {
                    var row = new Grid { Margin = new Thickness(0, 0, 0, 8) };
                    row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
                    row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
                    var info = new StackPanel();
                    info.Children.Add(Text(e.Name, "Body"));
                    info.Children.Add(Text("NeoForge " + e.LoaderVersion + (e.LoaderVersion != pack.NeoForge ? " (o pack usa " + pack.NeoForge + ": dá para trocar depois)" : ""),
                        "SmallText", e.LoaderVersion != pack.NeoForge ? "Warn" : null));
                    row.Children.Add(info);
                    var use = Btn("Usar este perfil", "PrimaryButton", () => pick.TrySetResult(e));
                    use.VerticalAlignment = VerticalAlignment.Center;
                    Grid.SetColumn(use, 1);
                    row.Children.Add(use);
                    list.Children.Add(row);
                }
                if (await Task.WhenAny(pick.Task, Task.Delay(2000)) == pick.Task)
                {
                    chosen = pick.Task.Result;
                    break;
                }
            }
            if (chosen == null) { HideOverlay(); return; }
            v = ShowProgress("Instalando no CurseForge", "…");
            var result = await Sync(chosen, pack, v);
            var notes = await AfterSync(chosen, pack, result, null);
            notes.Insert(0, Rich("No CurseForge, o perfil **" + chosen.Name + "** já tem o Survival Plus. Os mods aparecem lá como adicionados à mão, e é assim mesmo.", "Body", top: 10));
            ShowDone(chosen, result.Summary(), notes, result);
        });

        // ================================================================== procurar pasta

        private Task Browse() => Guard(async () =>
        {
            var dir = FolderPicker.Pick(this, "Escolha a pasta do launcher ou da instância");
            if (dir == null) return;
            var inst = await Task.Run(() => Detection.Classify(dir));
            if (inst == null)
            {
                AddBanner("Prism Launcher encontrado em " + dir + ".", "Accent", null, null);
                return; // Refresh (no fim do Guard) mostra as instâncias dele
            }
            if (Detection.IsMiraiLauncher(inst.GameDir))
            {
                AddBanner("Esta pasta é do Mirai Launcher, que atualiza o pack sozinho.", "Accent", null, null);
                return;
            }
            if (!Detection.ExtraGameDirs.Contains(inst.GameDir, StringComparer.OrdinalIgnoreCase)) Detection.ExtraGameDirs.Add(inst.GameDir);
            if (inst.IsSurvivalPlus) return;

            ShowOverlay("Instalar nesta pasta?");
            Body(Rich("A pasta **" + inst.GameDir + "** (" + inst.LauncherName + ") não tem o Survival Plus. O Updater pode instalar o pack nela.", "Body"),
                Text(Detection.HasMods(inst.GameDir)
                    ? "Os mods que já estão nela ficam. Se algum repetir um do pack, o Updater avisa."
                    : "Use uma instância de Minecraft " + "1.21.1 com NeoForge, vazia.", "SmallText", top: 8));
            if (await Ask("Instalar aqui", "Cancelar") != 0)
            {
                Detection.ExtraGameDirs.Remove(inst.GameDir);
                HideOverlay();
                return;
            }
            var v = ShowProgress("Instalando em " + inst.Name, "…");
            var pack = await LoadPack(v);
            var result = await Sync(inst, pack, v);
            var notes = await AfterSync(inst, pack, result, null);
            ShowDone(inst, result.Summary(), notes, result);
        });
    }
}
