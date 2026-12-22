using System;
using System.IO;
using SurvivalPlusUpdater.Launchers;
using Xunit;

namespace SurvivalPlusUpdater.Tests
{
    /// <summary>O instance.cfg do Prism: só as chaves pedidas mudam, e o arquivo continua no formato em que estava.</summary>
    public class IniFileTests : IDisposable
    {
        private readonly string dir = Path.Combine(Path.GetTempPath(), "spu-ini-" + Guid.NewGuid().ToString("N"));

        public IniFileTests() => Directory.CreateDirectory(dir);

        public void Dispose()
        {
            try { Directory.Delete(dir, true); } catch { }
        }

        [Theory]
        [InlineData("\r\n")]
        [InlineData("\n")]
        public void MantemAQuebraDeLinha(string nl)
        {
            var path = Path.Combine(dir, "instance.cfg");
            File.WriteAllText(path, "[General]" + nl + "ConfigVersion=1.3" + nl + "name=Survival-Plus" + nl + "[Outra]" + nl + "x=1" + nl);
            var ini = IniFile.Load(path);
            ini.Set("OverrideJavaArgs", "true");
            ini.Set("JvmArgs", "-XX:+UseG1GC -javaagent:.survival-plus/agente.jar");
            ini.Save();

            var esperado = "[General]" + nl + "ConfigVersion=1.3" + nl + "name=Survival-Plus" + nl + "OverrideJavaArgs=true" + nl
                + "JvmArgs=-XX:+UseG1GC -javaagent:.survival-plus/agente.jar" + nl + "[Outra]" + nl + "x=1" + nl;
            Assert.Equal(esperado, File.ReadAllText(path));
        }

        [Fact]
        public void ArquivoNovoComQuebraDoWindows()
        {
            var path = Path.Combine(dir, "novo.cfg");
            var ini = IniFile.New(path);
            ini.Set("name", "Survival Plus");
            ini.Save();
            Assert.Equal("[General]\r\nname=Survival Plus\r\n", File.ReadAllText(path));
        }

        [Fact]
        public void AspasSoQuandoPrecisa()
        {
            var path = Path.Combine(dir, "aspas.cfg");
            var ini = IniFile.New(path);
            ini.Set("JvmArgs", "-Dx=a,b");
            ini.Set("name", "Survival Plus");
            ini.Save();
            var lido = IniFile.Load(path);
            Assert.Equal("-Dx=a,b", lido.Get("JvmArgs"));
            Assert.Contains("JvmArgs=\"-Dx=a,b\"", File.ReadAllText(path));
            Assert.Contains("name=Survival Plus\r\n", File.ReadAllText(path));
        }
    }
}
