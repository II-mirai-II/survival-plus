using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using SurvivalPlusUpdater.Core;
using Xunit;

namespace SurvivalPlusUpdater.Tests
{
    /// <summary>A sincronização de ponta a ponta numa pasta temporária, sem rede (todo arquivo vem embutido).</summary>
    public class SyncerTests : IDisposable
    {
        private readonly string dir = Path.Combine(Path.GetTempPath(), "sp-updater-teste-" + Guid.NewGuid().ToString("N").Substring(0, 8));

        public void Dispose()
        {
            try { Directory.Delete(dir, true); } catch { }
        }

        private static byte[] Text(string s) => new UTF8Encoding(false).GetBytes(s);

        /// <summary>Um jar mínimo com o neoforge.mods.toml de um mod.</summary>
        private static byte[] Jar(string modId, string extra = "")
        {
            using (var ms = new MemoryStream())
            {
                using (var zip = new ZipArchive(ms, ZipArchiveMode.Create, true))
                {
                    var e = zip.CreateEntry("META-INF/neoforge.mods.toml");
                    using (var w = new StreamWriter(e.Open()))
                        w.Write("modLoader=\"javafml\"\n[[mods]]\nmodId=\"" + modId + "\"\nversion=\"" + extra + "\"\n[[dependencies." + modId + "]]\nmodId=\"neoforge\"\n");
                }
                return ms.ToArray();
            }
        }

        private static PackFile F(string path, byte[] content, bool firstOnly = false) =>
            new PackFile { Path = path, Content = content, Size = content.Length, Sha1 = FileUtil.Sha1(content), FirstOnly = firstOnly };

        private static PackRelease Pack(string version, params PackFile[] files)
        {
            var p = new PackRelease { Name = "Survival Plus", Version = version, Minecraft = "1.21.1", NeoForge = "21.1.268", Files = files.ToList() };
            foreach (var f in files)
            {
                if (!p.Known.TryGetValue(f.Path, out var set)) p.Known[f.Path] = set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                set.Add(f.Sha1);
            }
            return p;
        }

        private static void AddKnown(PackRelease p, PackRelease older)
        {
            foreach (var kv in older.Known)
            {
                if (!p.Known.TryGetValue(kv.Key, out var set)) p.Known[kv.Key] = set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                set.UnionWith(kv.Value);
            }
        }

        private Task<SyncResult> Sync(PackRelease pack) => Syncer.Run(new SyncOptions { GameDir = dir, Pack = pack, Launcher = "teste" });

        private string Read(string rel) => File.ReadAllText(Path.Combine(dir, rel.Replace('/', '\\')));
        private bool Has(string rel) => File.Exists(Path.Combine(dir, rel.Replace('/', '\\')));

        private static PackRelease V1() => Pack("1.0.0",
            F("mods/a-1.jar", Jar("a", "1")),
            F("mods/b-1.jar", Jar("b", "1")),
            F("config/gerenciada.toml", Text("x=1\n")),
            F("config/livre.toml", Text("y=1\n"), firstOnly: true),
            F("config/sai.toml", Text("z=1\n"), firstOnly: true),
            F("options.txt", Text("lang:pt_br\nkey_key.a:key.keyboard.a\nkey_key.b:key.keyboard.b\n"), firstOnly: true));

        private static PackRelease V2()
        {
            var p = Pack("1.1.0",
                F("mods/a-2.jar", Jar("a", "2")),
                F("mods/b-1.jar", Jar("b", "1")),
                F("mods/c-1.jar", Jar("c", "1")),
                F("config/gerenciada.toml", Text("x=2\n")),
                F("config/livre.toml", Text("y=2\n"), firstOnly: true),
                F("options.txt", Text("lang:pt_br\nkey_key.a:key.keyboard.g\nkey_key.b:key.keyboard.b\n"), firstOnly: true));
            AddKnown(p, V1());
            return p;
        }

