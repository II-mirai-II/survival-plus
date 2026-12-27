#!/usr/bin/env node
// Abre o jogo (ou qualquer programa) nos testes, seguindo as duas regras do usuário (26/12/2026):
//
//   oculto (o padrão)  numa área de trabalho separada do Windows, sem aparecer na tela, sem som e sem tomar o foco
//   --visivel          só quando ele precisa ver, ouvir ou ajudar: sem a música do jogo e com o mouse e o teclado dele,
//                      copiados do options.txt da instância do Mirai Launcher
//
//   node tools/janela.mjs [--visivel] [--tela-cheia] --inst=<pasta do jogo> -- <programa> [argumentos]
//   node tools/janela.mjs -- <programa> [argumentos]      outros programas (o launcher): só esconde a janela
//
// As linhas trocadas no options.txt da pasta de teste voltam ao que eram quando o jogo fecha. O layout do usuário nunca
// sai de lá: ele não pode ir para o pack.
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DELE = join(process.env.APPDATA ?? '', 'MiraiLauncher', 'instances', 'pack-ii-mirai-ii-survival-plus', 'options.txt')
const MOUSE_E_TECLADO = /^(key_|(mouseSensitivity|rawMouseInput|invertYMouse|discrete_mouse_scroll|mouseWheelSensitivity|toggleCrouch|toggleSprint|autoJump|touchscreen|operatorItemsTab)$)/

/** O oculto.exe, compilado na primeira vez com o csc que vem no Windows. */
function oculto() {
  const fonte = join(ROOT, 'tools', 'oculto', 'Oculto.cs')
  const exe = join(ROOT, '.cache', 'oculto.exe')
  if (!existsSync(exe) || statSync(exe).mtimeMs < statSync(fonte).mtimeMs) {
    mkdirSync(dirname(exe), { recursive: true })
    execFileSync(join(process.env.WINDIR ?? 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'), ['/nologo', '/codepage:65001', `/out:${exe}`, fonte], { windowsHide: true })
  }
  return exe
}

const linhas = (texto) => new Map(texto.split(/\r?\n/).filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1)]))

/** Troca (ou acrescenta) linhas do options.txt; valor null apaga a linha. Devolve os valores de antes. */
function trocar(arquivo, novos) {
  const texto = existsSync(arquivo) ? readFileSync(arquivo, 'utf8') : ''
  const mapa = linhas(texto)
  const antes = Object.fromEntries(Object.keys(novos).map((k) => [k, mapa.get(k) ?? null]))
  const resto = texto.split(/\r?\n/).filter((l) => l && !Object.hasOwn(novos, l.slice(0, l.indexOf(':'))))
  const postas = Object.entries(novos).filter(([, v]) => v !== null).map(([k, v]) => `${k}:${v}`)
  writeFileSync(arquivo, [...resto, ...postas].join('\n') + '\n')
  return antes
}

function devolver(inst) {
  const registro = join(inst, '.janela-antes.json')
  if (!existsSync(registro)) return
  trocar(join(inst, 'options.txt'), JSON.parse(readFileSync(registro, 'utf8')))
  rmSync(registro)
}

/** Como o spawn do Node, seguindo as regras. inst: a pasta do jogo, para as opções; sem ela, só esconde a janela. */
export function abrir(programa, args, { inst = null, visivel = false, telaCheia = false, ...spawnOpts } = {}) {
  if (inst) {
    devolver(inst) // um teste interrompido antes de devolver
    const novos = { fullscreen: String(telaCheia) }
    if (visivel) {
      if (!existsSync(DELE)) throw new Error(`Não achei as configurações do usuário em ${DELE}`)
      novos.soundCategory_music = '0.0'
      for (const [k, v] of linhas(readFileSync(DELE, 'utf8'))) if (MOUSE_E_TECLADO.test(k)) novos[k] = v
    } else novos.soundCategory_master = '0.0'
    writeFileSync(join(inst, '.janela-antes.json'), JSON.stringify(trocar(join(inst, 'options.txt'), novos)))
  }
  const filho = visivel ? spawn(programa, args, spawnOpts) : spawn(oculto(), [programa, ...args], { windowsHide: true, ...spawnOpts })
  if (inst) filho.once('exit', () => devolver(inst))
  return filho
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const corte = process.argv.indexOf('--')
  const [programa, ...args] = corte < 0 ? [] : process.argv.slice(corte + 1)
  const opcoes = process.argv.slice(2, corte)
  if (!programa) {
    console.error('uso: node tools/janela.mjs [--visivel] [--tela-cheia] [--inst=<pasta do jogo>] -- <programa> [argumentos]')
    process.exit(2)
  }
  const inst = opcoes.find((a) => a.startsWith('--inst='))?.slice(7)
  const filho = abrir(programa, args, { inst: inst ? resolve(inst) : null, visivel: opcoes.includes('--visivel'), telaCheia: opcoes.includes('--tela-cheia'), stdio: 'inherit' })
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => filho.kill())
  filho.on('exit', (c) => (process.exitCode = c ?? 1))
}
