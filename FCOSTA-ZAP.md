# WFC (antigo FCosta Zap) — extensão do WhatsApp Web

Extensão do Chrome, só para uso pessoal do Sérgio Costa, que funciona dentro do **WhatsApp Web**.
Substitui o WaSeller (pago). Grátis: roda só no Chrome do Sérgio, sem servidor.

## Onde ficam os arquivos (repositório serfico21-arch/central_fcosta)

| Arquivo | Para que serve |
|---|---|
| `WFC/manifest.json` | Dados da extensão (nome, versão, permissões) |
| `WFC/fcosta-zap.js` | Toda a lógica (respostas, etiquetas, funil, imóvel, cópia) |
| `WFC/fcosta-zap.css` | Visual claro e verde (desde 1.2.0), layout igual ao WaSeller desde 2.0.0: fundo branco, verde `#25D366`, verde escuro `#128C4C` |
| `WFC/icone-16.png`, `icone-48.png`, `icone-128.png` | Logo verde "WFC" (quadrado verde com letras brancas, desenho próprio) |
| `WFC/LEIA-ME.txt` | Passo a passo de instalação para o Sérgio |
| `fcosta-zap.zip` | Extensão pronta para baixar (é a pasta acima compactada, dentro de uma pasta "FCosta Zap") |
| `fcosta-zap.html` | Página de demonstração (imitação do WhatsApp com a extensão rodando) |
| `index.html` | Botão "FCosta Zap (WhatsApp Web)" na lista de itens, categoria `clientes` |

## O que a extensão faz (versão 2.0.0, 17/12/2026; Status com fila e vídeo desde a 2.10.0, 19/12/2026)

Funciona no WhatsApp Web do Chrome, com conta normal ou **WhatsApp Business** (é a mesma página).
Desde a 2.0.0 a **disposição dos botões segue o WaSeller** (pedido do Sérgio), com marca própria WFC (logo, cores e ícones nossos; não copiar marca/desenho deles).

- **Barra verde da esquerda** (`#fcz-esq`, 60px): logo WFC (abre/fecha o painel da direita), CRM, Funil, Central de agendamentos, Fluxo de mensagens, Filtro, Follow up, Robô (imóvel), Respostas, Links, Iniciar conversa, Atalhos Google; embaixo sino (bolinha vermelha = vencido), Configurações, avatar "SC" e versão.
- **Painel da direita** (`#fcz-dir`, 340px): Perfil do contato, Respostas rápidas (busca, +, filtros Tudo/Por categoria/Mais usadas; linha com ⋯, olho, seta), Notas, Caixa (agendamentos/lembretes vencidos), Configurações.
- **Topo da conversa** (`#fcz-topo`, dentro de `#main header`): Fluxo, Fixar, Respostas, Traduzir (abre Google Tradutor), Abas, Etiqueta, Encerrar, Status (Aberto/Aguardando/Urgente/Resolvido).
- **Botões redondos ao lado** (`#fcz-lado`): Imóvel (robô), Perfil, Agendadas, Google Agenda (link de modelo), Nota, Lembrete.
- **Barrinha de baixo** (`#fcz-baixo`): Assinatura, Robô, Respostas, Agendar. Botão raio (`#fcz-raio`) abre as respostas.
- **Abas de etiquetas** em cima da lista de conversas (`#fcz-barra`), com contador; filtra a lista.
- **Configurações** (janela): Geral (modo escuro, abas, backup criar/importar/automático, exportar CSV, etiquetas), Perfil (nome, CRECI, assinatura), Privacidade (desfocar fotos, nomes, mídia, etc.), Notificações, Funcionalidades do Menu e do Chat (liga/desliga cada botão, `data-ch="grupo.k"`).
- Marcadores nas respostas: `{nome}`, `{imovel}`, `{link}` (`https://fcostacorretor.com/imovel.html?id=CÓDIGO`). `/atalho` + **Tab** também funciona.

