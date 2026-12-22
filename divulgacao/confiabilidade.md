<!--
Canal 👾・confiabilidade do Discord. GERADO por "node tools/virustotal.mjs" em 22/12/2026, 20:02:37: não edite à mão.
Para mudar os textos, mude a ferramenta. As fotos ficam em .cache/virustotal/fotos (fora do git).
Publicar: node tools/virustotal.mjs --publicar (ou node tools/discord.mjs confiabilidade --publicar).
-->

# 👾 Nossos arquivos no antivírus
A cada versão nova, tudo o que você baixa para jogar passa pelo **VirusTotal**, o serviço do Google que examina cada arquivo com cerca de 70 antivírus ao mesmo tempo (Microsoft Defender, Kaspersky, BitDefender, ESET, Avast, Malwarebytes e muitos outros). Logo abaixo, cada arquivo tem a sua mensagem, com a foto do resultado e o link da análise no próprio site.

## 🪟 "O Windows protegeu o computador"
O Mirai Launcher e o Updater ainda não têm certificado digital, que é pago e caro. Por isso o Windows avisa na primeira vez: o aviso quer dizer que o programa é novo e pouco baixado, não que achou vírus. Clique em **Mais informações > Executar assim mesmo**.

## 🤔 E quando 1 ou 2 antivírus apontam algo?
Às vezes um antivírus acusa por palpite automático (nomes com "ML", "Generic" ou "Heur"), principalmente em programa novo e sem certificado. Até o instalador oficial do Tailscale, assinado por uma empresa grande, tem 1 aviso assim (veja no fim do canal). O que vale é o conjunto, e o que dizem os grandes.

## 🔎 Confira você mesmo
Não precisa acreditar só na gente:
- **O arquivo que você baixou:** arraste-o para <https://www.virustotal.com>. O site reconhece cada arquivo por uma impressão digital (o SHA-256, embaixo de cada foto) e abre na hora a mesma análise daqui. Se ele não reconhecer o arquivo ou mostrar outro SHA-256, o arquivo não é o nosso: apague e baixe de novo pelos links do <#1584847502207885444>.
- **O código:** o Mirai Launcher e o Updater têm o código aberto, que qualquer pessoa pode ler: <https://github.com/II-mirai-II/mirai-launcher> e <https://github.com/II-mirai-II/survival-plus/tree/main/updater-src>

---

# 🚀 Mirai Launcher 2.5.5
Instalador · `Mirai-Launcher-Setup.exe`

✅ **Nenhum dos 62 antivírus encontrou nada**

🔗 <https://www.virustotal.com/gui/file/63f0d8b103815a4586584c92a951430a773075be3c6ddc907c5286732527d0f9>
-# Analisado em 22/12/2026 · SHA-256: `63f0d8b103815a4586584c92a951430a773075be3c6ddc907c5286732527d0f9`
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

# 📦 Survival Plus 1.9.0
Modpack para Prism e Modrinth App · `Survival-Plus.mrpack`

✅ **Nenhum dos 65 antivírus encontrou nada**

🔗 <https://www.virustotal.com/gui/file/28bc5d249221331ba7c6edec95f6cc6b10b8630a83b04208166d8912f0353b8e>
-# Analisado em 22/12/2026 · SHA-256: `28bc5d249221331ba7c6edec95f6cc6b10b8630a83b04208166d8912f0353b8e`
[anexo: .cache/virustotal/fotos/mrpack.png]

---

# 🗜️ Survival Plus 1.9.0 completo
Zip com todos os arquivos, mods do grupo inclusos · `Survival-Plus-Completo.zip`

✅ **Nenhum dos 35 antivírus encontrou nada**

🔗 <https://www.virustotal.com/gui/file/1812146497c4297af999b7ab842d4f9577d5440558cd0d30fd2d7ebd2bac5b4e>
-# Analisado em 22/12/2026 · SHA-256: `1812146497c4297af999b7ab842d4f9577d5440558cd0d30fd2d7ebd2bac5b4e`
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

⚠️ **1 de 67 antivírus apontou algo:** Zillya (`Trojan.Shellcode.Win32.2882`)
Microsoft Defender, Kaspersky, BitDefender, ESET, Avast e Malwarebytes não encontraram nada.

ℹ️ Só o Zillya, um antivírus pequeno, acusa, e com um nome genérico ("Trojan.Shellcode"). É o tipo de alarme falso comum em instaladores, que guardam o programa compactado dentro deles. O instalador é assinado digitalmente pela Tailscale Inc. (assinatura conferida em 22/12/2026), e o Microsoft Defender do próprio Windows, atualizado e com a proteção na nuvem ligada, não acusa nada nele (testado em 22/12/2026).

🔗 <https://www.virustotal.com/gui/file/91d41e542cf8869f071e3c7cc6d4b932fc7003d32d23e61a092cfcddea047045>
-# Analisado em 22/12/2026 · SHA-256: `91d41e542cf8869f071e3c7cc6d4b932fc7003d32d23e61a092cfcddea047045`
[anexo: .cache/virustotal/fotos/tailscale.png]
