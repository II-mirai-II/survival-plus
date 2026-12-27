#!/usr/bin/env node
// Discord do Survival Plus: posta, edita e lê mensagens pelo bot (World Bot), a partir dos textos de divulgacao/.
//
// O token do bot existe só no servidor. A ferramenta monta aqui um script Python com as ações e o roda lá por
// ssh (python3 -): é o script que lê o token de ~/survival/discord-status.env. O token nunca chega a este PC.
// O servidor precisa estar acordado (das 8h às 4h, ou pelo Wake-on-LAN do LEIA-ME).
//
//   node tools/discord.mjs como-jogar               mostra as mensagens e o tamanho de cada uma, sem enviar
//   node tools/discord.mjs como-jogar --publicar    deixa o canal 🎮・como-jogar igual a divulgacao/como-jogar.md:
//                                                   edita as mensagens já postadas, posta as que faltam e apaga as
//                                                   que sobraram (ids em divulgacao/discord.json)
//       --apagar=<id,...>                           apaga também essas mensagens do canal, depois de postar
//   node tools/discord.mjs rascunho <arquivo.md> [--publicar]
//                                                   posta no 🍀・dev, o canal particular do mirai, para ele revisar e
//                                                   postar. O 🍀・dev é só dele: use só para os rascunhos de novidades
//                                                   que ele pediu, nunca para teste, e nada de lá vai para outro canal
//                                                   (no Discord: ⋯ na mensagem > Copiar texto, que leva a formatação)
//       --editar=<id,...>                           troca o texto de rascunhos que o bot já postou, em vez de postar outros
//   node tools/discord.mjs ler <canal|id> [n]       últimas n mensagens (padrão 10); canal: online, como-jogar,
//                                                   world ou novidades (o 🍀・dev não: é particular)
//
//   node tools/discord.mjs novidade <arquivo.md> [--publicar]
//                                                   posta no 🔁・novidades e notifica o cargo de avisos (cargoAvisos do
//                                                   discord.json), se o texto o marcar; os ids ficam em discord.json. Arquivo já
//                                                   postado: edita a mensagem no lugar, sem notificar de novo
//   node tools/discord.mjs canal <canal|id>         nome do canal
//   node tools/discord.mjs cargos                   cargos do servidor (id e nome)
//   node tools/discord.mjs apagar <canal> <id> --publicar   apaga uma mensagem (guarde uma cópia antes; o 🍀・dev não)
//
// Arquivos de texto: um comentário <!-- --> no topo (ignorado) e as mensagens separadas por linhas com só "---".
// Uma linha "[anexo: caminho]" (relativo à pasta do pack) anexa a imagem à mensagem; ao editar, as imagens são trocadas.
// As mensagens saem sem notificar ninguém (allowed_mentions vazio) e sem prévia de link; só a novidade notifica o cargo.

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CONFIG = join(ROOT, 'divulgacao', 'discord.json')
const SSH = ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', 'nilvs@192.168.18.189', 'python3', '-']
const LIMITE = 2000

