#!/usr/bin/env node
// Confiabilidade: passa no VirusTotal tudo o que os jogadores baixam (o instalador do Mirai Launcher, o Updater, o .mrpack
// e o zip completo, mais o instalador do Tailscale), tira a foto de cada resultado e monta o canal 👾・confiabilidade.
// É rotina a cada versão nova do launcher, do Updater ou do pack. Os mods do grupo não entram à parte: os jars vão
// dentro do zip, que é analisado inteiro (o .mrpack só traz os links para baixá-los).
//
//   node tools/virustotal.mjs               confere cada arquivo publicado (envia ao VirusTotal o que ele não conhece),
//                                           tira as fotos e regrava divulgacao/confiabilidade.md
//   node tools/virustotal.mjs --publicar    e atualiza o canal (node tools/discord.mjs confiabilidade --publicar)
//       --reanalisar                        pede análise nova mesmo do que o VirusTotal já conhece
//   node tools/virustotal.mjs --listar      só mostra o que seria conferido (versão, nome e SHA-256), sem o VirusTotal
//   node tools/virustotal.mjs --texto       só remonta divulgacao/confiabilidade.md com o último resultado (depois de mudar uma nota)
//
// Nota de um arquivo (por exemplo, explicar um alarme falso): divulgacao/confiabilidade-notas.json, { "<sha256>": "texto" }.
// Vale só para aquele arquivo exato: some sozinha quando sai uma versão nova.
//
// Os arquivos vêm dos links públicos (os mesmos dos jogadores). O que o GitHub já informa o SHA-256 nem é baixado, a
// menos que o VirusTotal não o conheça. Análise com mais de 30 dias é refeita.
// Chave da API: Gerenciador de Credenciais do Windows, alvo SurvivalPlus-virustotal, gravada pelo próprio usuário com
// "cmdkey /generic:SurvivalPlus-virustotal /user:api /pass". Lida na hora; nunca vai para arquivo, git ou chat.
// A API grátis deixa 4 consultas por minuto: a ferramenta espera a vez sozinha.
// As fotos são da página pública de cada análise, por um Edge sem janela (perfil próprio em .cache/virustotal).
// Confira as fotos antes de publicar.

import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, openAsBlob, readFileSync, statSync, writeFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, '.cache', 'virustotal')
const ARQUIVOS = join(CACHE, 'arquivos')
const FOTOS = join(CACHE, 'fotos')
const SAIDA = join(ROOT, 'divulgacao', 'confiabilidade.md')
const NOTAS = join(ROOT, 'divulgacao', 'confiabilidade-notas.json')
const VT = 'https://www.virustotal.com/api/v3'
const GH = 'https://github.com/II-mirai-II'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const UA = 'survival-plus-tools'
const DIAS_VALIDOS = 30
const flags = new Set(process.argv.slice(2))

/** Os antivírus mais conhecidos, para dizer com nome o que eles acharam. */
const GRANDES = { Microsoft: 'Microsoft Defender', Kaspersky: 'Kaspersky', BitDefender: 'BitDefender', 'ESET-NOD32': 'ESET', Avast: 'Avast', Malwarebytes: 'Malwarebytes' }

// ---------------------------------------------------------------- utilidades

const log = (...a) => console.log(...a)
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
const data = (seg) => new Date(seg * 1000).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })

