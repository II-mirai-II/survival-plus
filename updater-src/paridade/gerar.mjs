#!/usr/bin/env node
/**
 * Testes de paridade do Survival Plus Updater com o Mirai Launcher.
 *
 * Roda as funções TypeScript do próprio launcher (planSync, planKeybinds, readKeybinds, applyResourcePacks,
 * isPackCompatible, packBaseName, setOption, autoMemoryMb) sobre centenas de casos e grava entradas e saídas em
 * ../testes/paridade.json. Os testes C# (ParityTests.cs) exigem o mesmo resultado, letra por letra.
 *
 *   node updater-src/paridade/gerar.mjs [--launcher=<pasta do Mirai Launcher>]
 *
 * Rode de novo sempre que uma dessas regras mudar no launcher, e porte a mudança para o C#.
 */
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=')
const LAUNCHER = resolve(arg('launcher') ?? join(HERE, '..', '..', '..', 'Mirai Launcher'))
const OUT = join(HERE, '..', 'testes', 'paridade.json')

const require = createRequire(join(LAUNCHER, 'package.json'))
const esbuild = require('esbuild')

/* ------------------------------------------------------------------ bundle das funções do launcher */

const tmp = mkdtempSync(join(tmpdir(), 'sp-paridade-'))
const entry = join(tmp, 'entry.ts')
writeFileSync(entry, [
  `export { planKeybinds, readKeybinds } from ${JSON.stringify(join(LAUNCHER, 'src/shared/keybinds.ts'))}`,
  `export { applyResourcePacks, isPackCompatible, packBaseName, setOption, readOption } from ${JSON.stringify(join(LAUNCHER, 'src/shared/graphics.ts'))}`,
  `export { autoMemoryMb } from ${JSON.stringify(join(LAUNCHER, 'src/shared/memory.ts'))}`,
  `export { planSync } from ${JSON.stringify(join(LAUNCHER, 'src/main/modpack-core.ts'))}`
].join('\n'))
const bundle = join(tmp, 'bundle.mjs')
await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: bundle,
  alias: { '@shared': join(LAUNCHER, 'src/shared') },
  logLevel: 'error'
})
const L = await import(pathToFileURL(bundle).href)
rmSync(tmp, { recursive: true, force: true })

/* ------------------------------------------------------------------ gerador determinístico */

let seed = 20261222
const rnd = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648
  return seed / 2147483648
}
const pick = (arr) => arr[Math.floor(rnd() * arr.length)]
const chance = (p) => rnd() < p
const sample = (arr, n) => {
  const copy = [...arr]
  const out = []
  while (copy.length && out.length < n) out.push(copy.splice(Math.floor(rnd() * copy.length), 1)[0])
  return out
}

const out = { setOption: [], readKeybinds: [], planKeybinds: [], packBaseName: [], isPackCompatible: [], applyResourcePacks: [], planSync: [] }

/* ------------------------------------------------------------------ setOption */

const texts = ['', '\n', 'a:1', 'a:1\n', 'a:1\r\nb:2\r\n', 'a:1\n\nb:2\n', 'a:1\n\n\n', '\n\na:1', 'key_x:1\nkey_x:2\n', 'resourcePacks:["vanilla"]\nlang:pt_br\n', 'b:2\na:1\n\n']
for (const text of texts) for (const key of ['a', 'b', 'c', 'resourcePacks', 'key_x']) for (const value of ['', '9', '["file/x.zip"]']) {
  out.setOption.push({ text, key, value, result: L.setOption(text, key, value) })
}

/* ------------------------------------------------------------------ teclas */

const keyPool = ['key.keyboard.a', 'key.keyboard.b', 'key.keyboard.c', 'key.keyboard.g', 'key.keyboard.k', 'key.mouse.left', 'key.keyboard.unknown', 'key.keyboard.b:SHIFT', 'key.keyboard.apostrophe', 'key.keyboard.grave.accent']
const actions = ['key.jump', 'key.sneak', 'key.inventory', 'key.ftbquests.book', 'key.xaero_minimap', 'key.jei.show', 'key.jei.recipe', 'key.vehicle.up', 'key.vehicle.down', 'key.shift_hold', 'key.ping', 'Toggle Suit Flight']
const rulePrefixes = { guiOnly: ['key.jei.'], vehicleOnly: ['key.vehicle.'], shared: ['key.shift_hold'] }

for (const text of ['', 'key_key.jump:key.keyboard.space\nkey_key.sneak:key.keyboard.left.shift:NONE\n', 'lang:pt_br\nkey_:x\nkey_a\nkey_b:c:d\r\nkey_c: key.keyboard.x:NONE \n', 'key_Toggle Suit Flight:key.keyboard.g\nkey_x:1\nkey_x:2']) {
  out.readKeybinds.push({ text, result: L.readKeybinds(text) })
}

const mapOf = (acts) => Object.fromEntries(acts.map((a) => [a, pick(keyPool)]))
for (let i = 0; i < 400; i++) {
  const acts = sample(actions, 2 + Math.floor(rnd() * (actions.length - 1)))
  const target = mapOf(acts)
  const previous = chance(0.85) ? Object.fromEntries(acts.filter(() => chance(0.85)).map((a) => [a, chance(0.6) ? target[a] : pick(keyPool)])) : {}
  const current = Object.fromEntries(acts.filter(() => chance(0.9)).map((a) => [a, chance(0.5) ? (previous[a] ?? target[a]) : pick(keyPool)]))
  for (const a of acts) if (current[a] && chance(0.1)) current[a] += ':NONE'
  const rules = chance(0.8) ? rulePrefixes : {}
  out.planKeybinds.push({ current, target, previous, rules, result: L.planKeybinds(current, target, previous, rules) })
}

