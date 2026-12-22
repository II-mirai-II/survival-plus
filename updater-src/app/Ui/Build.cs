using System;
using System.Diagnostics;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Media;
using SurvivalPlusUpdater.Core;

namespace SurvivalPlusUpdater.Ui
{
    /// <summary>Peças de interface montadas em código (textos, botões, chips, linha para copiar).</summary>
    public static class Build
    {
        public static T Res<T>(string key) => (T)Application.Current.FindResource(key);
        public static Brush Br(string key) => Res<Brush>(key);

        public static TextBlock Text(string text, string style = "Body", string brush = null, double top = 0, double bottom = 0)
        {
            var t = new TextBlock { Text = text, Style = Res<Style>(style), Margin = new Thickness(0, top, 0, bottom) };
            if (brush != null) t.Foreground = Br(brush);
            return t;
        }

        /// <summary>Texto com trechos em negrito: "Abra **Configurações** e…".</summary>
        public static TextBlock Rich(string text, string style = "Body", double top = 0, double bottom = 0)
        {
            var t = new TextBlock { Style = Res<Style>(style), Margin = new Thickness(0, top, 0, bottom) };
            var parts = text.Split(new[] { "**" }, StringSplitOptions.None);
            for (int i = 0; i < parts.Length; i++)
            {
                if (parts[i].Length == 0) continue;
                var run = new Run(parts[i]);
                if (i % 2 == 1)
                {
                    run.FontWeight = FontWeights.SemiBold;
                    run.Foreground = Br("Ink");
                }
                t.Inlines.Add(run);
            }
            return t;
        }

        public static Button Btn(string label, string style, Action onClick, double left = 0)
        {
            var b = new Button { Content = label, Style = Res<Style>(style), Margin = new Thickness(left, 0, 0, 0) };
            b.Click += (s, e) => onClick?.Invoke();
            return b;
        }

        public static Border Chip(string text, string fg = "Muted", string bg = "Panel2", string border = "Line")
        {
            return new Border
            {
                Style = Res<Style>("Chip"),
                Background = Br(bg),
                BorderBrush = Br(border),
                Child = new TextBlock { Text = text, FontSize = 12, FontWeight = FontWeights.Medium, Foreground = Br(fg), FontFamily = Res<FontFamily>("Sans") },
                HorizontalAlignment = HorizontalAlignment.Left,
                VerticalAlignment = VerticalAlignment.Center
            };
        }

        /// <summary>Uma linha para copiar (argumento do Java) com o botão Copiar.</summary>
        public static FrameworkElement CopyLine(string value)
        {
            var grid = new Grid { Margin = new Thickness(0, 8, 0, 4) };
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            var box = new TextBox { Text = value, Style = Res<Style>("CopyBox") };
            grid.Children.Add(box);
            Button copy = null;
            copy = Btn("Copiar", "SecondaryButton", () =>
            {
                try
                {
                    Clipboard.SetText(value);
                    copy.Content = "Copiado ✓";
                }
                catch
                {
                    box.Focus();
                    box.SelectAll();
                }
            }, 8);
            Grid.SetColumn(copy, 1);
            grid.Children.Add(copy);
            return grid;
        }

        public static StackPanel Row(params UIElement[] children)
        {
            var p = new StackPanel { Orientation = Orientation.Horizontal };
            foreach (var c in children) p.Children.Add(c);
            return p;
        }

        public static void OpenUrl(string url)
        {
            try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); }
            catch (Exception e) { Log.Info("não abriu " + url + ": " + e.Message); }
        }

        /// <summary>Abre a pasta no Explorer.</summary>
        public static void OpenFolder(string dir)
        {
            try { Process.Start(new ProcessStartInfo(dir) { UseShellExecute = true }); }
            catch (Exception e) { Log.Info("não abriu " + dir + ": " + e.Message); }
        }
    }
}