**Regra importante:** a extensão **nunca envia mensagem para cliente sozinha**. Só põe o texto na caixa; o Sérgio aperta Enviar. **Ficaram de fora de propósito:** envio em massa, auto atendimento, resposta automática e status automático (risco de bloqueio do número). O único envio automático é para o **robô de cadastro** (Netlify), só com as mensagens dele mesmo na conversa com ele mesmo, e só se ele ligar a opção. Nenhuma chave de API fica no código.

## Status do WhatsApp: fila, vídeo e programação (2.10.0)

Tela `telaStatus()` em `fcosta-zap.js` (menu da esquerda, botão Status). Antes só havia **um** status, só **foto** (copiada para a área de transferência) e um lembrete diário. Agora:

- **Fila de vários status** em `dados.statusFila`: `[{ id, nome, texto, tipo:'foto'|'video'|'texto', foto, arquivo:{tipo,nome,bytes,mime,seg}, quando:'AAAA-MM-DDTHH:MM', repetir, feito:'AAAA-MM-DD' }]`.
- **Foto:** reduzida para no máximo 1600 px (JPEG) e guardada dentro do próprio item. Vinda de imóvel do site, guarda só o endereço da foto.
- **Vídeo:** o arquivo fica no IndexedDB do navegador (banco `wfc-status`, loja `midia`, chave = `id`). No item só ficam os dados (`arquivo`). Não cabe no armazenamento normal da extensão (cerca de 10 MB).
- **Aviso de tamanho e duração** (`avisoArquivo()`, limites em `LIM_STATUS`): vermelho se passar de 90 s (limite do Status segundo o FAQ do WhatsApp) ou de 64 MB; amarelo entre 16 e 64 MB (muita gente relata 16 MB como limite do Status; as fontes divergem) ou se não deu para ler a duração. **Só avisa, não bloqueia.** Para mudar os limites, edite `LIM_STATUS`.
- **Programar:** `quando` (dia e hora). `stDevido()` diz se venceu; a sineta e a Caixa de entrada mostram "Hora de postar o status" com **Abrir Status** e **Feito hoje**. `repetir` avisa todo dia no mesmo horário. O calendário da Central de agendamentos mostra os status.
- **Postar** (`stPostar()`): foto e texto vão para a área de transferência (Ctrl+V no Status). Vídeo: o WFC abre o Status e, por até 2 minutos, vigia o campo de arquivo "Fotos e vídeos" (`input[type=file]` cujo `accept` tem `video`) e coloca o vídeo nele (`vigiarCampoArquivo()`). **Nunca usa o campo de documentos.** Se o WhatsApp mudar a tela e isso falhar, use o botão **Salvar vídeo** e escolha o arquivo na janela do WhatsApp. Esse trecho depende da página do WhatsApp Web e deve ser reconferido a cada mudança grande dela.
- **Regra mantida:** o WFC não aperta Enviar sozinho. Postagem 100% automática na hora marcada ficou de fora de propósito (risco de bloqueio do número).
- **Migração:** quem tinha o status único da versão anterior ganha esse status como primeiro item da fila (`atualizarDados()`).

## Onde ficam os dados

