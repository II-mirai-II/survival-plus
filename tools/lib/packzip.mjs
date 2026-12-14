/**
 * Resource packs do próprio grupo: a fonte fica em resourcepacks-src/<Nome>/ (texto, fácil de revisar no git)
 * e o build gera resourcepacks/<Nome>.zip, que é o que o launcher distribui (ele lê o pack.mcmeta de dentro
 * do zip). O zip é determinístico (ordem fixa, data fixa): sem mudança na fonte, o SHA-1 não muda e
 * ninguém baixa de novo.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { crc32, deflateRawSync } from 'node:zlib'

// 1980-01-01 00:00, a menor data do formato zip.
const DOS_TIME = 0
const DOS_DATE = (0 << 9) | (1 << 5) | 1

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.'))
    .flatMap((e) => (e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)]))
}

/** Zip (deflate) de uma pasta, com os caminhos relativos a ela em ordem alfabética. */
export function zipFolder(dir) {
  const entries = listFiles(dir)
    .map((full) => ({ name: relative(dir, full).split('\\').join('/'), data: readFileSync(full) }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  const locals = []
  const centrals = []
  let offset = 0
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8')
    const packed = deflateRawSync(data, { level: 9 })
    const crc = crc32(data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4) // versão necessária
    local.writeUInt16LE(0x0800, 6) // nomes em UTF-8
    local.writeUInt16LE(8, 8) // deflate
    local.writeUInt16LE(DOS_TIME, 10)
    local.writeUInt16LE(DOS_DATE, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(packed.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    locals.push(local, nameBuf, packed)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4) // feito por
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(8, 10)
    central.writeUInt16LE(DOS_TIME, 12)
    central.writeUInt16LE(DOS_DATE, 14)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(packed.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(nameBuf.length, 28)
    central.writeUInt32LE(offset, 42)
    centrals.push(central, nameBuf)
    offset += local.length + nameBuf.length + packed.length
  }
  const centralSize = centrals.reduce((n, b) => n + b.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(centralSize, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, ...centrals, end])
}

/** Gera resourcepacks/<Nome>.zip para cada pasta de resourcepacks-src/. Devolve os caminhos que mudaram. */
export function buildLocalResourcePacks(root) {
  const src = join(root, 'resourcepacks-src')
  if (!existsSync(src)) return []
  const changed = []
  for (const e of readdirSync(src, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue
    const folder = join(src, e.name)
    if (!existsSync(join(folder, 'pack.mcmeta'))) throw new Error(`resourcepacks-src/${e.name} não tem pack.mcmeta.`)
    // Valida os JSON antes de empacotar: um JSON quebrado só apareceria como erro dentro do jogo.
    for (const f of listFiles(folder).filter((f) => /\.(json|mcmeta)$/.test(f))) {
      try {
        JSON.parse(readFileSync(f, 'utf8'))
      } catch (err) {
        throw new Error(`JSON inválido em ${relative(root, f)}: ${err.message}`)
      }
    }
    const zip = zipFolder(folder)
    const out = join(root, 'resourcepacks', `${e.name}.zip`)
    if (existsSync(out) && readFileSync(out).equals(zip)) continue
    mkdirSync(join(root, 'resourcepacks'), { recursive: true })
    writeFileSync(out, zip)
    changed.push(`resourcepacks/${e.name}.zip`)
  }
  return changed
}
