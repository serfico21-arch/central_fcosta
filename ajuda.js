/* FCOSTA — Ajuda das ferramentas da Central (v146, 15/12/2026).
   Uso: <script src="ajuda.js" defer></script>
   - Na Central (index.html): o botão "Ajuda" da faixa do topo chama FCAjuda.abrir(link, nome).
   - Aberta sozinha (fora da Central): mostra um botão dourado "Ajuda" no canto de baixo.
   Cada ferramenta tem: o = para que serve, p = passos, d = dica. */
(function () {
  if (window.FCAjuda) return;

  var A = {
    '_central': { t: 'Central FCosta', o: 'Seu painel de controle com todas as ferramentas num lugar só.', p: ['Escolha uma área: Corretor, Divulgação, Contratos, Pastor, Pessoal...', 'Toque na tecla da ferramenta. Ela abre aqui dentro.', 'Ou digite o nome na busca.', 'Para voltar, toque em "Voltar ao painel".', 'O botão de menu (três tracinhos) mostra todas as ferramentas e tem busca.'], d: 'Dentro de qualquer ferramenta, toque em "Ajuda" no topo para ver como ela funciona.' },

    /* ---------- Divulgação e anúncios ---------- */
    'publicacao.html': { o: 'Central do Publicador: divulga os imóveis do Painel ADM nas redes, grupos e portais.', p: ['Toque em "Sincronizar com o site" para puxar os imóveis.', 'Escolha o imóvel e a rede (WhatsApp, Facebook, Instagram).', 'O texto vai copiado e a rede abre. É só colar e publicar.'], d: 'Tudo sai do que você cadastrou no Painel ADM do site.' },
    'publicacao.html#anunciar': { o: 'Atalhos para os portais e sites onde você anuncia.', p: ['Toque no portal desejado.', 'Ele abre em outra aba para você anunciar.'] },
    'divulgacao.html': { o: 'Central de Publicação: confere se o Painel ADM e a publicação estão funcionando.', p: ['Toque em "Sincronizar com o site".', 'Use os atalhos para o Painel ADM e para ligar as redes do robô.'] },
    'divulgar-tudo.html': { o: 'Divulga um imóvel ou uma chamada (captação, quer comprar e outras) em todos os lugares, um toque por rede.', p: ['Toque em "🤖 Postar" na chamada ou no imóvel: o robô põe Reels e Stories no Facebook e no Instagram.', 'Depois, 1 toque em cada lugar. O texto já vai copiado: é só colar e publicar.'] },
    'grupo-facebook.html': { o: 'Leva o vídeo do dia para o seu grupo do Facebook.', p: ['Toque em "Copiar o texto e abrir o grupo".', 'No grupo, toque em "Escreva algo", segure o dedo, Colar e Publicar.'], d: 'O Facebook não deixa robô postar em grupo. Por isso o último toque é seu. Para usar outro grupo, toque em "Trocar o grupo".' },
    'roteiro-video.html': { o: 'Escreve o que falar no vídeo do imóvel e a legenda de cada rede.', p: ['Escolha o imóvel e toque em "Escrever o roteiro".', 'Escolha o começo que mais gostou.', 'Toque em "Gravar lendo na tela" ou copie o roteiro.', 'Copie a legenda da rede e cole na hora de postar.'], d: 'Leia tudo antes de gravar.' },
    'painel-divulgacao.html': { o: 'Mostra o que divulgar hoje e guarda as artes e os links.', p: ['Abra a aba "Hoje" e veja o imóvel do dia.', 'Use "Publicar" para postar e "Artes" para baixar imagens.', '"Google Meu Negócio" ajuda a postar no Google.'] },
    'marketplace.html': { o: 'Ajuda a anunciar imóvel no Marketplace do Facebook.', p: ['Escolha o imóvel.', 'Salve as fotos e copie o texto.', 'Abra o Marketplace e cole.'] },
    'conectar-meta.html': { o: 'Posta no Facebook e Instagram juntos pelo Meta Business Suite.', p: ['Toque em "Postar no Facebook + Instagram".', 'No Meta Business Suite, escolha a foto, cole o texto e publique.'] },
    'trafego.html': { o: 'Central de Tráfego Pago: monta campanha paga e lê os resultados com ajuda da I.A.', p: ['Preencha "O imóvel" e "Quanto quer gastar".', 'Toque em "Montar campanha com I.A.".', 'Depois de 2 ou 3 dias, cole os números e toque em "I.A., leia meus números".'] },
    'portfolio-fcosta.html': { o: 'Vitrine com os imóveis à venda para mandar ao cliente.', p: ['Espere carregar os imóveis.', 'Copie o link da página e mande ao cliente.'], d: 'Os imóveis vêm do Painel ADM do site.' },
    'captacao-fcosta.html': { o: 'Página onde o dono do imóvel manda os dados e as fotos para você.', p: ['Mande este link ao proprietário.', 'Ele preenche, escolhe as fotos e envia.', 'Os dados chegam para você.'] },
    'portfolio-admin.html': { o: 'Portfólio: cadastra imóveis e gera a vitrine para o cliente.', p: ['Abra "Portfólio editor".', 'Preencha o imóvel e toque em "Salvar imóvel".', 'Use "Exportar portfólio" para gerar a vitrine.'], d: 'Faça "Backup (JSON)" de vez em quando.' },

    /* ---------- Fotos e vídeos ---------- */
    'foto-editor.html': { o: 'Põe a sua logo nas fotos, monta o book 9:16 e baixa tudo.', p: ['Escolha as fotos.', 'Toque em "Usar a logo oficial FCosta".', 'Toque em "Baixar todas" ou "Enviar ao imóvel".'] },
    'galeria-fotos.html': { o: 'Fotos dos empreendimentos já com as logos e o seu celular.', p: ['Escolha o empreendimento.', 'Toque na foto para ver grande.', 'Toque em "Enviar" ou "Baixar".'] },
    'banner-imovel.html': { o: 'Cria um banner com foto e preço do imóvel.', p: ['Preencha os dados e escolha a foto.', 'Toque em "Gerar banner".', 'Toque em "Baixar imagem".'] },
    'tour-aereo.html': { o: 'Faz um vídeo que desce do céu até o telhado do imóvel.', p: ['Digite o endereço e toque em "Achar no mapa".', 'Escreva os textos e escolha a fachada e as fotos.', 'Gere o vídeo e baixe.'] },
    'voo-globo.html': { o: 'Vídeo voando do planeta até o endereço do imóvel.', p: ['Digite o endereço.', 'Escreva os textos do vídeo.', 'Toque em "Ver o voo" e depois em "Gravar o voo em vídeo".'] },
    'passeio-virtual.html': { o: 'Faz o vídeo do imóvel com o nome do cômodo no alto, frases bonitas, narração, música e logo.', p: ['Escolha um vídeo filmado andando pelo imóvel, ou as fotos.', 'No vídeo, vá até cada cômodo e toque em "Aqui começa outro cômodo".', 'Escolha a voz, a música e a logo.', 'Toque em "Ver como fica" e depois em "Fazer o vídeo".'], d: 'Filme com o celular em pé, andando devagar e passando pelas portas. É de graça e o vídeo sai com até 10 MB.' },
    'estilos-video.html': { o: 'Ferramenta antiga com todos os estilos de vídeo: 16 modelos, Cinema, Passeio, Estúdio e Tour interativo.', p: ['Escolha "Imóvel comum" ou "Construtora".', 'Abra "Padrões" uma vez: dados, logo e música.', 'Escolha o estilo, ponha as fotos e gere o vídeo.'], d: 'Para o mais simples, use o Passeio Virtual.' },
    'tour-imoveis.html': { o: 'Monta um vídeo do imóvel a partir das fotos.', p: ['Escolha o tipo (Imóvel ou Construtora).', 'Escolha o estilo e as fotos.', 'Preencha as informações e gere o vídeo.'], d: 'Dá para enviar o vídeo direto para o imóvel do site.' },
    'video-em-fotos.html': { o: 'Tira fotos de um vídeo e apaga letras e preços.', p: ['Toque em "Escolher o vídeo".', 'Pinte o que quer apagar e toque em "Apagar pintado".', 'Toque em "Baixar todas as fotos".'] },
    'tv-fcosta.html': { o: 'Seu canal com os vídeos dos imóveis.', p: ['Toque em "Adicionar" e escolha o vídeo (até 60 MB).', 'Preencha título, local e preço.', 'Toque em "Publicar p/ todos" e compartilhe o link.'] },
    'gravador-teleprompter.html': { o: 'Grava vídeo lendo o texto na tela, como na TV.', p: ['Cole o texto em "Roteiro".', 'Toque em "Ligar câmera".', 'Grave. O texto rola sozinho.'] },
    'texto-em-voz.html': { o: 'Transforma texto em voz e baixa em MP3.', p: ['Cole o texto.', 'Toque em "Falar com voz do Google".', 'Toque em "Baixar MP3".'] },
    'narrador-google.html': { o: 'Texto vira voz do Google em MP3.', p: ['Cole o texto e toque em "Gerar voz".', 'Toque em "Baixar MP3".'] },
    'reforma-virtual.html': { o: 'Muda a foto do imóvel: esvazia, troca piso e parede e põe móveis.', p: ['Escolha a foto.', 'Use "Esvaziar ambiente" ou "Aplicar reforma".', 'Toque em "Mobiliar esta foto" e depois "Baixar foto decorada".'] },
    'modelo-i-a.html': { o: 'Cria uma modelo virtual com imagem, voz e vídeo.', p: ['Siga os passos 1 a 4 na ordem.', 'Toque em "Próximo passo" ao terminar cada um.'] },

    /* ---------- Textos ---------- */
    'descricao-imovel.html': { o: 'Escreve o texto do anúncio do imóvel.', p: ['Escolha o tipo (Casa, Apartamento...) e se é Venda ou Aluguel.', 'Marque os diferenciais.', 'Copie o texto pronto.'] },
    'anuncio-ia.html': { o: 'A I.A. escreve o anúncio do imóvel.', p: ['Descreva o imóvel.', 'Escolha onde vai postar e o idioma.', 'Toque em "Escrever anúncio" e depois "Copiar".'] },
    'gerador-qrcode.html': { o: 'Cria QR Code para panfletos e placas.', p: ['Cole o link ou texto.', 'Toque em "Gerar QR Code".', 'Toque em "Baixar imagem".'] },
    'contador-caracteres.html': { o: 'Conta as letras do texto do anúncio.', p: ['Cole o texto.', 'Veja quantos caracteres tem.'], d: 'Útil para portais com limite de texto.' },
    'assinatura-profissional.html': { o: 'Cria sua assinatura e carimbo profissional.', p: ['Confira nome, CRECI e telefone.', 'Toque em "Gerar assinatura".', 'Copie o texto ou baixe a imagem.'] },
    'link-whatsapp.html': { o: 'Cria link do WhatsApp com mensagem pronta.', p: ['Digite o número e a mensagem.', 'Toque em "Gerar link" e "Copiar link".'] },
    'whatsapp-respostas.html': { o: 'Respostas prontas: toque e o WhatsApp abre com o texto.', p: ['Digite para quem (ou deixe em branco).', 'Toque na resposta desejada.', 'Use "Nova resposta" para criar outra.'] },
    'impressoras.html': { o: 'Suas impressoras e o scanner num lugar só.', p: ['Para imprimir, toque em "Imprimir PDF ou foto" e escolha o arquivo.', 'Os botões de "Aprenda a usar" mostram os passos de cada aparelho.', 'Se não sair, abra "Não imprime, e agora?".'], d: 'A Central não sabe se a impressora está ligada.' },
    'glossario-marketing.html': { o: 'Dicionário de termos de marketing digital.', p: ['Procure o termo na lista.', 'Use "Novo termo" para acrescentar.'] },

    /* ---------- Clientes ---------- */
    'atendimento-fcosta.html': { o: 'Agentes de atendimento: limpam a lista, escrevem o primeiro contato e o follow-up.', p: ['Toque em "Abrir bancada".', 'Escolha o agente e preencha os campos.', 'Copie o texto pronto e mande pelo WhatsApp.'], d: 'Nada é enviado sozinho. Você revisa e envia.' },
    'proprietarios.html': { o: 'Manda ao dono do imóvel, no WhatsApp dele, os links das postagens, do site e do aplicativo.', p: ['Na primeira vez, escreva o nome e o WhatsApp do dono e toque em Guardar.', 'Toque em Mandar e confira o nome.', 'O WhatsApp abre com o texto pronto. Quem envia é você.'], d: 'O nome e o WhatsApp do dono não aparecem no site, nas postagens nem no link.' },
    'minhas-ferramentas.html': { o: 'Proposta em PDF, chamar o cliente, nota no Google e post de várias fotos.', p: ['Toque no que você quer fazer.', 'Preencha o que a tela pedir.', 'Confira antes de mandar ao cliente.'], d: 'São suas: sem mensalidade e sem data de validade.' },
    'followup-leads.html': { o: 'Controle de clientes, visitas e funil de vendas.', p: ['Toque em "+ Cliente".', 'Preencha e salve.', 'Atualize a etapa de cada cliente.'] },
    'gestor-leads.html': { o: 'Lista antiga de leads.', p: ['Toque em "Adicionar lead".'], d: 'Hoje o Follow-up de Clientes faz isso.' },
    'central-fcosta.html': { o: 'Controle antigo de clientes e imóveis.', p: ['Use o Follow-up de Clientes.'] },
    'captacao-imoveis.html': { o: 'Controle dos imóveis captados e dos proprietários.', p: ['Preencha o imóvel e o dono.', 'Toque em "Salvar".', 'Use "Baixar planilha (CSV)" para guardar.'] },
    'analise-cadastro.html': { o: 'Ficha de análise do cliente de aluguel.', p: ['Preencha os dados.', 'Toque em "Salvar ficha".', 'Envie o resumo no WhatsApp ou imprima.'] },
    'consulta_locatario.html': { o: 'O que pedir e o que consultar do locatário, fiador, comprador ou vendedor.', p: ['Escolha: Locatário, Fiador ou Empresa.', 'Preencha a ficha e toque em "Guardar esta ficha".', 'Mande o resultado no WhatsApp ou imprima.'] },

    /* ---------- Avaliação ---------- */
    'precificacao-imovel.html': { o: 'Estima o valor do imóvel pela média de imóveis parecidos.', p: ['Preencha a área do imóvel.', 'Informe os comparáveis (preço e área).', 'Toque em "Estimar valor" e "Baixar laudo em PDF".'] },
    'opiniao-valor-ovm.html': { o: 'Opinião de Valor de Mercado (não é PTAM).', p: ['Preencha os dados do imóvel.', 'Toque em "Adicionar" para cada comparável.', 'Toque em "Calcular por comparáveis" e "Gerar PDF".'] },
    'vistoria_pro.html': { o: 'Vistoria com fotos, laudo e checklist.', p: ['Preencha os dados do imóvel.', 'Tire ou escolha as fotos de cada cômodo.', 'Gere o laudo.'] },
    'checklist-vistoria.html': { o: 'Checklist rápido de vistoria.', p: ['Marque os itens.', 'Toque em "Gerar resumo" e "Copiar".'] },
    'conversor-area.html': { o: 'Converte m², hectare e alqueire.', p: ['Digite o valor.', 'Veja as outras medidas.'] },
    'areas-imoveis.html': { o: 'Explica área útil, construída e fração ideal.', p: ['Leia e use para tirar dúvidas do cliente.'] },
    'raio-x-endereco.html': { o: 'Mostra escolas, mercados e transporte perto do endereço.', p: ['Digite o endereço ou CEP.', 'Toque em "Analisar".', 'Toque em "Copiar texto".'] },

    /* ---------- Cálculos e financiamento ---------- */
    'calculadora-comissao.html': { o: 'Calcula a comissão de corretagem.', p: ['Digite o valor e a porcentagem.', 'Toque em "Calcular".'] },
    'calculadora-itbi.html': { o: 'Calcula o ITBI.', p: ['Digite o valor do imóvel.', 'Toque em "Calcular".'], d: 'Confira a alíquota da cidade.' },
    'custo-total-aquisicao.html': { o: 'Soma ITBI, escritura e registro.', p: ['Digite o valor do imóvel.', 'Toque em "Calcular custo total".'] },
    'alugar-ou-financiar.html': { o: 'Compara alugar com financiar.', p: ['Preencha aluguel, valor, entrada, prazo e juros.', 'Toque em "Comparar".'], d: 'É uma conta simples, só para conversar com o cliente.' },
    'valor-por-extenso.html': { o: 'Escreve o valor por extenso para contratos.', p: ['Digite o valor.', 'Toque em "Converter" e "Copiar".'] },
    'simulador-financiamento-fcosta.html': { o: 'Simula financiamento MCMV ou SBPE, Price ou SAC.', p: ['Preencha dados do imóvel e do cliente.', 'Veja o resultado da simulação.'], d: 'As taxas podem ser mudadas em "Regras de taxa".' },
    'financiamento-sac.html': { o: 'Simulador SAC rápido (antigo).', p: ['Preencha e toque em "Simular (tabela SAC)".'], d: 'Use as abas no alto para ir ao Simulador completo.' },
    'honorarios.html': { o: 'Tabela de honorários do CRECI-SP e calculadoras.', p: ['Escolha a aba: Corretagem, Estruturador ou Avaliação.', 'Consulte o percentual.'] },
    'construtoras.html': { o: 'Construtoras, unidades e simulador.', p: ['Preencha "Meus dados".', 'Cadastre construtoras e unidades.', 'Use o "Simulador".'] },
    'fluxo-metrocasa.html': { o: 'Fluxo de pagamento da Metrocasa.', p: ['Preencha os valores.', 'Toque em "Imprimir ou salvar PDF".'] },

    /* ---------- Documentos e contratos ---------- */
    'documentacao-imoveis.html': { o: 'Lista de documentos para comprar, vender, alugar e mais.', p: ['Escolha o tipo: Compra e Venda, Locação...', 'Marque o que já tem.', 'Use "Para o Cliente" para mandar a lista.'] },
    'documentacao-imoveis.html#autorizar': { o: 'Cliente autoriza a consulta de protesto e assina pelo celular.', p: ['Toque em "Enviar ao cliente pelo WhatsApp".', 'Ou, se ele estiver com você, "O cliente está comigo: assinar".'] },
    'documentos-compra-imovel.html': { o: 'Checklist dos documentos para comprar imóvel.', p: ['Marque o que já tem.'], d: 'Hoje a Documentação Imobiliária faz isso.' },
    'orcamento-documentos.html': { o: 'Calcula quanto cobrar pelo levantamento de documentos.', p: ['Escolha o tipo de transação.', 'Marque os documentos.', 'Toque em "Gerar recibo para o cliente".'] },
    'autorizacao-exclusiva.html': { o: 'Autorização de venda COM exclusividade.', p: ['Preencha os dados (testemunhas são opcionais).', 'Mande ao vendedor para assinar no celular.', 'Ele devolve um link: toque nele, o documento abre conferido, as testemunhas assinam e você gera o PDF final.'] },
    'autorizacao-sem-exclusividade.html': { o: 'Autorização de venda SEM exclusividade.', p: ['Preencha os dados (testemunhas são opcionais).', 'Mande ao vendedor para assinar no celular.', 'Ele devolve um link: toque nele, o documento abre conferido, as testemunhas assinam e você gera o PDF final.'] },
    'autorizacao-consulta.html': { o: 'Cliente autoriza todas as consultas e certidões do negócio e assina pelo celular.', p: ['Preencha o cliente e escolha a situação: as consultas certas já vêm marcadas.', 'Toque em "Enviar ao cliente pelo WhatsApp".', 'Quando ele devolver o link, toque nele: a autorização abre conferida.'] },
    'autorizacao-cliente.html': { o: 'Cliente autoriza tirar certidões em nome dele.', p: ['Toque em "Enviar ao cliente pelo WhatsApp".', 'Ou "O cliente está comigo: assinar".'] },
    'apostilas.html': { o: 'Guarda e mostra todas as suas apostilas.', p: ['Toque em "Colocar apostila nova" e escolha o arquivo.', 'Escreva o nome e toque em "Guardar".', 'Para ler, toque em "Abrir".'], d: 'Cada arquivo pode ter até 10 MB.' },
    'meus-arquivos.html': { o: 'Guarda pastas e arquivos do PC na nuvem.', p: ['Entre com o e-mail e a senha da nuvem da Central (uma vez em cada aparelho).', 'Toque em "Subir arquivos" ou "Subir pasta".', 'Eles aparecem em qualquer aparelho.'], d: 'Mesmo nome na mesma pasta substitui o anterior.' },
    'recibos.html': { o: 'Recibos, inquilinos e controle de aluguéis.', p: ['Toque em "+ Novo inquilino".', 'Preencha e gere o recibo.', 'Baixe o PDF ou mande no WhatsApp.'], d: 'Faça "Backup" de vez em quando.' },
    'alugueis.html': { o: 'Controle antigo de aluguéis.', p: ['Use "Recibos e Inquilinos".'] },
    'contratos-editor.html': { o: 'Editor de contratos CRECI: locação, venda, autorizações.', p: ['Escolha o modelo.', 'Preencha passo a passo (ANT / PRÓ).', 'Toque em "SALVAR" e depois "PDF".'] },
    'contrato-locacao-residencial.html': { o: 'Contrato de locação residencial editável.', p: ['Toque no texto amarelo e preencha.', 'Toque em "Imprimir / PDF".'], d: 'Peça para um advogado conferir.' },
    'contrato-locacao-comercial.html': { o: 'Contrato de locação comercial editável.', p: ['Preencha os campos.', 'Toque em "Imprimir / PDF".'], d: 'Peça para um advogado conferir.' },
    'contrato-locacao-temporada.html': { o: 'Contrato de temporada (até 90 dias).', p: ['Preencha os campos amarelos.', 'Toque em "Assinatura à distância".', 'Cada pessoa assina e devolve um link: abra-o para ver quem já assinou, mandar ao próximo e gerar o PDF.'], d: 'Peça para um advogado conferir.' },
    'contrato-locacao-garagem.html': { o: 'Contrato de vaga de garagem.', p: ['Preencha os campos.', 'Toque em "Imprimir / PDF".'], d: 'Peça para um advogado conferir.' },

    /* ---------- CDHU ---------- */
    'cdhu-corretor.html': { o: 'Painel CDHU: requisitos, checklist e contrato de transferência.', p: ['Comece por "Comece aqui".', 'Faça a triagem rápida.', 'Escolha Financiado ou Quitado e copie o contrato.'] },
    'guia-venda-imovel-cdhu.html': { o: 'Passo a passo da venda de imóvel CDHU.', p: ['Escolha: Quitado, Financiado ou Documentos.', 'Toque em "Imprimir" se quiser.'] },
    'regras-cdhu-sp.html': { o: 'Regras da CDHU-SP: venda, gaveta, quitação e contatos.', p: ['Leia o assunto que precisa.'] },
    'modelo-cessao-direitos-editavel.html': { o: 'Contrato de cessão de direitos CDHU em branco.', p: ['Toque em "Carregar exemplo" ou preencha.', 'Toque em "Conferir pendências".', 'Toque em "Imprimir / Salvar em PDF".'], d: 'Peça para um advogado conferir.' },
    'recibos-cessao-francisco-veloso-19.html': { o: 'Recibos e termos de cessão de direitos.', p: ['Escolha o recibo.', 'Toque em "Imprimir / PDF".'] },
    'carne-parcelamento.html': { o: 'Termo de parcelamento e carnê com recibo.', p: ['Preencha os dados.', 'Escolha "Termo" ou "Carnê".', 'Toque em "Imprimir / PDF".'] },

    /* ---------- Finanças e metas ---------- */
    'controle_fin.html': { o: 'Receitas e despesas.', p: ['Lance cada entrada e saída.', 'Use "Salvar PC" para guardar uma cópia.','No fim do mês: veja o relatório ou baixe a imagem para o WhatsApp.','No relatório, toque em "✏️ Editar" para mudar nomes, valores e títulos.','No alto: "Relatório do ano".'] },
    'metas.html': { o: 'Metas do mês: leads, visitas e fechamentos.', p: ['Digite as metas.', 'Atualize ao longo do mês.', '"Zerar mês" começa de novo.'] },
    'comissoes-receber.html': { o: 'Comissões que você ainda vai receber.', p: ['Preencha o negócio e a data.', 'Toque em "Salvar".'] },
    'contas-a-pagar.html': { o: 'Contas da casa e do escritório.', p: ['Preencha a conta e o vencimento.', 'Toque em "Salvar".'] },

    /* ---------- Serviços FCosta ---------- */
    'Mei.html': { o: 'Atendimento de MEI: DAS, nota fiscal, declaração.', p: ['Digite a senha mestra.', 'Escolha o cliente em "Meus MEIs".', 'Toque no serviço desejado.'], d: 'Toque em "Travar agora" ao sair.' },
    'Receita.html': { o: 'Atendimento da Receita Federal: IR, DARF, e-CAC.', p: ['Digite a senha mestra.', 'Escolha o serviço.', 'Preencha e toque em "Salvar".'], d: 'Toque em "Travar agora" ao sair.' },
    'INSS.html': { o: 'Atendimento do INSS: GPS, Meu INSS, aposentadoria.', p: ['Digite a senha mestra.', 'Escolha o serviço.', 'Preencha e toque em "Salvar".'], d: 'Toque em "Travar agora" ao sair.' },
    'contas-de-consumo.html': { o: 'Enel, EDP e Sabesp: 2ª via e serviços.', p: ['Toque na empresa.', 'O site oficial abre.'] },

    /* ---------- I.A. e utilidades ---------- */
    'chaves-google.html': { o: 'Guarda e testa a chave do Google Cloud.', p: ['Cole a chave.', 'Toque em "Validar em todos".'] },
    'guia-ias-gratuitas.html': { o: 'Lista de I.A.s grátis e gerador de prompts.', p: ['Escolha a I.A.', 'Use "Gerador de prompts" para pedir melhor.'] },
    'gerador-senhas.html': { o: 'Cria e guarda senhas.', p: ['Toque em "Gerar senha".', 'Toque em "Salvar no cofre".'] },
    'imoveis-rapido.html': { o: 'Muda preço, descrição e vídeo do imóvel do site.', p: ['Toque em "Entrar".', 'Escolha o imóvel.', 'Mude e toque em "Salvar no site".'] },
    'Apostila_Claude_na_Pratica.html': { o: 'Apostila completa do Claude: 4 aulas e 17 módulos com prompts prontos.', p: ['Use "Sumário" para escolher o assunto.', 'Use "Buscar" para achar uma palavra.', 'Nos prompts, toque em "Copiar" e cole no Claude.'], d: 'Os 17 módulos ficam no fim, antes dos Materiais de apoio.' },
    
    'academy-corretor.html': { o: 'Dicas rápidas para o corretor.', p: ['Leia o assunto que precisa.'] },
    'mapa-repositorios.html': { o: 'Mostra onde fica cada parte dos sites no GitHub.', p: ['Leia e toque no link.'] },
    'repositorios-github.html': { o: 'Links dos repositórios do GitHub.', p: ['Toque no repositório.'] },
    'painel-botoes.html': { o: 'Painel de botões iluminados (Corretor, Pastor, Pessoal).', p: ['Escolha a aba.', 'Toque no botão.'] },
    'painel-cockpit-completo.html': { o: 'Cockpit antigo com todas as ferramentas.', p: ['Use a busca para achar a ferramenta.'] },

    /* ---------- Pessoal ---------- */
    'copias.html': { o: 'Traz de volta o que sumiu e guarda cópias.', p: ['"O que sumiu": toque em "Trazer de volta".', '"Fotos de tudo": toque em "Tirar uma foto agora".', '"Páginas": baixe a versão antiga.'] },
    'agenda-fcosta.html': { o: 'Sua agenda no Google Agenda.', p: ['Toque em "+ Corretor", "+ Pessoal" ou "+ Pastor".', 'Preencha e toque em "Salvar no Google Agenda".'], d: 'Você também pode pedir ao Claude para marcar.' },
    'notas.html': { o: 'Bloco de notas rápido.', p: ['Escreva e toque em "Salvar nota".'] },
    'aniversarios.html': { o: 'Aniversariantes com mensagem pronta.', p: ['Preencha nome e data.', 'Toque em "Salvar".'] },
    'manutencao-idea-adventure.html': { o: 'Plano de manutenção do Fiat Idea.', p: ['Veja as trocas.', 'Use "+ Adicionar" para anotar.'] },
    'manual-fiat-idea-2012.html': { o: 'Manual do Fiat Idea 2012.', p: ['Use "Buscar" ou as setas para mudar de página.'] },
    'rota-dolar.html': { o: 'Anotações do curso Nova Economia.', p: ['Escolha: Aulas, Glossário, Material ou Clientes.'] },

    /* ---------- Pastor ---------- */
    'pix.html': { o: 'Financeiro da igreja (Pix).', p: ['Faça o lançamento.', 'Salve o relatório ou imprima.'] },
    'church-rapido.html': { o: 'Anota entradas e saídas e passa para o Church.', p: ['Toque em "Entrada" ou "Saída".', 'Toque em "Passar para o Church".'] }
  };

  function chave(href) {
    var h = String(href || '').replace(/^.*\//, '').replace(/\?[^#]*/, '');
    if (A[h]) return h;
    h = h.split('#')[0];
    return A[h] ? h : '';
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var css = '#fca-fundo{position:fixed;inset:0;z-index:2147483000;background:rgba(5,8,15,.72);display:none;align-items:flex-end;justify-content:center;padding:12px}' +
    '#fca-fundo.on{display:flex}@media(min-width:700px){#fca-fundo{align-items:center}}' +
    '#fca-box{width:100%;max-width:560px;max-height:86vh;overflow:auto;background:#121a2e;color:#eef1f8;border:1px solid rgba(255,200,61,.45);border-radius:18px;box-shadow:0 0 0 1px rgba(255,200,61,.12),0 24px 60px -20px #000,0 0 40px -18px #ffc83d;padding:20px 20px 18px;font:17px/1.5 "DM Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '#fca-box h3{margin:0 0 4px;font:700 21px/1.25 "Sora","DM Sans",system-ui,sans-serif;color:#ffc83d;display:flex;align-items:center;gap:10px}' +
    '#fca-box .fca-sub{margin:0 0 14px;color:#cfd7ea}' +
    '#fca-box h4{margin:14px 0 6px;font:700 13px/1 "Sora",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#9aa6c0}' +
    '#fca-box ol{margin:0;padding:0;list-style:none;counter-reset:p}' +
    '#fca-box li{counter-increment:p;position:relative;padding:8px 0 8px 44px;border-bottom:1px solid rgba(255,255,255,.07)}' +
    '#fca-box li:before{content:counter(p);position:absolute;left:0;top:6px;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-weight:800;color:#0e1525;background:#ffc83d;box-shadow:0 0 12px -2px #ffc83d}' +
    '#fca-box .fca-dica{margin:14px 0 0;padding:10px 12px;border-radius:12px;background:rgba(111,216,174,.10);border:1px solid rgba(111,216,174,.35);color:#d7f5e8}' +
    '#fca-x{display:block;width:100%;margin-top:16px;min-height:52px;border:0;border-radius:14px;background:#ffc83d;color:#0e1525;font:800 17px "Sora","DM Sans",system-ui,sans-serif;cursor:pointer}' +
    '#fca-x:active{transform:scale(.98)}' +
    '#fca-flut{position:fixed;left:14px;bottom:calc(72px + env(safe-area-inset-bottom,0px));z-index:2147482000;display:inline-flex;align-items:center;gap:8px;min-height:50px;padding:0 18px;border-radius:999px;border:1px solid #ffc83d;background:#121a2e;color:#ffc83d;font:800 16px "Sora","DM Sans",system-ui,sans-serif;cursor:pointer;box-shadow:0 0 18px -4px #ffc83d,0 8px 20px -8px #000}' +
    '#fca-flut b{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#ffc83d;color:#121a2e;font-size:16px}' +
    '@media print{#fca-flut,#fca-fundo{display:none!important}}' +
    '@media(prefers-reduced-motion:reduce){#fca-x:active{transform:none}}';

  var fundo, caixa;
  function montar() {
    if (fundo) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    fundo = document.createElement('div'); fundo.id = 'fca-fundo';
    fundo.setAttribute('role', 'dialog'); fundo.setAttribute('aria-modal', 'true'); fundo.setAttribute('aria-label', 'Ajuda');
    fundo.innerHTML = '<div id="fca-box"></div>';
    document.body.appendChild(fundo);
    caixa = fundo.firstChild;
    fundo.addEventListener('click', function (e) { if (e.target === fundo || e.target.id === 'fca-x') fechar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fundo.classList.contains('on')) { e.stopPropagation(); fechar(); } }, true);
  }
  function fechar() { if (fundo) fundo.classList.remove('on'); }
  function abrir(href, nome) {
    montar();
    var k = chave(href), x = A[k];
    var titulo = nome || (x && x.t) || (document.title || 'Ferramenta').split(/\s[—–|·-]\s/)[0];
    var h = '<h3><span aria-hidden="true">?</span>Ajuda: ' + esc(titulo) + '</h3>';
    if (x) {
      h += '<p class="fca-sub">' + esc(x.o) + '</p><h4>Como usar</h4><ol>' +
        x.p.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol>' +
        (x.d ? '<p class="fca-dica"><b>Dica:</b> ' + esc(x.d) + '</p>' : '');
    } else {
      h += '<p class="fca-sub">Esta ferramenta ainda não tem uma explicação própria.</p><h4>Como usar</h4><ol>' +
        '<li>Preencha os campos de cima para baixo.</li><li>Toque no botão principal da tela.</li><li>Para voltar, toque em "Voltar ao painel".</li></ol>';
    }
    h += '<button type="button" id="fca-x">Entendi, fechar</button>';
    caixa.innerHTML = h;
    fundo.classList.add('on');
    setTimeout(function () { var b = document.getElementById('fca-x'); if (b) b.focus(); }, 30);
  }
  window.FCAjuda = { abrir: abrir, fechar: fechar, tem: function (h) { return !!chave(h); } };

  /* Página aberta sozinha (fora da Central): botão flutuante "Ajuda" */
  function botao() {
    var aqui = location.pathname.replace(/^.*\//, '') || 'index.html';
    if (aqui === 'index.html') return;
    try { if (window.self !== window.top) return; } catch (e) { return; }
    if (document.getElementById('fca-flut')) return;
    montar();
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'fca-flut'; b.setAttribute('aria-label', 'Ajuda desta ferramenta');
    b.innerHTML = '<b aria-hidden="true">?</b>Ajuda';
    b.addEventListener('click', function () { abrir(aqui + location.hash); });
    document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', botao); else botao();

  /* (v212) visual de painel realista nas ferramentas: ver painel-real.js */
  (function () {
    var eu = document.querySelector('script[src*="ajuda.js"]'), p = document.createElement('script');
    p.src = (eu ? eu.getAttribute('src').replace(/ajuda\.js.*$/, '') : '') + 'painel-real.js?v=229'; document.head.appendChild(p);
  })();
})();
