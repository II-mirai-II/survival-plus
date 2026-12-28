<!--
Canal 👾・confiabilidade do Discord. GERADO por "node tools/virustotal.mjs" em 28/12/2026, 07:29:19: não edite à mão.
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

# 🚀 Mirai Launcher 2.7.0
Instalador · `Mirai-Launcher-Setup.exe`

✅ **Nenhum dos 67 antivírus encontrou nada**

🔗 <https://www.virustotal.com/gui/file/c2b7a6cdbd1507fd341c8914c4397041ebb88d2f78ac70b3a42fc627707ebf4b>
-# Analisado em 28/12/2026 · SHA-256: `c2b7a6cdbd1507fd341c8914c4397041ebb88d2f78ac70b3a42fc627707ebf4b`
[anexo: .cache/virustotal/fotos/launcher.png]

---

# 🔄 Survival Plus Updater 1.0.1
Programa · `Survival-Plus-Updater.exe`

✅ **Nenhum dos 70 antivírus encontrou nada**

🔗 <https://www.virustotal.com/gui/file/84870224808b7455ccc8c0577115cec994aba31936baeca0269c962acecd07a6>
-# Analisado em 27/12/2026 · SHA-256: `84870224808b7455ccc8c0577115cec994aba31936baeca0269c962acecd07a6`
[anexo: .cache/virustotal/fotos/updater.png]

---

# 📦 Survival Plus 2.4.1
Modpack para Prism e Modrinth App · `Survival-Plus.mrpack`

✅ **Nenhum dos 63 antivírus encontrou nada**

🔗 <https://www.virustotal.com/gui/file/952c8b945df5defe69b9d84d9db0c602090a26c44bef93ed12ffdc6bf6ac6b87>
-# Analisado em 28/12/2026 · SHA-256: `952c8b945df5defe69b9d84d9db0c602090a26c44bef93ed12ffdc6bf6ac6b87`
[anexo: .cache/virustotal/fotos/mrpack.png]

---

# 🗜️ Survival Plus 2.4.1 completo
Zip com todos os arquivos, mods do grupo inclusos · `Survival-Plus-Completo.zip`

✅ **Nenhum dos 36 antivírus encontrou nada**

🔗 <https://www.virustotal.com/gui/file/36f0f0a607334189de7d43c433b85ebb1d67012893b344756a73fef27e61d2f4>
-# Analisado em 28/12/2026 · SHA-256: `36f0f0a607334189de7d43c433b85ebb1d67012893b344756a73fef27e61d2f4`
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
-# Analisado em 27/12/2026 · SHA-256: `91d41e542cf8869f071e3c7cc6d4b932fc7003d32d23e61a092cfcddea047045`
[anexo: .cache/virustotal/fotos/tailscale.png]
