# Caixa FCosta: recebedor do WhatsApp oficial

O arquivo `worker.js` roda grátis no Cloudflare Workers. A página `caixa-fcosta.html` da Central mostra as conversas.

## Como montar (uma vez só, o Sérgio faz com o Claude guiando)
1. Abra dash.cloudflare.com › **Workers e Pages** › **Criar** › **Criar Worker** › nome `caixa-fcosta` › **Implantar**.
2. Clique em **Editar código**, apague tudo, cole o conteúdo de `worker.js` e clique em **Implantar**.
3. **Armazenamento KV** › **Criar namespace** `caixa-fcosta`. Depois, no Worker › **Configurações** › **Ligações** › **Adicionar** › KV, com o nome da variável `CAIXA` e o namespace `caixa-fcosta`.
4. No Worker › **Configurações** › **Variáveis e segredos**, adicione como **Segredo**: `WA_TOKEN`, `PHONE_ID`, `VERIFY_TOKEN`, `APP_SECRET` e `SENHA_CAIXA`.
5. Na Meta › WhatsApp › **Configuração** › **Webhook**:
   - URL de retorno: `https://caixa-fcosta.<sua-conta>.workers.dev/webhook`
   - Token de verificação: o mesmo `VERIFY_TOKEN`
   - Assine o campo **messages**.
6. Na Central, abra **Caixa FCosta** › **Ajustes** e coloque o endereço do Worker e a `SENHA_CAIXA`.

Nunca coloque o token no código nem no chat.

## Limites grátis
O KV do Cloudflare aceita cerca de 1.000 gravações por dia. Cada mensagem usa umas 2 gravações. Se o volume crescer, dá para trocar para o D1, que é grátis até 100 mil por dia.

## Robô oficial, fluxos, follow up e envio em massa (18/12/2026, Central v183)

Depois de colar o `worker.js` novo e apertar **Deploy**:
1. **Segredo novo** `WABA_ID` = Identificação da conta do WhatsApp Business (Meta › WhatsApp › Configuração da API). Só para modelos e envio em massa.
2. **Cron** (para o follow up automático): Cloudflare › Worker › Settings › Triggers › Cron Triggers › Add › "a cada 30 minutos" (`*/30 * * * *`).
3. Na Caixa: aba **Robô** › botão "ROBÔ DESLIGADO" liga. Saudação, Ausência (horário), Fluxos (palavras e botões) e Follow up se editam lá.
4. Envio em massa: aba **Envio em massa**. Só com modelo aprovado pela Meta; a Meta cobra cada mensagem (marketing ~R$0,32; utilidade ~R$0,035). Precisa de forma de pagamento no Gerenciador do WhatsApp.

Regras do robô: fica quieto por 30 min (ajustável) depois que você responde; saudação 1x a cada 24h por pessoa; ausência 1x a cada 12h; "Robô: não" no topo da conversa desliga só para aquela pessoa. Dados no KV: `regras`, `auto:<numero>`, `ultimoErroRobo`.
Limite do KV grátis: ~1.000 gravações por dia (cada mensagem grava 2-3 vezes).

## Número de produção e imóvel em 1 mensagem (18/12/2026, Central v185)
- Número de produção: +55 11 92761-4331. PHONE_ID 1561693143687727, WABA_ID 1731253555232356 (não são segredos). WA_TOKEN = token PERMANENTE de usuário do sistema "Caixa FCosta" (Business Settings), só no Cloudflare.
- Caixa › Robô › "Ligar este número ao robô (webhook)" chama `/api/assinar` (POST WABA_ID/subscribed_apps).
- Quando o cliente pede imóvel (código, bairro, tipo + comprar/alugar), o robô manda **1 mensagem só**: foto principal (fotoDestaque) + legenda com preço, detalhes, link e até 2 outras opções em texto. Lê o Firebase `fcosta_imoveis` (público). Desliga na caixinha da aba Robô (`regras.imoveis=false`). Só converte a foto no Cloudinary se não for JPG/PNG (gasta crédito).
- Mais informação por mensagem (pedido do Sérgio: "o mais econômico possível"): saudação e ausência já levam site + "mande código ou bairro" + 3 botões; Comprar/Alugar mandam foto do 1º imóvel + lista de até 5 com preço e link numa mensagem só; legenda até 1024 letras. Botão "Usar os textos recomendados" (rota /api/padrao) troca os textos salvos pelos novos.

