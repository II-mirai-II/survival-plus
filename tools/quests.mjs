#!/usr/bin/env node
/**
 * Gera só o livro de quests (config/ftbquests/quests/), sem resolver os mods de novo: serve para escrever quests
 * rápido. Usa os jars que o build já deixou em .cache/jars (pelo mods.lock.json) e os de mods/.
 * O build completo (node tools/build.mjs) faz a mesma coisa antes de montar os manifestos.
 *
 *   node tools/quests.mjs              gera e valida
 *   node tools/quests.mjs --no-check   gera sem conferir os ids no pack
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildQuests } from './lib/quests.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CHECK = !process.argv.includes('--no-check')
const cfg = JSON.parse(readFileSync(join(ROOT, 'pack.config.json'), 'utf8'))
const lock = JSON.parse(readFileSync(join(ROOT, 'mods.lock.json'), 'utf8'))
const errors = []
const warnings = []

function* jars() {
  for (const m of lock.mods) {
    if (m.type !== 'mod' || m.side === 'cliente') continue
    const p = join(ROOT, '.cache', 'jars', `${m.sha1}.jar`)
    if (existsSync(p)) yield readFileSync(p)
    else warnings.push(`${m.title}: jar fora do cache (rode node tools/build.mjs uma vez); os ids dele não foram conferidos.`)
  }
  const dir = join(ROOT, 'mods')
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith('.jar'))) yield readFileSync(join(dir, f))
}

await buildQuests(ROOT, { mc: cfg.minecraft, jars: CHECK ? jars() : null, errors, warnings })
if (warnings.length) console.log(`\nAVISOS (${warnings.length}):\n${[...new Set(warnings)].map((w) => '  - ' + w).join('\n')}`)
if (errors.length) {
  console.log(`\nERROS (${errors.length}):\n${[...new Set(errors)].map((e) => '  - ' + e).join('\n')}`)
  process.exitCode = 1
} else console.log('\nOK.')
