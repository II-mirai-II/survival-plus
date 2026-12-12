#!/usr/bin/env node
/**
 * Baixa para mods/ os jars dos mods que só existem no CurseForge (entradas "manual" do pack.config.json).
 * Entradas com "local": true (mods compilados por nós) são só conferidas: o jar vem do build do próprio mod.
 *
 *   node tools/cf-fetch.mjs            baixa o que falta
 *   node tools/cf-fetch.mjs --update   troca pelo arquivo mais novo da versão do pack (Minecraft + NeoForge)
 *
 * A lista de arquivos vem do CFWidget; o jar vem do CDN público do CurseForge (forgecdn), sem conta.
 * O tamanho baixado tem de bater com o publicado. Depois rode node tools/build.mjs.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const UPDATE = process.argv.includes('--update')
const UA = { 'User-Agent': 'mirai-pack-builder/0.1' }
const cfg = JSON.parse(readFileSync(join(ROOT, 'pack.config.json'), 'utf8'))
const modsDir = join(ROOT, 'mods')
mkdirSync(modsDir, { recursive: true })

let failed = 0
for (const entry of cfg.manual ?? []) {
  const current = readdirSync(modsDir).filter((f) => f.toLowerCase().includes(entry.match.toLowerCase()))
  // Mod compilado por nós: não existe no CurseForge, o jar é copiado à mão para mods/.
  if (entry.local) {
    console.log(`${entry.name}: mod local (${current.join(', ') || 'jar FALTANDO em mods/'}); compile em ${entry.page ?? 'seu repositório'}.`)
    if (!current.length) failed++
    continue
  }
  if (current.length && !UPDATE) {
    console.log(`${entry.name}: já está em mods/ (${current.join(', ')})`)
    continue
  }
  const res = await fetch(`https://api.cfwidget.com/minecraft/mc-mods/${entry.curseforge}`, { headers: UA })
  const data = res.ok ? await res.json().catch(() => null) : null
  const files = (data?.files ?? [])
    .filter((f) => f.versions?.includes(cfg.minecraft) && f.versions?.some((v) => /^neoforge$/i.test(v)))
    .filter((f) => f.type === 'release' || f.type === 'beta')
    .sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at))
  const file = files.find((f) => f.type === 'release') ?? files[0]
  if (!file) {
    console.log(`${entry.name}: sem arquivo ${cfg.minecraft} NeoForge no CurseForge (ou o CFWidget não respondeu).`)
    failed++
    continue
  }
  if (current.includes(file.name)) {
    console.log(`${entry.name}: já na versão mais nova (${file.name})`)
    continue
  }
  const url = `https://mediafilez.forgecdn.net/files/${Math.floor(file.id / 1000)}/${file.id % 1000}/${encodeURIComponent(file.name)}`
  const jar = await fetch(url, { headers: UA })
  const buf = jar.ok ? Buffer.from(await jar.arrayBuffer()) : null
  if (!buf || buf.length !== file.filesize) {
    console.log(`${entry.name}: download falhou (${jar.status}, ${buf?.length ?? 0} de ${file.filesize} bytes).`)
    failed++
    continue
  }
  for (const old of current) rmSync(join(modsDir, old))
  writeFileSync(join(modsDir, file.name), buf)
  console.log(`${entry.name}: ${file.name}${current.length ? ` (substituiu ${current.join(', ')})` : ''}`)
}
if (failed) process.exitCode = 1
else if (existsSync(modsDir)) console.log('\nPronto. Rode node tools/build.mjs.')