## Banco D1 no lugar do KV (18/12/2026) — mensagens seguidas sumiam
- Problema: o KV grátis aceita só 1 gravação por segundo na mesma chave e demora até 60 s para mostrar o que foi gravado. Com cliente mandando várias mensagens (e a Meta mandando "entregue/lida"), as gravações se atropelavam e só a primeira ficava.
- Solução: banco **D1** (grátis, grava na hora). Cloudflare › Storage & Databases › D1 › Create › nome `caixa-fcosta` › Create. Depois Worker › Settings › Bindings › Add › D1 database › nome da variável `DB` › escolher `caixa-fcosta` › Deploy. A tabela `kv` é criada sozinha. Se não houver `DB`, o Worker continua usando o KV `CAIXA` (o que já estava gravado no KV é lido na primeira vez).
- O webhook sempre responde 200 para a Meta (erro fica em `ultimoErroRobo`, mostrado na aba Robô), para a Meta não atrasar as entregas.

## Fotos, vídeos, áudios, documentos e gravação (22/12/2026, Central v192)
- Na conversa: 📎 anexa (também vale colar com Ctrl+V ou arrastar) e 🎤 grava áudio, que chega como mensagem de voz. O que o cliente manda aparece e toca na conversa.
- Precisa colar o `worker.js` novo no Cloudflare e apertar **Deploy**. Não tem segredo novo. Antes disso a Caixa avisa "Falta colar o código novo no Cloudflare".
- Rotas novas: `/api/subir` (passa o arquivo direto para a Meta), `/api/enviar-midia` e `/api/midia` (baixa). Todas pedem a senha.
- Limites da Meta: foto JPG/PNG 5 MB; vídeo MP4 H.264/AAC 16 MB; áudio 16 MB (OGG só Opus mono); documento 100 MB (aqui 90, por causa do Cloudflare grátis). `caixa-midia.js` diminui foto e vídeo no próprio aparelho com a biblioteca Mediabunny (`libs/`, licença MPL-2.0). Vídeo: até uns 5 minutos.
- Só dentro das 24 horas da última mensagem do cliente. Cada arquivo conta como uma mensagem.
- O arquivo não fica no D1, só a identificação. A Meta guarda 7 dias os do cliente e 30 dias os enviados; para ficar com ele, "Baixar no aparelho". Mensagens de mídia antigas, de antes desta versão, continuam só com o texto "[foto]".
- Se a Meta recusar um arquivo depois de aceitar o envio, a mensagem mostra "Não chegou ao cliente" e o motivo.

## Aviso de cliente novo no Telegram (22/12/2026, Central v192)
- Na 1ª mensagem de cada cliente chega um aviso no Telegram do Sérgio: nome, telefone e o começo da mensagem. Funciona mesmo com o robô desligado. Quem já escreveu antes não gera aviso.
- Segredos no Cloudflare (nunca no código nem no chat): `TG_TOKEN` (o @BotFather dá) e `TG_CHAT` (número da conversa). Sem os dois, nada muda.
- O Telegram não deixa o robô escrever primeiro: o Sérgio precisa abrir o robô dele e tocar em Iniciar.
- Para achar o `TG_CHAT`: grave só o `TG_TOKEN`, mande "oi" ao robô no Telegram e toque em Caixa › Robô › **Testar o Telegram**. Depois de gravar o `TG_CHAT`, o mesmo botão manda um aviso de teste.
- Se o Telegram falhar, o cliente é atendido normalmente, o erro aparece em "Último erro do robô" e o aviso é tentado de novo na próxima mensagem dele. Controle no banco: `tg:<numero>`.

