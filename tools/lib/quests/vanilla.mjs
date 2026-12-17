/**
 * Arquivos do Minecraft puro que o gerador de quests precisa para validar ids e dar nomes: o client.jar (itens,
 * entidades, conquistas, estruturas e o en_us) e o pt_br.json, que fica nos assets. Procura primeiro onde já
 * existe neste PC (o cliente de teste e o Mirai Launcher); se não achar, baixa da Mojang para .cache/vanilla/.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const UA = { 'User-Agent': 'mirai-pack-builder/0.1' }
const sha1 = (buf) => createHash('sha1').update(buf).digest('hex')

function launcherDirs(root) {
  const dirs = [join(root, '.cache', 'client', 'minecraft')]
  if (process.env.APPDATA) dirs.push(join(process.env.APPDATA, 'MiraiLauncher', 'minecraft'))
  return dirs
}

async function fetchBuf(url) {
  const res = await fetch(url, { headers: UA, redirect: 'follow' })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

async function cached(path, url, hash) {
  if (existsSync(path)) {
    const buf = readFileSync(path)
    if (!hash || sha1(buf) === hash) return buf
  }
  const buf = await fetchBuf(url)
  if (hash && sha1(buf) !== hash) throw new Error(`${url}: SHA-1 não confere`)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, buf)
  return buf
}

let versionJson = null
async function getVersionJson(root, mc) {
  if (versionJson) return versionJson
  for (const dir of launcherDirs(root)) {
    const p = join(dir, 'versions', mc, `${mc}.json`)
    if (existsSync(p)) return (versionJson = JSON.parse(readFileSync(p, 'utf8')))
  }
  const manifest = JSON.parse((await fetchBuf('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json')).toString('utf8'))
  const entry = manifest.versions.find((v) => v.id === mc)
  if (!entry) throw new Error(`Minecraft ${mc} não existe no manifesto da Mojang.`)
  const buf = await cached(join(root, '.cache', 'vanilla', `${mc}.json`), entry.url, entry.sha1)
  return (versionJson = JSON.parse(buf.toString('utf8')))
}

/** client.jar do Minecraft `mc` (Buffer). */
export async function vanillaJar(root, mc) {
  for (const dir of launcherDirs(root)) {
    const p = join(dir, 'versions', mc, `${mc}.jar`)
    if (existsSync(p)) return readFileSync(p)
  }
  const v = await getVersionJson(root, mc)
  console.log(`Baixando o client.jar do Minecraft ${mc} para validar as quests (só na primeira vez)...`)
  return cached(join(root, '.cache', 'vanilla', `${mc}.jar`), v.downloads.client.url, v.downloads.client.sha1)
}

/** pt_br.json do Minecraft `mc` (objeto), ou null se não der para obter. */
export async function vanillaPtBr(root, mc) {
  const v = await getVersionJson(root, mc)
  const idx = v.assetIndex
  let index = null
  for (const dir of launcherDirs(root)) {
    const p = join(dir, 'assets', 'indexes', `${idx.id}.json`)
    if (existsSync(p)) {
      index = { dir, json: JSON.parse(readFileSync(p, 'utf8')) }
      break
    }
  }
  if (!index) {
    const buf = await cached(join(root, '.cache', 'vanilla', 'indexes', `${idx.id}.json`), idx.url, idx.sha1)
    index = { dir: join(root, '.cache', 'vanilla'), json: JSON.parse(buf.toString('utf8')) }
  }
  const obj = index.json.objects?.['minecraft/lang/pt_br.json']
  if (!obj) return null
  const rel = join('objects', obj.hash.slice(0, 2), obj.hash)
  for (const dir of [index.dir, ...launcherDirs(root), join(root, '.cache', 'vanilla')]) {
    const p = join(dir, 'assets', rel)
    if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf8'))
    const q = join(dir, rel)
    if (existsSync(q)) return JSON.parse(readFileSync(q, 'utf8'))
  }
  const buf = await cached(join(root, '.cache', 'vanilla', rel), `https://resources.download.minecraft.net/${obj.hash.slice(0, 2)}/${obj.hash}`, obj.hash)
  return JSON.parse(buf.toString('utf8'))
}
