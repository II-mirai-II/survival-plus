<!--
Canal 👾・confiabilidade do Discord. GERADO por "node tools/virustotal.mjs" em 23/12/2026, 03:07:26: não edite à mão.
Para mudar os textos, mude a ferramenta. As fotos ficam em .cache/virustotal/fotos (fora do git).
Publicar: node tools/virustotal.mjs --publicar (ou node tools/discord.mjs confiabilidade --publicar).
-->

# 👾 Nossos arquivos no antivírus
A cada versão nova, tudo o que você baixa para jogar passa pelo **VirusTotal**, o serviço do Google que examina cada arquivo com cerca de 70 antivírus ao mesmo tempo (Microsoft Defender, Kaspersky, BitDefender, ESET, Avast, Malwarebytes e muitos outros). Logo abaixo, cada arquivo tem a sua mensagem, com a foto do resultado e o link da análise no próprio site.

## 🪟 "O Windows protegeu o computador"
O Mirai Launcher e o Updater ainda não têm certificado digital, que é pago e caro. Por isso o Windows avisa na primeira vez: o aviso quer dizer que o programa é novo e pouco baixado, não que achou vírus. Clique em **Mais informações > Executar assim mesmo**.

## 🤔 E quando 1 ou 2 antivírus apontam algo?
Às vezes um antivírus acusa por palpite automático (nomes com "ML", "Generic" ou "Heur"), principalmente em programa novo e sem certificado. O que vale é o conjunto, e o que dizem os grandes.

## 🔎 Confira você mesmo
Não precisa acreditar só na gente:
- **O arquivo que você baixou:** arraste-o para <https://www.virustotal.com>. O site reconhece cada arquivo por uma impressão digital (o SHA-256, embaixo de cada foto) e abre na hora a mesma análise daqui. Se ele não reconhecer o arquivo ou mostrar outro SHA-256, o arquivo não é o nosso: apague e baixe de novo pelos links do <#1584847502207885444>.
- **O código:** o Mirai Launcher e o Updater têm o código aberto, que qualquer pessoa pode ler: <https://github.com/II-mirai-II/mirai-launcher> e <https://github.com/II-mirai-II/survival-plus/tree/main/updater-src>

---

# 🚀 Mirai Launcher 2.5.6
Instalador · `Mirai-Launcher-Setup.exe`

✅ **Nenhum dos 63 antivírus encontrou nada**

🔗 <https://www.virustotal.com/gui/file/16cccdc22392cff83cab2a41398f8139ee8a8ad096f8f8f2b45fdf3770d9a0b5>
-# Analisado em 23/12/2026 · SHA-256: `16cccdc22392cff83cab2a41398f8139ee8a8ad096f8f8f2b45fdf3770d9a0b5`
[anexo: .cache/virustotal/fotos/launcher.png]

---

# 🔄 Survival Plus Updater 1.0.0
Programa · `Survival-Plus-Updater.exe`

⚠️ **1 de 70 antivírus apontou algo:** Microsoft (`Trojan:Win32/Wacatac.B!ml`)
Kaspersky, BitDefender, ESET, Avast e Malwarebytes não encontraram nada.

ℹ️ O "!ml" no nome quer dizer palpite automático (inteligência artificial) da Microsoft, comum em programa novo, pequeno e sem certificado. O Microsoft Defender do próprio Windows, atualizado e com a proteção na nuvem ligada, não acusa nada nele (testado em 22/12/2026). O código do Updater é aberto: <https://github.com/II-mirai-II/survival-plus/tree/main/updater-src>

🔗 <https://www.virustotal.com/gui/file/c1f738d9bfc64f477462e3d294eba0be0076c91999c1311142d17ef683104052>
-# Analisado em 22/12/2026 · SHA-256: `c1f738d9bfc64f477462e3d294eba0be0076c91999c1311142d17ef683104052`
[anexo: .cache/virustotal/fotos/updater.png]

---

# 📦 Survival Plus 2.0.2
Modpack para Prism e Modrinth App · `Survival-Plus.mrpack`

✅ **Nenhum dos 64 antivírus encontrou nada**

🔗 <https://www.virustotal.com/gui/file/f3105ad930bd60f991026832af9062445978e3cb812e7aace8ef0ec8ff6390bc>
-# Analisado em 23/12/2026 · SHA-256: `f3105ad930bd60f991026832af9062445978e3cb812e7aace8ef0ec8ff6390bc`
[anexo: .cache/virustotal/fotos/mrpack.png]

---

# 🗜️ Survival Plus 2.0.2 completo
Zip com todos os arquivos, mods do grupo inclusos · `Survival-Plus-Completo.zip`

✅ **Nenhum dos 34 antivírus encontrou nada**

🔗 <https://www.virustotal.com/gui/file/551be3174857cc81ab09355e8be8517f2a10d7b324af29120705b4ea7ed02643>
-# Analisado em 23/12/2026 · SHA-256: `551be3174857cc81ab09355e8be8517f2a10d7b324af29120705b4ea7ed02643`
[anexo: .cache/virustotal/fotos/zip.png]

---

# 🔐 E o Tailscale?
É o programa que liga o seu PC ao servidor. É de uma empresa canadense, a **Tailscale Inc.**, usado no mundo todo por empresas e desenvolvedores, com o instalador assinado digitalmente por ela e o código aberto: <https://github.com/tailscale/tailscale>
- A conexão é criptografada de ponta a ponta (WireGuard).
- O convite dá acesso a **uma única máquina**, o servidor, e só ao que o jogo usa. Os outros jogadores não enxergam o seu PC.
- O servidor não consegue abrir conexão com o seu PC: pelas regras do Tailscale, máquina compartilhada fica em quarentena.
- Para tirar, basta desinstalar pelo Windows, como qualquer programa. Baixe sempre do site oficial: <https://tailscale.com/download>

## 🔐 Tailscale 1.106.6
Instalador oficial · `tailscale-setup-1.106.6.exe`

✅ **Nenhum dos 69 antivírus encontrou nada**

ℹ️ O instalador é assinado digitalmente pela Tailscale Inc. (assinatura conferida em 22/12/2026), e o Microsoft Defender do próprio Windows, atualizado e com a proteção na nuvem ligada, não acusa nada nele (testado em 22/12/2026).

🔗 <https://www.virustotal.com/gui/file/91d41e542cf8869f071e3c7cc6d4b932fc7003d32d23e61a092cfcddea047045>
-# Analisado em 22/12/2026 · SHA-256: `91d41e542cf8869f071e3c7cc6d4b932fc7003d32d23e61a092cfcddea047045`
[anexo: .cache/virustotal/fotos/tailscale.png]