## FCosta Virtual com inteligência artificial (22/12/2026, Central v193)
- Começa **desligada**. Liga em Caixa › Robô › **FCosta Virtual com inteligência artificial**. No mesmo lugar dá para conversar com ele em teste, sem mandar nada no WhatsApp.
- Precisa: `worker.js` novo no Cloudflare, banco D1 (`DB`) e o segredo `GEMINI_KEY`.
- ⚠️ `GEMINI_KEY` = chave de um projeto do Google **só do FCosta Virtual**, com pagamento ligado. **Não ligar o pagamento no projeto da chave que a Central já usa**: todas as ferramentas grátis passariam a cobrar. Deixar a recarga automática desligada: sem crédito, o FCosta Virtual para e os botões respondem.
- Não usar o plano grátis com clientes: nele o Google usa as conversas.
- Modelo `gemini-3.1-flash-lite`. Mil respostas custam cerca de R$ 8,50 (dólar a 5,68). A Caixa conta com dólar a 6,30, para sobrar folga.
- Quem responde: "oi" e botões = textos prontos de sempre. Texto livre = FCosta Virtual. Áudio, foto e documento = ele avisa e chama o Sérgio, sem gastar.
- Travas: preço, código ou link que não está no site barra a resposta e chama o Sérgio; teto por mês e por dia (reservado no banco antes de cada pergunta); 30 respostas por pessoa por dia; endereço do imóvel, telefone do cliente no WhatsApp e CPF não vão para o Google.
- Sem chave, sem crédito, no teto ou com o Google fora do ar: ficam os botões e o Sérgio é chamado.
- "🙋 O FCosta Virtual está chamando você" aparece na conversa (e no Telegram, se ligado). Some quando o Sérgio responde.
- Gasto no banco: `ia$:AAAA-MM`, `ia$:AAAA-MM-DD`, `ian:AAAA-MM`.
- **Copiar o código:** Caixa › Robô › "Copiar código do robô" copia este worker.js inteiro com um toque (v206). Ao mudar o worker.js, troque a versão na primeira linha dele.
- Teste: `node caixa-worker/testar-lara.mjs`.

## Limite do WhatsApp (22/12/2026, Central v194)
- A Meta dá 1.000 mensagens grátis por mês neste número, somando robô e Sérgio. A Caixa para em 900 (dá para mudar, no máximo 950).
- Por dia: 40, só para o robô. Os últimos 10% do mês ficam só para o Sérgio.
- Conta no D1 antes de mandar: `zap:AAAA-MM` (todas) e `zapr:AAAA-MM-DD` (robô). Na primeira vez do mês, começa pelo que já está nas conversas. Texto, imóvel, foto, áudio, vídeo e documento contam 1 cada.
- Parou: mostra a data em Caixa › Robô › Limite do WhatsApp, avisa no Telegram 1 vez por dia e volta sozinho.
- Se a Meta avisar que cobrou uma resposta (`billable` no aviso de entrega), trava até o mês seguinte: `zapcobrou:AAAA-MM`.
- Fora da conta: envio em massa (modelo), que é sempre pago. Mensagens mandadas por fora da Caixa também não entram.
- A Meta vira o mês no fuso da conta dela, que pode não ser o de Brasília. Por isso o máximo é 950.
- Dá para desligar a proteção. Aí a Meta pode cobrar depois de 1.000.

## Vídeo recusado: "No video stream found in given video file" (22/12/2026, Central v195)
- A Meta aceita o envio e recusa depois (erro 131053) quando o som vem antes da imagem dentro do MP4, comum em vídeo de celular e de editor. `caixa-midia.js` agora arruma todo vídeo antes de mandar: imagem primeiro, índice no começo, sem perder qualidade. Só mudou a página: não precisa colar o `worker.js` de novo.