- No próprio Chrome: `chrome.storage.local`, chave `fczap`. Cópias automáticas: chave `fczap_copias`.
- Formato: `{ respostas:[{atalho,texto,cat}], etiquetas:[{nome,cor,funil}], contatos:{ "Nome": {etiquetas:[], nota, lembrete:"AAAA-MM-DD", imovel, tel, status, fixo, atualizado} }, agendados:[{id,nome,texto,quando:"AAAA-MM-DDTHH:MM",feito}], envios:[...], vistos:[ids], fluxos:[...], usos:{}, config:{eu, autoImovel, followDias, barra, escuro, dirAberto, assinatura, assinaturaTexto, nome, creci, menu:{}, chat:{}, priv:{}}, versao:3 }`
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
- **Novo botão no menu da esquerda:** incluir em `MENU`, tratar em `acaoMenu()` e criar a janela `telaNome()` (usa `abrirModal()`). Botões da conversa: `CHAT_TOPO`/`CHAT_LADO`/`CHAT_BAIXO` + `acaoChat()`. Abas do painel da direita: `criarPainelDir()` + `mostrarDir()`.
- **Etiquetas e respostas novas para quem já usa:** pôr no `PADRAO` e subir `versao` (ver `atualizarDados()`).
- **Ler mensagens da conversa:** `minhasMensagens()` (`#main [data-id^="true_"]`, texto em `span.selectable-text`, hora em `[data-pre-plain-text]`).
- **Lista de conversas:** `puxarConversas()` (`#pane-side span[dir="auto"][title]`) e `atualizarBarra()` (`#side`).
- **Cores:** `fcosta-zap.css`.
- **Se o WhatsApp Web mudar e algo parar:** ver as funções `conversaAtual()` (nome no topo: `#main header span[dir="auto"]`), `caixaMensagem()` (`footer div[contenteditable="true"]`) e `abrirConversa()` (busca: `#side div[contenteditable="true"]`).

## Depois de alterar

1. Aumentar `version` no `manifest.json` (ex.: 1.0.0 → 1.0.1).
2. Testar a sintaxe: `node --check WFC/fcosta-zap.js`.
3. Refazer a demonstração `fcosta-zap.html`: ela leva uma cópia do CSS (do comentário `/* FCosta Zap — visual claro e verde (marca WFC) */` (começa com "WFC —") até `</style>`) e do JS (último `<script>`). Na demo, o envio ao robô é simulado e não manda nada.
4. Refazer o `fcosta-zap.zip` (pasta "FCosta Zap" com o conteúdo de `WFC/`).
5. O Sérgio atualiza no Chrome: `chrome://extensions` → botão de recarregar (seta circular) na FCosta Zap. Se baixou o zip novo, trocar os arquivos da pasta antes.

## Regras do Sérgio

- Textos em português do Brasil, simples. Visual claro e verde (ele não gostou do fundo escuro), logo WFC própria: não copiar marca nem desenho do WaSeller. Sem emojis como ícone.
- Não colocar senhas nem chaves no código.
- Cuidar da LGPD: os dados dos contatos ficam só no Chrome dele.

## Mensagens e fluxos feitos pelo Claude (desde 2.1.0)

- Arquivo `extensao-whatsapp/zap-conteudo.json` (público no GitHub Pages). A extensão lê ao abrir o WhatsApp e a cada 30 min (`buscarConteudo()`).
- Para mandar mensagem rápida ou fluxo novo: editar o JSON e **subir `versao`**. Itens chegam com `origem:'claude'`.
- Itens do Claude podem ser atualizados ou apagados (`apagar_respostas`, `apagar_fluxos`). Itens criados pelo Sérgio **nunca** são trocados nem apagados, mesmo com o mesmo atalho.
- Arquivo público: nunca pôr nome, telefone ou dado de cliente. Nenhuma chave.
- Sérgio deu controle total ao Claude para criar mensagens rápidas e fluxos e publicar (17/12/2026).
- 17/12/2026: Sérgio mudou o nome para **WFC**. O título na Central continua "FCosta Zap (WhatsApp Web)" para não perder favoritos (chave m|título); a busca acha por "wfc". Pasta do zip: "WFC".

## Testar no celular (desde 17/12/2026, Central v161)
- A demonstração `fcosta-zap.html` tem modo celular (CSS `#demo-celular`, só na demo): painel da direita por cima, botão "Conversas", faixa fixa de 46px.
- Botão "Testar tudo": lista de 18 testes com "Abrir" e ✓ (guardado em `localStorage` `wfc_teste_ok`). Botão "Meu Zap" abre `wa.me/5511993509109` com o texto da caixa (só para o número dele).
- Ao refazer a demo, manter o bloco `<style id="demo-celular">` e o trecho "Modo celular" do script da demo.

