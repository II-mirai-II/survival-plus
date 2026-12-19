/**
 * Coloca numa pasta os arquivos de um manifesto (mirai-pack.json ou mirai-server.json).
 * Jars com url vêm de .cache/jars (baixados e conferidos pelo SHA-1 se faltarem); o resto vem da raiz do pack.
 */
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'

const UA = { 'User-Agent': 'mirai-pack-builder/0.1' }
const sha1 = (buf) => createHash('sha1').update(buf).digest('hex')

/** Garante dest dentro de base (o manifesto é gerado por nós, mas não custa). */
function inside(base, rel) {
  const full = resolve(base, rel)
  if (!full.startsWith(resolve(base) + sep)) throw new Error(`caminho fora da pasta: ${rel}`)
  return full
}

/** Baixa para .cache/jars (conferindo o SHA-1) os jars com url do manifesto que ainda faltam. */
export async function prefetch(root, manifest) {
  const jars = join(root, '.cache', 'jars')
  mkdirSync(jars, { recursive: true })
  for (const f of manifest.files) {
    const cached = join(jars, `${f.sha1}.jar`)
    if (!f.url || existsSync(cached)) continue
    let buf
    for (let i = 1; ; i++) {
      try {
        const res = await fetch(f.url, { headers: UA, signal: AbortSignal.timeout(120_000) })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        buf = Buffer.from(await res.arrayBuffer())
        break
      } catch (e) {
        if (i >= 3) throw new Error(`${f.path}: ${e.message}`)
        await new Promise((r) => setTimeout(r, 2000 * i))
      }
    }
    if (sha1(buf) !== f.sha1) throw new Error(`${f.path}: SHA-1 não confere`)
    writeFileSync(cached, buf)
  }
}

/**
 * @param root   raiz do pack (onde estão mods/, config/...)
 * @param manifest manifesto já lido
 * @param dest   pasta de destino
 * @param wipe   pastas de dest apagadas antes de copiar. Padrão: mods/, o livro de quests, que o build gera
 *               inteiro (um capítulo renomeado ou removido não pode ficar sobrando no servidor), e o datapack
 *               do pack (só a pasta dele: outros datapacks do dono do servidor ficam)
 */
export async function materialize(root, manifest, dest, wipe = ['mods', 'config/ftbquests/quests', 'global_packs/required_data/survival-plus']) {
  // Baixa e confere tudo antes de apagar qualquer coisa: se um download falhar, o destino fica como estava
  // (num servidor em uso, apagar mods/ e parar no meio deixaria o mundo sem metade dos mods).
  await prefetch(root, manifest)
  for (const d of wipe) rmSync(join(dest, d), { recursive: true, force: true })
  for (const f of manifest.files) {
    const out = inside(dest, f.path)
    mkdirSync(dirname(out), { recursive: true })
    if (f.overwrite === false && existsSync(out)) continue // config já ajustada no servidor: não sobrescreve
    copyFileSync(f.url ? join(root, '.cache', 'jars', `${f.sha1}.jar`) : join(root, f.path), out)
  }
  return manifest.files.filter((f) => f.path.startsWith('mods/')).length
}

export function readManifest(root, name) {
  const path = join(root, name)
  if (!existsSync(path)) throw new Error(`${name} não existe (rode node tools/build.mjs).`)
  return JSON.parse(readFileSync(path, 'utf8'))
}

/**
 * server.properties que o pack recomenda. allow-flight evita que o servidor expulse quem voa com
 * itens e armaduras de mods (jet suit, habilidades de armadura); as distâncias seguem o options.txt dos jogadores.
 */
export const SERVER_PROPERTIES = { 'view-distance': '12', 'simulation-distance': '8', 'allow-flight': 'true', motd: 'Survival Plus' }

/**
 * Cria ou completa server.properties. Chaves de "defaults" só entram se faltarem (não troca o que o dono do
 * servidor ajustou); chaves de "force" sempre ficam com o valor dado.
 */
export function writeServerProperties(dest, { defaults = SERVER_PROPERTIES, force = {} } = {}) {
  const file = join(dest, 'server.properties')
  const lines = existsSync(file) ? readFileSync(file, 'utf8').split(/\r?\n/) : []
  const keyOf = (l) => (/^\s*[#!]/.test(l) ? null : l.split('=')[0].trim() || null)
  const have = new Set(lines.map(keyOf).filter(Boolean))
  const out = lines.map((l) => {
    const k = keyOf(l)
    return k && k in force ? `${k}=${force[k]}` : l
  })
  while (out.length && out.at(-1) === '') out.pop()
  for (const [k, v] of Object.entries({ ...defaults, ...force })) if (!have.has(k)) out.push(`${k}=${v}`)
  mkdirSync(dest, { recursive: true })
  writeFileSync(file, out.join('\n') + '\n')
}