## Assuntos do FCosta Virtual (22/12/2026, Central v196)
- **Imóveis e site**: imóveis do Firebase, serviços e páginas públicas do fcostacorretor.com.
- **Igreja e pastor**: só se a pessoa puxar o assunto. Endereço, links e horários. Os horários vêm do site da igreja (`obpc/horarios`, `obpc/proximos_cultos/lista` e `obpc/escala_pro/rows`), só os campos que o site mostra a todos: culto, dirigente, ministrante, oportunidade, ensaio e porta. Mudou no painel da igreja, o FCosta Virtual muda em até 10 minutos. Sem horário lá, ele não inventa e chama o Pastor Sérgio. Dá para desligar em Caixa › Robô.
- **Oração e desabafo**: texto pronto, sem Google. Chama o Sérgio, e esse aviso no Telegram não mostra o que a pessoa contou (o aviso de cliente novo ainda mostra a primeira mensagem).
- **Pessoa em perigo** (fala de suicídio): manda o CVV 188 e o SAMU 192 e avisa URGENTE no Telegram. O reconhecimento é por palavras e pode falhar.
- **Recado pessoal**: anota e chama.
- **Fora**: clientes, contratos, recibos, financeiro, senhas, membros da igreja, chave PIX e assunto geral. O FCosta Virtual não tem acesso a esses dados.
- Trava nova: horário de culto que não está na agenda não sai. No lugar vai a agenda como está no site.
- Os nomes da escala só vão para o Google quando a conversa é sobre a igreja (v197).
- Pergunta direta de culto ou escala é respondida pelo código com o texto da agenda, sem inteligência artificial (v200). Se a agenda não abrir, o FCosta Virtual não deduz: manda o link e chama o Sérgio. A última leitura boa vale por 24 horas (chave `igreja` no D1).
- **Um assunto por vez (v252)**: `assuntoDe`/`rotular` descobrem se a conversa é de imóveis, igreja ou recado pessoal, e `regrasIA` manda para o Google só as regras, os dados e as mensagens daquele assunto. Se o código não reconhece, a inteligência artificial diz qual é e responde de novo com os dados certos. Dois assuntos na mesma mensagem: um parágrafo para cada.
- **Objetivo (v252)**: a primeira frase já responde. Resposta barrada pela trava é corrigida uma vez antes de chamar o Sérgio. Quem cabe no valor da pessoa é conta do código (`textoValor`).
- **Recado não é pergunta (v252)**: "hoje não posso estar no culto" não recebe a agenda (`ehRecado`), e a mesma agenda não sai duas vezes seguidas.
- Da igreja lê também `eventos`, `avisos` e `lideranca` (só o que o site mostra; aviso de doença, luto ou oração fica de fora).
- A agenda do mês (escala e próximos cultos) manda. O horário fixo da semana não cria culto num dia: só completa a hora de um culto marcado, ou responde pergunta geral, dizendo que é o costume (v205).
- Caixa › Robô mostra o que ele leu da agenda, com o erro de cada parte (`/api/agenda`).
- **Foro íntimo** (saúde, família, dinheiro, vida particular de qualquer pessoa): o FCosta Virtual não responde (v197).

## Costinha nas respostas (v279 a v281)
- O mascote Costinha vai como figurinha sem fundo (`costinha-figurinha.webp`) antes da resposta do FCosta Virtual, 1 vez por dia por pessoa (dia novo = aparece e cumprimenta de novo, v293). Conta 1 mensagem no limite; faltando menos de 4 para o limite do dia (ou 10 para o do mês), não sai.
- Não vai em igreja, oração, doença, luto ou emergência. Se falhar, a resposta vai do mesmo jeito. Para desligar: `regras.costinha=false`.
- A resposta espera a figurinha ser entregue (até 6 segundos), para o Costinha chegar antes do texto.
- Quem fala é o Costinha, em nome do corretor Sérgio Costa: saudação, ausência, botões e inteligência artificial. O nome é Costinha em todos os assuntos (v293): na igreja ele é o assistente que ajuda o Pastor Sérgio, sem falar de imóveis (`JEITO_IGREJA`); em luto fala com sobriedade. Textos salvos: `FALA_COSTINHA` troca só as frases prontas.
- Precisa copiar o código do robô e colar no Cloudflare.