## Backup do WaSeller (17/12/2026)
- O arquivo `backup_*.json` do WaSeller vem quase todo CRIPTOGRAFADO (texto "U2FsdGVkX1..." = AES): contatos, notas, CRM, fluxo e etiquetas não dá para ler.
- Lido e trazido: as 6 respostas rápidas e os 3 textos do auto atendimento (ausência/saudação), como respostas da categoria "Do WeSeller" no `zap-conteudo.json` (versao 2). O auto atendimento virou resposta manual (WFC não responde sozinho).
- Contatos: usar "Puxar todas as conversas" ou o CSV do Google Contatos. Nunca subir o backup para o repositório (tem dados de clientes).

## WFC no celular (Central v162, 17/12/2026)
- Página `wfc-celular.html` (não é extensão: celular não aceita extensão e o app do WhatsApp não pode ser mexido).
- Abas: Respostas, Contatos (etiquetas, imóvel, anotação, lembrete), Funil, Hoje (lembretes e parados há 3 dias), Fluxos (passo a passo), Mais.
- Envia por `https://wa.me/<número>?text=` (abre WhatsApp ou Business com o texto; ele aperta Enviar). Sem contato escolhido: `wa.me/?text=`, o WhatsApp pergunta para quem.
- Dados: `localStorage` `wfc_celular` (mesmo formato da extensão) + `nuvem-sync.js` (igual no PC e no celular). Contato escolhido: `wfc_celular_alvo`.
- Troca com a extensão pelo arquivo de backup (Mais › Trazer / Levar). Lê também `zap-conteudo.json`.

## Quem responde: Corretor, Pastor ou Pessoal (2.2.0, Central v163, 17/12/2026)
- Pedido do Sérgio: seg a sáb, 9h às 18h = Corretor; mensagem recebida com "paz", "paz do Senhor" ou "pastor" (ou contato com etiqueta "OBPC São Fernando") = Pastor; fora disso = Pessoal (Sérgio Costa).
- Extensão: `perfilConversa()` lê a última mensagem recebida (`.message-in` / `data-id^="false_"`) e mostra a barrinha `#fcz-sug` "Como Pastor /pazdosenhor ..." ao lado dos botões de baixo. Clicar põe o texto na caixa; NÃO envia sozinho.
- A assinatura (se ligada) muda junto: Pastor = "*Pastor Sérgio Costa* - O Brasil para Cristo, Jd. São Fernando"; Pessoal = "*Sérgio Costa*"; Corretor = a do Perfil.
- Respostas por categoria (`cat`): "Corretor", "Pastor", "Pessoal" (no `zap-conteudo.json` versao 3). Para a barrinha achar, a categoria tem que ser exatamente essa.
- WFC no celular: chips "Responder como" (escolhe pelo horário; contato da igreja = Pastor).

## Imóveis do site (2.3.0, Central v164, 17/12/2026)
- Menu da esquerda "Imóveis do site" (`telaImoveis()`): lê `fcosta_imoveis.json` do Firebase (leitura pública; tira vendido/panfleto/despublicado).
- "Link": põe na caixa o texto com o link da página do imóvel (`slug` → página estática com foto de prévia; sem slug → `imovel?id=`). Grava o código no contato.
- "Fotos": baixa até 10 fotos (Cloudinary) e cola na caixa como Ctrl+V (`colarFotos()`); o WhatsApp Web abre a tela de foto e o Sérgio envia.
- Manifest: host_permissions do Firebase e do res.cloudinary.com.
- WFC no celular: botão "Mandar imóvel do site" (Respostas). "Mandar link" = wa.me; "Mandar fotos" = Compartilhar do celular (`navigator.share` com arquivos), texto também vai copiado.

