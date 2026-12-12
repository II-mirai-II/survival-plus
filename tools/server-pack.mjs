#!/usr/bin/env node
/**
 * Monta a pasta do servidor dedicado a partir de mirai-server.json (só os mods que o servidor usa).
 *
 *   node tools/server-pack.mjs              gera dist/server/
 *   node tools/server-pack.mjs <pasta>      gera em outra pasta (ex.: a pasta do servidor já instalado)
 *   node tools/server-pack.mjs --baixar     só baixa e confere os jars em .cache/jars (não mexe em pasta nenhuma)
 *
 * Copia mods/ (substitui a pasta inteira), config/ e defaultconfigs/, e completa o server.properties com o que
 * o pack recomenda (só as chaves que faltam). Não mexe em world/ nem nos arquivos do NeoForge: instale o servidor NeoForge da versão do pack uma vez e rode este script a cada
 * atualização do pack. Os downloads acontecem antes de apagar mods/: se um falhar, a pasta fica como estava.
 */
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { materialize, prefetch, readManifest, SERVER_PROPERTIES, writeServerProperties } from './lib/packfiles.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const manifest = readManifest(ROOT, 'mirai-server.json')

if (args.includes('--baixar')) {
  await prefetch(ROOT, manifest)
  console.log(`${manifest.name} ${manifest.version} (servidor): jars baixados e conferidos em .cache/jars.`)
  process.exit(0)
}

const dest = resolve(args[0] ?? resolve(ROOT, 'dist', 'server'))
const count = await materialize(ROOT, manifest, dest)
writeServerProperties(dest)
const mb = (manifest.files.reduce((s, f) => s + f.size, 0) / 1024 / 1024).toFixed(0)
console.log(`${manifest.name} ${manifest.version} (servidor): ${count} mods, ${mb} MB em ${dest}`)
console.log(`Servidor NeoForge ${manifest.neoforge} para Minecraft ${manifest.minecraft}.`)
console.log(`server.properties: ${Object.entries(SERVER_PROPERTIES).map(([k, v]) => `${k}=${v}`).join(', ')} (se ainda não estavam definidos).`)
