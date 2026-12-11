# Central do Corretor

Mais de 60 ferramentas para o corretor de imóveis em um só lugar: contratos, autorizações de venda, recibos de aluguel, simuladores de financiamento, ITBI, comissão, vistoria com fotos, precificação, anúncios, banners, QR Code, fotos, vídeos e muito mais.

Funciona no **celular e no computador**, direto no navegador. Não precisa instalar programa.

---

## 1. Primeiro uso (5 minutos)

1. Abra o arquivo **index.html** (ou o endereço do seu site, veja o passo 2).
2. Toque em **Meus dados**.
3. Preencha: nome, nome completo, imobiliária ou marca, CRECI, CNAI (se tiver), WhatsApp, e-mail, site e endereço.
4. Escolha sua **logo** e, se quiser, a imagem da sua **assinatura** (fundo branco ou transparente).
5. Toque em **Salvar meus dados**.

Pronto. Seu nome, CRECI, WhatsApp, logo e assinatura passam a aparecer sozinhos em todas as ferramentas, contratos, recibos e PDFs.

> Dica: em "Meus dados" use **Baixar cópia** para guardar seus dados. Em outro aparelho, use **Trazer cópia**.

---

## 2. Colocar no ar com endereço próprio (grátis, pelo GitHub Pages)

Assim você abre a Central de qualquer lugar, pelo celular, como um aplicativo.

1. Crie uma conta grátis em **github.com**.
2. Clique em **New repository** (novo repositório). Dê o nome `central-do-corretor`.
   Escolha **Public** (o GitHub Pages grátis precisa de repositório público).
3. Clique em **uploading an existing file** e arraste **todos os arquivos desta pasta** (descompactados).
4. Clique em **Commit changes** (botão verde).
5. Vá em **Settings → Pages**. Em "Branch", escolha **main** e clique em **Save**.
6. Espere 2 minutos. Seu endereço será:
   `https://SEU-USUARIO.github.io/central-do-corretor/`
7. No celular, abra o endereço e use **Adicionar à tela inicial**. Vira um ícone, como aplicativo.

> Também funciona em Netlify, Vercel, Hostinger ou qualquer hospedagem de site simples: é só enviar os arquivos.

---

## 3. Onde ficam os seus dados?

- Tudo o que você digita fica guardado **no próprio navegador** do aparelho (celular ou computador).
- Os dados do celular **não aparecem** no computador, e vice-versa (a não ser que você ligue a nuvem, item 5).
- Se limpar os dados do navegador, eles somem. Por isso:
  - use os botões de **Exportar / Backup** das ferramentas;
  - use **Desfazer e Cópias** (na Central) para voltar algo apagado sem querer.
- Proteção de dados (LGPD): CPF e RG de clientes guardados no aparelho recebem aviso em 15 dias e são apagados em 30 dias. Para mudar os prazos, edite `protecao-dados.js`.

---

## 4. Ferramentas com Inteligência Artificial (opcional)

Algumas ferramentas usam IA do Google (anúncio com IA, agentes de atendimento, reforma virtual, narração com voz natural, tour em vídeo).

1. Entre em **aistudio.google.com/apikey** com sua conta Google e crie uma chave grátis.
2. Na Central, abra **Chaves de IA (Google)** e cole a chave. Toque em testar e salvar.

A chave fica **só no seu navegador**. Nunca coloque a chave dentro dos arquivos do site.
O uso gratuito do Google tem limites; usos maiores podem ser cobrados pelo Google, direto na sua conta.

---

## 5. Nuvem para usar no celular e no computador (opcional, avançado)

Sem a nuvem, tudo funciona normalmente, só que cada aparelho guarda os seus dados.

Para ver os mesmos dados em vários aparelhos:
1. Crie um projeto grátis em **console.firebase.google.com**.
2. Ative **Realtime Database** e **Authentication → E-mail/senha**. Crie seu usuário (e-mail e senha).
3. Em "Configurações do projeto", copie a configuração do app da Web (`firebaseConfig`).
4. Abra o arquivo **config.js**, troque `firebase: null` pela sua configuração (há um exemplo no próprio arquivo) e salve.
5. Nas regras do Realtime Database, deixe cada usuário ler e gravar só os próprios dados:

```json
{
  "rules": {
    "central_sync": {
      "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" }
    }
  }
}
```

---

## 6. Trocar textos, contratos e valores

- Cada página `.html` pode ser aberta num editor de texto (ou no próprio GitHub, no lápis ✏️).
- Use **Ctrl+F** para achar o texto, troque só o texto e salve.
- Não apague sinais como `<`, `>`, `"`, `{`, `}`, `;`.
- Os modelos de contrato são **modelos de apoio**. Confira sempre com um advogado antes de usar em negócios reais e ajuste à lei e ao seu estado.
- As páginas da **CDHU** e os valores de ITBI e cartório usam regras de **São Paulo**. Em outros estados, confira os valores e regras locais.

---

## 7. Lista de ferramentas

**Clientes e atendimento:** Follow-up de Clientes, Gestor de Leads, Clientes e Imóveis, Respostas prontas no WhatsApp, Link de WhatsApp, Agentes de Atendimento com IA, Análise de Cadastro, Consultas e Cobertura Jurídica.

**Avaliação e vistoria:** Precificação de Imóvel (laudo em PDF), Opinião de Valor (OVM), Vistoria com Fotos (laudo em PDF), Checklist de Vistoria, Conversor de Área, Guia de Áreas, Raio-X do Endereço.

**Cálculos e financiamento:** Simulador de Financiamento (MCMV x SBPE, Price e SAC), SAC Rápido, Comissão, ITBI, Custo Total da Compra, Alugar ou Financiar, Tabela de Honorários, Valor por Extenso.

**Contratos e autorizações:** Autorização de Venda com e sem Exclusividade (assinatura pelo celular), Locação Residencial, Comercial, Temporada e Vaga de Garagem, Editor de Contratos, Cessão de Direitos (CDHU), Termo de Parcelamento e Carnê.

**Locação:** Recibos e Inquilinos (multa, juros, WhatsApp), Controle de Aluguéis.

**Documentação:** Documentação Imobiliária, Documentos para Comprar Imóvel, Orçamento de Documentos, CDHU (painel, guia de venda e regras — SP).

**Divulgação:** Descrição de Imóvel, Anúncio com IA, Banner de Imóvel, QR Code, Contador de Caracteres, Assinatura Profissional.

**Fotos, vídeos e voz:** Fotos e Book (logo nas fotos), Tour em Vídeo, Vídeo em Fotos, Reforma Virtual, Gravador com Teleprompter, Texto em Voz, Narrador Google.

**Metas e finanças:** Metas do Mês, Comissões a Receber.

**Utilidades:** Meus Dados, Chaves de IA, Bloco de Notas, Gerador de Senhas, Academy (dicas), Desfazer e Cópias.

---

## 8. Licença

Veja o arquivo **LICENCA.md**. Resumo: uso por **1 corretor ou 1 imobiliária**. É proibido revender, redistribuir ou compartilhar os arquivos.