## Conversa natural do Costinha (v282)
- Modelo: `gemini-3.5-flash-lite`; se não responder, a 2ª tentativa usa o de reserva (`gemini-3.1-flash-lite`).
- `JEITO_COSTINHA` é o texto que ensina o jeito de conversar: reage ao que a pessoa contou, uma pergunta por vez, sem palavra de escritório. Se perguntarem, ele conta que é assistente virtual.
- "digitando…" aparece enquanto ele pensa (`digitando`). É grátis e não conta no limite.
- Botões Comprar, Alugar e Vender meu imóvel viram conversa (`FALA_BOTAO`). Com a inteligência artificial desligada ou fora do ar, volta o texto pronto.

## Apagar conversa e aviso de código novo (v253)
- Cada conversa da lista tem o botão **Apagar**, com pergunta antes. Some só da Caixa (`/api/apagar`); o WhatsApp da pessoa não muda. Não tem volta.
- Continuam valendo a conta de mensagens do mês e o "Robô: não" daquela pessoa.
- A aba Conversas mostra **Copiar código do robô** quando o código do Cloudflare é mais velho que o do site (`/api/versao`). Ao mudar o worker.js, troque a versão na 1ª linha e em `VERSAO_ROBO`.

## Assuntos da Central com link (v294, 02/01/2027)
- Lista `TEMAS` no worker.js: vender, locação, reajuste, financiamento, documentos, cartório, herança, CDHU, MEI, imposto de renda, INSS e contas. Cada linha tem a chave da imagem, o nome, a página **pública** e o que o Costinha sabe. Nunca pôr link de ferramenta interna da Central.
- A inteligência artificial marca o assunto no campo `link`; quem escreve o endereço é o código (`porLink`), uma vez por assunto. A ficha de venda (/anuncie) vai no final da conversa.
- A imagem `costinha-links/CHAVE.jpg` (Costinha apontando) e o texto vão na **mesma** mensagem: conta 1 no limite. Nesse caso a figurinha não sai.
- Páginas do cliente: fcostacorretor.com/cdhu e /servicos (MEI, imposto de renda, INSS e contas).
- Preços dos serviços (MEI, imposto de renda, contas): ficam no texto de `TEMAS` e na tabela de `servicos.html` do site. Mudou um, mudar o outro. A trava só deixa passar valor que está em `TEMAS`. INSS não tem preço na tabela: o Sérgio combina.
- Mais assuntos (02/01/2027): avaliação, laudo e perícia, leis, vídeos e aplicativo. A lista da Central foi percorrida inteira; o que sobrou é ferramenta interna, conta pessoal, igreja ou não tem página para cliente.
- **Conta do financiamento pelo salário**: `contaFinanciamento()`. A inteligência artificial só separa renda, idade, imóvel e entrada; o código confere se a pessoa disse mesmo esses números, calcula e escreve. Taxas e tetos ficam em `FIN` (Resolução CCFGTS 1.171, vale desde 04/01/2027). Mudou a regra: mexer em `FIN` e nas faixas de `financiamento.html` do site.
- **v295 (02/01/2027, pedido do Sérgio)**: financiamento, MEI, imposto, INSS, contas e sistemas ficam com a página vazia em `TEMAS`: sem link, sem tabela e sem simulador. O Costinha diz o preço e simula na conversa (renda, idade, imóvel, entrada com FGTS, valor a financiar, prazo, SAC ou Price). Preços ditados por ele: IRPF R$ 150, IR do MEI R$ 100, abrir MEI R$ 100, contratos R$ 120, sistemas e sites R$ 200.
