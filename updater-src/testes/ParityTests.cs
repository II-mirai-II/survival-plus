using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using SurvivalPlusUpdater.Core;
using Xunit;

namespace SurvivalPlusUpdater.Tests
{
    /// <summary>
    /// As regras portadas do Mirai Launcher saem iguais às do TypeScript. Os casos e as respostas esperadas vêm de
    /// updater-src/paridade/gerar.mjs, que roda as funções do próprio launcher.
    /// </summary>
    public class ParityTests
    {
        private static readonly object Data = Json.Parse(File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "paridade.json")));

        private static List<object> Cases(string name) => Json.Arr(Json.Get(Data, name));

        private static Dictionary<string, string> Map(object o) => Json.StringMap(o, null) ?? new Dictionary<string, string>();

        private static List<string> List(object o) => (Json.Arr(o) ?? new List<object>()).Cast<string>().ToList();

        private static string Pairs(IDictionary<string, string> d) => string.Join(" | ", d.Select(kv => kv.Key + "=" + kv.Value));

        [Fact]
        public void SetOption()
        {
            var cases = Cases("setOption");
            Assert.NotEmpty(cases);
            for (int i = 0; i < cases.Count; i++)
            {
                var c = cases[i];
                Assert.True(Json.Str(c, "result") == Options.Set(Json.Str(c, "text"), Json.Str(c, "key"), Json.Str(c, "value")), "caso " + i);
            }
        }

        [Fact]
        public void AutoMemory()
        {
            var cases = Cases("autoMemory");
            Assert.NotEmpty(cases);
            foreach (var c in cases)
            {
                long total = Json.Long(c, "totalMb").Value;
                Assert.True(Json.Long(c, "result") == SystemInfo.AutoMemoryMb((ulong)total * 1024 * 1024), total + " MB");
            }
        }

        [Fact]
        public void ReadKeybinds()
        {
            foreach (var c in Cases("readKeybinds"))
                Assert.Equal(Pairs(Map(Json.Get(c, "result"))), Pairs(Keybinds.Read(Json.Str(c, "text"))));
        }

        [Fact]
        public void PlanKeybinds()
        {
            var cases = Cases("planKeybinds");
            Assert.NotEmpty(cases);
            for (int i = 0; i < cases.Count; i++)
            {
                var c = cases[i];
                var rulesRaw = Json.Get(c, "rules");
                var rules = new Keybinds.Rules
                {
                    GuiOnly = Json.Strings(rulesRaw, "guiOnly"),
                    VehicleOnly = Json.Strings(rulesRaw, "vehicleOnly"),
                    Shared = Json.Strings(rulesRaw, "shared")
                };
                var plan = Keybinds.PlanKeys(Map(Json.Get(c, "current")), Map(Json.Get(c, "target")), Map(Json.Get(c, "previous")), rules);
                var r = Json.Get(c, "result");
                Assert.True(Pairs(Map(Json.Get(r, "set"))) == Pairs(plan.Set), "caso " + i + " set: " + Pairs(plan.Set));
                Assert.Equal(List(Json.Get(r, "kept")), plan.Kept);
                Assert.Equal(List(Json.Get(r, "overridden")), plan.Overridden);
                Assert.Equal(List(Json.Get(r, "conflicts")), plan.Conflicts);
                Assert.Equal(List(Json.Get(r, "unbound")), plan.UnboundActions);
            }
        }

        [Fact]
        public void PackBaseName()
        {
            foreach (var c in Cases("packBaseName"))
                Assert.Equal(Json.Str(c, "result"), ResourcePacks.BaseName(Json.Str(c, "name")));
        }

        [Fact]
        public void IsPackCompatible()
        {
            var cases = Cases("isPackCompatible");
            for (int i = 0; i < cases.Count; i++)
            {
                var c = cases[i];
                var expected = (bool)Json.Get(c, "result");
                Assert.True(expected == ResourcePacks.IsCompatible(Json.Str(c, "mcmeta"), (int)Json.Long(c, "format")), "caso " + i + ": " + Json.Str(c, "mcmeta") + " / " + Json.Long(c, "format"));
            }
        }

        [Fact]
        public void ApplyResourcePacks()
        {
            var cases = Cases("applyResourcePacks");
            Assert.NotEmpty(cases);
            for (int i = 0; i < cases.Count; i++)
            {
                var c = cases[i];
                var r = ResourcePacks.Apply(Json.Str(c, "text"), List(Json.Get(c, "packs")), List(Json.Get(c, "offered")), List(Json.Get(c, "base")), new HashSet<string>(List(Json.Get(c, "incompatible"))));
                var e = Json.Get(c, "result");
                Assert.True(Json.Str(e, "text") == r.Text, "caso " + i + " texto:\n" + r.Text);
                Assert.Equal(List(Json.Get(e, "offered")), r.Offered);
                Assert.Equal(List(Json.Get(e, "added")), r.Added);
                var renamed = (Json.Arr(Json.Get(e, "renamed")) ?? new List<object>()).Select(p => List(p)).Select(p => p[0] + ">" + p[1]).ToList();
                Assert.Equal(renamed, r.Renamed.Select(p => p.Key + ">" + p.Value).ToList());
            }
        }

        [Fact]
        public void PlanSync()
        {
            var cases = Cases("planSync");
            Assert.NotEmpty(cases);
            for (int i = 0; i < cases.Count; i++)
            {
                var c = cases[i];
                var files = Json.Arr(Json.Get(c, "files")).Select(f => new PackFile
                {
                    Path = Json.Str(f, "path"),
                    Sha1 = Json.Str(f, "sha1"),
                    Size = Json.Long(f, "size") ?? 0,
                    FirstOnly = Json.Get(f, "overwrite") is bool b && !b
                }).ToList();
                var previous = Map(Json.Get(c, "state"));
                var local = new Dictionary<string, LocalFile>();
                foreach (var kv in Json.Obj(Json.Get(c, "local")))
                    local[kv.Key] = new LocalFile { Exists = (bool)Json.Get(kv.Value, "exists"), Size = Json.Long(kv.Value, "size"), Sha1 = Json.Str(kv.Value, "sha1") };
                var plan = SyncPlanner.Plan(files, previous, local);
                var e = Json.Get(c, "result");
                Assert.True(string.Join(",", List(Json.Get(e, "download"))) == string.Join(",", plan.Download.Select(f => f.Path)), "caso " + i + " download");
                Assert.True(string.Join(",", List(Json.Get(e, "remove"))) == string.Join(",", plan.Remove), "caso " + i + " remove");
                Assert.True(string.Join(",", List(Json.Get(e, "kept"))) == string.Join(",", plan.Kept), "caso " + i + " kept");
            }
        }
    }
}
