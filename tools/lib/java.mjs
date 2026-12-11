/** Java 21 (Temurin) em .cache/java21, compartilhado pelos testes de servidor e de cliente. */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { openZip } from './zip.mjs'

export const WIN = process.platform === 'win32'
export const UA = { 'User-Agent': 'mirai-pack-builder/0.1' }

export async function download(url, dest) {
  const res = await fetch(url, { headers: UA, redirect: 'follow' })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  mkdirSync(dirname(dest), { recursive: true })
  writeFileSync(dest, Buffer.from(await res.arrayBuffer()))
}

export function extractZip(zipPath, dest) {
  const zip = openZip(readFileSync(zipPath))
  for (const name of zip.names()) {
    if (name.endsWith('/')) continue
    const out = resolve(dest, name)
    if (!out.startsWith(resolve(dest))) throw new Error(`caminho inseguro no zip: ${name}`)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, zip.read(name), { mode: /\/bin\//.test(name) ? 0o755 : 0o644 })
  }
}

/** Caminho do java (ou javaw, sem console, com gui=true no Windows). */
export async function ensureJava(cache, { gui = false } = {}) {
  const dir = join(cache, 'java21')
  const exe = WIN ? (gui ? 'javaw.exe' : 'java.exe') : 'java'
  const find = () => existsSync(dir) && readdirSync(dir).map((d) => join(dir, d, 'bin', exe)).find(existsSync)
  if (find()) return find()
  if (!WIN) throw new Error('Baixe um Java 21 em .cache/java21/<pasta>/bin/java (download automático só no Windows).')
  console.log('Baixando Java 21 (Temurin)...')
  const zip = join(cache, 'java21.zip')
  await download('https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jre/hotspot/normal/eclipse', zip)
  extractZip(zip, dir)
  rmSync(zip)
  return find()
}