## Entende o pedido do cliente (2.4.0, Central v165, 17/12/2026)
- `entenderPedido(texto, imoveis)`: código (FCV009...), bairro do site (nome todo ou palavra própria, ex. "itaim", "miray"), comprar/alugar, tipo (casa, apto, terreno, sobrado, salão, kitnet; só filtra se citar um tipo). Até 3 imóveis.
- Na barrinha `#fcz-sug` aparece o botão verde com os códigos. Clicar põe na caixa o texto (`textoVariosImoveis`): **primeiro o link do site** (pedido do Sérgio), depois os imóveis com preço e link. Alugar = etiqueta "Lead de locação". NÃO envia sozinho.
- WFC no celular: em "Mandar imóvel do site", escreva ou cole o pedido; com 2+ imóveis aparece "Mandar os N juntos".

## Resposta humanizada (2.5.0, Central v166, 17/12/2026)
- `respostaHumana(texto, nome, perfil, imoveis)`: pela última mensagem do cliente sugere a próxima resposta (Saudação, Comprar, Alugar, Vender, Financiamento, Visita, Documentos, Valor, Disponível, Agradecer, Seguir; Pastor: Paz, Oração, Culto; Pessoal fora do horário). Usa o primeiro nome, "Bom dia/Boa tarde/Boa noite" pela hora e varia a frase.
- Botão verde escuro "Sugestão: ..." na barrinha `#fcz-sug` (passar o mouse mostra o texto). Clicar põe na caixa; ele muda se quiser e envia. Se combinou imóvel, vale o botão dos imóveis.
- WFC no celular: caixa "O que o cliente disse?" na aba Respostas (cole a mensagem e aparece a sugestão + imóveis).
- Regras com prefixo de palavra (`/ (alug|...)/`); ao mexer, testar frases reais.

## WFC no celular: trazer contatos (Central v167, 17/12/2026)
- Contatos › "Trazer da agenda do celular" (também em Mais): 1) `navigator.contacts.select` (Chrome Android, vários de uma vez); 2) arquivo `.vcf` (app Contatos › Exportar) ou `.csv` do Google Contatos. Só acrescenta; nunca apaga nem troca. Lista mostra 150 (busca acha o resto).
- 2.5.1 (v168): sem nome, "{nome}, segue..." vira "Segue..."; {link} usa a página fixa do imóvel (slug, com foto na prévia) achada pelo código.
- 2.6.0 (v170): CRM › "Mandar para o celular" (`mandarParaCelular()`): abre wfc-celular.html#imp=<base64url {v,c:{nome:{t,e,i,o,l}}}> no PC; a página junta (só acrescenta), limpa o link e a nuvem-sync leva ao celular. Precisa estar logado na nuvem da Central nos 2 aparelhos. Falha ao ler imóveis tenta de novo só a cada 5 min.

## 2.6.1 / 2.6.2 (17/12/2026, Central v171)
- "Mandar para o celular" não depende mais da nuvem: monta link(s) `wfc-celular.html#imp=...` e põe na conversa aberta (a conversa com ele mesmo). Ele envia e toca no link no celular. Listas grandes vão em partes (~15 mil caracteres cada). Botão "Só copiar o link" também.
- `wfc-celular.html`: importa também quando o link muda (hashchange). Só junta, nunca apaga.
- "Puxar todas as conversas" mais firme: acha sozinho a parte da lista que rola, lê só o 1º título de cada linha (nome, não a última mensagem) e espera 5 voltas paradas antes de terminar.
- 2.6.3: WFC Celular ganhou botão **Importar do computador** (aba Contatos): cola a mensagem "Contatos WFC" (uma ou várias partes) e junta os contatos.
- v172: botão **Escolher** do WFC Celular abre janela 'Para quem mandar?' (busca nos contatos + digitar número). Antes só levava para a aba Contatos e parecia não funcionar.

