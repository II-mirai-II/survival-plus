#!/usr/bin/env node
/**
 * Gera o Survival Plus completo em zip (Survival-Plus-Completo.zip): todos os arquivos do pack, mods inclusos, para
 * extrair à mão na pasta do jogo de qualquer launcher. É a última opção de quem joga sem o Mirai Launcher, quando nem o
 * Survival Plus Updater nem o .mrpack servem.
 *
 *   node tools/pack-completo.mjs                          a partir de .cache/modpack/Survival-Plus.mrpack (rode depois do mrpack-export)
 *   node tools/pack-completo.mjs --mrpack=<arquivo|url>   a partir de outro .mrpack (o publicado:
 *                                                         https://github.com/II-mirai-II/survival-plus/releases/latest/download/Survival-Plus.mrpack)
 *
 * O conteúdo é o que o .mrpack instala (os mesmos arquivos, conferidos pelo SHA-512), mais um LEIA-ME. Só ficam de fora
 * os shaders cujo autor não deixa ninguém hospedar o arquivo (no shaders.json, os que não têm "zip": true): o LEIA-ME
 * traz o link oficial de cada um. Nos outros canais eles vêm do Modrinth, o que os autores permitem.
 * Os jars saem da instância do test-client (.cache/client/instance) quando o hash bate; os outros são baixados.
 *
 * Publique no mesmo Release vX.Y.Z do .mrpack, sempre com este nome: o link fixo do Discord é
 * releases/latest/download/Survival-Plus-Completo.zip.
 */
import { createHash } from 'node:crypto'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync, writeSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { crc32, deflateRawSync } from 'node:zlib'
import { openZip } from './lib/zip.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, '.cache')
const OUT = join(CACHE, 'modpack', 'Survival-Plus-Completo.zip')
const UA = { 'User-Agent': 'mirai-pack-builder/0.1' }
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=')
const sha = (algo, buf) => createHash(algo).update(buf).digest('hex')
const fail = (msg) => {
  console.error(`ERRO: ${msg}`)
  process.exit(1)
}

