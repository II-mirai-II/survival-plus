using System;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;

namespace SurvivalPlusUpdater.Ui
{
    /// <summary>
    /// Fundo vivo, o mesmo do Mirai Launcher (src/renderer/components/Backdrop.tsx): duas luzes em degradê que derivam,
    /// a grade sutil de 48 px e 18 blocos que sobem devagar. A 30 quadros por segundo, para quase não gastar.
    /// </summary>
    public sealed class Backdrop : Canvas
    {
        private const int FrameRate = 30;
        /// <summary>Os blocos que sobem (a janelinha do Jogar fica só com as luzes).</summary>
        public bool Blocks { get; set; } = true;
        private readonly Ellipse blobA = new Ellipse();
        private readonly Ellipse blobB = new Ellipse();
        private readonly Rectangle grid = new Rectangle();
        private readonly List<Rectangle> squares = new List<Rectangle>();
        private readonly List<Storyboard> running = new List<Storyboard>();
        private double builtHeight = -1;

        public Backdrop()
        {
            IsHitTestVisible = false;
            ClipToBounds = true;
            Focusable = false;

            var accent = (Color)ColorConverter.ConvertFromString("#8B7BFF");
            var teal = (Color)ColorConverter.ConvertFromString("#4FD1C5");
            blobA.Fill = Glow(accent, 0x40);
            blobB.Fill = Glow(teal, 0x26);
            Children.Add(blobA);
            Children.Add(blobB);

            grid.Fill = GridBrush();
            grid.Opacity = 0.05;
            grid.OpacityMask = new RadialGradientBrush
            {
                Center = new Point(0.5, 0.4),
                GradientOrigin = new Point(0.5, 0.4),
                RadiusX = 0.72,
                RadiusY = 0.72,
                GradientStops = { new GradientStop(Colors.Black, 0.14), new GradientStop(Colors.Transparent, 1) }
            };
            Children.Add(grid);

            SizeChanged += (s, e) => Layout(e.NewSize);
            Loaded += (s, e) => Layout(RenderSize);
            Unloaded += (s, e) => Stop();
        }

        private static Brush Glow(Color c, byte alpha)
        {
            var b = new RadialGradientBrush
            {
                GradientStops =
                {
                    new GradientStop(Color.FromArgb(alpha, c.R, c.G, c.B), 0),
                    new GradientStop(Color.FromArgb((byte)(alpha * 0.55), c.R, c.G, c.B), 0.45),
                    new GradientStop(Color.FromArgb(0, c.R, c.G, c.B), 1)
                }
            };
            b.Freeze();
            return b;
        }

        private static Brush GridBrush()
        {
            var lines = new GeometryGroup();
            lines.Children.Add(new RectangleGeometry(new Rect(0, 0, 1, 48)));
            lines.Children.Add(new RectangleGeometry(new Rect(0, 0, 48, 1)));
            var drawing = new GeometryDrawing(Brushes.White, null, lines);
            var brush = new DrawingBrush(drawing)
            {
                TileMode = TileMode.Tile,
                Viewport = new Rect(0, 0, 48, 48),
                ViewportUnits = BrushMappingMode.Absolute,
                Viewbox = new Rect(0, 0, 48, 48),
                ViewboxUnits = BrushMappingMode.Absolute
            };
            brush.Freeze();
            return brush;
        }

        /// <summary>Mesmo sorteio fixo do launcher (para os blocos não mudarem de lugar).</summary>
        private static double R(int i, int n)
        {
            var x = Math.Sin(i * 12.9898 + n * 78.233) * 43758.5453;
            return x - Math.Floor(x);
        }

        private void Layout(Size size)
        {
            if (size.Width <= 0 || size.Height <= 0) return;
            double w = size.Width, h = size.Height;
            grid.Width = w;
            grid.Height = h;

            // -top-[25vh] -left-[15vw] h-[70vh] w-[60vw]; a luz se espalha além da elipse (o blur de 120 px do launcher).
            Place(blobA, -0.15 * w - 120, -0.25 * h - 120, 0.60 * w + 240, 0.70 * h + 240);
            Place(blobB, w - 0.55 * w + 0.15 * w - 120, h - 0.70 * h + 0.30 * h - 120, 0.55 * w + 240, 0.70 * h + 240);

            if (Math.Abs(h - builtHeight) < 40 && running.Count > 0)
            {
                for (int i = 0; i < squares.Count; i++) SetLeft(squares[i], R(i, 1) * w);
                return;
            }
            builtHeight = h;
            Stop();
            Drift(blobA, 0);
            Drift(blobB, -11);
            if (Blocks) BuildBlocks(w, h);
        }

        private static void Place(FrameworkElement e, double x, double y, double width, double height)
        {
            SetLeft(e, x);
            SetTop(e, y);
            e.Width = Math.Max(1, width);
            e.Height = Math.Max(1, height);
        }