## 2.7.0 (17/12/2026, Central v173)
- "Mandar para o celular" em 1 clique: pede o número dele só na 1ª vez (fica em config.meuNumero, só no PC dele), abre o WFC Celular no PC com os contatos (a nuvem leva ao celular) e abre a conversa com ele mesmo e ENVIA o link sozinho (sessionStorage fczap_depois + fczap_enviar; clicarEnviar). Só para a conversa dele mesmo, a pedido do Sérgio.
- WFC Celular com visual novo: 5 abas (Responder, Contatos, Clientes = Hoje + Funil, Conversa = fluxos, Mais); barra "Para quem?" com Escolher; passos numerados 1 e 2 na Responder; Contatos com "+ Novo" e "Trazer contatos" (Do computador / Da agenda) e filtro em lista; ao abrir "Do computador" tenta colar sozinho.
- v174: WFC Celular com TECLAS REALISTAS iguais à Início da Central (fundo escuro, teclas em relevo coloridas que acendem ao toque, vibração leve). Bloco CSS 'TECLAS REALISTAS' ... 'FIM TECLAS' (apagar para voltar).
- v175: WFC Celular › Mais › 'Qual WhatsApp abrir?' (Perguntar / WhatsApp / Business), localStorage wfc_celular_app; no Android usa intent:// com package com.whatsapp ou com.whatsapp.w4b (volta para wa.me se falhar).
- v176: WFC Celular '🧪 Testar no meu celular' (Responder e Mais): simulador, ele finge ser o cliente; mostra saudação/ausência do Business + sugestão do WFC por horário (Agora/Dia útil 10h/Noite 21h); 'Testar tudo' com ✅/❌ (regras, imóveis, link primeiro, contatos, app).
- v177 (WFC 2.7.1): tratamento por perfil (pedido do Sérgio): Pastor = 'irmão/irmã Nome' (ehMulher pelo nome; sem nome 'irmão(ã)'); Corretor = nome do cliente; Pessoal = nome ou só você. Simulador não usa mais 'Cliente Teste' e respeita o horário escolhido (Bom dia/Boa noite).
- v178: simulador virou 'Conversar com o robô': parece o WhatsApp (ele = cliente à direita, robô responde sozinho à esquerda com 'digitando...'), sem etiquetas nem mensagens prontas à mostra; exemplos escondidos em 'Sem ideia do que escrever?'.

## 2.8.0 (17/12/2026, Central v179) — Chatbot FCosta no PC
- Escolha do Sérgio (cartão, opção "No PC, igual WaSeller"), avisado do risco de bloqueio do número.
- Configurações › Chatbot FCosta (ou botão do robô na barra da esquerda, selo ON). Começa DESLIGADO; ligar pede confirmação.
- A cada 15 s: se ele não mexeu há 1 min, acha conversa com bolinha de não lida (aria-label "não lida"/"unread"), pula grupos (data-icon *group*) e etiqueta "Sem robô", abre, lê a última mensagem, monta resposta (imóveis do site > respostaHumana > padrão por perfil), espera 3–8 s e envia (clicarEnviar).
- Limites: 1 resposta por contato a cada botHoras (6/12/24/48, padrão 12), botMax por hora (padrão 20). Log em dados.bot.log (50).
- Demo: clienteEscreve(nome, texto) cria mensagem não lida.