        [Fact]
        public async Task InstalacaoNova()
        {
            var r = await Sync(V1());
            Assert.True(r.Fresh);
            Assert.Equal(6, r.Added);
            Assert.True(Has("mods/a-1.jar"));
            Assert.Equal("y=1\n", Read("config/livre.toml"));
            var st = InstanceState.Load(dir);
            Assert.Equal("1.0.0", st.Version);
            Assert.Equal(6, st.Files.Count);
            Assert.False(Directory.Exists(Path.Combine(dir, ".survival-plus", "baixando")));
        }

        [Fact]
        public async Task AtualizacaoRespeitaOJogador()
        {
            await Sync(V1());
            File.WriteAllText(Path.Combine(dir, "config", "livre.toml"), "y=meu\n");
            File.WriteAllText(Path.Combine(dir, "config", "sai.toml"), "z=meu\n");
            File.WriteAllBytes(Path.Combine(dir, "mods", "meu-mod.jar"), Jar("meu"));

            var r = await Sync(V2());

            Assert.False(Has("mods/a-1.jar"));
            Assert.True(Has("mods/a-2.jar"));
            Assert.True(Has("mods/c-1.jar"));
            Assert.Equal("x=2\n", Read("config/gerenciada.toml"));    // gerenciada: troca
            Assert.Equal("y=meu\n", Read("config/livre.toml"));      // primeira: fica a do jogador
            Assert.Equal("z=meu\n", Read("config/sai.toml"));        // saiu do pack, mas o jogador mexeu: fica
            Assert.True(Has("mods/meu-mod.jar"));                    // mod do jogador: fica
            Assert.Contains("meu-mod.jar", r.PlayerMods);
            Assert.Equal(1, r.Removed);                              // a-1.jar
            Assert.True(File.Exists(Path.Combine(r.BackupDir, "mods", "a-1.jar")));
            Assert.True(File.Exists(Path.Combine(r.BackupDir, "config", "gerenciada.toml")));
            // Teclas: o jogador não mexeu, então recebe o mapa novo? Sem mapa no pack, nada muda no options.txt.
            Assert.Contains("key_key.a:key.keyboard.a", Read("options.txt"));

            var again = await Sync(V2());
            Assert.False(again.ChangedAnything);
            Assert.Null(again.BackupDir);
        }

        [Fact]
        public async Task SemEstadoReconheceOQueEDoPack()
        {
            await Sync(V1());
            File.Delete(InstanceState.PathOf(dir)); // como uma instância importada só pelo .mrpack
            File.WriteAllText(Path.Combine(dir, "config", "sai.toml"), "z=meu\n");

            var r = await Sync(V2());

            Assert.False(Has("mods/a-1.jar"));                       // reconhecido pelo sha1 publicado: sai
            Assert.Equal("z=meu\n", Read("config/sai.toml"));        // mexido: fica
            Assert.Empty(r.PlayerMods);
            Assert.Equal("1.1.0", InstanceState.Load(dir).Version);
        }

        [Fact]
        public async Task ModDesligadoContinuaDesligado()
        {
            await Sync(V1());
            File.Move(Path.Combine(dir, "mods", "a-1.jar"), Path.Combine(dir, "mods", "a-1.jar.disabled"));
            File.Move(Path.Combine(dir, "mods", "b-1.jar"), Path.Combine(dir, "mods", "b-1.jar.disabled"));

            var r = await Sync(V2());

            Assert.False(Has("mods/a-2.jar"));
            Assert.True(Has("mods/a-2.jar.disabled"));               // versão nova do mesmo mod, desligada
            Assert.False(Has("mods/a-1.jar.disabled"));
            Assert.True(Has("mods/b-1.jar.disabled"));               // mesma versão: continua desligado
            Assert.False(Has("mods/b-1.jar"));
            Assert.Contains("b-1.jar", r.DisabledKept);
        }

