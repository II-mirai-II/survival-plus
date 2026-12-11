import { inflateRawSync } from 'node:zlib'

/** Leitor mínimo de ZIP/JAR em memória (sem ZIP64), suficiente para ler metadados de mods. */
export function openZip(buf) {
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('zip: fim do diretório central não encontrado')

  const count = buf.readUInt16LE(eocd + 10)
  let off = buf.readUInt32LE(eocd + 16)
  const entries = new Map()
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) throw new Error('zip: diretório central corrompido')
    const method = buf.readUInt16LE(off + 10)
    const compSize = buf.readUInt32LE(off + 20)
    const nameLen = buf.readUInt16LE(off + 28)
    const extraLen = buf.readUInt16LE(off + 30)
    const commentLen = buf.readUInt16LE(off + 32)
    const local = buf.readUInt32LE(off + 42)
    entries.set(buf.toString('utf8', off + 46, off + 46 + nameLen), { method, compSize, local })
    off += 46 + nameLen + extraLen + commentLen
  }

  return {
    names: () => [...entries.keys()],
    read(name) {
      const e = entries.get(name)
      if (!e) return null
      const start = e.local + 30 + buf.readUInt16LE(e.local + 26) + buf.readUInt16LE(e.local + 28)
      const data = buf.subarray(start, start + e.compSize)
      if (e.method === 0) return Buffer.from(data)
      if (e.method === 8) return inflateRawSync(data)
      throw new Error(`zip: método de compressão ${e.method} não suportado (${name})`)
    }
  }
}