## 2.9.0 (18/12/2026, Central v182) — ferramentas do WaSeller que faltavam
- **Painel de resultados** (`telaPainelRes`, menu `painelres`): contatos, taxa de conversão (Fechado ÷ contatos no funil), negócios fechados com receita, valor em negociação, funil com barras, etiquetas com contagem, **Exportar para Excel** (`exportarExcel`, CSV com `;`). Campo novo no Perfil do contato: **Valor do negócio** (`f.valor`).
- **Calendário** na Central de agendamentos (`calendarioAg`, vistas Mês/Semana/Lista; clicar no dia põe a data no agendamento). Mostra agendados, lembretes e o status diário.
- **Status** (`telaStatus`, menu `status`): texto + foto (arquivo ou imóvel do site), programar dia/hora, "lembrar de repostar a cada 24h" (`dados.statusDiario`). "Postar agora" copia a foto/texto e abre o Status do WhatsApp; ele cola e posta. Sino avisa (`statusVencido`). NÃO posta sozinho.
- **WebHooks por evento** (`telaWebhook`, `webhook(ev,nome,extra)`, `config.webhooks={url,eventos}`): etiqueta, crm (funil), agendamento, follow, encerrar. POST `no-cors` text/plain com JSON. Log em `dados.whlog` (30).
- Automático de verdade (auto atendimento, fluxos de chatbot, follow-up que envia, envio em massa) fica na **Caixa FCosta** pela API oficial da Meta.
- 2.9.1 (v184): versão visível: nome da extensão "WFC 2.9.1" em chrome://extensions, selo verde vX.Y.Z na barra, aviso "WFC atualizado" na 1ª abertura (config.verVista). Ao subir versão: mudar VERSAO, manifest version/name/default_title, texto no index.html e no fcosta-zap.html.


## Fluxo em cadeia, respostas por categoria, abas e visual realista (2.11.0, 19/12/2026)

- **Fluxo** (`telaFluxos()`, `rodarFluxo()`): `dados.fluxos[].passos` agora aceita texto antigo (string) ou objeto `{ tipo:'resposta'|'texto'|'imagem'|'audio'|'video'|'doc', atalho, texto, midia:{id,nome,mime,bytes}, espera }`. `espera` = segundos antes do passo. `passoN()` converte os textos antigos na hora de usar. Passo do tipo `resposta` aponta para o atalho em `dados.respostas`. Editar um fluxo vindo do Claude tira o `origem:'claude'` dele (as atualizações do Claude não o trocam mais).
- **Executor** (`#fcz-run`, `runTick()`): coloca o passo na caixa (texto por `escreverNaCaixa`, arquivo por colagem `ClipboardEvent` com `File`), detecta o envio pelo aumento de mensagens `.message-out` e segue após `espera`. Para se a conversa mudar. Chave **Enviar sozinho** (desligada): só liga se `ultimaRecebida()` tiver texto e o fluxo tiver até 10 passos; clica em Enviar por `enviarQualquer()`. Isso é a única exceção à regra de nunca enviar sozinho, e o Sérgio decide a cada fluxo.
- **Respostas** (`dirRespostas()`): campo novo `tipo` (`texto|imagem|audio|video|doc|agenda`) e `midia`. Abas de categoria + grupos. O botão + é um **leque** (`leque()`, `lqClick()`, CSS com `cos()`/`sin()`). `usarResposta()` trata arquivo e agenda (`agendaTexto` pré-preenche `telaAgenda`). `/atalho` + Tab também entende arquivo.
- **Arquivos**: IndexedDB `wfc-status`, loja `midia`, chave `m…` (mesma loja dos vídeos do Status). Não vão para a cópia de segurança. Legenda do arquivo: o WFC tenta preencher o campo de legenda do WhatsApp 1,7 s depois da colagem; se não achar, copia o texto (Ctrl+V). Depende da página do WhatsApp Web: reconferir quando ela mudar.
- **Abas** (`atualizarBarra()`, `telaAba()`, `telaNovaEtiqueta()`): `dados.abas = [{ id, nome, etiquetas[] }]`. Barra `#fcz-barra` em duas linhas: abas (Tudo, CRM, Funil, abas do usuário, Nova aba) e etiquetas (com Nova etiqueta). `filtroAba` + `passaFiltro()` filtram a lista. CRM e Funil saem do menu da esquerda uma vez (`config.migTopo`).
- **Visual**: bloco "WFC 2.11" no fim de `fcosta-zap.css`: aço escovado na esquerda, teclas com relevo e profundidade, abas de pasta sobre canaleta de grafite, esmalte verde com brilho, interruptores metálicos, mostrador LCD no executor. Variáveis `--rl-*`, versão clara e escura, sem imagens nem fontes externas.

