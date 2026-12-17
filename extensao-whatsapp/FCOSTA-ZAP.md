# FCosta Zap — guia para alterações

Extensão do Chrome, só para uso pessoal do Sérgio Costa, que funciona dentro do **WhatsApp Web**.
Substitui o WaSeller (pago). Grátis: roda só no Chrome do Sérgio, sem servidor.

## Onde ficam os arquivos (repositório serfico21-arch/central_fcosta)

| Arquivo | Para que serve |
|---|---|
| `extensao-whatsapp/manifest.json` | Dados da extensão (nome, versão, permissões) |
| `extensao-whatsapp/fcosta-zap.js` | Toda a lógica (respostas, etiquetas, funil, imóvel, cópia) |
| `extensao-whatsapp/fcosta-zap.css` | Visual (preto `#0C0C0C` e champanhe `#C9A96E`) |
| `extensao-whatsapp/icone-48.png`, `icone-128.png` | Ícone "F" |
| `extensao-whatsapp/LEIA-ME.txt` | Passo a passo de instalação para o Sérgio |
| `fcosta-zap.zip` | Extensão pronta para baixar (é a pasta acima compactada, dentro de uma pasta "FCosta Zap") |
| `fcosta-zap.html` | Página de demonstração (imitação do WhatsApp com a extensão rodando) |
| `index.html` | Botão "FCosta Zap (WhatsApp Web)" na lista de itens, categoria `clientes` |

## O que a extensão faz

Botão redondo **"F"** no canto direito do WhatsApp Web abre um painel com 5 abas:

1. **Respostas** — lista de respostas rápidas. Clicar põe o texto na caixa de mensagem. Digitar `/atalho` e apertar **Tab** também troca pelo texto. `{nome}` vira o primeiro nome do contato.
2. **Contato** — etiquetas, anotação e data de lembrete do contato aberto. Também cria e apaga etiquetas.
3. **Funil** — contatos agrupados por etiqueta e lista "Chamar hoje" (lembretes vencidos). Clicar abre a conversa.
4. **Imóvel** — manda os dados para o robô de cadastro (Netlify). O rascunho aparece no Painel ADM do site, aba Adicionar.
5. **Cópia** — salva tudo num arquivo `.json` e traz de volta.

As etiquetas do contato também aparecem no topo da conversa aberta.

**Regra importante:** a extensão **nunca envia mensagem sozinha**. Só põe o texto na caixa; o Sérgio aperta Enviar. Envio em massa e robô de resposta ficaram de fora de propósito (risco de bloqueio do número).

## Onde ficam os dados

- No próprio Chrome: `chrome.storage.local`, chave `fczap`.
- Formato: `{ respostas: [{atalho, texto}], etiquetas: [{nome, cor}], contatos: { "Nome do contato": {etiquetas:[], nota, lembrete:"AAAA-MM-DD", atualizado} } }`
- O contato é identificado pelo **nome que aparece no topo da conversa** (ou o número, se não estiver salvo).
- Na demonstração (`fcosta-zap.html`) os dados ficam no `localStorage`, chave `fczap_demo`.

## Robô de cadastro de imóvel

- Endereço: `https://ephemeral-kitten-41b175.netlify.app/.netlify/functions/whatsapp-robo-background`
- Código do robô: repositório `sergiofcostacorretor-jpg/fcostacorrigido`, pasta `netlify/functions/`.
- A extensão manda no mesmo formato do WebHook do WaSeller:
  `{eventDetails:{type:"chat", body:"Imóvel ...", id:{fromMe:true, id:"fczap...", remote:{user:"5511993509109"}}}}`
- O texto precisa começar com "Imóvel", "Cadastrar" ou "Cadastro" (a extensão põe "Imóvel" na frente se faltar).
- Precisa da variável `ANTHROPIC_API_KEY` no Netlify. Grava em `fcosta_rascunhos_whats` no Firebase.

## Alterações comuns (onde mexer em `fcosta-zap.js`)

- **Respostas e etiquetas que vêm prontas:** objeto `PADRAO` no começo do arquivo. Só vale para quem instala pela primeira vez; quem já usa muda pelo painel.
- **Número do WhatsApp do Sérgio:** `MEU_NUMERO`.
- **Endereço do robô:** `ROBO` (e também em `host_permissions` do `manifest.json`).
- **Nova aba:** criar o botão em `criarTela()` (`data-aba="nome"`), criar a função `telaNome(c)` e incluir em `mostrar()`.
- **Cores:** `fcosta-zap.css`.
- **Se o WhatsApp Web mudar e algo parar:** ver as funções `conversaAtual()` (nome no topo: `#main header span[dir="auto"]`), `caixaMensagem()` (`footer div[contenteditable="true"]`) e `abrirConversa()` (busca: `#side div[contenteditable="true"]`).

## Depois de alterar

1. Aumentar `version` no `manifest.json` (ex.: 1.0.0 → 1.0.1).
2. Testar a sintaxe: `node --check extensao-whatsapp/fcosta-zap.js`.
3. Refazer a demonstração `fcosta-zap.html`: ela leva uma cópia do CSS e do JS dentro dela (blocos `<style>` e o último `<script>`). Na demo, o envio ao robô é simulado e não manda nada.
4. Refazer o `fcosta-zap.zip` (pasta "FCosta Zap" com o conteúdo de `extensao-whatsapp/`).
5. O Sérgio atualiza no Chrome: `chrome://extensions` → botão de recarregar (seta circular) na FCosta Zap. Se baixou o zip novo, trocar os arquivos da pasta antes.

## Regras do Sérgio

- Textos em português do Brasil, simples. Visual preto e champanhe, sem emojis como ícone.
- Não colocar senhas nem chaves no código.
- Cuidar da LGPD: os dados dos contatos ficam só no Chrome dele.
