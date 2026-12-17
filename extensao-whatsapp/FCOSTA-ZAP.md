# FCosta Zap — guia para alterações

Extensão do Chrome, só para uso pessoal do Sérgio Costa, que funciona dentro do **WhatsApp Web**.
Substitui o WaSeller (pago). Grátis: roda só no Chrome do Sérgio, sem servidor.

## Onde ficam os arquivos (repositório serfico21-arch/central_fcosta)

| Arquivo | Para que serve |
|---|---|
| `extensao-whatsapp/manifest.json` | Dados da extensão (nome, versão, permissões) |
| `extensao-whatsapp/fcosta-zap.js` | Toda a lógica (respostas, etiquetas, funil, imóvel, cópia) |
| `extensao-whatsapp/fcosta-zap.css` | Visual claro e verde (desde 1.2.0, pedido do Sérgio): fundo branco, verde `#25D366`, verde escuro `#128C4C` |
| `extensao-whatsapp/icone-16.png`, `icone-48.png`, `icone-128.png` | Logo verde "WFC" (quadrado verde com letras brancas, desenho próprio) |
| `extensao-whatsapp/LEIA-ME.txt` | Passo a passo de instalação para o Sérgio |
| `fcosta-zap.zip` | Extensão pronta para baixar (é a pasta acima compactada, dentro de uma pasta "FCosta Zap") |
| `fcosta-zap.html` | Página de demonstração (imitação do WhatsApp com a extensão rodando) |
| `index.html` | Botão "FCosta Zap (WhatsApp Web)" na lista de itens, categoria `clientes` |

## O que a extensão faz (versão 1.2.0, 17/12/2026)

Funciona no WhatsApp Web do Chrome, com conta normal ou **WhatsApp Business** (é a mesma página).

- **Barra de etiquetas** em cima da lista de conversas (`#side`), com contador. Clicar filtra o Funil por aquela etiqueta.
- Botão verde **"WFC"** abre o painel com 6 abas. Bolinha vermelha = agendamento ou lembrete vencido.

1. **Respostas** — respostas rápidas. Clicar põe o texto na caixa. `/atalho` + **Tab** também. Marcadores: `{nome}`, `{imovel}` (código do imóvel do contato), `{link}` (`https://fcostacorretor.com/imovel.html?id=CÓDIGO`).
2. **Contato** — etiquetas, código do imóvel de interesse, anotação, lembrete (botões Amanhã/3/7 dias), "Agendar mensagem". Gerenciar etiquetas: criar, renomear, cor, ordem (setas), marcar como etapa do funil.
3. **Funil** — etiquetas com `funil:true` viram etapas; arrastar o nome muda de etapa. Mostra "Chamar hoje" (lembretes) e "Sem resposta há N dias" (follow-up, N em Mais). Busca por nome, nota, código ou telefone.
4. **Agenda** — mensagens agendadas (dia e hora). Na hora: aviso + bolinha vermelha; "Abrir e pôr na caixa" abre a conversa e coloca o texto (não envia).
5. **Imóvel** — manda para o robô. Lista dos últimos 30 envios com o código de resposta e **Reenviar**. Opção "Ler minhas mensagens Imóvel": na conversa marcada como "conversa comigo", mensagens minhas novas (até 15 min, pela hora do WhatsApp) que começam com Imóvel/Cadastrar/Cadastro vão para o robô. Mensagens antigas são marcadas como vistas e nunca vão.
6. **Mais** — conversar com número não salvo; link `wa.me` com mensagem pronta; **puxar todas as conversas** (rola a lista `#pane-side` e guarda os nomes); trazer contatos de um **CSV do Google Contatos**; ligar/desligar a barra; dias do follow-up; cópia de segurança (arquivo `fcosta-zap-backup_DD-MM-AAAA_HH-MM.json`, e cópia automática diária dentro do Chrome, guarda 7).

As etiquetas e o código do imóvel do contato também aparecem no topo da conversa aberta.

**Regra importante:** a extensão **nunca envia mensagem para cliente sozinha**. Só põe o texto na caixa; o Sérgio aperta Enviar. Envio em massa, auto atendimento, fluxo e robô de resposta ficaram de fora de propósito (risco de bloqueio do número). O único envio automático é para o **robô de cadastro** (Netlify), só com as mensagens dele mesmo na conversa com ele mesmo, e só se ele ligar a opção.

## Onde ficam os dados

