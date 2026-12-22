using System;
using System.IO;
using System.IO.Compression;
using System.Runtime.InteropServices;
using System.Text;
using SurvivalPlusUpdater.Core;
using Xunit;

namespace SurvivalPlusUpdater.Tests
{
    /// <summary>As peças da autoatualização que não precisam de janela: o pack que pede Updater novo, o jvm.txt e a reabertura.</summary>
    public class AutoatualizacaoTests
    {
        private static byte[] Mrpack(string meta)
        {
            using (var ms = new MemoryStream())
            {
                using (var zip = new ZipArchive(ms, ZipArchiveMode.Create, true))
                {
                    void Add(string name, string text)
                    {
                        using (var w = new StreamWriter(zip.CreateEntry(name).Open(), new UTF8Encoding(false))) w.Write(text);
                    }
                    Add("modrinth.index.json", "{\"formatVersion\":1,\"game\":\"minecraft\",\"versionId\":\"1.0.0\",\"name\":\"Survival Plus\",\"files\":[],\"dependencies\":{\"minecraft\":\"1.21.1\",\"neoforge\":\"21.1.268\"}}");
                    Add("survival-plus.json", meta);
                }
                return ms.ToArray();
            }
        }

        // A versão deste Updater nos testes é a do assembly de testes (1.0.0).
        [Theory]
        [InlineData("{\"formatVersion\":1,\"version\":\"1.0.0\"}")]
        [InlineData("{\"formatVersion\":1,\"minUpdater\":\"1.0.0\",\"version\":\"1.0.0\"}")]
        [InlineData("{\"formatVersion\":1,\"minUpdater\":\"0.9.0\",\"version\":\"1.0.0\"}")]
        public void PackAceitoPorEsteUpdater(string meta)
        {
            Assert.Equal("1.0.0", PackRelease.FromMrpack(Mrpack(meta)).Version);
        }

        [Theory]
        [InlineData("{\"formatVersion\":1,\"minUpdater\":\"1.0.1\",\"version\":\"1.0.0\"}", "1.0.1")]
        [InlineData("{\"formatVersion\":1,\"minUpdater\":\"2.0.0\",\"version\":\"1.0.0\"}", "2.0.0")]
        [InlineData("{\"formatVersion\":2,\"version\":\"1.0.0\"}", null)]
        [InlineData("{\"formatVersion\":2,\"minUpdater\":\"1.3.0\",\"version\":\"1.0.0\"}", "1.3.0")]
        public void PackPedeUpdaterMaisNovo(string meta, string needed)
        {
            var e = Assert.Throws<UpdaterTooOldException>(() => PackRelease.FromMrpack(Mrpack(meta)));
            Assert.Equal(needed, e.Needed);
        }

        /// <summary>A versão se lê mesmo de um pack que pede Updater novo (é por ela que ele decide se atualizar).</summary>
        [Fact]
        public void VersaoSemConferirFormato()
        {
            Assert.Equal("1.9.1", PackRelease.PeekVersion(Mrpack("{\"formatVersion\":9,\"minUpdater\":\"9.0.0\",\"version\":\"1.9.1\"}")));
        }

        [Fact]
        public void PackSemFormatoEhRecusado()
        {
            Assert.Throws<InvalidDataException>(() => PackRelease.FromMrpack(Mrpack("{\"version\":\"1.0.0\"}")));
        }

        [Fact]
        public void JvmTxtComEscapes()
        {
            var jvm = JvmInfo.Parse("a=1\nline.separator=\\r\\n\ncaminho=C:\\\\Usuários\\\\Programação\nvazio=\n");
            Assert.Equal("1", jvm.Get("a"));
            Assert.Equal("\r\n", jvm.Get("line.separator"));
            Assert.Equal(@"C:\Usuários\Programação", jvm.Get("caminho"));
            Assert.Equal("", jvm.Get("vazio"));
            Assert.Null(jvm.Get("falta"));
        }

        [Theory]
        // Minecraft original e CurseForge: o NeoForge vem nos argumentos do jogo.
        [InlineData("sun.java.command=cpw.mods.bootstraplauncher.BootstrapLauncher --username X --fml.neoForgeVersion 21.1.268 --fml.mcVersion 1.21.1\n", "21.1.268")]
        [InlineData("sun.java.command=x --fml.neoForgeVersion=21.1.300\n", "21.1.300")]
        // Prism: pelo caminho da biblioteca no classpath (barras do Windows escapadas no jvm.txt).
        [InlineData("sun.java.command=org.prismlauncher.EntryPoint\njava.class.path=C:\\\\libs\\\\net\\\\neoforged\\\\neoforge\\\\21.1.268\\\\neoforge-21.1.268-universal.jar;C:\\\\x.jar\n", "21.1.268")]
        [InlineData("jdk.module.path=D:/libs/net/neoforged/neoforge/21.1.270-beta/x.jar\n", "21.1.270-beta")]
        [InlineData("sun.java.command=net.minecraft.client.main.Main\n", null)]
        public void NeoForgeDoJvmTxt(string text, string expected)
        {
            Assert.Equal(expected, JvmInfo.Parse(text).NeoForgeVersion());
        }

        [Theory]
        [InlineData("--sincronizar", "--sincronizar")]
        [InlineData(@"C:\Users\Ana Maria\jogo", "\"C:\\Users\\Ana Maria\\jogo\"")]
        [InlineData(@"C:\com espaço\", "\"C:\\com espaço\\\\\"")]
        [InlineData("diz \"oi\"", "\"diz \\\"oi\\\"\"")]
        [InlineData("", "\"\"")]
        [InlineData(@"--jvm=D:\Programação\jvm.txt", @"--jvm=D:\Programação\jvm.txt")]
        public void AspasDaLinhaDeComando(string arg, string expected)
        {
            Assert.Equal(expected, CommandLine.Quote(arg));
        }

        [DllImport("shell32.dll", SetLastError = true)]
        private static extern IntPtr CommandLineToArgvW([MarshalAs(UnmanagedType.LPWStr)] string cmdLine, out int argc);

        [DllImport("kernel32.dll")]
        private static extern IntPtr LocalFree(IntPtr mem);

        /// <summary>O Windows lê a linha montada e devolve exatamente os mesmos argumentos.</summary>
        [Fact]
        public void LinhaDeComandoIdaEVolta()
        {
            var args = new[] { "--sincronizar", @"C:\Users\Ana Maria\jogo\", "--agente", @"--jvm=D:\Programação\x y\jvm.txt", "", "a\"b", @"fim\\", "--atualizado" };
            var ptr = CommandLineToArgvW("x.exe " + CommandLine.Join(args), out int argc);
            try
            {
                var back = new string[argc - 1];
                for (int i = 1; i < argc; i++) back[i - 1] = Marshal.PtrToStringUni(Marshal.ReadIntPtr(ptr, i * IntPtr.Size));
                Assert.Equal(args, back);
            }
            finally
            {
                LocalFree(ptr);
            }
        }
    }
}