function sha256(caminho) {
  return new Promise((ok, erro) => {
    const h = createHash('sha256')
    createReadStream(caminho).on('data', (d) => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', erro)
  })
}

async function http(url, opcoes = {}) {
  const r = await fetch(url, { ...opcoes, headers: { 'user-agent': UA, ...(opcoes.headers || {}) } })
  return r
}

/** Destino de um redirecionamento (links fixos do GitHub e do Tailscale), sem baixar. */
async function destino(url) {
  const r = await http(url, { method: 'HEAD', redirect: 'manual' })
  const loc = r.headers.get('location')
  if (!loc) throw new Error(`sem redirecionamento: ${url} (HTTP ${r.status})`)
  return new URL(loc, url).href
}

async function baixar(url, caminho) {
  const r = await http(url)
  if (!r.ok) throw new Error(`download falhou (HTTP ${r.status}): ${url}`)
  mkdirSync(dirname(caminho), { recursive: true })
  await writeFile(caminho, Buffer.from(await r.arrayBuffer()))
  return caminho
}

/** Asset de um Release no GitHub: nome, tamanho e o SHA-256 que o GitHub informa. */
async function asset(repo, tag, nome) {
  const r = await http(`https://api.github.com/repos/II-mirai-II/${repo}/releases/tags/${tag}`, { headers: { accept: 'application/vnd.github+json' } })
  if (!r.ok) throw new Error(`Release ${repo} ${tag}: HTTP ${r.status}`)
  const a = (await r.json()).assets.find((x) => x.name === nome)
  if (!a) throw new Error(`Release ${repo} ${tag} sem ${nome}`)
  return { tamanho: a.size, sha256: a.digest?.startsWith('sha256:') ? a.digest.slice(7) : null, url: a.browser_download_url }
}

// ---------------------------------------------------------------- o que se confere

/** Cada arquivo: de onde vem, nome, versão e SHA-256. `local` = cópias deste PC que servem se o hash bater. */
async function listar() {
  const itens = []

  // Mirai Launcher: o link fixo leva ao instalador do último Release
  const l = await destino(`${GH}/mirai-launcher/releases/latest/download/Mirai-Launcher-Setup.exe`)
  const tagL = l.match(/download\/(v[^/]+)\//)[1]
  itens.push({ id: 'launcher', grupo: 'launcher', titulo: `🚀 Mirai Launcher ${tagL.slice(1)}`, tipo: 'instalador',
    nome: 'Mirai-Launcher-Setup.exe', ...(await asset('mirai-launcher', tagL, 'Mirai-Launcher-Setup.exe')) })

  // Survival Plus Updater: Release "updater", com a versão no updater.json
  const info = await (await http(`${GH}/survival-plus/releases/download/updater/updater.json`)).json()
  itens.push({ id: 'updater', grupo: 'updater', titulo: `🔄 Survival Plus Updater ${info.version}`, tipo: 'programa',
    nome: 'Survival-Plus-Updater.exe', ...(await asset('survival-plus', 'updater', 'Survival-Plus-Updater.exe')) })

  // Pack: .mrpack e zip completo, do último Release
  const p = await destino(`${GH}/survival-plus/releases/latest/download/Survival-Plus.mrpack`)
  const tagP = p.match(/download\/(v[^/]+)\//)[1]
  const versao = tagP.slice(1)
  itens.push({ id: 'mrpack', grupo: 'pack', titulo: `📦 Survival Plus ${versao}`, tipo: 'modpack para Prism e Modrinth App',
    nome: 'Survival-Plus.mrpack', ...(await asset('survival-plus', tagP, 'Survival-Plus.mrpack')) })
  itens.push({ id: 'zip', grupo: 'pack', titulo: `🗜️ Survival Plus ${versao} completo`, tipo: 'zip com todos os arquivos, mods do grupo inclusos',
    nome: 'Survival-Plus-Completo.zip', local: [join(ROOT, '.cache', 'modpack', 'Survival-Plus-Completo.zip')],
    ...(await asset('survival-plus', tagP, 'Survival-Plus-Completo.zip')) })

  // Tailscale: o instalador oficial do Windows
  const t = await destino('https://pkgs.tailscale.com/stable/tailscale-setup-latest.exe')
  const nomeT = t.split('/').pop()
  itens.push({ id: 'tailscale', grupo: 'tailscale', titulo: `🔐 Tailscale ${nomeT.match(/(\d+\.\d+\.\d+)/)[1]}`, tipo: 'instalador oficial',
    nome: nomeT, url: t })
  return itens
}

/** Caminho do arquivo neste PC: uma cópia local que bate, o cache, ou baixa. Confere o hash. */
async function obter(item) {
  const confere = async (c) => {
    if (!existsSync(c) || (item.tamanho && statSync(c).size !== item.tamanho)) return false
    if (item.sha256) return (await sha256(c)) === item.sha256
    if (item.sha512) return createHash('sha512').update(readFileSync(c)).digest('hex') === item.sha512
    return false
  }
  const cache = join(ARQUIVOS, item.nome)
  for (const c of [...(item.local || []), cache]) if (await confere(c)) return c
  log(`  baixando ${item.nome}...`)
  await baixar(item.url, cache)
  if ((item.sha256 || item.sha512) && !(await confere(cache))) throw new Error(`${item.nome}: o hash não bate com o publicado`)
  return cache
}

// ---------------------------------------------------------------- VirusTotal

function chaveDaApi() {
  const ps = `
Add-Type -TypeDefinition @"
using System; using System.Runtime.InteropServices;
public static class CredVT {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  private struct CREDENTIAL { public int Flags; public int Type; public string TargetName; public string Comment;
    public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten; public int CredentialBlobSize; public IntPtr CredentialBlob;
    public int Persist; public int AttributeCount; public IntPtr Attributes; public string TargetAlias; public string UserName; }
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)] private static extern bool CredRead(string t, int ty, int f, out IntPtr c);
  [DllImport("advapi32.dll")] private static extern void CredFree(IntPtr c);
  public static string Ler(string alvo) { IntPtr p; if (!CredRead(alvo, 1, 0, out p)) return null;
    try { var c = (CREDENTIAL)Marshal.PtrToStructure(p, typeof(CREDENTIAL)); return Marshal.PtrToStringUni(c.CredentialBlob, c.CredentialBlobSize / 2); }
    finally { CredFree(p); } }
}
"@
$c = [CredVT]::Ler('SurvivalPlus-virustotal'); if ($c) { [Console]::Out.Write($c.Trim()) } else { exit 3 }`
  const r = spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')], { encoding: 'utf8' })
  if (r.status !== 0 || !r.stdout) {
    throw new Error('chave do VirusTotal não encontrada. Crie uma conta grátis em virustotal.com, copie a API key do perfil e, ' +
      'num PowerShell seu, rode: cmdkey /generic:SurvivalPlus-virustotal /user:api /pass  (ele pede a chave).')
  }
  return r.stdout
}

let chave
let ultima = 0
/** Chamada à API respeitando o limite grátis (4 por minuto). */
async function vt(caminho, opcoes = {}) {
  const espera = ultima + 15500 - Date.now()
  if (espera > 0) await dormir(espera)
  ultima = Date.now()
  const url = caminho.startsWith('http') ? caminho : VT + caminho
  const r = await http(url, { ...opcoes, headers: { 'x-apikey': chave, accept: 'application/json', ...(opcoes.headers || {}) } })
  if (r.status === 429) {
    log('  limite da API do VirusTotal: esperando 1 minuto')
    await dormir(60000)
    return vt(caminho, opcoes)
  }
  const corpo = await r.json().catch(() => ({}))
  if (r.status === 404) return null
  if (!r.ok) {
    const erro = new Error(`VirusTotal ${caminho.slice(0, 60)}: HTTP ${r.status} ${JSON.stringify(corpo.error || corpo).slice(0, 200)}`)
    erro.status = r.status
    throw erro
  }
  return corpo
}

/** Fase 1: deixa o VirusTotal com uma análise em dia do item. Devolve o id da análise pedida, ou null se já existe. */
async function preparar(item) {
  let caminho = null
  if (!item.sha256) {
    caminho = await obter(item)
    item.sha256 = await sha256(caminho)
  }
  const rel = await vt(`/files/${item.sha256}`)
  const resultados = rel?.data?.attributes?.last_analysis_results
  if (!resultados || Object.keys(resultados).length === 0) {
    caminho ??= await obter(item)
    const tamanho = statSync(caminho).size
    log(`  o VirusTotal não conhece: enviando (${(tamanho / 1048576).toFixed(1)} MB)...`)
    const destinoEnvio = tamanho > 32 * 1048576 ? (await vt('/files/upload_url')).data : `${VT}/files`
    const form = new FormData()
    form.append('file', await openAsBlob(caminho), item.nome)
    try {
      return (await vt(destinoEnvio, { method: 'POST', body: form })).data.id
    } catch (e) {
      if (e.status !== 409) throw e
      log('  já está na fila do VirusTotal (envio anterior): esperando o resultado')
      return 'arquivo'
    }
  }
  const quando = rel.data.attributes.last_analysis_date || 0
  if (flags.has('--reanalisar') || Date.now() / 1000 - quando > DIAS_VALIDOS * 86400) {
    log(`  pedindo análise nova (a última é de ${data(quando)})...`)
    return (await vt(`/files/${item.sha256}/analyse`, { method: 'POST' })).data.id
  }
  log(`  já analisado em ${data(quando)}`)
  return null
}

/** Fase 2: espera todas as análises pedidas, juntas. */
async function esperarTodas(itens) {
  const inicio = Date.now()
  let pendentes = itens.filter((i) => i.analise)
  while (pendentes.length) {
    const estado = []
    for (const item of pendentes) {
      let st
      if (item.analise === 'arquivo') {
        // enviado antes por outra rodada: sem o id da análise, espera o relatório do arquivo ter resultados
        const res = (await vt(`/files/${item.sha256}`))?.data?.attributes?.last_analysis_results
        st = res && Object.keys(res).length ? 'completed' : 'na fila'
      } else st = (await vt(`/analyses/${item.analise}`))?.data?.attributes?.status
      if (st === 'completed') item.analise = null
      else estado.push(`${item.nome}: ${st || '?'}`)
    }
    pendentes = pendentes.filter((i) => i.analise)
    const min = Math.round((Date.now() - inicio) / 60000)
    log(pendentes.length ? `  [${min} min] esperando: ${estado.join(' · ')}` : `  [${min} min] todas as análises prontas`)
    if (pendentes.length && Date.now() - inicio > 90 * 60000) throw new Error('as análises passaram de 90 minutos')
    if (pendentes.length) await dormir(20000)
  }
}

/** Fase 3: o resultado da análise mais recente. */
async function resultado(item) {
  let rel
  for (let i = 0; i < 6; i++) {
    rel = await vt(`/files/${item.sha256}`)
    if (rel?.data?.attributes?.last_analysis_results && Object.keys(rel.data.attributes.last_analysis_results).length) break
    await dormir(20000)
  }
  const at = rel.data.attributes
  const resultados = Object.entries(at.last_analysis_results)
  const acusaram = resultados.filter(([, r]) => r.category === 'malicious' || r.category === 'suspicious').map(([motor, r]) => ({ motor, nome: r.result }))
  const deram = resultados.filter(([, r]) => ['malicious', 'suspicious', 'undetected', 'harmless'].includes(r.category)).length
  const grandesLimpos = Object.keys(GRANDES).filter((m) => ['undetected', 'harmless'].includes(at.last_analysis_results[m]?.category)).map((m) => GRANDES[m])
  return { acusaram, deram, grandesLimpos, quando: at.last_analysis_date, link: `https://www.virustotal.com/gui/file/${item.sha256}` }
}

/** Foto da página pública da análise, por um Edge sem janela. */
function fotografar(item) {
  mkdirSync(FOTOS, { recursive: true })
  const foto = join(FOTOS, `${item.id}.png`)
  const r = spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    `--user-data-dir=${join(CACHE, 'edge-perfil')}`, '--window-size=1400,1150', '--virtual-time-budget=30000',
    `--screenshot=${foto}`, `https://www.virustotal.com/gui/file/${item.sha256}/detection`], { encoding: 'utf8', timeout: 120000 })
  if (!existsSync(foto) || r.status !== 0) throw new Error(`a foto de ${item.nome} falhou: ${(r.stderr || '').slice(-200)}`)
  return foto
}

// ---------------------------------------------------------------- texto do canal

function bloco(item, nivel = '#') {
  const { acusaram, deram, grandesLimpos, quando, link } = item.resultado
  const tipo = item.tipo[0].toUpperCase() + item.tipo.slice(1)
  const linhas = [`${nivel} ${item.titulo}`, `${tipo} · \`${item.nome}\``, '']
  if (acusaram.length === 0) {
    linhas.push(`✅ **Nenhum dos ${deram} antivírus encontrou nada**`)
  } else {
    const quem = acusaram.map((a) => `${a.motor} (\`${a.nome}\`)`).join(', ')
    const verbo = acusaram.length === 1 ? 'apontou' : 'apontaram'
    linhas.push(`⚠️ **${acusaram.length} de ${deram} antivírus ${verbo} algo:** ${quem}`)
    if (grandesLimpos.length) {
      const lista = grandesLimpos.length > 1 ? `${grandesLimpos.slice(0, -1).join(', ')} e ${grandesLimpos.at(-1)}` : grandesLimpos[0]
      linhas.push(`${lista} não ${grandesLimpos.length > 1 ? 'encontraram' : 'encontrou'} nada.`)
    }
  }
  const notas = existsSync(NOTAS) ? JSON.parse(readFileSync(NOTAS, 'utf8')) : {}
  if (notas[item.sha256]) linhas.push('', notas[item.sha256])
  linhas.push('', `🔗 <${link}>`, `-# Analisado em ${data(quando)} · SHA-256: \`${item.sha256}\``)
  linhas.push(`[anexo: ${item.foto.slice(ROOT.length + 1).replace(/\\/g, '/')}]`)
  return linhas.join('\n')
}

function montarTexto(itens) {
  const ts = itens.find((i) => i.id === 'tailscale')
  const exemplo = ts.resultado.acusaram.length
    ? ` Até o instalador oficial do Tailscale, assinado por uma empresa grande, tem ${ts.resultado.acusaram.length === 1 ? '1 aviso' : `${ts.resultado.acusaram.length} avisos`} assim (veja no fim do canal).`
    : ''
  const intro = `# 👾 Nossos arquivos no antivírus
A cada versão nova, tudo o que você baixa para jogar passa pelo **VirusTotal**, o serviço do Google que examina cada arquivo com cerca de 70 antivírus ao mesmo tempo (Microsoft Defender, Kaspersky, BitDefender, ESET, Avast, Malwarebytes e muitos outros). Logo abaixo, cada arquivo tem a sua mensagem, com a foto do resultado e o link da análise no próprio site.

## 🪟 "O Windows protegeu o computador"
O Mirai Launcher e o Updater ainda não têm certificado digital, que é pago e caro. Por isso o Windows avisa na primeira vez: o aviso quer dizer que o programa é novo e pouco baixado, não que achou vírus. Clique em **Mais informações > Executar assim mesmo**.

## 🤔 E quando 1 ou 2 antivírus apontam algo?
Às vezes um antivírus acusa por palpite automático (nomes com "ML", "Generic" ou "Heur"), principalmente em programa novo e sem certificado.${exemplo} O que vale é o conjunto, e o que dizem os grandes.

## 🔎 Confira você mesmo
Não precisa acreditar só na gente:
- **O arquivo que você baixou:** arraste-o para <https://www.virustotal.com>. O site reconhece cada arquivo por uma impressão digital (o SHA-256, embaixo de cada foto) e abre na hora a mesma análise daqui. Se ele não reconhecer o arquivo ou mostrar outro SHA-256, o arquivo não é o nosso: apague e baixe de novo pelos links do <#1584847502207885444>.
- **O código:** o Mirai Launcher e o Updater têm o código aberto, que qualquer pessoa pode ler: <https://github.com/II-mirai-II/mirai-launcher> e <https://github.com/II-mirai-II/survival-plus/tree/main/updater-src>`

  const tailscale = `# 🔐 E o Tailscale?
É o programa que liga o seu PC ao servidor. É de uma empresa canadense, a **Tailscale Inc.**, usado no mundo todo por empresas e desenvolvedores, com o instalador assinado digitalmente por ela e o código aberto: <https://github.com/tailscale/tailscale>
- A conexão é criptografada de ponta a ponta (WireGuard).
- O convite dá acesso a **uma única máquina**, o servidor, e só ao que o jogo usa. Os outros jogadores não enxergam o seu PC.
- O servidor não consegue abrir conexão com o seu PC: pelas regras do Tailscale, máquina compartilhada fica em quarentena.
- Para tirar, basta desinstalar pelo Windows, como qualquer programa. Baixe sempre do site oficial: <https://tailscale.com/download>

${bloco(ts, '##')}`

  // uma mensagem por arquivo: o título grande e a foto logo abaixo do texto dele
  const ordem = ['launcher', 'updater', 'mrpack', 'zip']
  const mensagens = [intro, ...ordem.map((id) => itens.find((i) => i.id === id)).filter(Boolean).map((i) => bloco(i)), tailscale]
  const topo = `<!--
Canal 👾・confiabilidade do Discord. GERADO por "node tools/virustotal.mjs" em ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}: não edite à mão.
Para mudar os textos, mude a ferramenta. As fotos ficam em .cache/virustotal/fotos (fora do git).
Publicar: node tools/virustotal.mjs --publicar (ou node tools/discord.mjs confiabilidade --publicar).
-->`
  return `${topo}\n\n${mensagens.join('\n\n---\n\n')}\n`
}

// ---------------------------------------------------------------- principal

try {
  mkdirSync(ARQUIVOS, { recursive: true })
  if (flags.has('--texto')) {
    writeFileSync(SAIDA, montarTexto(JSON.parse(readFileSync(join(CACHE, 'resultados.json'), 'utf8'))))
    log(`Texto do canal: ${SAIDA}`)
    process.exit(0)
  }
  if (flags.has('--listar')) {
    for (const item of await listar()) {
      if (!item.sha256) item.sha256 = await sha256(await obter(item))
      log(`${item.titulo.padEnd(34)} ${item.nome.padEnd(30)} ${item.sha256}`)
    }
    process.exit(0)
  }
  chave = chaveDaApi()
  log('Arquivos publicados:')
  const itens = await listar()
  for (const item of itens) {
    log(`\n${item.titulo} (${item.nome})`)
    item.analise = await preparar(item)
  }
  log('')
  await esperarTodas(itens)
  log('\nResultados:')
  for (const item of itens) {
    item.resultado = await resultado(item)
    const r = item.resultado
    log(`  ${item.nome}: ${r.acusaram.length} de ${r.deram} apontaram algo${r.acusaram.length ? `: ${r.acusaram.map((a) => `${a.motor} (${a.nome})`).join(', ')}` : ''}`)
    item.foto = fotografar(item)
  }
  log(`Fotos: ${FOTOS}`)
  writeFileSync(join(CACHE, 'resultados.json'), JSON.stringify(itens.map(({ local, ...i }) => i), null, 2))
  writeFileSync(SAIDA, montarTexto(itens))
  log(`\nTexto do canal: ${SAIDA}`)
  if (flags.has('--publicar')) {
    const r = spawnSync(process.execPath, [join(ROOT, 'tools', 'discord.mjs'), 'confiabilidade', '--publicar'], { stdio: 'inherit' })
    process.exit(r.status ?? 1)
  } else {
    log('Confira as fotos e publique com: node tools/discord.mjs confiabilidade --publicar')
  }
} catch (e) {
  console.error(`\nERRO: ${e.message}`)
  process.exit(1)
}