/* ------------------------------------------------------------------ texture packs */

const packNames = ['SodiumTranslations.zip', 'LowOnFire v26.2§8.zip', 'LowOnFire v27.0§8.zip', 'Low Shield.zip', 'Fancy Crops v1.3.zip', 'Simple Grass Flowers v2.0.0.zip', 'waystones_update_7.zip', "Icon Xaero's 1.23.zip", 'Cataclysm Reimagined v1.3.5 for NeoForge.zip', 'Mirai Controles.zip', 'Mirai Livro.zip', 'ComplementaryReimagined_r5.10.1.zip', 'Pack Ação 2.ZIP', 'r2d2 pack.zip', 'versão1.zip']
for (const n of packNames) out.packBaseName.push({ name: n, result: L.packBaseName(n) })

const metas = [
  '{"pack":{"pack_format":34,"description":"x"}}',
  '\uFEFF{"pack":{"pack_format":15}}',
  '{"pack":{"pack_format":15,"supported_formats":[15,40]}}',
  '{"pack":{"pack_format":15,"supported_formats":{"min_inclusive":30,"max_inclusive":34}}}',
  '{"pack":{"supported_formats":{"min_inclusive":null,"max_inclusive":40}}}',
  '{"pack":{"supported_formats":{"max_inclusive":40}}}',
  '{"pack":{"supported_formats":34}}',
  '{"pack":{"supported_formats":[34]}}',
  '{"pack":{"supported_formats":["30","35"]}}',
  '{"pack":{"supported_formats":[[30],35]}}',
  '{"pack":{"supported_formats":"34","pack_format":12}}',
  '{"pack":{"supported_formats":null,"pack_format":34}}',
  '{"pack":{"pack_format":"34"}}',
  '{"pack":null}',
  '{"pack":5}',
  '{}',
  'null',
  '[]',
  '42',
  'não é json',
  '{"pack":{"supported_formats":[true,"0x30"]}}'
]
for (const mcmeta of metas) for (const format of [15, 34, 48]) out.isPackCompatible.push({ mcmeta, format, result: L.isPackCompatible(mcmeta, format) })

const optionsTexts = [
  '',
  'lang:pt_br\n',
  'resourcePacks:["vanilla","mod_resources"]\n',
  'resourcePacks:["vanilla","file/LowOnFire v25§8.zip","file/Low Shield.zip"]\nincompatibleResourcePacks:["file/LowOnFire v25§8.zip"]\n',
  'resourcePacks:não é json\nincompatibleResourcePacks:[]\n',
  'resourcePacks:["vanilla","file/Mirai Livro.zip"]\nincompatibleResourcePacks:["file/Mirai Livro.zip","file/outro.zip"]\nfov:0.0\n'
]
for (let i = 0; i < 300; i++) {
  const text = pick(optionsTexts)
  const packs = sample(packNames.filter((n) => n.endsWith('.zip')), 1 + Math.floor(rnd() * 5))
  const offered = sample(packNames.map((n) => L.packBaseName(n)), Math.floor(rnd() * 4))
  const base = chance(0.5) ? ['vanilla', 'mod_resources'] : []
  const incompatible = packs.filter(() => chance(0.25))
  const r = L.applyResourcePacks(text, packs, offered, base, new Set(incompatible))
  out.applyResourcePacks.push({ text, packs, offered, base, incompatible, result: r })
}

/* ------------------------------------------------------------------ planSync */

const paths = ['mods/a.jar', 'mods/B.jar', 'mods/b.jar', 'config/x.toml', 'config/y.json', 'options.txt', 'servers.dat', 'resourcepacks/p.zip', 'config/sub/z.cfg']
const sha = () => pick(['1', '2', '3', '4']).repeat(40)
for (let i = 0; i < 400; i++) {
  const chosen = []
  for (const p of sample(paths, 1 + Math.floor(rnd() * 6))) if (!chosen.some((c) => c.toLowerCase() === p.toLowerCase())) chosen.push(p)
  const files = chosen.map((p) => ({ path: p, sha1: sha(), size: 1, ...(chance(0.3) ? { overwrite: false } : {}) }))
  const state = chance(0.8) ? { files: Object.fromEntries(sample(paths, Math.floor(rnd() * 5)).map((p) => [p, sha()])) } : null
  const local = {}
  for (const p of paths) {
    if (chance(0.3)) continue
    local[p] = chance(0.15) ? { exists: false } : { exists: true, size: 1, ...(chance(0.9) ? { sha1: sha() } : {}) }
  }
  const manifest = { formatVersion: 1, name: 'x', version: '1', minecraft: '1.21.1', neoforge: '21.1.268', files }
  const r = L.planSync(manifest, state, new Map(Object.entries(local)))
  out.planSync.push({ files, state: state?.files ?? null, local, result: { download: r.download.map((f) => f.path), remove: r.remove, kept: r.kept } })
}

/* ------------------------------------------------------------------ memória do jogo */

out.autoMemory = []
for (let mb = 2048; mb <= 65536; mb += 256) out.autoMemory.push({ totalMb: mb, result: L.autoMemoryMb(mb * 1024 ** 2) })

writeFileSync(OUT, `${JSON.stringify(out, null, 1)}\n`)
console.log(`OK: ${OUT}`)
for (const [k, v] of Object.entries(out)) console.log(`  ${k}: ${v.length} casos`)