async function download(url) {
  const res = await fetch(url, { headers: UA })
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${url}`)
  return Buffer.from(await res.arrayBuffer())
}

/* ------------------------------------------------------------------ o .mrpack de origem */

const source = arg('mrpack') ?? join(CACHE, 'modpack', 'Survival-Plus.mrpack')
let mrpack
if (/^https?:\/\//.test(source)) mrpack = await download(source)
else if (existsSync(source)) mrpack = readFileSync(source)
else fail(`não achei ${source}. Rode antes node tools/mrpack-export.mjs, ou passe --mrpack=<arquivo|url>.`)

const pack = openZip(mrpack)
const index = JSON.parse(pack.read('modrinth.index.json')?.toString('utf8') ?? 'null')
if (!index?.files) fail(`${source} não é um .mrpack.`)
const version = index.versionId
const minecraft = index.dependencies?.minecraft
const neoforge = index.dependencies?.neoforge

/* ------------------------------------------------------------------ os arquivos */

const entries = new Map() // caminho no jogo -> Buffer

async function pool(items, fn, n = 8) {
  const queue = [...items]
  await Promise.all(Array.from({ length: n }, async () => {
    while (queue.length) await fn(queue.shift())
  }))
}

// Shaders: só entra no zip (que nós hospedamos) o que o autor deixa redistribuir.
const catalog = JSON.parse(readFileSync(join(ROOT, 'shaders.json'), 'utf8')).shaders
const { shaders: packShaders = [], horizon } = JSON.parse(readFileSync(join(ROOT, 'mirai-pack.json'), 'utf8')).client ?? {}
const mayHost = new Set(catalog.filter((s) => s.zip === true).map((s) => packShaders.find((p) => p.id === s.id)?.file).filter(Boolean))
const isShaderZip = (path) => /^shaderpacks\/.*\.zip$/i.test(path)
const linkOnly = index.files.filter((f) => isShaderZip(f.path) && !mayHost.has(f.path))
index.files = index.files.filter((f) => !linkOnly.includes(f))
// O shader do iris.properties é o primeiro da lista: sem ele, o jogo abre com o visual comum do Minecraft.
const defaultShader = /^shaderPack=(.+?)\s*$/m.exec(pack.read('overrides/config/iris.properties')?.toString('utf8') ?? '')?.[1]
const shaderLinks = linkOnly
  .map((f) => ({ f, file: f.path.slice('shaderpacks/'.length), s: packShaders.find((p) => p.file === f.path) }))
  .sort((a, b) => (b.file === defaultShader) - (a.file === defaultShader))
  .map(({ f, file, s }) => `- ${s?.name ?? file}${file === defaultShader ? ' (o recomendado)' : ''}\n  arquivo: ${file}\n  baixar:  ${f.downloads[0]}${s ? `\n  página:  ${s.page}` : ''}`)
const defaultMissing = linkOnly.some((f) => f.path === `shaderpacks/${defaultShader}`)

let local = 0
let downloaded = 0
await pool(index.files, async (f) => {
  const cached = join(CACHE, 'client', 'instance', f.path)
  let buf = null
  if (existsSync(cached)) {
    const b = readFileSync(cached)
    if (sha('sha512', b) === f.hashes.sha512) {
      buf = b
      local++
    }
  }
  if (!buf) {
    buf = await download(f.downloads[0])
    if (sha('sha512', buf) !== f.hashes.sha512) throw new Error(`${f.path}: SHA-512 diferente ao baixar ${f.downloads[0]}`)
    downloaded++
  }
  entries.set(f.path, buf)
})

for (const name of pack.names()) {
  if (!name.startsWith('overrides/') || name.endsWith('/')) continue
  entries.set(name.slice('overrides/'.length), pack.read(name))
}
const gameFiles = entries.size

const LEIA_ME = `LEIA-ME - Survival Plus.txt`
const leiaMe = `Survival Plus ${version}: pack completo, para instalar à mão

Este zip traz tudo do pack: mods, configs, teclas, gráficos e a lista de servidores.
É a ÚLTIMA OPÇÃO. Se puder, use o Mirai Launcher ou o Survival Plus Updater: eles
atualizam sozinhos e guardam o que você mudou. O passo a passo deles está na mensagem
fixada do Discord.

O QUE PRECISA
- Minecraft Java ${minecraft} com NeoForge ${neoforge}.
- Conta original (Microsoft) para entrar no servidor por outro launcher.
- Memória para o jogo, pela RAM do PC: 6144 MB (16 GB ou mais), 5120 MB (12 GB) ou
  4096 MB (8 GB).
- Tailscale ligado, com o convite do mirai aceito.

PRIMEIRA INSTALAÇÃO
1. No seu launcher, crie uma instância (perfil) vazia com Minecraft ${minecraft} e
   NeoForge ${neoforge}. Não adicione mods.
   - Minecraft original: baixe o instalador do NeoForge ${neoforge} em neoforged.net,
     abra e escolha "Install client". Ele cria o perfil NeoForge no Minecraft Launcher.
2. Abra a pasta do jogo dessa instância: a que tem, ou vai ter, as pastas mods e config.
   - Prism: botão direito na instância > Pasta; os arquivos vão na pasta minecraft
     (ou .minecraft) dela.
   - CurseForge: no perfil, ⋮ > Open Folder.
   - Minecraft original: em Instalações, edite o perfil do NeoForge e, em Pasta do
     jogo, escolha uma pasta só para o pack (seus mundos de sempre ficam onde estão).
3. Extraia todo o conteúdo deste zip nessa pasta (menos este LEIA-ME, se quiser).
4. Abra o jogo. A janela dele pode levar até um minuto para aparecer: espere.
5. O servidor Survival Plus já aparece em Multijogador. Na primeira vez a
   entrada é recusada até o mirai liberar o seu nick: é normal.

${shaderLinks.length ? `SHADERS (opcional)
Shader é o visual com luz, sombra e água melhores. Os autores destes só deixam baixar da
página deles, então eles não vêm no zip. Baixe o .zip e ponha na pasta shaderpacks, sem
extrair e sem mudar o nome:
${shaderLinks.join('\n')}
O pack já traz os ajustes de cada um.${defaultMissing ? ' O recomendado liga sozinho na próxima vez que o jogo\nabrir; sem ele, o jogo abre com o visual comum do Minecraft.' : ''} Para trocar:
Opções > Vídeo > Shaders. Em PC mais fraco, jogue sem shader.

` : ''}${horizon ? `HORIZONTE (opcional)
O ${horizon.name} desenha o terreno a quilômetros de distância. Ele pesa na placa de vídeo:
em PC mais fraco, jogue sem. A configuração já vem pronta neste pack.
1. Baixe exatamente esta versão e ponha na pasta mods, sem mudar o nome:
  arquivo: ${horizon.file}
  baixar:  ${horizon.url}
2. No jogo, em Opções > Vídeo, deixe a Distância de renderização em até 10.
3. Com o shader Complementary, a neblina esconde parte do horizonte. Nas opções do shader,
  em Atmosphere > Fog, ponha Atmospheric Fog Distance em 300.
Na primeira vez, o jogo fica mais pesado por uns 3 minutos, enquanto o terreno chega do
servidor. Para desligar, tire o arquivo da pasta mods.

` : ''}ATUALIZAR PARA UMA VERSÃO NOVA
1. Baixe o zip novo: o link do Discord entrega sempre a versão mais recente.
2. APAGUE a pasta mods da instância. Mod velho junto com o novo impede o jogo de abrir.
3. Extraia o zip novo por cima, substituindo os arquivos. Para manter as suas teclas e
   opções de vídeo, não substitua o options.txt.
4. Se você tinha mods seus, ponha-os de volta na pasta mods.${horizon ? ` O do horizonte precisa ser a\n   versão que está neste arquivo.` : ''}
`.replace(/\n/g, '\r\n')
entries.set(LEIA_ME, Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(leiaMe, 'utf8')]))

/* ------------------------------------------------------------------ o zip (gravado aos poucos, sem ZIP64) */

const now = new Date()
const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2)
const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
/** Jars e zips já vêm comprimidos: guardados sem comprimir de novo. */
const stored = (name) => /\.(jar|zip)$/i.test(name)

const names = [...entries.keys()].sort((a, b) => a.localeCompare(b))
if (names.length >= 0xffff) fail('arquivos demais para um zip sem ZIP64.')
mkdirSync(dirname(OUT), { recursive: true })
const tmp = `${OUT}.tmp`
const fd = openSync(tmp, 'w')
const centrals = []
let offset = 0
const write = (buf) => {
  writeSync(fd, buf)
  offset += buf.length
}
for (const name of names) {
  const data = entries.get(name)
  const method = stored(name) ? 0 : 8
  const packed = method === 0 ? data : deflateRawSync(data, { level: 9 })
  const crc = crc32(data)
  const nameBuf = Buffer.from(name, 'utf8')
  if (offset + 30 + nameBuf.length + packed.length > 0xffffffff) {
    closeSync(fd)
    rmSync(tmp, { force: true })
    fail('o zip passou de 4 GB, o limite sem ZIP64.')
  }
  const header = Buffer.alloc(30)
  header.writeUInt32LE(0x04034b50, 0)
  header.writeUInt16LE(20, 4)
  header.writeUInt16LE(0x0800, 6) // nomes em UTF-8
  header.writeUInt16LE(method, 8)
  header.writeUInt16LE(dosTime, 10)
  header.writeUInt16LE(dosDate, 12)
  header.writeUInt32LE(crc, 14)
  header.writeUInt32LE(packed.length, 18)
  header.writeUInt32LE(data.length, 22)
  header.writeUInt16LE(nameBuf.length, 26)
  const central = Buffer.alloc(46)
  central.writeUInt32LE(0x02014b50, 0)
  central.writeUInt16LE(20, 4)
  central.writeUInt16LE(20, 6)
  central.writeUInt16LE(0x0800, 8)
  central.writeUInt16LE(method, 10)
  central.writeUInt16LE(dosTime, 12)
  central.writeUInt16LE(dosDate, 14)
  central.writeUInt32LE(crc, 16)
  central.writeUInt32LE(packed.length, 20)
  central.writeUInt32LE(data.length, 24)
  central.writeUInt16LE(nameBuf.length, 28)
  central.writeUInt32LE(offset, 42)
  centrals.push(central, nameBuf)
  write(header)
  write(nameBuf)
  write(packed)
}
const centralStart = offset
for (const b of centrals) write(b)
const end = Buffer.alloc(22)
end.writeUInt32LE(0x06054b50, 0)
end.writeUInt16LE(names.length, 8)
end.writeUInt16LE(names.length, 10)
end.writeUInt32LE(offset - centralStart, 12)
end.writeUInt32LE(centralStart, 16)
write(end)
closeSync(fd)

/* ------------------------------------------------------------------ conferência: relê o zip gravado */

const check = openZip(readFileSync(tmp))
for (const name of names) {
  const back = check.read(name)
  if (!back || !back.equals(entries.get(name))) {
    rmSync(tmp, { force: true })
    fail(`o zip gravado não confere em ${name}.`)
  }
}
rmSync(OUT, { force: true })
renameSync(tmp, OUT)

const mb = (statSync(OUT).size / 1024 / 1024).toFixed(0)
console.log(`OK: ${OUT}`)
console.log(`  Survival Plus ${version}, Minecraft ${minecraft}, NeoForge ${neoforge}: ${gameFiles} arquivos do jogo e o LEIA-ME, ${mb} MB`)
console.log(`  ${local} jars da instância do test-client, ${downloaded} baixados; tudo conferido pelo SHA-512 e relido do zip`)
if (linkOnly.length) console.log(`  fora do zip, com o link oficial no LEIA-ME (o autor não deixa hospedar): ${linkOnly.map((f) => f.path.slice('shaderpacks/'.length)).join(', ')}`)