        [InlineData(FileShare.None)] // travado até para ler: para já na conferência
        [InlineData(FileShare.Read)] // dá para ler mas não para mover: a config já foi para o backup e tem de voltar
        [Theory]
        public async Task ArquivoTravadoDesfazTudo(FileShare share)
        {
            await Sync(V1());
            var before = Read("config/gerenciada.toml");
            using (new FileStream(Path.Combine(dir, "mods", "a-1.jar"), FileMode.Open, FileAccess.Read, share))
            {
                await Assert.ThrowsAsync<FileLockedException>(() => Sync(V2()));
            }
            Assert.Equal(before, Read("config/gerenciada.toml"));
            Assert.True(Has("mods/a-1.jar"));
            Assert.False(Has("mods/a-2.jar"));
            Assert.Equal("1.0.0", InstanceState.Load(dir).Version);
            Assert.False(Directory.Exists(Path.Combine(dir, ".survival-plus", "baixando")));
        }

        [Fact]
        public async Task ModRepetidoEAvisado()
        {
            await Sync(V1());
            File.WriteAllBytes(Path.Combine(dir, "mods", "a-outra-versao.jar"), Jar("a", "9"));
            var r = await Sync(V2());
            Assert.Single(r.Duplicates);
            Assert.Equal("a", r.Duplicates[0].ModId);
            Assert.Equal("a-2.jar", r.Duplicates[0].PackJar);
            Syncer.MovePlayerJar(dir, "a-outra-versao.jar");
            Assert.True(Has("mods-desativados/a-outra-versao.jar"));
        }

        [Fact]
        public async Task TeclasSemRegistroPelaRevisaoMaisParecida()
        {
            var rev1 = new Dictionary<string, string> { ["key.a"] = "key.keyboard.a", ["key.b"] = "key.keyboard.b", ["key.c"] = "key.keyboard.c" };
            var rev2 = new Dictionary<string, string> { ["key.a"] = "key.keyboard.g", ["key.b"] = "key.keyboard.b", ["key.c"] = "key.keyboard.c" };
            var v1 = V1();
            v1.Files.RemoveAll(f => f.Path == "options.txt");
            v1.Files.Add(F("options.txt", Text("lang:pt_br\nkey_key.a:key.keyboard.a\nkey_key.b:key.keyboard.b\nkey_key.c:key.keyboard.c\n"), true));
            await Sync(v1);
            File.Delete(InstanceState.PathOf(dir));
            // O jogador trocou a tecla b (o pack não mexeu nela) e deixou a e c.
            var opts = Path.Combine(dir, "options.txt");
            File.WriteAllText(opts, File.ReadAllText(opts).Replace("key_key.b:key.keyboard.b", "key_key.b:key.keyboard.k"));

            var v2 = V2();
            v2.Keybinds = new KeybindsMap { Revision = 2, Keys = rev2, Baseline = new Dictionary<string, string>() };
            v2.KeybindsHistory[1] = rev1;
            v2.KeybindsHistory[2] = rev2;
            await Sync(v2);

            var text = Read("options.txt");
            Assert.Contains("key_key.a:key.keyboard.g", text);  // o pack mudou a: recebe a nova
            Assert.Contains("key_key.b:key.keyboard.k", text);  // a do jogador fica
            Assert.Equal(2, InstanceState.Load(dir).KeysRevision);
        }

        [Fact]
        public void LeOMrpackPublicadoSeExistir()
        {
            // O .mrpack gerado pelo tools/mrpack-export.mjs (se já houver um nesta máquina).
            var mrpack = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "..", "..", "..", "..", ".cache", "modpack", "Survival-Plus.mrpack"));
            if (!File.Exists(mrpack)) return;
            var pack = PackRelease.FromMrpack(File.ReadAllBytes(mrpack));
            Assert.Equal("1.21.1", pack.Minecraft);
            Assert.Contains(pack.Files, f => f.Path == "options.txt" && f.FirstOnly);
            Assert.Contains(pack.Files, f => f.Path == "CustomSkinLoader/ExtraList/SurvivalPlus.json" && !f.FirstOnly);
            Assert.Contains(pack.Files, f => f.Path.StartsWith("mods/souldebt", StringComparison.OrdinalIgnoreCase));
            Assert.NotNull(pack.Keybinds);
            Assert.NotEmpty(pack.KnownJarHashes);
            Assert.All(pack.Files.Where(f => f.Content == null), f => Assert.All(f.Urls, u => Assert.True(Downloader.IsAllowed(new Uri(u)), u)));
        }
    }
}