const config = JSON.parse(readFileSync(CONFIG, 'utf8'))
const [comando, ...resto] = process.argv.slice(2)
const flags = Object.fromEntries(resto.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')))
const args = resto.filter((a) => !a.startsWith('--'))

function canal(nomeOuId) {
  const id = config.canais[nomeOuId] ?? nomeOuId
  if (!/^\d{17,20}$/.test(id)) throw new Error(`canal desconhecido: ${nomeOuId}`)
  return id
}

/** Mensagens de um arquivo: sem o comentário do topo, separadas por linhas com só "---". */
export function lerMensagens(arquivo) {
  const texto = readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n').replace(/^\s*<!--[\s\S]*?-->\s*/, '')
  return texto.split(/\n---\n/).map((m) => m.trim()).filter(Boolean)
}

/** Tira as linhas "[anexo: caminho]" do texto e devolve os caminhos (relativos à pasta do pack). */
export function separarAnexos(mensagem) {
  const anexos = []
  const texto = mensagem.replace(/^\[anexo: *(.+?) *\]\n?/gm, (_, caminho) => {
    anexos.push(resolve(ROOT, caminho))
    return ''
  }).trim()
  return { texto, anexos }
}

function conferir(lista) {
  let ok = true
  lista.forEach(({ texto: m, anexos }, i) => {
    const tamanho = Math.max(m.length, [...m].length)
    const linha = m.split('\n')[0].slice(0, 70)
    console.log(`  ${i + 1}. ${String(tamanho).padStart(4)} caracteres  ${linha}`)
    if (tamanho > LIMITE) {
      console.log(`     ERRO: passa do limite de ${LIMITE} do Discord`)
      ok = false
    }
    const atalho = m.match(/(^|\s):[a-z0-9_+-]+:(?=\s|$)/m)
    if (atalho) {
      console.log(`     ERRO: "${atalho[0].trim()}" não vira emoji em mensagem de bot: use o emoji de verdade`)
      ok = false
    }
    for (const a of anexos) {
      const existe = existsSync(a)
      console.log(`     anexo ${basename(a)}${existe ? '' : '  ERRO: não existe'}`)
      ok &&= existe
    }
    if (anexos.length > 10) {
      console.log('     ERRO: o Discord aceita até 10 anexos por mensagem')
      ok = false
    }
  })
  return ok
}

const PYTHON = String.raw`
import base64, json, time, urllib.error, urllib.request, uuid
cfg = {}
for linha in open('/home/nilvs/survival/discord-status.env', encoding='utf-8'):
    linha = linha.strip()
    if linha and not linha.startswith('#') and '=' in linha:
        k, v = linha.split('=', 1)
        cfg[k.strip()] = v.strip()
TOKEN = cfg['TOKEN']
API = 'https://discord.com/api/v10'
ACOES = json.loads(base64.b64decode('__ACOES__').decode('utf-8'))

def multipart(corpo, anexos):
    fronteira = '----survivalplus' + uuid.uuid4().hex
    corpo = dict(corpo, attachments=[{'id': i, 'filename': an['nome']} for i, an in enumerate(anexos)])
    partes = [('--%s\r\nContent-Disposition: form-data; name="payload_json"\r\nContent-Type: application/json\r\n\r\n' % fronteira).encode() + json.dumps(corpo).encode('utf-8') + b'\r\n']
    for i, an in enumerate(anexos):
        cab = '--%s\r\nContent-Disposition: form-data; name="files[%d]"; filename="%s"\r\nContent-Type: image/png\r\n\r\n' % (fronteira, i, an['nome'])
        partes.append(cab.encode() + base64.b64decode(an['b64']) + b'\r\n')
    partes.append(('--%s--\r\n' % fronteira).encode())
    return b''.join(partes), 'multipart/form-data; boundary=' + fronteira

def api(metodo, caminho, corpo=None, anexos=None):
    for _ in range(6):
        tipo = 'application/json'
        if anexos:
            dados, tipo = multipart(corpo, anexos)
        else:
            dados = json.dumps(corpo).encode('utf-8') if corpo is not None else None
        req = urllib.request.Request(API + caminho, data=dados, method=metodo, headers={
            'Authorization': 'Bot ' + TOKEN, 'User-Agent': 'DiscordBot (https://localhost, 1.0)',
            'Content-Type': tipo})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                txt = r.read().decode('utf-8')
                return r.status, (json.loads(txt) if txt else None)
        except urllib.error.HTTPError as e:
            txt = e.read().decode('utf-8', 'replace')
            if e.code == 429:
                try:
                    time.sleep(float(json.loads(txt).get('retry_after', 1)) + 0.5)
                except ValueError:
                    time.sleep(2)
                continue
            return e.code, txt[:300]
    return 429, 'limite de envio do Discord'

saida = []
for a in ACOES:
    corpo = {'content': a.get('texto'), 'allowed_mentions': {'parse': [], 'roles': a.get('cargos', [])}, 'flags': 4}
    if a['op'] == 'post':
        c, d = api('POST', '/channels/%s/messages' % a['canal'], corpo, a.get('anexos'))
    elif a['op'] == 'patch':
        c, d = api('PATCH', '/channels/%s/messages/%s' % (a['canal'], a['id']), corpo, a.get('anexos'))
    elif a['op'] == 'canal':
        c, d = api('GET', '/channels/%s' % a['canal'])
    elif a['op'] == 'cargos':
        c, d = api('GET', '/channels/%s' % a['canal'])
        if 200 <= c < 300:
            c, d = api('GET', '/guilds/%s/roles' % d['guild_id'])
    elif a['op'] == 'delete':
        c, d = api('DELETE', '/channels/%s/messages/%s' % (a['canal'], a['id']))
    else:
        c, d = api('GET', '/channels/%s/messages?limit=%d' % (a['canal'], a['n']))
    item = {'op': a['op'], 'status': c, 'id': a.get('id')}
    if 200 <= c < 300:
        if isinstance(d, dict):
            item['id'] = d.get('id')
        if a['op'] == 'ler':
            item['mensagens'] = [{'id': m['id'], 'autor': m['author'].get('global_name') or m['author']['username'],
                                  'bot': bool(m['author'].get('bot')), 'quando': m['timestamp'][:16],
                                  'editada': (m.get('edited_timestamp') or '')[:16], 'texto': m['content'],
                                  'anexos': [x['filename'] for x in m.get('attachments', [])],
                                  'cargos': m.get('mention_roles', [])} for m in d]
        if a['op'] == 'canal':
            item['nome'] = d.get('name')
            item['id'] = d.get('id')
        if a['op'] == 'cargos':
            item['cargos'] = [{'id': r['id'], 'nome': r['name'], 'membros_mencionaveis': r.get('mentionable')} for r in d]
    else:
        item['erro'] = d
    saida.append(item)
    if not (200 <= c < 300):
        break
print(json.dumps(saida, ensure_ascii=False))
`

/** Roda as ações no servidor e devolve o resultado de cada uma (para na primeira que falhar). */
function noServidor(acoes) {
  const b64 = Buffer.from(JSON.stringify(acoes), 'utf8').toString('base64')
  const r = spawnSync('ssh', SSH, { input: PYTHON.replace('__ACOES__', b64), encoding: 'utf8', maxBuffer: 64 << 20 })
  if (r.status !== 0) {
    throw new Error(`ssh falhou (${r.status}): ${(r.stderr || '').trim() || 'sem resposta'}\n` +
      'O servidor está acordado? Ele dorme das 4h às 8h (Wake-on-LAN no LEIA-ME).')
  }
  return JSON.parse(r.stdout.trim().split('\n').pop())
}

function salvarConfig() {
  writeFileSync(CONFIG, JSON.stringify(config, null, 2) + '\n')
}

function relatar(resultado) {
  let ok = true
  for (const r of resultado) {
    const bom = r.status >= 200 && r.status < 300
    ok &&= bom
    console.log(`  ${bom ? 'ok  ' : 'ERRO'} ${r.op.padEnd(6)} ${r.id ?? ''}${bom ? '' : `  HTTP ${r.status}: ${r.erro}`}`)
  }
  return ok
}

function sincronizar(nome) {
  const alvo = config.sincronizados[nome]
  if (!alvo) throw new Error(`não há texto sincronizado chamado ${nome}`)
  const mensagens = lerMensagens(resolve(ROOT, alvo.arquivo)).map(separarAnexos)
  const id = canal(alvo.canal)
  console.log(`${alvo.arquivo} → canal ${alvo.canal} (${id}), ${mensagens.length} mensagens:`)
  if (!conferir(mensagens)) process.exit(1)
  const antigas = alvo.mensagens
  const acoes = mensagens.map(({ texto, anexos }, i) => {
    const arquivos = anexos.map((a) => ({ nome: basename(a), b64: readFileSync(a).toString('base64') }))
    const acao = i < antigas.length ? { op: 'patch', canal: id, id: antigas[i], texto } : { op: 'post', canal: id, texto }
    return arquivos.length ? { ...acao, anexos: arquivos } : acao
  })
  for (const velha of antigas.slice(mensagens.length)) acoes.push({ op: 'delete', canal: id, id: velha })
  for (const extra of (flags.apagar ?? '').split(',').filter(Boolean)) acoes.push({ op: 'delete', canal: id, id: extra })
  if (!('publicar' in flags)) {
    console.log(`\nNada enviado. Com --publicar: ${acoes.map((a) => a.op).join(', ')}.`)
    return
  }
  const resultado = noServidor(acoes)
  const ok = relatar(resultado)
  // Guarda os ids do que está no canal, mesmo se algo falhou no meio: o que foi postado ou editado, a
  // mensagem que não chegou a ser editada e a que devia sair e não saiu.
  const feita = (i) => resultado[i] && resultado[i].status >= 200 && resultado[i].status < 300
  const ids = []
  acoes.forEach((a, i) => {
    if (a.op === 'delete') {
      if (!feita(i) && antigas.includes(a.id)) ids.push(a.id)
    } else if (feita(i)) ids.push(resultado[i].id)
    else if (a.op === 'patch') ids.push(a.id)
  })
  alvo.mensagens = ids
  salvarConfig()
  console.log(ok ? `\nCanal em dia. Ids em ${CONFIG}.` : '\nParou no primeiro erro: corrija e rode de novo.')
  if (!ok) process.exit(1)
}

function rascunho(arquivo) {
  if (!arquivo) throw new Error('uso: node tools/discord.mjs rascunho <arquivo.md> [--publicar]')
  const mensagens = lerMensagens(resolve(arquivo)).map(separarAnexos)
  console.log(`${arquivo} → rascunho no 🍀・dev (privado), ${mensagens.length} mensagens:`)
  if (!conferir(mensagens)) process.exit(1)
  if (!('publicar' in flags)) return console.log('\nNada enviado. Com --publicar, posta no 🍀・dev.')
  const id = canal('dev')
  const postados = (flags.editar ?? '').split(',').filter(Boolean)
  const acoes = mensagens.map(({ texto, anexos }, i) => {
    const arquivos = anexos.map((a) => ({ nome: basename(a), b64: readFileSync(a).toString('base64') }))
    const acao = postados[i] ? { op: 'patch', canal: id, id: postados[i], texto } : { op: 'post', canal: id, texto }
    return arquivos.length ? { ...acao, anexos: arquivos } : acao
  })
  if (!relatar(noServidor(acoes))) process.exit(1)
  console.log('\nNo Discord: ⋯ na mensagem > Copiar texto, e cole no canal de destino.')
}

function ler(nome, n = 10) {
  if (!nome) throw new Error('uso: node tools/discord.mjs ler <canal|id> [n]')
  if (canal(nome) === config.canais.dev) throw new Error('o 🍀・dev é o canal particular do mirai: não se lê por aqui')
  const [r] = noServidor([{ op: 'ler', canal: canal(nome), n: Math.min(100, Number(n) || 10) }])
  if (!relatar([r])) process.exit(1)
  for (const m of r.mensagens.reverse()) {
    console.log(`\n--- ${m.id} | ${m.autor}${m.bot ? ' (bot)' : ''} | ${m.quando}${m.editada ? ` (editada ${m.editada})` : ''} UTC`)
    console.log(m.texto)
    if (m.anexos.length) console.log(`[anexos: ${m.anexos.join(', ')}]`)
    if (m.cargos?.length) console.log(`[notificou os cargos: ${m.cargos.join(', ')}]`)
  }
}

function cargos() {
  const [r] = noServidor([{ op: 'cargos', canal: config.canais.novidades }])
  if (!relatar([r])) process.exit(1)
  for (const c of r.cargos) console.log(`${c.id}  ${c.nome}${c.id === config.cargoAvisos ? '  (cargo de avisos)' : ''}`)
}

function novidade(arquivo) {
  if (!arquivo) throw new Error('uso: node tools/discord.mjs novidade <arquivo.md> [--publicar]')
  const mensagens = lerMensagens(resolve(arquivo)).map(separarAnexos)
  console.log(`${arquivo} → 🔁・novidades, ${mensagens.length} mensagens:`)
  if (!conferir(mensagens)) process.exit(1)
  const marca = `<@&${config.cargoAvisos}>`
  const chave = relative(ROOT, resolve(arquivo)).replace(/\\/g, '/')
  const postadas = config.novidades?.[chave] ?? []
  if (postadas.length && postadas.length !== mensagens.length) throw new Error(`${chave} já foi postado com ${postadas.length} mensagens: edite sem mudar a quantidade`)
  const notifica = !postadas.length && mensagens.some((m) => m.texto.includes(marca))
  if (postadas.length) console.log(`  já postado: edita ${postadas.join(', ')}`)
  console.log(notifica ? '  notifica o cargo de avisos' : '  ninguém é notificado')
  if (!('publicar' in flags)) return console.log('\nNada enviado. Com --publicar, posta no 🔁・novidades.')
  const id = canal('novidades')
  const acoes = mensagens.map(({ texto, anexos }, i) => {
    const arquivos = anexos.map((a) => ({ nome: basename(a), b64: readFileSync(a).toString('base64') }))
    const acao = postadas.length ? { op: 'patch', canal: id, id: postadas[i], texto } : { op: 'post', canal: id, texto, cargos: texto.includes(marca) ? [config.cargoAvisos] : [] }
    return arquivos.length ? { ...acao, anexos: arquivos } : acao
  })
  const resultado = noServidor(acoes)
  const ok = relatar(resultado)
  if (!postadas.length) {
    config.novidades ??= {}
    config.novidades[chave] = resultado.filter((r) => r.status < 300).map((r) => r.id)
    salvarConfig()
  }
  if (!ok) process.exit(1)
}

function apagar(nome, mensagem) {
  if (!nome || !/^\d{17,20}$/.test(mensagem || '')) throw new Error('uso: node tools/discord.mjs apagar <canal> <id da mensagem> --publicar')
  const id = canal(nome)
  if (id === config.canais.dev) throw new Error('o 🍀・dev é o canal particular do mirai: nada se apaga lá por aqui')
  if (!('publicar' in flags)) return console.log(`Nada apagado. Com --publicar, apaga a mensagem ${mensagem} do canal ${nome}.`)
  if (!relatar(noServidor([{ op: 'delete', canal: id, id: mensagem }]))) process.exit(1)
}

function nomeDoCanal(nome) {
  if (!nome) throw new Error('uso: node tools/discord.mjs canal <canal|id>')
  const [r] = noServidor([{ op: 'canal', canal: canal(nome) }])
  if (!relatar([r])) process.exit(1)
  console.log(r.nome)
}

try {
  if (comando === 'rascunho') rascunho(args[0])
  else if (comando === 'ler') ler(args[0], args[1])
  else if (comando === 'canal') nomeDoCanal(args[0])
  else if (comando === 'cargos') cargos()
  else if (comando === 'novidade') novidade(args[0])
  else if (comando === 'apagar') apagar(args[0], args[1])
  else if (comando && config.sincronizados[comando]) sincronizar(comando)
  else {
    console.log('uso: node tools/discord.mjs <como-jogar [--publicar] | rascunho <arquivo.md> [--publicar] | ler <canal> [n]>')
    process.exit(comando ? 1 : 0)
  }
} catch (e) {
  console.error(`ERRO: ${e.message}`)
  process.exit(1)
}