        /// <summary>drift: 22 s, vai e volta, desloca 4%/3% e cresce 8%.</summary>
        private void Drift(Ellipse blob, double delaySeconds)
        {
            var scale = new ScaleTransform(1, 1);
            var move = new TranslateTransform();
            var group = new TransformGroup { Children = { scale, move } };
            blob.RenderTransformOrigin = new Point(0.5, 0.5);
            blob.RenderTransform = group;
            var ease = new SineEase { EasingMode = EasingMode.EaseInOut };
            var sb = new Storyboard { RepeatBehavior = RepeatBehavior.Forever, AutoReverse = true };
            Timeline.SetDesiredFrameRate(sb, FrameRate);
            var sx = new DoubleAnimation(1.08, TimeSpan.FromSeconds(11)) { EasingFunction = ease };
            var sy = new DoubleAnimation(1.08, TimeSpan.FromSeconds(11)) { EasingFunction = ease };
            var tx = new DoubleAnimation(0.04 * blob.Width, TimeSpan.FromSeconds(11)) { EasingFunction = ease };
            var ty = new DoubleAnimation(0.03 * blob.Height, TimeSpan.FromSeconds(11)) { EasingFunction = ease };
            Target(sb, sx, blob, "(UIElement.RenderTransform).(TransformGroup.Children)[0].(ScaleTransform.ScaleX)");
            Target(sb, sy, blob, "(UIElement.RenderTransform).(TransformGroup.Children)[0].(ScaleTransform.ScaleY)");
            Target(sb, tx, blob, "(UIElement.RenderTransform).(TransformGroup.Children)[1].(TranslateTransform.X)");
            Target(sb, ty, blob, "(UIElement.RenderTransform).(TransformGroup.Children)[1].(TranslateTransform.Y)");
            Begin(sb, -delaySeconds);
        }

        private static void Target(Storyboard sb, Timeline a, DependencyObject target, string path)
        {
            Storyboard.SetTarget(a, target);
            Storyboard.SetTargetProperty(a, new PropertyPath(path));
            sb.Children.Add(a);
        }

        private void Begin(Storyboard sb, double offsetSeconds)
        {
            sb.Begin(this, true);
            if (offsetSeconds > 0) sb.Seek(this, TimeSpan.FromSeconds(offsetSeconds), TimeSeekOrigin.BeginTime);
            running.Add(sb);
        }

        /// <summary>ascend: sobe 110% da altura girando 90°, aparece em 15% e some depois de 85% do caminho.</summary>
        private void BuildBlocks(double w, double h)
        {
            foreach (var s in squares) Children.Remove(s);
            squares.Clear();
            var accent = new SolidColorBrush((Color)ColorConverter.ConvertFromString("#8B7BFF"));
            var teal = new SolidColorBrush((Color)ColorConverter.ConvertFromString("#4FD1C5"));
            accent.Freeze();
            teal.Freeze();
            for (int i = 0; i < 18; i++)
            {
                double size = 4 + Math.Round(R(i, 2) * 9);
                double duration = 22 + R(i, 3) * 26;
                double delay = R(i, 4) * 40;
                double opacity = 0.12 + R(i, 5) * 0.28;
                var rect = new Rectangle
                {
                    Width = size,
                    Height = size,
                    RadiusX = 3,
                    RadiusY = 3,
                    Fill = R(i, 6) > 0.6 ? teal : accent,
                    Opacity = 0,
                    RenderTransformOrigin = new Point(0.5, 0.5),
                    RenderTransform = new TransformGroup { Children = { new RotateTransform(0), new TranslateTransform(0, 0) } }
                };
                SetLeft(rect, R(i, 1) * w);
                SetTop(rect, h + 24 - size);
                Children.Add(rect);
                squares.Add(rect);

                var d = TimeSpan.FromSeconds(duration);
                var sb = new Storyboard { RepeatBehavior = RepeatBehavior.Forever, Duration = d };
                Timeline.SetDesiredFrameRate(sb, FrameRate);
                Target(sb, new DoubleAnimation(0, 90, d), rect, "(UIElement.RenderTransform).(TransformGroup.Children)[0].(RotateTransform.Angle)");
                Target(sb, new DoubleAnimation(0, -1.1 * h, d), rect, "(UIElement.RenderTransform).(TransformGroup.Children)[1].(TranslateTransform.Y)");
                var fade = new DoubleAnimationUsingKeyFrames { Duration = d };
                fade.KeyFrames.Add(new LinearDoubleKeyFrame(0, KeyTime.FromPercent(0)));
                fade.KeyFrames.Add(new LinearDoubleKeyFrame(opacity, KeyTime.FromPercent(0.15)));
                fade.KeyFrames.Add(new LinearDoubleKeyFrame(opacity, KeyTime.FromPercent(0.85)));
                fade.KeyFrames.Add(new LinearDoubleKeyFrame(0, KeyTime.FromPercent(1)));
                Target(sb, fade, rect, "Opacity");
                Begin(sb, delay % duration);
            }
        }

        private void Stop()
        {
            foreach (var sb in running)
            {
                try { sb.Stop(this); sb.Remove(this); } catch { }
            }
            running.Clear();
        }
    }
}