- No próprio Chrome: `chrome.storage.local`, chave `fczap`. Cópias automáticas: chave `fczap_copias`.
- Formato: `{ respostas:[{atalho,texto}], etiquetas:[{nome,cor,funil}], contatos:{ "Nome": {etiquetas:[], nota, lembrete:"AAAA-MM-DD", imovel, tel, atualizado} }, agendados:[{id,nome,texto,quando:"AAAA-MM-DDTHH:MM",feito}], envios:[...], vistos:[ids], config:{eu, autoImovel, followDias, barra}, versao:2 }`
- Quem tinha a versão 1 ganha as etiquetas e respostas novas sozinho (`atualizarDados()`), sem perder nada.
- O contato é identificado pelo **nome que aparece no topo da conversa** (ou o número, se não estiver salvo). `tel` guarda o número quando se sabe (contatos sem nome, CSV), para abrir a conversa direto.
- Na demonstração (`fcosta-zap.html`) os dados ficam no `localStorage`, chaves `fczap_demo_fczap` e `fczap_demo_fczap_copias`.

## Robô de cadastro de imóvel

- Endereço: `https://ephemeral-kitten-41b175.netlify.app/.netlify/functions/whatsapp-robo` (porta de entrada com CORS; ela repassa para `whatsapp-robo-background`). Não chamar o background direto: ele não responde CORS e o navegador bloqueia.
- Código do robô: repositório `sergiofcostacorretor-jpg/fcostacorrigido`, pasta `netlify/functions/`.
- A extensão manda no mesmo formato do WebHook do WaSeller:
  `{eventDetails:{type:"chat", body:"Imóvel ...", id:{fromMe:true, id:"...", remote:{user:"5511993509109"}}}}`
- O texto precisa começar com "Imóvel", "Cadastrar" ou "Cadastro" (a extensão põe "Imóvel" na frente se faltar).
- Rascunhos ficam no Netlify Blobs (loja `rascunhos-whats`) e aparecem no Painel ADM, botão verde "Rascunhos do WhatsApp".
- Sem `ANTHROPIC_API_KEY` no Netlify o robô usa regras simples (funciona, mas entende menos).

## Alterações comuns (onde mexer em `fcosta-zap.js`)

- **Respostas e etiquetas que vêm prontas:** objeto `PADRAO` no começo do arquivo. Só vale para quem instala pela primeira vez; quem já usa muda pelo painel.
- **Número do WhatsApp do Sérgio:** `MEU_NUMERO`.
- **Endereço do robô:** `ROBO` (e também em `host_permissions` do `manifest.json`).
- **Nova aba:** criar o botão em `criarTela()` (`data-aba="nome"`), criar a função `telaNome(c)` e incluir em `mostrar()`.
- **Etiquetas e respostas novas para quem já usa:** pôr no `PADRAO` e subir `versao` (ver `atualizarDados()`).
- **Ler mensagens da conversa:** `minhasMensagens()` (`#main [data-id^="true_"]`, texto em `span.selectable-text`, hora em `[data-pre-plain-text]`).
- **Lista de conversas:** `puxarConversas()` (`#pane-side span[dir="auto"][title]`) e `atualizarBarra()` (`#side`).
- **Cores:** `fcosta-zap.css`.
- **Se o WhatsApp Web mudar e algo parar:** ver as funções `conversaAtual()` (nome no topo: `#main header span[dir="auto"]`), `caixaMensagem()` (`footer div[contenteditable="true"]`) e `abrirConversa()` (busca: `#side div[contenteditable="true"]`).

## Depois de alterar

1. Aumentar `version` no `manifest.json` (ex.: 1.0.0 → 1.0.1).
2. Testar a sintaxe: `node --check extensao-whatsapp/fcosta-zap.js`.
3. Refazer a demonstração `fcosta-zap.html`: ela leva uma cópia do CSS (do comentário `/* FCosta Zap — visual claro e verde (logo WFC) */` até `</style>`) e do JS (último `<script>`). Na demo, o envio ao robô é simulado e não manda nada.
4. Refazer o `fcosta-zap.zip` (pasta "FCosta Zap" com o conteúdo de `extensao-whatsapp/`).
5. O Sérgio atualiza no Chrome: `chrome://extensions` → botão de recarregar (seta circular) na FCosta Zap. Se baixou o zip novo, trocar os arquivos da pasta antes.

## Regras do Sérgio

- Textos em português do Brasil, simples. Visual claro e verde (ele não gostou do fundo escuro), logo WFC própria: não copiar marca nem desenho do WaSeller. Sem emojis como ícone.
- Não colocar senhas nem chaves no código.
- Cuidar da LGPD: os dados dos contatos ficam só no Chrome dele.