## Busca rápida, simulador e cadências (2.12.0, 19/12/2026)

- **Busca rápida** (`abrirPaleta()`, `itensPaleta()`, menu `busca`): Ctrl+K. Contatos, respostas, fluxos, etiquetas, cadências e telas. Tela nova: incluir também em `itensPaleta()`.
- **Simulador** (`telaSimulador()`, `calcFin()`, `resumoSim()`, menu `simulador`): Price e SAC, taxa ao ano efetiva, últimos valores em `dados.simulador`. O resumo para o cliente não leva a comissão. A taxa inicial (11%) é só exemplo.
- **Cadências** (`telaCadencias()`, `aplicarCadencia()`, menu `cadencia`): `dados.cadencias = [{ id, nome, etiqueta, hora, passos:[{dias,texto}] }]`. Cada passo vira um item em `dados.agendados` com `cad: id`. `etiqueta` preenchida = começa quando a etiqueta é posta (`cadPorEtiqueta()`: Perfil, menu Etiqueta, Funil, imóvel sugerido). Aplicar de novo troca os pendentes. Só cria lembrete, não envia.
- **Marcadores novos** em `montarTexto()`: `{bomdia}` (minúsculo no meio da frase), `{data}`, `{dia}`, `{meunome}`, `{creci}`, `{telefone}`, `{valor}`.
- **Corrigido:** no Perfil, a mudança de etiqueta nunca era percebida (`antes` era lido depois da troca), então o WebHook de etiqueta não disparava ao salvar.
- Barra da esquerda: sino, robô e engrenagem ficam fixos embaixo (`.fcz-esqfim`).
- Demonstração: "Testar tudo" tem 21 testes.

## ATENÇÃO (22/12/2026): o código que o Sérgio usa está na pasta `WFC/` (raiz do repo, 2.12.x)
- Em 23/12/2026 a cópia velha (2.9.1) saiu da pasta `extensao-whatsapp/`. Lá fica só o `zap-conteudo.json`, que a extensão instalada lê: não apagar nem mudar de lugar. As versões 2.10 a 2.12.7 foram enviadas para `WFC/` (upload). Mexer em `WFC/` e refazer o `fcosta-zap.zip` a partir dela.
- 2.12.8 (Central v188): cores diferentes por categoria nas respostas rápidas (`corCat`: Pastor roxo, Corretor azul, Pessoal laranja, Imóveis verde, Locação azul-esverdeado, Proprietário rosa; outras por sorteio fixo) e botões da conversa numa faixa própria `#fcz-faixa` entre as mensagens e a caixa de texto (não tapam mais as últimas mensagens).
- 2.12.9 (v189): conserto. Havia DUAS `var TIPOS` no fcosta-zap.js (tipos de imóvel e tipos de resposta); a segunda apagava a primeira e o "entender pedido" (sugestão de imóveis) quebrava. A de respostas virou `TIPOS_RESP`. Era o que deixava o teste automático (testar) vermelho desde o upload de 21/12.
- 2.13.0 (v202): a assistente virtual "Lara" passou a se chamar **FCosta Virtual** (masculino, sem "assistente virtual" no texto: "converse com o FCosta Virtual. Ele te atende"). Migração `migFV` troca só os textos de fábrica (/robo, /lara que vira /virtual, /ligou, /comprar, /alugar, /avaliar, /financiar, /agendar) que ainda estão iguais ao original (lista VELHOS). zap-conteudo.json versão 5. As variáveis no código continuam com o nome LARA.
- 2.13.2 (31/12): textos salvos e editados que ainda diziam Lara viram FCosta Virtual (nome-robo.js; cópia dentro do fcosta-zap.js e do central-do-corretor).
- 2.13.1 (23/12): /atalho + **Enter** também vira o texto (antes só Tab, e o Enter mandava "/ocupado" cru ao cliente). Atalho que não existe + Enter: não envia e avisa. Shift+Enter continua normal.
