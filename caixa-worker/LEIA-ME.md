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
