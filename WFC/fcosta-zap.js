/* WFC — extensão pessoal do Sérgio Costa para o WhatsApp Web (normal ou Business).
   Arrumação: barra de ícones na esquerda, botões do lado e em cima da conversa, barra na caixa de texto,
   painel fixo na direita (contato, respostas rápidas, anotações, caixa de entrada, configurações)
   e Configurações com liga/desliga de cada função. Marca, logo e ícones próprios (WFC).
   Funções: CRM e funil, etiquetas, respostas rápidas, agendamentos, fluxo (passo a passo), follow-up,
   robô de cadastro de imóvel (Netlify), links, iniciar conversa, atalhos Google, privacidade e cópia.
   Não manda mensagem para cliente sozinho: o texto entra na caixa e o Sérgio aperta Enviar.
   Sem envio em massa e sem resposta automática (risco de bloqueio do número).
   Dados no próprio Chrome (chrome.storage.local). */
(function () {
  'use strict';
  if (window.__fcZap) return;
  window.__fcZap = true;

  var VERSAO = '2.13.2';
  var ROBO = 'https://ephemeral-kitten-41b175.netlify.app/.netlify/functions/whatsapp-robo';
  var MEU_NUMERO = '5511993509109';
  /* Mensagens rápidas e fluxos que o Claude mantém no repositório (sem chave, só texto público) */
  var CONTEUDO = 'https://serfico21-arch.github.io/central_fcosta/extensao-whatsapp/zap-conteudo.json';
  var SITE_IMOVEL = 'https://fcostacorretor.com/imovel.html?id=';
  var LARG_DIR = 340;
  /* imóveis publicados no site (Firebase, leitura pública; só leitura) */
  var FB_IMOVEIS = 'https://fcosta2026-847c3-default-rtdb.firebaseio.com/fcosta_imoveis.json';

  /* ---------- funções que podem ser ligadas e desligadas ---------- */
  /* Só abre a Caixa FCosta numa aba nova. Não mexe no WhatsApp Web e não envia nada. */
  var CAIXA_ROBO = 'https://serfico21-arch.github.io/central_fcosta/caixa-fcosta.html';
  /* Leva ESTA aba do WhatsApp Web direto para o chat do robô oficial (final 4331), com o texto já na caixa.
     É o link oficial do WhatsApp (só navega). Quem aperta Enviar é você. */
  var ROBO_ZAP = 'https://web.whatsapp.com/send?phone=5511927614331&text=Ol%C3%A1%2C%20quero%20ver%20os%20im%C3%B3veis';
  var MENU = [
    { k: 'caixarobo', nome: 'Caixa do Robô (abre numa aba nova)', ico: 'robo' },
    { k: 'falarrobo', nome: 'Falar com o Robô (vai para o chat dele)', ico: 'chat' },
    { k: 'busca', nome: 'Busca rápida (Ctrl+K)', ico: 'lupa' },
    { k: 'painelres', nome: 'Painel de resultados', ico: 'grafico' },
    { k: 'crm', nome: 'CRM (contatos)', ico: 'crm' },
    { k: 'funil', nome: 'Funil CRM', ico: 'funil' },
    { k: 'agenda', nome: 'Central de agendamentos', ico: 'agenda' },
    { k: 'fluxo', nome: 'Fluxo (passo a passo)', ico: 'fluxo' },
    { k: 'filtro', nome: 'Filtro por etiqueta', ico: 'filtro' },
    { k: 'follow', nome: 'Follow up', ico: 'follow' },
    { k: 'imoveis', nome: 'Imóveis do site (link e fotos)', ico: 'casa' },
    { k: 'robo', nome: 'Robô de imóvel (WebHook)', ico: 'robo' },
    { k: 'resposta', nome: 'Resposta rápida', ico: 'raio' },
    { k: 'links', nome: 'Links', ico: 'link' },
    { k: 'iniciar', nome: 'Iniciar uma conversa', ico: 'nova' },
    { k: 'google', nome: 'Atalhos Google', ico: 'google' },
    { k: 'simulador', nome: 'Simulador de financiamento', ico: 'wcalc' },
    { k: 'cadencia', nome: 'Cadências de follow-up', ico: 'wcadencia' },
    { k: 'status', nome: 'Status (preparar e repostar)', ico: 'statusic' },
    { k: 'webhook', nome: 'WebHooks (avisar outro sistema)', ico: 'gancho' }
  ];
  var CHAT_TOPO = [
    { k: 'fluxoc', nome: 'Iniciar um fluxo para este contato', ico: 'fluxo' },
    { k: 'fixar', nome: 'Fixar chat', ico: 'pino' },
    { k: 'respc', nome: 'Resposta rápida', ico: 'raio' },
    { k: 'traduzir', nome: 'Tradução', ico: 'traduz' },
    { k: 'abas', nome: 'Abas (etiquetas em cima das conversas)', ico: 'pasta' },
    { k: 'etiqueta', nome: 'Etiquetas', ico: 'etiqueta' },
    { k: 'encerrar', nome: 'Encerrar atendimento', ico: 'desliga' },
    { k: 'status', nome: 'Cor do atendimento', ico: 'bola' }
  ];
  var CHAT_LADO = [
    { k: 'imovel', nome: 'Imóvel do contato', ico: 'caixa' },
    { k: 'perfil', nome: 'Perfil do contato', ico: 'user' },
    { k: 'agendadas', nome: 'Mensagens agendadas', ico: 'relogioag' },
    { k: 'gcal', nome: 'Adicionar evento no Google Agenda', ico: 'calmais' },
    { k: 'nota', nome: 'Anotações', ico: 'nota' },
    { k: 'lembrete', nome: 'Lembrete', ico: 'alarme' }
  ];
  var CHAT_BAIXO = [
    { k: 'assinatura', nome: 'Assinatura', ico: 'caneta' },
    { k: 'robob', nome: 'Robô de imóvel', ico: 'robo' },
    { k: 'respb', nome: 'Respostas rápidas', ico: 'raio' },
    { k: 'agendarb', nome: 'Agendar mensagem', ico: 'relogioag' }
  ];
  var PRIV = [
    { k: 'fotos', nome: 'Ocultar fotos de perfil' },
    { k: 'nomes', nome: 'Ocultar nomes de contatos' },
    { k: 'midia', nome: 'Ocultar visualização de mídia' },
    { k: 'galeria', nome: 'Ocultar galeria de mídia' },
    { k: 'ultima', nome: 'Ocultar a visualização da última mensagem' },
    { k: 'msgs', nome: 'Ocultar todas as mensagens no chat' }
  ];
  var STATUS = [
    { k: 'aberto', nome: 'Em atendimento', cor: '#25D366' },
    { k: 'aguardando', nome: 'Aguardando cliente', cor: '#E3A13F' },
    { k: 'urgente', nome: 'Urgente', cor: '#E0533F' },
    { k: 'resolvido', nome: 'Encerrado', cor: '#8696a0' }
  ];
  function ligados(lista) { var o = {}; lista.forEach(function (x) { o[x.k] = true; }); return o; }

  var ROBO_TEXTO_ANTIGO = 'Olá! Para ver os imóveis disponíveis e ser atendido na hora, toque neste link e fale com meu atendimento automático: https://wa.me/5511927614331?text=Ol%C3%A1%2C%20quero%20ver%20os%20im%C3%B3veis';
  /* O robô se chamava Lara até 22/12/2026 e hoje é FCosta Virtual (masculino).
     Troca só o nome nos textos que o Sérgio já tinha salvos, e só quando o texto fala do robô:
     "Lara" também pode ser o nome de um cliente. A extensão WFC tem uma cópia desta função. */
  function nomeRobo(t) {
    t = String(t == null ? '' : t);
    if (!/(^|[^A-Za-zÀ-ú])Lara(?![A-Za-zÀ-ú])/.test(t) || !/92761-?4331|assistente|rob[oôó]|virtual/i.test(t)) return t;
    var M = { a: 'o', A: 'O', da: 'do', na: 'no', pela: 'pelo', 'à': 'ao' };
    return t.replace(/(^|[^A-Za-zÀ-ú])Lara(\*?), (?:(?:a|minha|nossa) )?assistente virtual(?: do (?:Pastor )?Sérgio(?: Costa)?)?(?![A-Za-zÀ-ú])/g, '$1Lara$2')
      .replace(/(^|[^A-Za-zÀ-ú])(a|A|da|na|pela|à) (\*?)Lara(?![A-Za-zÀ-ú])/g, function (m, x, art, n) { return x + M[art] + ' ' + n + 'FCosta Virtual'; })
      .replace(/(^|[^A-Za-zÀ-ú])Lara(?![A-Za-zÀ-ú])/g, '$1FCosta Virtual')
      .replace(/(FCosta Virtual\*?: )ela /g, '$1ele ').replace(/(FCosta Virtual[^.!?]*(?:https?:\S+)?[^.!?]*[.!?] )Ela (responde|anota|atende|filtra)/g, '$1Ele $2');
  }
  /* respostas e fluxos salvos; devolve true se mudou alguma coisa */
  function nomeRoboLista(l) {
    var mudou = false;
    (l || []).forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      ['texto', 'titulo', 'nome'].forEach(function (k) { if (typeof x[k] === 'string') { var n = nomeRobo(x[k]); if (n !== x[k]) { x[k] = n; mudou = true; } } });
      if (Array.isArray(x.passos) && nomeRoboLista(x.passos)) mudou = true;
      if (/^\/?lara$/i.test(x.atalho || '') && !l.some(function (y) { return y !== x && /^\/?virtual$/.test(y.atalho || ''); })) { x.atalho = x.atalho.charAt(0) === '/' ? '/virtual' : 'virtual'; mudou = true; }
    });
    return mudou;
  }
  var LARA = 'https://wa.me/5511927614331';
  var ROBO_TEXTO = 'Olá! Para ver os imóveis disponíveis e ser atendido na hora, fale com o FCosta Virtual: ' + LARA + '?text=Ol%C3%A1%2C%20quero%20ver%20os%20im%C3%B3veis . Se preferir, é só continuar por aqui que eu respondo assim que puder.';
  /* 2.12.7: respostas rápidas que levam o cliente para o FCosta Virtual (assistente virtual) */
  var LARA_RESPOSTAS = [
    { atalho: 'virtual', cat: 'Atendimento', texto: 'Oi {nome}! Para ver os imóveis agora, fale com o FCosta Virtual: ' + LARA + ' . Ele responde na hora e, se precisar, me chama.' },
    { atalho: 'ligou', cat: 'Atendimento', texto: 'Oi {nome}! Vi que você me ligou e não consegui atender. Fale agora com o FCosta Virtual: ' + LARA + ' . Se preferir, me diga o melhor horário que eu retorno.' },
    { atalho: 'comprar', cat: 'Atendimento', texto: 'Para comprar, o FCosta Virtual filtra por região, quartos e valor e já me deixa o recado com o que você procura: ' + LARA },
    { atalho: 'alugar', cat: 'Atendimento', texto: 'Para alugar, o FCosta Virtual anota o tipo de imóvel, o bairro e o valor que você quer pagar e me passa tudo: ' + LARA },
    { atalho: 'avaliar', cat: 'Proprietário', texto: 'Para anunciar o seu imóvel, o FCosta Virtual anota os dados e o endereço e eu entro em contato para combinar a avaliação: ' + LARA },
    { atalho: 'financiar', cat: 'Atendimento', texto: 'Para simular financiamento ou usar o FGTS, o FCosta Virtual anota o que você precisa e eu te oriento em seguida: ' + LARA },
    { atalho: 'agendar', cat: 'Visitas', texto: 'Para agendar uma visita, fale com o FCosta Virtual: ele anota o imóvel e o melhor horário e eu confirmo com você: ' + LARA }
  ];
  var PADRAO = {
    respostas: [
      { atalho: 'oi', cat: 'Atendimento', texto: 'Olá {nome}! Aqui é o Sérgio Costa, corretor de imóveis (CRECI-SP 294791-F). Como posso te ajudar?' },
      { atalho: 'imoveis', cat: 'Imóveis', texto: 'Veja os imóveis que tenho disponíveis: https://fcostacorretor.com/comprar.html\nSe algum te interessar, me fala o código que eu te passo todos os detalhes.' },
      { atalho: 'imovel', cat: 'Imóveis', texto: '{nome}, segue o imóvel {imovel} com fotos e valores:\n{link}\nQuer marcar uma visita?' },
      { atalho: 'visita', cat: 'Visitas', texto: '{nome}, vamos marcar a visita? Me diga o melhor dia e horário para você.' },
      { atalho: 'vender', cat: 'Proprietário', texto: 'Quer vender ou alugar seu imóvel? Me mande o endereço, o valor que deseja e algumas fotos. Eu faço a avaliação sem compromisso.' },
      { atalho: 'docs', cat: 'Documentação', texto: 'Para dar andamento, preciso destes documentos:\n- RG e CPF\n- Comprovante de residência\n- Comprovante de renda\n- Certidão de estado civil' },
      { atalho: 'retorno', cat: 'Atendimento', texto: 'Oi {nome}, tudo bem? Passando para saber se ainda procura imóvel. Posso te ajudar?' },
      { atalho: 'robo', cat: 'Atendimento', texto: ROBO_TEXTO },
      { atalho: 'obrigado', cat: 'Atendimento', texto: 'Obrigado pelo contato, {nome}! Qualquer dúvida estou à disposição. Sérgio Costa, CRECI-SP 294791-F.' }
    ].concat(LARA_RESPOSTAS),
    etiquetas: [
      { nome: 'Lead de locação', cor: '#C9A96E' },
      { nome: 'Proprietário', cor: '#D86FA8' },
      { nome: 'OBPC São Fernando', cor: '#6FA8D8' },
      { nome: 'Gerentes de parcerias', cor: '#9AA05A' },
      { nome: 'Novo contato', cor: '#E0533F', funil: true },
      { nome: 'Em conversa', cor: '#E3A13F', funil: true },
      { nome: 'Visita marcada', cor: '#8E6FD8', funil: true },
      { nome: 'Proposta', cor: '#3F8FE0', funil: true },
      { nome: 'Documentação', cor: '#2BB3A3', funil: true },
      { nome: 'Fechado', cor: '#25D366', funil: true }
    ],
    fluxos: [
      { nome: 'Atendimento de comprador', passos: ['Olá {nome}! Aqui é o Sérgio Costa, corretor de imóveis. Você procura imóvel para comprar ou alugar?', 'Em qual bairro ou região? E até qual valor?', 'Quantos quartos e vagas você precisa?', 'Vou separar as opções e te mando aqui. Posso te ligar?'] },
      { nome: 'Captação de proprietário', passos: ['Olá {nome}! Sou o Sérgio Costa, corretor (CRECI-SP 294791-F). Seu imóvel é para venda ou locação?', 'Qual o endereço, a metragem e o valor que deseja?', 'Pode me mandar algumas fotos? Faço a avaliação sem compromisso.'] }
    ],
    cadencias: [
      { id: 'cad-visita', nome: 'Pós-visita', etiqueta: '', hora: '09:00', passos: [
        { dias: 1, texto: 'Oi {nome}, {bomdia}! Como foi a visita ao imóvel {imovel}? Ficou alguma dúvida?' },
        { dias: 3, texto: '{nome}, conseguiu pensar sobre o imóvel? Posso fazer uma simulação de financiamento ou marcar outra visita.' },
        { dias: 7, texto: 'Oi {nome}, tudo bem? Tenho outras opções parecidas com a que você viu. Quer que eu te mande?' }] },
      { id: 'cad-lead', nome: 'Lead novo sem resposta', etiqueta: '', hora: '09:00', passos: [
        { dias: 1, texto: 'Oi {nome}, {bomdia}! Vi seu interesse em imóveis. Posso te ajudar a encontrar o ideal?' },
        { dias: 3, texto: '{nome}, ainda está procurando imóvel? Me diga bairro e valor que eu separo as melhores opções.' },
        { dias: 7, texto: 'Oi {nome}, passando para saber se posso ajudar. Se já resolveu, sem problema, fico à disposição!' },
        { dias: 15, texto: '{nome}, quer que eu te mande as opções que tenho agora? Sérgio Costa, CRECI-SP 294791-F.' }] }
    ],
    abas: [],      /* abas de cima: { id, nome, etiquetas:[] } */
    contatos: {},  /* nome -> { etiquetas:[], nota, lembrete, imovel, tel, status, fixo, atualizado } */
    agendados: [],
    statusFila: [],
    envios: [],
    vistos: [],
    usos: {},      /* atalho -> vezes usada */
    config: {
      eu: '', autoImovel: false, followDias: 3, barra: true, escuro: false, dirAberto: true,
      assinatura: false, assinaturaTexto: '*Sérgio Costa* - Corretor de Imóveis',
      nome: 'Sérgio Costa', creci: 'CRECI-SP 294791-F',
      menu: ligados(MENU), chat: Object.assign(ligados(CHAT_TOPO), ligados(CHAT_LADO), ligados(CHAT_BAIXO)), priv: {}
    },
    versao: 3
  };

  var dados = JSON.parse(JSON.stringify(PADRAO));
  var abaDir = 'respostas';
  var filtroEt = '';
  var editando = null;

  /* ---------- guardar ---------- */
  function carregar(cb) {
    try {
      chrome.storage.local.get('fczap', function (r) {
        if (r && r.fczap) dados = Object.assign(JSON.parse(JSON.stringify(PADRAO)), r.fczap);
        atualizarDados(); cb();
      });
    } catch (e) { cb(); }
  }
  /* versões antigas ganham o que é novo, sem perder nada */
  function atualizarDados() {
    var c = dados.config || {};
    dados.config = Object.assign({}, PADRAO.config, c);
    dados.config.menu = Object.assign({}, PADRAO.config.menu, c.menu || {});
    dados.config.chat = Object.assign({}, PADRAO.config.chat, c.chat || {});
    dados.config.priv = Object.assign({}, c.priv || {});
    ['agendados', 'envios', 'vistos', 'fluxos'].forEach(function (k) { if (!Array.isArray(dados[k])) dados[k] = JSON.parse(JSON.stringify(PADRAO[k] || [])); });
    if (!dados.contatos || typeof dados.contatos !== 'object') dados.contatos = {};
    if (!dados.usos || typeof dados.usos !== 'object') dados.usos = {};
    if (!Array.isArray(dados.statusFila)) dados.statusFila = [];
    if (!Array.isArray(dados.abas)) dados.abas = [];
    if (!Array.isArray(dados.cadencias)) dados.cadencias = JSON.parse(JSON.stringify(PADRAO.cadencias));
    if (!dados.config.migTopo) { dados.config.menu.crm = false; dados.config.menu.funil = false; dados.config.migTopo = true; salvar(); }
    if (dados.statusDiario && !dados.statusMigrado) {
      var sd0 = dados.statusDiario;
      if (sd0.nome || sd0.texto) dados.statusFila.push({ id: novoId(), nome: sd0.nome || '', texto: sd0.texto || '', tipo: 'texto', foto: '', arquivo: null, quando: (sd0.programado || sd0.ativo) && sd0.dia ? sd0.dia + 'T' + (sd0.hora || '09:00') : '', repetir: !!sd0.ativo, feito: sd0.ultimo || '' });
      dados.statusMigrado = true;
    }
    /* 2.12.2: Chatbot FCosta removido; apaga o que ele guardava (lista e trechos de conversas) */
    if (dados.bot || 'chatbot' in dados.config || 'botHoras' in dados.config || 'botMax' in dados.config) {
      delete dados.bot; delete dados.config.chatbot; delete dados.config.botHoras; delete dados.config.botMax; salvar();
    }
    /* 2.12.2: resposta rápida /robo (entra uma vez só; se você apagar, não volta) */
    if (!dados.config.migRobo) {
      if (!dados.respostas.some(function (x) { return x.atalho === 'robo'; })) dados.respostas.push({ atalho: 'robo', cat: 'Atendimento', texto: ROBO_TEXTO });
      dados.config.migRobo = true; salvar();
    }
    /* 2.12.7: respostas do FCosta Virtual (entram uma vez só; se você apagar ou editar, não mexe mais) */
    if (!dados.config.migLara) {
      LARA_RESPOSTAS.forEach(function (p) {
        if (!dados.respostas.some(function (x) { return x.atalho === p.atalho; })) dados.respostas.push(JSON.parse(JSON.stringify(p)));
      });
      dados.respostas.forEach(function (x) { if (x.atalho === 'robo' && x.texto === ROBO_TEXTO_ANTIGO) x.texto = ROBO_TEXTO; });
      dados.config.migLara = true; salvar();
    }
    /* 2.13.0: a assistente virtual passou a se chamar FCosta Virtual (troca só os textos de fábrica que você não mudou) */
    if (!dados.config.migFV) {
      [{ atalho: 'robo', texto: ROBO_TEXTO }].concat(LARA_RESPOSTAS).forEach(function (p) {
        var VELHOS = {'robo':'Olá! Para ver os imóveis disponíveis e ser atendido na hora, fale com a Lara, nossa assistente virtual: ' + LARA + '?text=Ol%C3%A1%2C%20quero%20ver%20os%20im%C3%B3veis . Se preferir, é só continuar por aqui que eu respondo assim que puder.','virtual':'Oi {nome}! Para ver os imóveis agora, fale com a Lara, nossa assistente virtual: ' + LARA + ' . Ela responde na hora e, se precisar, me chama.','ligou':'Oi {nome}! Vi que você me ligou e não consegui atender. Fale agora com a Lara, assistente virtual: ' + LARA + ' . Se preferir, me diga o melhor horário que eu retorno.','comprar':'Para comprar, a Lara filtra por região, quartos e valor e já me deixa o recado com o que você procura: ' + LARA + '','alugar':'Para alugar, a Lara anota o tipo de imóvel, o bairro e o valor que você quer pagar e me passa tudo: ' + LARA + '','avaliar':'Para anunciar o seu imóvel, a Lara anota os dados e o endereço e eu entro em contato para combinar a avaliação: ' + LARA + '','financiar':'Para simular financiamento ou usar o FGTS, a Lara anota o que você precisa e eu te oriento em seguida: ' + LARA + '','agendar':'Para agendar uma visita, fale com a Lara: ela anota o imóvel e o melhor horário e eu confirmo com você: ' + LARA + ''}, velho = VELHOS[p.atalho];
        var antigo = p.atalho === 'virtual' ? 'lara' : p.atalho; /* o atalho /lara vira /virtual */
        dados.respostas.forEach(function (x) { if (x.atalho === antigo && x.texto === velho && !dados.respostas.some(function (y) { return y !== x && y.atalho === p.atalho; })) { x.atalho = p.atalho; x.texto = p.texto; } });
      });
      dados.config.migFV = true; salvar();
    }
    /* 2.13.2: também nos textos que você mudou, só o nome */
    var mudouR = nomeRoboLista(dados.respostas), mudouF = nomeRoboLista(dados.fluxos); if (mudouR || mudouF) salvar();
    var v = dados.versao || 1;
    if (v < 3) {
      PADRAO.etiquetas.forEach(function (p) {
        var a = dados.etiquetas.filter(function (x) { return x.nome === p.nome; })[0];
        if (a) { if (p.funil) a.funil = true; } else dados.etiquetas.push(JSON.parse(JSON.stringify(p)));
      });
      PADRAO.respostas.forEach(function (p) {
        var a = dados.respostas.filter(function (x) { return x.atalho === p.atalho; })[0];
        if (a) { if (!a.cat) a.cat = p.cat; } else dados.respostas.push(JSON.parse(JSON.stringify(p)));
      });
      dados.respostas.forEach(function (r) { if (!r.cat) r.cat = 'Sem categoria'; });
      dados.versao = 3; salvar();
    }
  }
  function salvar() { try { chrome.storage.local.set({ fczap: dados }); } catch (e) {} }

  /* ---------- utilidades ---------- */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(sel, raiz) { return (raiz || document).querySelector(sel); }
  function dd(n) { return String(n).padStart(2, '0'); }
  function diaISO(d) { return d.getFullYear() + '-' + dd(d.getMonth() + 1) + '-' + dd(d.getDate()); }
  function hoje() { return diaISO(new Date()); }
  function maisDias(n) { var d = new Date(); d.setDate(d.getDate() + n); return diaISO(d); }
  function agoraISO() { var d = new Date(); return diaISO(d) + 'T' + dd(d.getHours()) + ':' + dd(d.getMinutes()); }
  function dataBR(s) { if (!s) return ''; var p = s.slice(0, 10).split('-'); return p[2] + '/' + p[1] + (s.length > 10 ? ' ' + s.slice(11, 16) : ''); }
  function corEt(n) { var e = dados.etiquetas.filter(function (x) { return x.nome === n; })[0]; return e ? e.cor : '#8696a0'; }
  function soNumero(t) { var n = String(t || '').replace(/\D/g, ''); if (n.length === 10 || n.length === 11) n = '55' + n; return n; }
  function ehNumero(n) { return /^\+?[\d\s()-]+$/.test(n || ''); }
  function aviso(txt) {
    var a = el('#fcz-aviso'); if (!a) return;
    a.textContent = txt; a.classList.add('ver'); clearTimeout(a._t);
    a._t = setTimeout(function () { a.classList.remove('ver'); }, 3500);
  }
  function confirmar(txt, botao) {
    if (botao.dataset.ok) return true;
    var antes = botao.innerHTML;
    botao.dataset.ok = '1'; botao.textContent = 'Confirmar'; aviso(txt + ' Clique de novo para confirmar.');
    setTimeout(function () { delete botao.dataset.ok; botao.innerHTML = antes; }, 4000);
    return false;
  }
  function copiar(t) { try { navigator.clipboard.writeText(t).then(function () { aviso('Copiado. Cole onde quiser.'); }); } catch (e) { aviso('Não consegui copiar.'); } }
  function abrirAba(url) { window.open(url, '_blank', 'noopener'); }

  /* ---------- ícones próprios (traço simples) ---------- */
  var P = {
    crm: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    funil: '<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="11" rx="1"/><rect x="17" y="4" width="4" height="7" rx="1"/>',
    agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    fluxo: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M6 8v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8M12 12v4"/>',
    filtro: '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
    follow: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/><path d="M12 8v4l3 2"/>',
    robo: '<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16h6"/>',
    raio: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
    casa: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    nova: '<path d="M4 18V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8z"/><path d="M12 7v6M9 10h6"/>',
    google: '<path d="M20 12h-8v3h4.6A5 5 0 1 1 15 8.5l2.2-2.2A8 8 0 1 0 20 12z"/>',
    sino: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    nota: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    caixaent: '<path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
    caixa: '<path d="M12 3 3 8v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    relogioag: '<rect x="3" y="5" width="13" height="13" rx="2"/><path d="M3 9h13M7 3v4M12 3v4"/><circle cx="17" cy="17" r="4"/><path d="M17 15v2l1.5 1"/>',
    calmais: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>',
    alarme: '<circle cx="12" cy="13" r="7"/><path d="M12 10v3l2 2M5 4 3 6M19 4l2 2"/>',
    pino: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>',
    traduz: '<path d="M4 6h9M8 4v2M6 6c0 4 3 7 6 8M11 6c-1 4-4 7-7 8"/><path d="M13 20l4-9 4 9M14.5 17h5"/>',
    pasta: '<path d="M3 6h6l2 2h10v11H3z"/>',
    etiqueta: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    desliga: '<path d="M12 3v9"/><path d="M6.3 7a8 8 0 1 0 11.4 0"/>',
    bola: '<circle cx="12" cy="12" r="6"/>',
    caneta: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M3 21c3-1 5 0 8-1"/>',
    olho: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    seta: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    pontos: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    lupa: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    baixar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    subir: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    escudo: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
    ajustes: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    statusic: '<circle cx="12" cy="12" r="9" stroke-dasharray="4 2.5"/><path d="M12 8v8M8 12h8"/>',
    gancho: '<circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/><circle cx="12" cy="6" r="3"/><path d="M10.5 8.6 8 14M13.5 8.6 16 14M10 17h4"/>',
    chat: '<path d="M4 18V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8z"/><path d="M8 9h8M8 12h5"/>'
  };
  function ico(n, t) { return '<svg viewBox="0 0 24 24" width="' + (t || 20) + '" height="' + (t || 20) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || P.bola) + '</svg>'; }

  /* ---------- WhatsApp: conversa aberta, caixa de texto, abrir conversa ---------- */
  function conversaAtual() {
    var cab = el('#main header'); if (!cab) return '';
    var s = cab.querySelector('span[dir="auto"]') || cab.querySelector('span[title]');
    return s ? (s.getAttribute('title') || s.textContent || '').trim() : '';
  }
  function primeiroNome(n) { if (!n || ehNumero(n)) return ''; return n.split(/\s+/)[0]; }
  function caixaMensagem() { return el('footer div[contenteditable="true"]') || el('#main div[contenteditable="true"][role="textbox"]'); }
  function escreverNaCaixa(texto, trocarTudo) {
    var cx = caixaMensagem();
    if (!cx) { aviso('Abra uma conversa primeiro.'); return false; }
    if (dados.config.assinatura && dados.config.assinaturaTexto) {
      var pf = perfilConversa(), ass = pf === 'Pastor' ? '*Pastor Sérgio Costa* - O Brasil para Cristo, Jd. São Fernando' : pf === 'Pessoal' ? '*Sérgio Costa*' : dados.config.assinaturaTexto;
      if (texto.indexOf(ass) !== 0) texto = ass + '\n' + texto;
    }
    cx.focus();
    if (trocarTudo) document.execCommand('selectAll', false, null);
    var dt = new DataTransfer(); dt.setData('text/plain', texto);
    var ok = cx.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    if (ok) document.execCommand('insertText', false, texto);
    return true;
  }
  function montarTexto(t, nome) {
    nome = nome || conversaAtual();
    var f = dados.contatos[nome] || {}, cod = (f.imovel || '').toUpperCase(), pn = primeiroNome(nome);
    /* sem nome: tira "{nome}, " do começo e põe maiúscula (antes ficava ", segue o imóvel...") */
    t = pn ? t.replace(/\{nome\}/g, pn) : t.replace(/(^|\n)\{nome\}[,!]?\s*(\S)/g, function (m, a, c) { return a + c.toUpperCase(); }).replace(/,?\s*\{nome\}/g, '');
    /* link: página fixa do imóvel (mostra a foto na prévia do WhatsApp) */
    var im = cod && (cacheImoveis || []).filter(function (x) { return String(x.codigo || '').toUpperCase() === cod; })[0];
    var d0 = new Date(), dias = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
    t = t.replace(/\{bomdia\}/gi, function (m, p, tudo) { var b = periodoDia(); return /(^|[.!?\n])\s*$/.test(tudo.slice(0, p)) ? b : b.toLowerCase(); }).replace(/\{data\}/gi, dd(d0.getDate()) + '/' + dd(d0.getMonth() + 1) + '/' + d0.getFullYear()).replace(/\{dia\}/gi, dias[d0.getDay()])
      .replace(/\{meunome\}/gi, dados.config.nome || '').replace(/\{creci\}/gi, dados.config.creci || '').replace(/\{telefone\}/gi, f.tel ? '+' + f.tel : '').replace(/\{valor\}/gi, f.valor ? reais(f.valor) : '');
    return t.replace(/\{imovel\}/g, cod)
      .replace(/\{link\}/g, im ? linkImovel(im) : cod ? SITE_IMOVEL + encodeURIComponent(cod) : 'https://fcostacorretor.com/comprar.html')
      .replace(/\s+([!,.?])/g, '$1').replace(/ {2,}/g, ' ');
  }
  function ficha(nome) {
    if (!dados.contatos[nome]) dados.contatos[nome] = { etiquetas: [], nota: '', lembrete: '', imovel: '', tel: '', status: '', fixo: false, atualizado: Date.now() };
    var f = dados.contatos[nome]; if (!f.etiquetas) f.etiquetas = [];
    return f;
  }
  function limparFicha(nome) {
    var f = dados.contatos[nome]; if (!f) return;
    if (!f.etiquetas.length && !f.nota && !f.lembrete && !f.imovel && !f.tel && !f.status && !f.fixo && !f.valor) delete dados.contatos[nome];
  }
  function abrirConversa(nome, depois) {
    var f = dados.contatos[nome] || {}, num = f.tel || soNumero(nome);
    if ((f.tel || ehNumero(nome)) && num.length >= 12) {
      if (depois) { try { sessionStorage.setItem('fczap_depois', depois); } catch (e) {} }
      location.href = 'https://web.whatsapp.com/send?phone=' + num; return;
    }
    var busca = el('#side div[contenteditable="true"]');
    if (!busca) { aviso('Procure "' + nome + '" na lista de conversas.'); return; }
    busca.focus(); document.execCommand('selectAll', false, null); document.execCommand('insertText', false, nome);
    fecharModal();
    if (!depois) { aviso('Procurando "' + nome + '". Clique na conversa.'); return; }
    aviso('Clique na conversa de "' + nome + '": o texto entra na caixa sozinho.');
    var t0 = Date.now(), iv = setInterval(function () {
      if (conversaAtual() === nome && caixaMensagem()) { clearInterval(iv); setTimeout(function () { escreverNaCaixa(depois, true); aviso('Texto colocado. Confira e envie.'); }, 400); }
      else if (Date.now() - t0 > 60000) clearInterval(iv);
    }, 500);
  }

  /* ================= MONTAGEM DA TELA ================= */
  function botao(cls, icone, titulo, dado) {
    return '<button type="button" class="' + cls + '" title="' + esc(titulo) + '" aria-label="' + esc(titulo) + '"' + (dado ? ' data-acao="' + dado + '"' : '') + '>' + ico(icone) + '</button>';
  }

  /* os dois botões do robô: grandes, com legenda e visual de botão de verdade (só abrem links) */
  function botaoRobo(x) {
    var caixa = x.k === 'caixarobo';
    return '<button type="button" class="fcz-eb fcz-rb fcz-rb-' + (caixa ? 'caixa' : 'zap') + '" title="' + esc(x.nome) + '" aria-label="' + esc(x.nome) + '" data-acao="' + x.k + '">' +
      ico(x.ico, 24) + '<b>' + (caixa ? 'CAIXA' : 'ROBÔ') + '</b></button>';
  }

  /* barra de ícones na esquerda */
  function criarBarraEsq() {
    var b = document.createElement('nav'); b.id = 'fcz-esq';
    document.body.appendChild(b);
    b.onclick = function (e) { var x = e.target.closest('[data-acao]'); if (x) acaoMenu(x.dataset.acao, x); };
    desenharBarraEsq();
  }
  function desenharBarraEsq() {
    var b = el('#fcz-esq'); if (!b) return;
    var m = dados.config.menu;
    b.innerHTML = '<button type="button" class="fcz-logo-b" data-acao="painel" title="WFC (abrir ou fechar o painel)">WFC</button>' +
      MENU.filter(function (x) { return m[x.k]; }).map(function (x) { return (x.k === 'caixarobo' || x.k === 'falarrobo') ? botaoRobo(x) : botao('fcz-eb' + (x.k === 'filtro' && filtroEt ? ' on' : ''), x.ico, x.nome, x.k); }).join('') +
      '<span class="fcz-esp"></span><div class="fcz-esqfim">' +
      '<button type="button" class="fcz-eb" data-acao="caixa" title="Notificações e lembretes" aria-label="Notificações e lembretes">' + ico('sino') + '<span id="fcz-bolinha" hidden></span></button>' +
      botao('fcz-eb', 'engrenagem', 'Configurações', 'config') +
      '<button type="button" class="fcz-avatar" data-acao="perfilmeu" title="Meu perfil">SC</button>' +
      '<small class="fcz-ver" title="Versão do WFC">v' + VERSAO + '</small></div>';
    sinal();
  }
  function acaoMenu(k, x) {
    if (k === 'painel') { dados.config.dirAberto = !dados.config.dirAberto; salvar(); aplicarLayout(); return; }
    if (k === 'caixa') { abrirDir('caixa'); return; }
    if (k === 'config') { abrirConfig('geral'); return; }
    if (k === 'caixarobo') { abrirAba(CAIXA_ROBO); return; }
    if (k === 'falarrobo') { location.href = ROBO_ZAP; return; }
    if (k === 'perfilmeu') { abrirConfig('perfil'); return; }
    if (k === 'resposta') { abrirDir('respostas'); return; }
    if (k === 'filtro') { menuFiltro(x); return; }
    ({ busca: abrirPaleta, simulador: telaSimulador, cadencia: telaCadencias, crm: telaCRM, funil: telaFunil, agenda: telaAgenda, fluxo: telaFluxos, follow: telaFollow, imoveis: telaImoveis, robo: telaRobo, links: telaLinks, iniciar: telaIniciar, google: telaGoogle, painelres: telaPainelRes, status: telaStatus, webhook: telaWebhook })[k]();
  }

  /* painel fixo na direita */
  function criarPainelDir() {
    var p = document.createElement('aside'); p.id = 'fcz-dir';
    p.innerHTML = '<div class="fcz-dabas">' +
      botao('fcz-da', 'user', 'Perfil do contato', 'perfil') + botao('fcz-da', 'raio', 'Respostas rápidas', 'respostas') +
      botao('fcz-da', 'nota', 'Anotações', 'notas') + botao('fcz-da', 'caixaent', 'Caixa de entrada', 'caixa') +
      botao('fcz-da', 'engrenagem', 'Configurações', 'config') +
      '<button type="button" class="fcz-da fcz-fechar" title="Fechar painel" aria-label="Fechar painel">' + ico('x') + '</button></div>' +
      '<div class="fcz-dcorpo" id="fcz-dcorpo"></div>';
    document.body.appendChild(p);
    var a = document.createElement('div'); a.id = 'fcz-aviso'; a.setAttribute('role', 'status'); document.body.appendChild(a);
    p.querySelector('.fcz-dabas').onclick = function (e) {
      if (e.target.closest('.fcz-fechar')) { dados.config.dirAberto = false; salvar(); aplicarLayout(); return; }
      var x = e.target.closest('[data-acao]'); if (!x) return;
      if (x.dataset.acao === 'config') { abrirConfig('geral'); return; }
      abaDir = x.dataset.acao; mostrarDir();
    };
  }
  function abrirDir(aba) { abaDir = aba; dados.config.dirAberto = true; salvar(); aplicarLayout(); }
  function mostrarDir() {
    var p = el('#fcz-dir'); if (!p) return;
    p.querySelectorAll('.fcz-da[data-acao]').forEach(function (x) { x.classList.toggle('on', x.dataset.acao === abaDir); });
    var c = el('#fcz-dcorpo'); c.onclick = null; c.onchange = null;
    ({ perfil: dirPerfil, respostas: dirRespostas, notas: dirNotas, caixa: dirCaixa })[abaDir](c);
  }
  /* empurra o WhatsApp para dar lugar às barras */
  function aplicarLayout() {
    var b = document.body;
    b.classList.add('fcz-on');
    b.classList.toggle('fcz-dir-on', !!dados.config.dirAberto);
    b.classList.toggle('fcz-escuro', !!dados.config.escuro);
    PRIV.forEach(function (x) { b.classList.toggle('fcz-p-' + x.k, !!dados.config.priv[x.k]); });
    document.documentElement.style.setProperty('--fcz-dir', (dados.config.dirAberto ? LARG_DIR : 0) + 'px');
    if (dados.config.dirAberto) mostrarDir();
    setTimeout(botoesConversa, 50);
  }

  /* botões em cima da conversa */
  function barraTopo() {
    var cab = el('#main header'), velho = el('#fcz-topo');
    if (!cab) { if (velho) velho.remove(); return; }
    var c = dados.config.chat, f = dados.contatos[conversaAtual()] || {};
    var html = CHAT_TOPO.filter(function (x) { return c[x.k] && x.k !== 'status'; }).map(function (x) {
      return botao('fcz-tb' + (x.k === 'fixar' && f.fixo ? ' on' : ''), x.ico, x.nome, x.k);
    }).join('');
    if (c.status) {
      var st = STATUS.filter(function (s) { return s.k === f.status; })[0];
      html += '<button type="button" class="fcz-stbtn" data-acao="status" title="Cor do atendimento"><i style="background:' + (st ? st.cor : '#d1d7db') + '"></i>' + ico('seta', 14) + '</button>';
    }
    if (!velho || velho.parentNode !== cab) {
      if (velho) velho.remove();
      velho = document.createElement('div'); velho.id = 'fcz-topo';
      velho.onclick = function (e) { var x = e.target.closest('[data-acao]'); if (x) { e.stopPropagation(); acaoChat(x.dataset.acao, x); } };
      cab.appendChild(velho);
    }
    if (velho._h !== html) { velho.innerHTML = html; velho._h = html; }
  }
  /* Quem responde (pedido do Sérgio, 17/12/2026):
     - mensagem com "paz", "paz do Senhor" ou "pastor" (ou contato da igreja) = Pastor
     - segunda a sábado, 9h às 18h = Corretor
     - fora disso = Pessoal (Sérgio Costa)
     Só SUGERE: o texto entra na caixa quando ele clica; quem envia é ele. */
  function semAcento(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function ultimaRecebida() {
    var l = document.querySelectorAll('#main .message-in span.selectable-text, #main [data-id^="false_"] span.selectable-text, #main .b.in');
    return l.length ? (l[l.length - 1].innerText || '') : '';
  }
  function perfilConversa() {
    var t = semAcento(ultimaRecebida()), n = conversaAtual(), f = n && dados.contatos[n];
    if (/(^|[^a-z])paz([^a-z]|$)|pastor/.test(t) || (f && (f.etiquetas || []).indexOf('OBPC São Fernando') >= 0)) return 'Pastor';
    var d = new Date(), dia = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
    if (dia >= 1 && dia <= 6 && m >= 540 && m < 1080) return 'Corretor';
    return 'Pessoal';
  }
  /* ---------- Resposta humanizada (pedido do Sérgio, 17/12/2026) ----------
     Olha o que o cliente escreveu e sugere a PRÓXIMA resposta, com o nome dele,
     "bom dia/boa tarde/boa noite" pela hora e frases que variam (parece conversa de gente).
     Só sugere: o texto vai para a caixa quando o Sérgio clica, e ele envia. */
  function periodoDia() { var h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
  function umDe(l, semente) { var n = 0; String(semente || '').split('').forEach(function (c) { n = (n * 31 + c.charCodeAt(0)) % 9973; }); return l[n % l.length]; }
  function ehMulher(n) {
    var x = String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/^(luca|joshua|nicola|batista|elias?a?)$/.test(x)) return false;
    return /a$/.test(x) || /^(alice|beatriz|raquel|isabel|ester|rute|ruth|miriam|lourdes|carmen|ingrid|sueli|neide|cleide|rose|denise|gisele|simone|elaine|cristiane|viviane|aline|jaqueline|irene|ivone|marlene|lucimar|edite|raquel|noemi|eunice|liliane|josiane|rosane|solange|marli|nilce|zilda|ane|ruthe|izabel|mariane|daiane|tatiane|eliane|rosemeire|rosimeire|sirlei|lurdes|ines|thais|tais|lais|beatrice|joyce|kelly|sharon|mirian|miriam)$/.test(x);
  }
  function respostaHumana(texto, nome, perfil, imoveis) {
    var t = ' ' + String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ') + ' ';
    if (!t.trim()) return null;
    var pn = primeiroNome(nome), vc = pn ? ', ' + pn : '', s = t + pn, tem = function (re) { return re.test(t); };
    /* tratamento (pedido do Sérgio): Pastor = irmão/irmã; Corretor = nome do cliente; Pessoal = nome ou nada (você) */
    if (perfil === 'Pastor') vc = ', ' + (pn ? (ehMulher(pn) ? 'irmã ' : 'irmão ') + pn : 'irmão(ã)');
    var ola = periodoDia() + vc + '!';
    if (perfil === 'Pastor') {
      if (tem(/ (orar|oracao|ore|orem|interce|doente|hospital|enfermo|luto|faleceu)/)) return { r: 'Oração', t: umDe([ola + ' Recebi seu pedido e já estou orando por isso. Deus está no controle. Se quiser, me conte mais que eu continuo intercedendo.', 'A paz do Senhor' + vc + '! Pode ter certeza que vou levar isso em oração hoje mesmo. Conte comigo, viu? Deus abençoe.'], s) };
      if (tem(/ (culto|horario|endereco|igreja|domingo|reuniao)/)) return { r: 'Culto', t: 'A paz do Senhor' + vc + '! Nossos cultos são na O Brasil para Cristo do Jardim São Fernando. Será uma alegria ter você com a gente. Quer que eu te mande a localização?' };
      return { r: 'Paz', t: umDe(['A paz do Senhor' + vc + '! Que bom falar com você. Como posso te ajudar?', 'A paz do Senhor' + vc + '! Tudo bem com você e com a família? Em que posso ajudar?'], s) };
    }
    if (perfil === 'Pessoal' && !tem(/ (imovel|casa|apartamento|apto|terreno|alug|compr|vend|fc[vla]\d+)/)) {
      return { r: 'Pessoal', t: umDe([ola + ' Vi sua mensagem. Agora estou fora do horário, mas amanhã cedo eu te respondo direitinho, combinado?', 'Oi' + vc + ', tudo bem? Aqui é o Sérgio. Já vi sua mensagem e logo te respondo. Abraço!'], s) };
    }
    if (imoveis && imoveis.length) return null; /* o botão verde dos imóveis já resolve */
    if (tem(/ (obrigad|valeu|agradec|grato|grata)/)) return { r: 'Agradecer', t: umDe(['Eu que agradeço' + vc + '! Qualquer dúvida é só me chamar aqui. Um abraço!', 'Imagina' + vc + ', foi um prazer! Estou à disposição. Abraço, Sérgio Costa.'], s) };
    if (tem(/ (visita|visitar|conhecer|ver o|ver a|ver pessoalmente|agendar|marcar)/)) return { r: 'Visita', t: umDe(['Claro' + vc + '! Vamos marcar sim. Qual dia fica melhor para você? Tenho horário de manhã e à tarde, inclusive sábado.', 'Ótimo' + vc + '! Visitar faz toda a diferença. Me diz o melhor dia e horário que eu reservo para você.'], s) };
    if (tem(/ (financ|fgts|entrada|caixa|parcela|minha casa minha vida|mcmv|simula)/)) return { r: 'Financiamento', t: umDe(['Faço a simulação para você sem custo' + vc + '. Me passa três coisas: sua renda (somando quem vai comprar junto), se tem FGTS e quanto tem de entrada. Aí te mostro o que cabe no seu bolso.', 'Dá para financiar sim' + vc + '! Para eu simular certinho: qual a renda da família, tem FGTS e algum valor de entrada?'], s) };
    if (tem(/ (document|papel|papelada|precisa de que|o que precisa)/)) return { r: 'Documentos', t: 'Claro' + vc + '! Normalmente preciso de: RG e CPF, comprovante de residência, comprovante de renda e certidão de estado civil. Pode me mandar por foto aqui mesmo, sem pressa.' };
    if (tem(/ (vender|vendo|anunciar|avaliar|avaliacao|meu imovel|minha casa|meu apartamento|quanto vale)/)) return { r: 'Vender', t: umDe([ola + ' Que bom que pensou em mim para isso. Me conta: qual o endereço, o tamanho e quanto você gostaria de pedir? Se puder, manda umas fotos que eu já faço uma avaliação sem compromisso.', ola + ' Posso te ajudar a vender sim. Para começar, me passa o endereço e algumas fotos. Depois combinamos uma visita para avaliar com calma.'], s) };
    if (tem(/ (alug|locac|locar|inquilino)/)) return { r: 'Alugar', t: umDe([ola + ' Vou te ajudar a encontrar um bom lugar. Me conta: qual bairro você prefere, quantos quartos precisa e até quanto pode pagar de aluguel?', ola + ' Para alugar eu tenho algumas opções. Qual região você procura e qual valor fica bom para você?'], s) };
    if (tem(/ (compr|adquirir|procuro|procurando|quero um|quero uma|interess)/)) return { r: 'Comprar', t: umDe([ola + ' Que bom que você está procurando! Para eu separar as melhores opções: qual bairro ou região, quantos quartos e até qual valor?', ola + ' Vou te ajudar a achar o imóvel certo. Me diz a região que você gosta, o tamanho que precisa e quanto pretende investir.'], s) };
    if (tem(/ (quanto|valor|preco|custa)/)) return { r: 'Valor', t: 'Te passo sim' + vc + '! Qual imóvel você viu? Se tiver o código (ex.: FCV009) ou o bairro, me manda que eu te envio o valor e todas as fotos.' };
    if (tem(/ (ainda|disponivel|tem ainda|esta a venda|vendeu)/)) return { r: 'Disponível', t: 'Oi' + vc + '! Me manda o código ou o link do imóvel que você viu que eu confirmo agora se ainda está disponível.' };
    if (tem(/ (oi|ola|bom dia|boa tarde|boa noite|tudo bem|opa|e ai|blz)/)) return { r: 'Saudação', t: umDe([ola + ' Tudo bem? Aqui é o Sérgio Costa, corretor de imóveis. Em que posso te ajudar hoje?', ola + ' Que bom receber sua mensagem. Você está procurando imóvel para comprar, alugar ou quer vender o seu?'], s) };
    if (tem(/ (sim|ok|pode|certo|beleza|combinado|isso|claro)/)) return { r: 'Seguir', t: 'Perfeito' + vc + '! Então vou separar tudo e já te mando aqui. Se preferir, posso te ligar também, é só falar o melhor horário.' };
    return null;
  }
  function sugestao(sug, left, top) {
    if (dados.config.sugerir === false) { sug.hidden = true; return; }
    var pf = perfilConversa(), rs = dados.respostas.filter(function (r) { return r.cat === pf; }).slice(0, 4);
    var ult = ultimaRecebida();
    if (!cacheImoveis && !carregandoIm && Date.now() - imFalhou > 300000) { carregandoIm = true; carregarImoveis(function (l) { carregandoIm = false; if (!l) imFalhou = Date.now(); }); }
    if (sug._ult !== ult || sug._ims !== cacheImoveisT) { sug._ult = ult; sug._ims = cacheImoveisT; sug._ped = entenderPedido(ult, cacheImoveis); }
    var ped = sug._ped || { imoveis: [] };
    if (sug._hk !== ult + pf) { sug._hk = ult + pf; sug._hum = respostaHumana(ult, conversaAtual(), pf, ped.imoveis); }
    var hum = sug._hum;
    var h = (ped.imoveis.length ? '<button type="button" class="fcz-sgim" data-sugim="1" title="Põe na caixa o texto com ' + ped.imoveis.length + ' imóvel(is) do site que combinam com o pedido">' + ico('casa', 15) + ' ' + esc(ped.imoveis.map(function (o) { return o.codigo || 'imóvel'; }).join(', ')) + '</button>' : '') +
      (hum ? '<button type="button" class="fcz-sghu" data-sughu="1" title="' + esc(hum.t) + '">' + ico('chat', 15) + ' Sugestão: ' + esc(hum.r) + '</button>' : '') +
      '<span class="fcz-sgl">Como <b>' + esc(pf) + '</b></span>' + rs.map(function (r) { return '<button type="button" data-sug="' + esc(r.atalho) + '" title="' + esc(montarTexto(r.texto)) + '">/' + esc(r.atalho) + '</button>'; }).join('');
    if (sug._h !== h) { sug.innerHTML = h; sug._h = h; }
    sug.hidden = false; sug.style.left = left + 'px'; sug.style.top = top + 'px';
  }

  /* botões do lado da conversa e da caixa de texto (presos à posição da conversa) */
  /* cor fixa para cada categoria das respostas rápidas (2.12.8) */
  var CORES_CAT = { pastor: '#7b3fbf', corretor: '#1f6fd1', pessoal: '#e07b00', imoveis: '#128C4C', locacao: '#0f9a9a', proprietario: '#c2185b', 'sem categoria': '#6b7680', 'do weseller': '#5d4037' };
  var PALETA = ['#d84315', '#2e7d32', '#6a1b9a', '#00838f', '#ad1457', '#4527a0', '#ef6c00', '#1565c0', '#558b2f', '#8d6e63'];
  function corCat(k) {
    var n = String(k || 'sem categoria').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    if (CORES_CAT[n]) return CORES_CAT[n];
    var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0;
    return PALETA[h % PALETA.length];
  }
  function botoesConversa() {
    var main = el('#main'), lado = el('#fcz-lado'), baixo = el('#fcz-baixo'), raio = el('#fcz-raio');
    var c = dados.config.chat;
    var sug = el('#fcz-sug');
    if (!main || !caixaMensagem()) { [lado, baixo, raio, sug].forEach(function (x) { if (x) x.hidden = true; }); return; }
    if (!sug) {
      sug = document.createElement('div'); sug.id = 'fcz-sug'; document.body.appendChild(sug);
      sug.onclick = function (e) {
        if (e.target.closest('[data-sugim]')) {
          var ped = sug._ped, nome = conversaAtual(); if (!ped || !ped.imoveis.length || !nome) return;
          var fc = ficha(nome); if (ped.imoveis.length === 1 && ped.imoveis[0].codigo) fc.imovel = String(ped.imoveis[0].codigo).toUpperCase();
          if (ped.quer === 'aluguel' && (fc.etiquetas || []).indexOf('Lead de locação') < 0) { fc.etiquetas = (fc.etiquetas || []).concat('Lead de locação'); cadPorEtiqueta(nome, 'Lead de locação'); }
          fc.atualizado = Date.now(); salvar();
          if (escreverNaCaixa(textoVariosImoveis(ped.imoveis, nome))) aviso('Imóveis colocados na caixa. Confira e envie.');
          return;
        }
        if (e.target.closest('[data-sughu]')) { if (sug._hum && escreverNaCaixa(sug._hum.t)) aviso('Sugestão colocada. Mude o que quiser e envie.'); return; }
        var x = e.target.closest('[data-sug]'); if (!x) return; var r = dados.respostas.filter(function (y) { return y.atalho === x.dataset.sug; })[0]; if (r) usarResposta(r); };
    }
    var r = main.getBoundingClientRect(), ft = el('footer', main), rf = ft ? ft.getBoundingClientRect() : { top: r.bottom - 62 };
    if (!lado) {
      lado = document.createElement('div'); lado.id = 'fcz-lado'; document.body.appendChild(lado);
      baixo = document.createElement('div'); baixo.id = 'fcz-baixo'; document.body.appendChild(baixo);
      raio = document.createElement('button'); raio.id = 'fcz-raio'; raio.type = 'button'; raio.title = 'Respostas rápidas'; raio.innerHTML = ico('raio', 22); document.body.appendChild(raio);
      lado.onclick = baixo.onclick = function (e) { var x = e.target.closest('[data-acao]'); if (x) acaoChat(x.dataset.acao, x); };
      raio.onclick = function () { abrirDir('respostas'); };
    }
    /* 2.12.8: os botões ficam numa faixa própria entre as mensagens e a caixa de texto (não tapam as últimas mensagens) */
    var faixa = el('#fcz-faixa');
    if (ft && ft.parentNode && (!faixa || faixa.nextElementSibling !== ft)) {
      if (!faixa) { faixa = document.createElement('div'); faixa.id = 'fcz-faixa'; }
      try { ft.parentNode.insertBefore(faixa, ft); } catch (e) {}
    }
    if (faixa && faixa.isConnected) { [lado, baixo, sug, raio].forEach(function (x) { if (x && x.parentNode !== faixa) faixa.appendChild(x); }); }
    var hl = CHAT_LADO.filter(function (x) { return c[x.k]; }).map(function (x) { return botao('fcz-lb', x.ico, x.nome, x.k); }).join('');
    if (lado._h !== hl) { lado.innerHTML = hl; lado._h = hl; }
    var hb = CHAT_BAIXO.filter(function (x) { return c[x.k]; }).map(function (x) { return botao('fcz-bb' + (x.k === 'assinatura' && dados.config.assinatura ? ' on' : ''), x.ico, x.nome, x.k); }).join('');
    if (baixo._h !== hb) { baixo.innerHTML = hb; baixo._h = hb; }
    lado.hidden = !hl; baixo.hidden = !hb; raio.hidden = !c.respb;
    if (faixa && faixa.isConnected) { faixa.hidden = !hl && !hb && !c.respb; sugestao(sug, 0, 0); sug.style.maxWidth = ''; return; }
    lado.style.left = (r.left + 10) + 'px';
    lado.style.top = Math.max(r.top + 70, rf.top - 58 - lado.offsetHeight) + 'px';
    baixo.style.left = (r.left + 10) + 'px'; baixo.style.top = (rf.top - 46) + 'px';
    raio.style.left = (r.right - 56) + 'px'; raio.style.top = (rf.top - 52) + 'px';
    var bx = baixo.hidden ? r.left + 10 : baixo.getBoundingClientRect().right + 8;
    sugestao(sug, bx, rf.top - 44);
    sug.style.maxWidth = Math.max(120, r.right - 70 - bx) + 'px';
  }
  function acaoChat(k, x) {
    var nome = conversaAtual();
    if (!nome) { aviso('Abra uma conversa primeiro.'); return; }
    var f;
    switch (k) {
      case 'fluxoc': escolherFluxo(nome); break;
      case 'fixar': f = ficha(nome); f.fixo = !f.fixo; limparFicha(nome); salvar(); aviso(f.fixo ? 'Conversa fixada no CRM.' : 'Conversa desafixada.'); barraTopo(); break;
      case 'respc': case 'respb': abrirDir('respostas'); break;
      case 'traduzir': traduzir(); break;
      case 'abas': dados.config.barra = !dados.config.barra; salvar(); atualizarBarra(); aviso(dados.config.barra ? 'Abas ligadas em cima das conversas.' : 'Abas desligadas.'); break;
      case 'etiqueta': menuEtiquetas(x, nome); break;
      case 'encerrar':
        if (!confirmar('Encerrar o atendimento de ' + nome + '?', x)) return;
        f = ficha(nome); f.status = 'resolvido'; f.lembrete = ''; f.atualizado = Date.now(); salvar(); barraTopo(); sinal(); webhook('encerrar', nome); aviso('Atendimento encerrado.'); break;
      case 'status': menuStatus(x, nome); break;
      case 'imovel': case 'perfil': case 'lembrete': abrirDir('perfil'); if (k === 'imovel') focar('#fcz-imv'); if (k === 'lembrete') focar('#fcz-lem'); break;
      case 'nota': abrirDir('notas'); focar('#fcz-nota'); break;
      case 'agendadas': case 'agendarb': telaAgenda(nome); break;
      case 'gcal': googleAgenda(nome); break;
      case 'assinatura': dados.config.assinatura = !dados.config.assinatura; salvar(); botoesConversa(); aviso(dados.config.assinatura ? 'Assinatura ligada: entra nos textos que o WFC coloca.' : 'Assinatura desligada.'); break;
      case 'robob': telaRobo(); break;
    }
  }
  function focar(sel) { setTimeout(function () { var i = el(sel); if (i) i.focus(); }, 50); }
  function traduzir() {
    var cx = caixaMensagem(), t = cx ? (cx.innerText || '').trim() : '';
    if (!t) { var ms = document.querySelectorAll('#main [data-id] span.selectable-text, #main .b.in'); t = ms.length ? ms[ms.length - 1].innerText : ''; }
    if (!t) { aviso('Nada para traduzir.'); return; }
    abrirAba('https://translate.google.com/?sl=auto&tl=pt&op=translate&text=' + encodeURIComponent(t.slice(0, 1500)));
  }
  function googleAgenda(nome) {
    var f = dados.contatos[nome] || {};
    abrirAba('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Visita - ' + nome + (f.imovel ? ' - ' + f.imovel : '')) +
      '&details=' + encodeURIComponent((f.nota || '') + (f.imovel ? '\n' + SITE_IMOVEL + f.imovel : '')));
  }

  /* menus pequenos (etiqueta, status, filtro) */
  function menuPop(x, html, onclick) {
    var v = el('#fcz-pop'); if (v) v.remove();
    var m = document.createElement('div'); m.id = 'fcz-pop'; m.innerHTML = html;
    document.body.appendChild(m);
    var r = x.getBoundingClientRect();
    m.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 10)) + 'px';
    m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 10)) + 'px';
    m.onclick = function (e) { var b = e.target.closest('[data-v]'); if (b) onclick(b.dataset.v, b); };
    setTimeout(function () { document.addEventListener('click', function fora(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', fora, true); } }, true); }, 0);
  }
  function menuEtiquetas(x, nome) {
    function html() {
      var f = dados.contatos[nome] || { etiquetas: [] };
      return '<p class="fcz-poptit">Etiquetas de ' + esc(nome) + '</p>' + dados.etiquetas.map(function (et) {
        var on = f.etiquetas.indexOf(et.nome) > -1;
        return '<button type="button" data-v="' + esc(et.nome) + '" class="' + (on ? 'on' : '') + '"><i style="background:' + esc(et.cor) + '"></i>' + esc(et.nome) + (on ? ' ✓' : '') + '</button>';
      }).join('');
    }
    menuPop(x, html(), function (v) {
      var f = ficha(nome), i = f.etiquetas.indexOf(v);
      if (i > -1) f.etiquetas.splice(i, 1); else { f.etiquetas.push(v); cadPorEtiqueta(nome, v); }
      f.atualizado = Date.now(); limparFicha(nome); salvar(); el('#fcz-pop').innerHTML = html(); atualizarSelo(); atualizarBarra(); if (abaDir === 'perfil') mostrarDir();
    });
  }
  function menuStatus(x, nome) {
    menuPop(x, '<p class="fcz-poptit">Cor do atendimento</p>' + STATUS.map(function (s) { return '<button type="button" data-v="' + s.k + '"><i style="background:' + s.cor + '"></i>' + s.nome + '</button>'; }).join('') + '<button type="button" data-v="">Sem cor</button>',
      function (v) { var f = ficha(nome); f.status = v; f.atualizado = Date.now(); limparFicha(nome); salvar(); el('#fcz-pop').remove(); barraTopo(); });
  }
  function menuFiltro(x) {
    var conta = contagem();
    menuPop(x, '<p class="fcz-poptit">Mostrar só a etiqueta</p><button type="button" data-v="">Todas as conversas</button>' + dados.etiquetas.map(function (et) {
      return '<button type="button" data-v="' + esc(et.nome) + '" class="' + (filtroEt === et.nome ? 'on' : '') + '"><i style="background:' + esc(et.cor) + '"></i>' + esc(et.nome) + ' <b>' + (conta[et.nome] || 0) + '</b></button>';
    }).join(''), function (v) { filtroEt = v; filtroAba = ''; el('#fcz-pop').remove(); desenharBarraEsq(); atualizarBarra(); marcarLista(); aviso(v ? 'Mostrando só "' + v + '". As outras conversas ficam apagadas.' : 'Mostrando todas.'); });
  }

  /* ---------- painel direito: Perfil do contato ---------- */
  function dirPerfil(c) {
    var nome = conversaAtual();
    if (!nome) { c.innerHTML = '<p class="fcz-dica">Abra uma conversa para ver o perfil do contato.</p>'; return; }
    var f = dados.contatos[nome] || { etiquetas: [] };
    var st = STATUS.filter(function (s) { return s.k === f.status; })[0];
    c.innerHTML = '<div class="fcz-perfil"><span class="fcz-avg">' + esc((primeiroNome(nome) || nome.replace(/\D/g, '').slice(-2) || '?').slice(0, 2).toUpperCase()) + '</span><div><h3>' + esc(nome) + '</h3>' +
      (st ? '<small><i style="background:' + st.cor + '"></i>' + st.nome + '</small>' : '') + (f.tel ? '<small>+' + esc(f.tel) + '</small>' : '') + '</div></div>' +
      '<p class="fcz-rot">Etiquetas</p><div class="fcz-chips">' + dados.etiquetas.map(function (et) {
        return '<button type="button" class="fcz-chip' + (f.etiquetas.indexOf(et.nome) > -1 ? ' on' : '') + '" style="--cor:' + esc(et.cor) + '" data-et="' + esc(et.nome) + '">' + esc(et.nome) + '</button>';
      }).join('') + '</div>' +
      '<p class="fcz-rot">Imóvel de interesse (código)</p>' +
      '<div class="fcz-linha"><input class="fcz-campo" id="fcz-imv" placeholder="Ex.: FCV003" value="' + esc(f.imovel || '') + '"><button type="button" class="fcz-mini" id="fcz-imvmand">Pôr na conversa</button></div>' +
      '<p class="fcz-rot">Valor do negócio (R$) — para o Painel de resultados</p><input class="fcz-campo" id="fcz-valor" inputmode="decimal" placeholder="Ex.: 450000" value="' + esc(f.valor || '') + '">' +
      '<p class="fcz-rot">Lembrar de chamar em (follow-up)</p><input class="fcz-campo" type="date" id="fcz-lem" value="' + esc(f.lembrete || '') + '">' +
      '<div class="fcz-chips fcz-rapidos"><button type="button" class="fcz-mini" data-dias="1">Amanhã</button><button type="button" class="fcz-mini" data-dias="3">3 dias</button><button type="button" class="fcz-mini" data-dias="7">7 dias</button><button type="button" class="fcz-mini" data-dias="0">Sem lembrete</button></div>' +
      '<p class="fcz-rot">Cadência de follow-up</p>' + cadAtivasHtml(nome) + '<button type="button" class="fcz-btn fcz-linha2" id="fcz-cadperfil">' + ico('wcadencia', 16) + ' Aplicar cadência…</button>' +
      '<button type="button" class="fcz-btn" id="fcz-salvar">Salvar</button>' +
      '<div class="fcz-linha"><button type="button" class="fcz-btn fcz-linha2" id="fcz-agendar">Agendar mensagem</button><button type="button" class="fcz-btn fcz-linha2" id="fcz-gcal">Google Agenda</button></div>';
    c.querySelector('.fcz-chips').onclick = function (e) { var b = e.target.closest('[data-et]'); if (b) b.classList.toggle('on'); };
    c.querySelector('.fcz-rapidos').onclick = function (e) {
      var b = e.target.closest('[data-dias]'); if (!b) return;
      el('#fcz-lem').value = +b.dataset.dias ? maisDias(+b.dataset.dias) : ''; gravar();
      aviso(+b.dataset.dias ? 'Lembrete para ' + dataBR(el('#fcz-lem').value) + '.' : 'Lembrete tirado.');
    };
    function gravar() {
      var fi = ficha(nome);
      var antes = (dados.contatos[nome] && dados.contatos[nome].etiquetas || []).join('|');
      fi.etiquetas = [].map.call(c.querySelectorAll('.fcz-chip.on'), function (b) { return b.dataset.et; });
      fi.valor = soValor(el('#fcz-valor').value);
      fi.lembrete = el('#fcz-lem').value; fi.imovel = el('#fcz-imv').value.trim().toUpperCase(); fi.atualizado = Date.now();
      var num = soNumero(nome); if (ehNumero(nome) && num.length >= 12) fi.tel = num;
      limparFicha(nome); salvar(); atualizarSelo(); atualizarBarra(); sinal();
      if (fi.etiquetas.join('|') !== antes) { webhook('etiqueta', nome); var ja = antes.split('|'); fi.etiquetas.forEach(function (e) { if (ja.indexOf(e) < 0) cadPorEtiqueta(nome, e); }); }
    }
    el('#fcz-salvar').onclick = function () { gravar(); aviso('Contato salvo.'); };
    el('#fcz-imvmand').onclick = function () {
      gravar(); if (!el('#fcz-imv').value.trim()) { aviso('Escreva o código do imóvel.'); return; }
      var r = dados.respostas.filter(function (x) { return x.atalho === 'imovel'; })[0];
      if (escreverNaCaixa(montarTexto(r ? r.texto : '{nome}, segue o imóvel {imovel}: {link}', nome))) aviso('Texto colocado. Confira e envie.');
    };
    el('#fcz-agendar').onclick = function () { gravar(); telaAgenda(nome); };
    el('#fcz-cadperfil').onclick = function () {
      menuPop(this, '<p class="fcz-poptit">Aplicar em ' + esc(nome) + '</p>' + dados.cadencias.map(function (x) { return '<button type="button" data-v="' + esc(x.id) + '">' + esc(x.nome) + ' <b>' + (x.passos || []).length + '</b></button>'; }).join('') + '<button type="button" data-v="">Ver ou criar cadências…</button>', function (v) {
        var cd = cadPorId(v); el('#fcz-pop').remove(); if (!cd) { telaCadencias(); return; } gravar(); { aviso('Cadência aplicada: ' + aplicarCadencia(cd, nome) + ' lembretes na Caixa.'); }
      });
    };
    c.querySelectorAll('[data-cadx]').forEach(function (b) { b.onclick = function () { aviso(cancelarCadencia(b.dataset.cadx, nome) + ' lembretes cancelados.'); mostrarDir(); }; });
    el('#fcz-gcal').onclick = function () { gravar(); googleAgenda(nome); };
  }

  /* ---------- painel direito: Respostas rápidas ---------- */
  /* /atalho + Tab */
  /* 2.13.1: Enter também troca o /atalho pelo texto (e não manda "/atalho" cru ao cliente) */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' && !(e.key === 'Enter' && !e.shiftKey)) return;
    var cx = caixaMensagem(); if (!cx || !cx.contains(e.target)) return;
    var m = (cx.innerText || '').trim().match(/^\/(\S+)$/); if (!m) return;
    var r = dados.respostas.filter(function (x) { return x.atalho.toLowerCase() === m[1].toLowerCase(); })[0];
    if (!r) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); aviso('Não achei a resposta /' + m[1] + '. Nada foi enviado. Veja a lista de respostas à direita.'); } return; }
    e.preventDefault(); e.stopPropagation();
    if (r.midia || r.tipo === 'agenda') { document.execCommand('selectAll', false, null); document.execCommand('delete', false, null); usarResposta(r); return; }
    if (escreverNaCaixa(montarTexto(r.texto), true)) { dados.usos[r.atalho] = (dados.usos[r.atalho] || 0) + 1; salvar(); }
  }, true);

  /* ---------- painel direito: Anotações ---------- */
  function dirNotas(c) {
    var nome = conversaAtual();
    var outras = Object.keys(dados.contatos).filter(function (n) { return dados.contatos[n].nota && n !== nome; }).sort(function (a, b) { return (dados.contatos[b].atualizado || 0) - (dados.contatos[a].atualizado || 0); }).slice(0, 30);
    c.innerHTML = (nome ? '<p class="fcz-rot">Anotação de ' + esc(nome) + '</p><textarea class="fcz-campo" id="fcz-nota" rows="7" placeholder="Ex.: procura casa 2 quartos até 300 mil, Itaim">' + esc((dados.contatos[nome] || {}).nota || '') + '</textarea>' +
      '<button type="button" class="fcz-btn" id="fcz-nsalvar">Salvar anotação</button>' : '<p class="fcz-dica">Abra uma conversa para anotar.</p>') +
      '<p class="fcz-rot">Outras anotações</p>' + (outras.length ? outras.map(function (n) {
        return '<button type="button" class="fcz-item" data-abrir="' + esc(n) + '"><b>' + esc(n) + '</b><small>' + esc(dados.contatos[n].nota.slice(0, 120)) + '</small></button>';
      }).join('') : '<p class="fcz-vazio">Nenhuma.</p>');
    var s = el('#fcz-nsalvar');
    if (s) s.onclick = function () { var f = ficha(nome); f.nota = el('#fcz-nota').value.trim(); f.atualizado = Date.now(); limparFicha(nome); salvar(); aviso('Anotação salva.'); };
    c.onclick = function (e) { var b = e.target.closest('[data-abrir]'); if (b) abrirConversa(b.dataset.abrir); };
  }

  /* ---------- painel direito: Caixa de entrada (notificações) ---------- */
  function vencidosAgenda() { var a = agoraISO(); return dados.agendados.filter(function (x) { return !x.feito && x.quando <= a; }); }
  function lembretesHoje() { var h = hoje(); return Object.keys(dados.contatos).filter(function (n) { var l = dados.contatos[n].lembrete; return l && l <= h; }); }
  function dirCaixa(c) {
    var ag = vencidosAgenda(), lem = lembretesHoje(), env = dados.envios.filter(function (x) { return !(typeof x.status === 'number' && x.status < 400); }).slice(0, 5);
    c.innerHTML = '<p class="fcz-rot">Caixa de entrada</p>' +
      (!ag.length && !lem.length && !env.length && !statusVencido() ? '<div class="fcz-vaziog">' + ico('caixaent', 28) + '<b>Caixa de entrada</b><span>Nada pendente agora.</span></div>' : '') +
      ag.map(cartaoAg).join('') +
      statusVencidos().map(cartaoStatus).join('') +
      lem.map(function (n) {
        return '<div class="fcz-ag"><b>' + ico('alarme', 14) + ' Chamar ' + esc(n) + '</b><small>' + esc((dados.contatos[n].nota || '').slice(0, 80)) + '</small><div class="fcz-linha"><button type="button" class="fcz-mini" data-lemabrir="' + esc(n) + '">Abrir e pôr /retorno</button><button type="button" class="fcz-mini" data-lemok="' + esc(n) + '">Feito</button></div></div>';
      }).join('') +
      env.map(function (x) { return '<div class="fcz-ag"><b class="fcz-erro">Robô não recebeu</b><span>' + esc(x.texto) + '</span><div class="fcz-linha"><button type="button" class="fcz-mini" data-robo="1">Ver no Robô</button></div></div>'; }).join('');
    c.onclick = cliqueAgenda;
  }
  function cartaoAg(x) {
    return '<div class="fcz-ag' + (x.feito ? ' fcz-feito' : '') + '"><b>' + ico('relogioag', 14) + ' ' + esc(x.nome) + '</b> <small>' + dataBR(x.quando) + '</small><span>' + esc(x.texto) + '</span>' +
      '<div class="fcz-linha">' + (x.feito ? '' : '<button type="button" class="fcz-mini" data-agabrir="' + x.id + '">Abrir e pôr na caixa</button><button type="button" class="fcz-mini" data-agok="' + x.id + '">Feito</button>') +
      '<button type="button" class="fcz-mini" data-agdel="' + x.id + '">Apagar</button></div></div>';
  }
  function cliqueAgenda(e) {
    var b = e.target.closest('button'); if (!b) return;
    var d = b.dataset, x;
    if (d.agabrir || d.agok || d.agdel) x = dados.agendados.filter(function (y) { return y.id === (d.agabrir || d.agok || d.agdel); })[0];
    if (d.agabrir && x) { x.feito = true; salvar(); abrirConversa(x.nome, montarTexto(x.texto, x.nome)); }
    else if (d.agok && x) { x.feito = true; salvar(); }
    else if (d.agdel && x) { if (!confirmar('Apagar este agendamento?', b)) return; dados.agendados = dados.agendados.filter(function (y) { return y !== x; }); salvar(); }
    else if (d.lemabrir) { var r = dados.respostas.filter(function (y) { return y.atalho === 'retorno'; })[0]; abrirConversa(d.lemabrir, montarTexto(r ? r.texto : 'Oi {nome}, tudo bem?', d.lemabrir)); return; }
    else if (d.lemok) { var f = ficha(d.lemok); f.lembrete = ''; f.atualizado = Date.now(); salvar(); }
    else if (d.robo) { telaRobo(); return; }
    else if (d.stabrir) { telaStatus(d.stabrir); return; }
    else if (d.stok) { stFeito(d.stok); }
    else return;
    sinal(); redesenhar();
  }
  function redesenhar() { if (dados.config.dirAberto) mostrarDir(); var m = el('#fcz-modal'); if (m && m._re) m._re(); }
  function sinal() {
    var n = vencidosAgenda().length + lembretesHoje().length + statusVencidos().length;
    var b = el('#fcz-bolinha'); if (b) { b.hidden = !n; b.textContent = n > 9 ? '9+' : n; }
    var svn = statusVencidos().filter(function (x) { return x.avisado !== hoje(); });
    if (svn.length) { svn.forEach(function (x) { x.avisado = hoje(); }); salvar(); aviso('Hora de postar o status: ' + (svn[0].nome || svn[0].texto || '').slice(0, 40) + '. Veja o sino.'); }
    var novos = vencidosAgenda().filter(function (x) { return !x.avisado; });
    if (novos.length) { novos.forEach(function (x) { x.avisado = true; }); salvar(); aviso('Hora de mandar mensagem para ' + novos[0].nome + '. Veja o sino.'); }
  }

  /* ================= JANELAS GRANDES ================= */
  function abrirModal(titulo, icone, desenhar, larga) {
    fecharModal();
    var m = document.createElement('div'); m.id = 'fcz-modal';
    m.innerHTML = '<div class="fcz-mcaixa' + (larga ? ' larga' : '') + '"><div class="fcz-mtopo"><span class="fcz-mic">' + ico(icone, 18) + '</span><b>' + esc(titulo) + '</b><span class="fcz-mmarca">WFC</span><button type="button" class="fcz-mx" aria-label="Fechar">' + ico('x', 18) + '</button></div><div class="fcz-mcorpo" id="fcz-mcorpo"></div></div>';
    document.body.appendChild(m);
    m.onclick = function (e) { if (e.target === m || e.target.closest('.fcz-mx')) fecharModal(); };
    m._re = function () { var c = el('#fcz-mcorpo'); c.onclick = null; c.onchange = null; c.ondragstart = c.ondragover = c.ondrop = null; desenhar(c); };
    m._re();
  }
  function fecharModal() { var m = el('#fcz-modal'); if (m) m.remove(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { fecharModal(); var p = el('#fcz-pop'); if (p) p.remove(); } });

  function contagem() { var o = {}; Object.keys(dados.contatos).forEach(function (n) { dados.contatos[n].etiquetas.forEach(function (e) { o[e] = (o[e] || 0) + 1; }); }); return o; }
  function itemContato(n, arrastar) {
    var f = dados.contatos[n], st = STATUS.filter(function (s) { return s.k === f.status; })[0];
    return '<button type="button" class="fcz-item"' + (arrastar ? ' draggable="true"' : '') + ' data-abrir="' + esc(n) + '"><b>' + (st ? '<i class="fcz-pt" style="background:' + st.cor + '"></i>' : '') + (f.fixo ? ico('pino', 13) + ' ' : '') + esc(n) + '</b>' +
      (f.imovel ? '<small>Imóvel ' + esc(f.imovel) + '</small>' : '') + (f.nota ? '<small>' + esc(f.nota.slice(0, 70)) + '</small>' : '') +
      (f.lembrete ? '<small class="' + (f.lembrete <= hoje() ? 'fcz-atrasado' : '') + '">Lembrete: ' + dataBR(f.lembrete) + '</small>' : '') +
      (f.etiquetas.length ? '<span class="fcz-mchips">' + f.etiquetas.map(function (e) { return '<em style="--cor:' + esc(corEt(e)) + '">' + esc(e) + '</em>'; }).join('') + '</span>' : '') + '</button>';
  }

  /* CRM: todos os contatos */
  var qCRM = '';
  function telaCRM() {
    abrirModal('CRM — meus contatos', 'crm', function (c) {
      var nomes = Object.keys(dados.contatos);
      var fix = nomes.filter(function (n) { return dados.contatos[n].fixo; });
      function filtra() {
        var l = nomes.filter(function (n) { var f = dados.contatos[n]; return !qCRM || (n + ' ' + (f.nota || '') + ' ' + (f.imovel || '') + ' ' + (f.tel || '') + ' ' + f.etiquetas.join(' ')).toLowerCase().indexOf(qCRM) > -1; });
        l.sort(function (a, b) { return (dados.contatos[b].atualizado || 0) - (dados.contatos[a].atualizado || 0); });
        return l.slice(0, 200);
      }
      c.innerHTML = '<div class="fcz-linha"><div class="fcz-busca">' + ico('lupa', 16) + '<input id="fcz-cbusca" placeholder="Procurar em ' + nomes.length + ' contatos" value="' + esc(qCRM) + '"></div></div>' +
        '<div class="fcz-linha"><button type="button" class="fcz-btn" id="fcz-puxar">Puxar todas as conversas</button><button type="button" class="fcz-btn" id="fcz-cel">Mandar para o celular</button><label class="fcz-btn fcz-linha2">Trazer do Google Contatos (.csv)<input type="file" id="fcz-csv" accept=".csv,text/csv" hidden></label></div>' +
        '<p class="fcz-dica">Funciona no WhatsApp normal e no Business. "Puxar" rola a lista de conversas e guarda todos os nomes. No Google Contatos: Exportar &gt; CSV do Google.</p>' +
        (fix.length ? '<p class="fcz-rot">' + ico('pino', 14) + ' Fixados</p><div class="fcz-grade">' + fix.map(function (n) { return itemContato(n); }).join('') + '</div>' : '') +
        '<p class="fcz-rot">Contatos</p><div class="fcz-grade" id="fcz-clista">' + (filtra().map(function (n) { return itemContato(n); }).join('') || '<p class="fcz-vazio">Nenhum ainda. Clique em Puxar todas as conversas.</p>') + '</div>';
      el('#fcz-cbusca').oninput = function () { qCRM = this.value.trim().toLowerCase(); el('#fcz-clista').innerHTML = filtra().map(function (n) { return itemContato(n); }).join(''); };
      el('#fcz-puxar').onclick = function () { puxarConversas(this); };
      el('#fcz-cel').onclick = mandarParaCelular;
      el('#fcz-csv').onchange = function () {
        var f = this.files[0]; if (!f) return;
        f.text().then(function (t) { var n = importarCSV(t); salvar(); redesenhar(); aviso(n + ' contatos trazidos do arquivo.'); }).catch(function () { aviso('Não consegui ler esse arquivo.'); });
      };
      c.onclick = function (e) { var b = e.target.closest('[data-abrir]'); if (b) abrirConversa(b.dataset.abrir); };
    }, true);
  }

  /* Funil: quadro com colunas, arrastar */
  function telaFunil() {
    abrirModal('Funil CRM', 'funil', function (c) {
      var nomes = Object.keys(dados.contatos), etapas = dados.etiquetas.filter(function (x) { return x.funil; });
      c.innerHTML = '<p class="fcz-dica">Arraste o cartão para outra coluna. Clique para abrir a conversa. As colunas são as etiquetas marcadas como etapa do funil (Configurações &gt; Geral &gt; Etiquetas).</p>' +
        '<div class="fcz-quadro">' + etapas.map(function (et) {
          var l = nomes.filter(function (n) { return dados.contatos[n].etiquetas.indexOf(et.nome) > -1; }).sort(function (a, b) { return (dados.contatos[b].atualizado || 0) - (dados.contatos[a].atualizado || 0); });
          return '<div class="fcz-qcol" data-etapa="' + esc(et.nome) + '"><p class="fcz-coltit" style="--cor:' + esc(et.cor) + '">' + esc(et.nome) + ' <span>' + l.length + '</span></p>' +
            (l.length ? l.map(function (n) { return itemContato(n, true); }).join('') : '<p class="fcz-vazio">Arraste para cá.</p>') + '</div>';
        }).join('') + '</div>';
      var arr = '';
      c.ondragstart = function (e) { var b = e.target.closest('[data-abrir]'); if (b) { arr = b.dataset.abrir; e.dataTransfer.setData('text/plain', arr); } };
      c.ondragover = function (e) { var col = e.target.closest('[data-etapa]'); if (col && arr) { e.preventDefault(); c.querySelectorAll('.fcz-alvo').forEach(function (x) { x.classList.remove('fcz-alvo'); }); col.classList.add('fcz-alvo'); } };
      c.ondrop = function (e) {
        var col = e.target.closest('[data-etapa]'); if (!col || !arr) return; e.preventDefault();
        var f = ficha(arr), alvo = col.dataset.etapa, nomesEt = etapas.map(function (x) { return x.nome; });
        var tinha = f.etiquetas.indexOf(alvo) > -1; f.etiquetas = f.etiquetas.filter(function (x) { return nomesEt.indexOf(x) < 0; }); f.etiquetas.push(alvo); if (!tinha) cadPorEtiqueta(arr, alvo);
        f.atualizado = Date.now(); salvar(); webhook('crm', arr, { etapa: alvo }); aviso(arr + ' agora está em ' + alvo + '.'); arr = ''; redesenhar(); atualizarBarra();
      };
      c.onclick = function (e) { var b = e.target.closest('[data-abrir]'); if (b) abrirConversa(b.dataset.abrir); };
    }, true);
  }

  /* Central de agendamentos */
  function telaAgenda(nomePronto) {
    abrirModal('Central de agendamentos', 'agenda', function (c) {
      var vence = vencidosAgenda(), prox = dados.agendados.filter(function (x) { return !x.feito && vence.indexOf(x) < 0; }).sort(function (a, b) { return a.quando < b.quando ? -1 : 1; });
      var feitos = dados.agendados.filter(function (x) { return x.feito; }).slice(-10).reverse(), d = new Date(Date.now() + 36e5);
      c.innerHTML = calendarioAg() + '<div class="fcz-2col"><div><p class="fcz-rot">Nova mensagem agendada</p>' +
        '<input class="fcz-campo" id="fcz-agn" list="fcz-agnl" placeholder="Contato (nome como no WhatsApp) ou número" value="' + esc(typeof nomePronto === 'string' ? nomePronto : conversaAtual()) + '">' +
        '<datalist id="fcz-agnl">' + Object.keys(dados.contatos).slice(0, 500).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
        '<select class="fcz-campo" id="fcz-agr"><option value="">Usar uma resposta rápida...</option>' + dados.respostas.map(function (r, i) { return '<option value="' + i + '">/' + esc(r.atalho) + '</option>'; }).join('') + '</select>' +
        '<textarea class="fcz-campo" id="fcz-agt" rows="5" placeholder="Mensagem. Pode usar {nome}, {imovel} e {link}."></textarea>' +
        '<div class="fcz-linha"><input class="fcz-campo" type="date" id="fcz-agd" value="' + diaISO(d) + '"><input class="fcz-campo" type="time" id="fcz-agh" value="' + dd(d.getHours()) + ':00"></div>' +
        '<button type="button" class="fcz-btn" id="fcz-agadd">Agendar</button>' +
        '<p class="fcz-dica">Na hora marcada o sino ganha uma bolinha vermelha e a mensagem aparece na Caixa de entrada. Você clica e o texto entra na conversa. Nada é enviado sozinho.</p></div>' +
        '<div>' + (vence.length ? '<p class="fcz-rot">Hora de mandar</p>' + vence.map(cartaoAg).join('') : '') +
        '<p class="fcz-rot">Próximas (' + prox.length + ')</p>' + (prox.length ? prox.map(cartaoAg).join('') : '<p class="fcz-vazio">Nenhuma.</p>') +
        (feitos.length ? '<details class="fcz-nova"><summary>Já feitas</summary>' + feitos.map(cartaoAg).join('') + '</details>' : '') + '</div></div>';
      el('#fcz-agr').onchange = function () { if (this.value !== '') el('#fcz-agt').value = dados.respostas[+this.value].texto; };
      if (agendaTexto) { el('#fcz-agt').value = agendaTexto; agendaTexto = ''; }
      el('#fcz-agadd').onclick = function () {
        var n = el('#fcz-agn').value.trim(), t = el('#fcz-agt').value.trim(), dia = el('#fcz-agd').value, hh = el('#fcz-agh').value || '09:00';
        if (!n || !t || !dia) { aviso('Preencha contato, mensagem e dia.'); return; }
        var f = ficha(n), num = soNumero(n); if (ehNumero(n) && num.length >= 12) f.tel = num;
        dados.agendados.push({ id: 'ag' + Date.now(), nome: n, texto: t, quando: dia + 'T' + hh, feito: false });
        nomePronto = n; salvar(); sinal(); webhook('agendamento', n, { quando: dia + 'T' + hh }); redesenhar(); aviso('Agendado para ' + dataBR(dia + 'T' + hh) + '.');
      };
      c.onclick = function (e) {
        var v = e.target.closest('[data-calv]'), m = e.target.closest('[data-calm]'), dia = e.target.closest('[data-cald]');
        if (v) { vistaCal = v.dataset.calv; redesenhar(); return; }
        if (m) { mesCal += +m.dataset.calm; if (!+m.dataset.calm) mesCal = 0; redesenhar(); return; }
        if (dia) { var i = el('#fcz-agd'); if (i) { i.value = dia.dataset.cald; el('#fcz-agt').focus(); aviso('Dia ' + dataBR(dia.dataset.cald) + ' escolhido. Escreva a mensagem.'); } return; }
        cliqueAgenda(e);
      };
    }, true);
  }

  /* Fluxo: roteiro de mensagens, um passo de cada vez (quem envia é o Sérgio) */

  /* Follow up */
  function telaFollow() {
    abrirModal('Follow up', 'follow', function (c) {
      var nomes = Object.keys(dados.contatos), lim = Date.now() - (dados.config.followDias || 3) * 864e5;
      var etapas = dados.etiquetas.filter(function (x) { return x.funil && x.nome !== 'Fechado'; }).map(function (x) { return x.nome; });
      var lem = lembretesHoje(), parados = nomes.filter(function (n) {
        var f = dados.contatos[n]; return f.status !== 'resolvido' && !f.lembrete && (f.atualizado || 0) < lim && f.etiquetas.some(function (x) { return etapas.indexOf(x) > -1; });
      });
      var prox = nomes.filter(function (n) { var l = dados.contatos[n].lembrete; return l && l > hoje(); }).sort(function (a, b) { return dados.contatos[a].lembrete < dados.contatos[b].lembrete ? -1 : 1; });
      c.innerHTML = '<div class="fcz-linha"><span class="fcz-dica" style="margin:9px 0">Avisar quem está parado há</span><input class="fcz-campo" type="number" min="1" max="60" id="fcz-fdias" value="' + (dados.config.followDias || 3) + '" style="width:80px"><span class="fcz-dica" style="margin:9px 0">dias</span></div>' +
        '<p class="fcz-rot">Chamar hoje (' + lem.length + ')</p><div class="fcz-grade">' + (lem.map(function (n) { return itemContato(n); }).join('') || '<p class="fcz-vazio">Ninguém.</p>') + '</div>' +
        '<p class="fcz-rot">Parados no funil (' + parados.length + ')</p><div class="fcz-grade">' + (parados.map(function (n) { return itemContato(n); }).join('') || '<p class="fcz-vazio">Ninguém.</p>') + '</div>' +
        '<p class="fcz-rot">Próximos lembretes (' + prox.length + ')</p><div class="fcz-grade">' + (prox.map(function (n) { return itemContato(n); }).join('') || '<p class="fcz-vazio">Nenhum.</p>') + '</div>' +
        '<p class="fcz-dica">Clique no nome: a conversa abre com a resposta /retorno na caixa. O WFC só lembra; quem envia é você.</p>';
      el('#fcz-fdias').onchange = function () { dados.config.followDias = Math.max(1, Math.min(60, +this.value || 3)); salvar(); redesenhar(); };
      c.onclick = function (e) {
        var b = e.target.closest('[data-abrir]'); if (!b) return;
        var r = dados.respostas.filter(function (y) { return y.atalho === 'retorno'; })[0];
        webhook('follow', b.dataset.abrir);
        abrirConversa(b.dataset.abrir, montarTexto(r ? r.texto : 'Oi {nome}, tudo bem?', b.dataset.abrir));
      };
    }, true);
  }

  /* ---------- Painel de resultados (como o do WaSeller, com dados do WFC) ---------- */
  function soValor(t) { t = String(t || '').replace(/[^\d,\.]/g, ''); if (!t) return 0; if (t.indexOf(',') > -1) t = t.replace(/\./g, '').replace(',', '.'); else if (/\.\d{3}$/.test(t)) t = t.replace(/\./g, ''); return Math.round(parseFloat(t) * 100) / 100 || 0; }
  function reais(v) { return 'R$ ' + (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function telaPainelRes() {
    abrirModal('Painel de resultados', 'grafico', function (c) {
      var nomes = Object.keys(dados.contatos), etapas = dados.etiquetas.filter(function (x) { return x.funil; });
      var noFunil = nomes.filter(function (n) { return etapas.some(function (et) { return dados.contatos[n].etiquetas.indexOf(et.nome) > -1; }); });
      var fechados = nomes.filter(function (n) { return dados.contatos[n].etiquetas.indexOf('Fechado') > -1; });
      var receita = fechados.reduce(function (s, n) { return s + (dados.contatos[n].valor || 0); }, 0);
      var emAberto = noFunil.filter(function (n) { return fechados.indexOf(n) < 0; }).reduce(function (s, n) { return s + (dados.contatos[n].valor || 0); }, 0);
      var taxa = noFunil.length ? (fechados.length / noFunil.length * 100) : 0, cont = contagem();
      var maior = Math.max.apply(null, etapas.map(function (et) { return cont[et.nome] || 0; }).concat([1]));
      c.innerHTML = '<div class="fcz-linha"><button type="button" class="fcz-btn" id="fcz-pexcel">' + ico('baixar', 16) + ' Exportar para Excel</button></div>' +
        '<div class="fcz-kpis">' +
        kpi('Contatos', nomes.length, 'user') + kpi('Taxa de conversão', taxa.toFixed(1).replace('.', ',') + '%', 'grafico') +
        kpi('Negócios fechados', fechados.length + ' · ' + reais(receita), 'casa') + kpi('Em negociação', reais(emAberto), 'funil') + '</div>' +
        '<div class="fcz-2col"><div><p class="fcz-rot">Funil de vendas</p><div class="fcz-funilg">' + (etapas.map(function (et) {
          var n = cont[et.nome] || 0, v = nomes.filter(function (x) { return dados.contatos[x].etiquetas.indexOf(et.nome) > -1; }).reduce(function (s, x) { return s + (dados.contatos[x].valor || 0); }, 0);
          return '<div class="fcz-fbar"><span>' + esc(et.nome) + '</span><i style="--cor:' + esc(et.cor) + ';width:' + Math.max(6, Math.round(n / maior * 100)) + '%"></i><b>' + n + (v ? ' · ' + reais(v) : '') + '</b></div>';
        }).join('') || '<p class="fcz-vazio">Marque etiquetas como etapa do funil em Configurações &gt; Geral.</p>') + '</div></div>' +
        '<div><p class="fcz-rot">Etiquetas (' + dados.etiquetas.length + ')</p><div class="fcz-grade">' + dados.etiquetas.map(function (et) {
          return '<div class="fcz-item"><b><i class="fcz-pt" style="background:' + esc(et.cor) + '"></i>' + esc(et.nome) + '</b><small>' + (cont[et.nome] || 0) + ' contato(s)</small></div>';
        }).join('') + '</div></div></div>' +
        '<p class="fcz-dica">A receita soma o "Valor do negócio" dos contatos com a etiqueta Fechado. Ponha o valor no Perfil do contato (painel da direita).</p>';
      el('#fcz-pexcel').onclick = exportarExcel;
    }, true);
  }
  function kpi(t, v, i) { return '<div class="fcz-kpi"><span>' + esc(t) + '</span>' + ico(i, 18) + '<b>' + esc(String(v)) + '</b></div>'; }
  function exportarExcel() {
    var q = function (x) { x = String(x == null ? '' : x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    var l = [['Nome', 'Telefone', 'Etiquetas', 'Status', 'Imóvel', 'Valor do negócio', 'Lembrete', 'Nota', 'Atualizado'].join(';')];
    Object.keys(dados.contatos).forEach(function (n) {
      var f = dados.contatos[n];
      l.push([n, f.tel || '', f.etiquetas.join(', '), f.status || '', f.imovel || '', f.valor ? String(f.valor).replace('.', ',') : '', f.lembrete ? dataBR(f.lembrete) : '', f.nota || '', f.atualizado ? new Date(f.atualizado).toLocaleDateString('pt-BR') : ''].map(q).join(';'));
    });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + l.join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'WFC-resultados_' + hoje() + '.csv';
    document.body.appendChild(a); a.click(); a.remove(); aviso('Planilha baixada. Abra no Excel.');
  }

  /* ---------- Calendário da Central de agendamentos ---------- */
  var vistaCal = 'mes', mesCal = 0;
  function eventosDia(dia) {
    var l = dados.agendados.filter(function (x) { return x.quando.slice(0, 10) === dia; }).map(function (x) { return { t: x.quando.slice(11, 16) + ' ' + x.nome, f: x.feito }; });
    Object.keys(dados.contatos).forEach(function (n) { if (dados.contatos[n].lembrete === dia) l.push({ t: 'Chamar ' + n, f: false, lem: true }); });
    fila().forEach(function (s) { if (!s.quando) return; var d0 = s.quando.slice(0, 10); if ((s.repetir && dia >= d0 && dia >= hoje()) || (!s.repetir && d0 === dia)) l.push({ t: s.quando.slice(11, 16) + ' Status ' + (s.nome || ''), f: !s.repetir && !!s.feito }); });
    return l;
  }
  function calendarioAg() {
    var hj = new Date(), base = new Date(hj.getFullYear(), hj.getMonth() + mesCal, 1), dias = [], i;
    var MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
    var topo = '<div class="fcz-caltopo"><span><button type="button" class="fcz-mini" data-calm="-1" aria-label="Anterior">‹</button><button type="button" class="fcz-mini" data-calm="1" aria-label="Próximo">›</button><button type="button" class="fcz-mini" data-calm="0">Hoje</button></span>' +
      '<b>' + (vistaCal === 'mes' ? MESES[base.getMonth()] + ' DE ' + base.getFullYear() : vistaCal === 'semana' ? 'ESTA SEMANA' : 'PRÓXIMOS') + '</b>' +
      '<span class="fcz-calv">' + [['mes', 'Mês'], ['semana', 'Semana'], ['lista', 'Lista']].map(function (v) { return '<button type="button" class="fcz-mini' + (vistaCal === v[0] ? ' on' : '') + '" data-calv="' + v[0] + '">' + v[1] + '</button>'; }).join('') + '</span></div>';
    if (vistaCal === 'lista') {
      var itens = [];
      for (i = 0; i < 31; i++) { var d0 = new Date(hj.getFullYear(), hj.getMonth(), hj.getDate() + i), k0 = diaISO(d0); eventosDia(k0).forEach(function (ev) { if (!ev.f) itens.push('<button type="button" class="fcz-item" data-cald="' + k0 + '"><b>' + dataBR(k0) + '</b><small>' + esc(ev.t) + '</small></button>'); }); }
      return topo + '<div class="fcz-grade fcz-callista">' + (itens.join('') || '<p class="fcz-vazio">Nada nos próximos 31 dias.</p>') + '</div>';
    }
    if (vistaCal === 'semana') { var ini = new Date(hj.getFullYear(), hj.getMonth(), hj.getDate() - hj.getDay()); for (i = 0; i < 7; i++) dias.push(new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + i)); }
    else { var ini2 = new Date(base.getFullYear(), base.getMonth(), 1 - base.getDay()); for (i = 0; i < 42; i++) dias.push(new Date(ini2.getFullYear(), ini2.getMonth(), ini2.getDate() + i)); while (dias.length > 35 && dias[dias.length - 7].getMonth() !== base.getMonth()) dias.splice(-7); }
    return topo + '<div class="fcz-cal">' + ['Dom.', 'Seg.', 'Ter.', 'Qua.', 'Qui.', 'Sex.', 'Sáb.'].map(function (x) { return '<span class="fcz-calh">' + x + '</span>'; }).join('') +
      dias.map(function (d) {
        var k = diaISO(d), ev = eventosDia(k), fora = vistaCal === 'mes' && d.getMonth() !== base.getMonth();
        return '<button type="button" class="fcz-cald' + (fora ? ' fora' : '') + (k === hoje() ? ' hoje' : '') + (vistaCal === 'semana' ? ' alto' : '') + '" data-cald="' + k + '"><b>' + d.getDate() + '</b>' +
          ev.slice(0, vistaCal === 'semana' ? 8 : 2).map(function (x) { return '<small class="' + (x.f ? 'feito' : x.lem ? 'lem' : '') + '">' + esc(x.t) + '</small>'; }).join('') + (ev.length > (vistaCal === 'semana' ? 8 : 2) ? '<small>+' + (ev.length - 2) + '</small>' : '') + '</button>';
      }).join('') + '</div><p class="fcz-dica">Clique num dia para agendar nele.</p>';
  }

  /* ---------- Status: fila de vários status (foto, vídeo ou texto), programação e aviso de tamanho. Quem posta é você ---------- */
  /* Limites: status de vídeo até 90 s (FAQ do WhatsApp). Vídeo comum: 100 MB em internet rápida, 64 MB em lenta. 16 MB é o limite que muitos relatam para status. */
  var LIM_STATUS = { seg: 90, mbAviso: 16, mbMax: 64 };
  var stRasc = null;   /* status que está sendo montado na tela */
  var stBlob = null;   /* vídeo escolhido agora, ainda não guardado */
  var stArmado = null; /* vídeo esperando o campo de arquivo do WhatsApp */

  function novoId() { return 'st' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); }
  function fila() { if (!Array.isArray(dados.statusFila)) dados.statusFila = []; return dados.statusFila; }
  function stVazio() { return { id: novoId(), nome: '', texto: '', tipo: 'texto', foto: '', arquivo: null, quando: '', repetir: false, feito: '' }; }
  function mbTxt(bytes) { return (bytes / 1048576).toFixed(1).replace('.', ',') + ' MB'; }

  /* vídeos ficam no IndexedDB (não cabem no armazenamento normal da extensão) */
  function bdMidia(fn) {
    try {
      var r = indexedDB.open('wfc-status', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('midia'); };
      r.onsuccess = function () { fn(null, r.result); };
      r.onerror = function () { fn(r.error); };
    } catch (e) { fn(e); }
  }
  function midiaSalvar(id, blob) { bdMidia(function (e, db) { if (!e) db.transaction('midia', 'readwrite').objectStore('midia').put(blob, id); }); }
  function midiaLer(id, cb) { bdMidia(function (e, db) { if (e) return cb(null); var q = db.transaction('midia').objectStore('midia').get(id); q.onsuccess = function () { cb(q.result || null); }; q.onerror = function () { cb(null); }; }); }
  function midiaApagar(id) { bdMidia(function (e, db) { if (!e) db.transaction('midia', 'readwrite').objectStore('midia')['delete'](id); }); }

  /* aviso de tamanho e duração do vídeo: devolve { nivel: ok|amarelo|vermelho, msg } */
  function avisoArquivo(a) {
    if (!a || a.tipo !== 'video') return null;
    var mb = (a.bytes || 0) / 1048576, p = [], nivel = 'ok';
    if (a.seg && a.seg > LIM_STATUS.seg) { nivel = 'vermelho'; p.push('Tem ' + Math.round(a.seg) + ' s e o Status aceita até ' + LIM_STATUS.seg + ' s. Corte o vídeo antes, senão o WhatsApp vai pedir para cortar.'); }
    if (mb > LIM_STATUS.mbMax) { nivel = 'vermelho'; p.push('Tem ' + mbTxt(a.bytes) + ', mais que o WhatsApp aceita (' + LIM_STATUS.mbMax + ' MB, ou 100 MB em internet rápida). Comprima o vídeo antes.'); }
    else if (mb > LIM_STATUS.mbAviso) { if (nivel === 'ok') nivel = 'amarelo'; p.push('Tem ' + mbTxt(a.bytes) + '. Pode subir, mas muita gente tem o vídeo recusado ou lento acima de ' + LIM_STATUS.mbAviso + ' MB no Status. Se falhar, comprima.'); }
    if (!a.seg) { if (nivel === 'ok') nivel = 'amarelo'; p.push('Não consegui ler a duração. Confira que o vídeo tem até ' + LIM_STATUS.seg + ' s.'); }
    if (!p.length) p.push('Vídeo de ' + mbTxt(a.bytes) + ' e ' + Math.round(a.seg) + ' s: dentro do limite.');
    return { nivel: nivel, msg: p.join(' ') };
  }
  function lerVideoInfo(file, cb) {
    var v = document.createElement('video'), u = URL.createObjectURL(file), fim = false;
    function sai(s) { if (fim) return; fim = true; URL.revokeObjectURL(u); cb(s); }
    v.preload = 'metadata';
    v.onloadedmetadata = function () { sai(isFinite(v.duration) ? v.duration : 0); };
    v.onerror = function () { sai(0); };
    setTimeout(function () { sai(0); }, 8000);
    v.src = u;
  }
  function reduzirFoto(file, cb) {
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        cb(cv.toDataURL('image/jpeg', 0.8));
      };
      im.onerror = function () { cb(r.result); };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  }

  /* quando é a hora */
  function stDevido(s) {
    if (!s.quando) return false;
    var ag = agoraISO(), dia = s.quando.slice(0, 10), hora = s.quando.slice(11, 16) || '09:00';
    if (s.repetir) return s.feito !== hoje() && hoje() >= dia && ag.slice(11, 16) >= hora;
    return !s.feito && ag >= s.quando;
  }
  function statusVencidos() { return fila().filter(stDevido); }
  function statusVencido() { return statusVencidos().length > 0; }
  function stRotulo(s) {
    if (stDevido(s)) return 'Hora de postar!';
    if (!s.quando) return 'Sem horário';
    if (s.repetir) return 'Todo dia às ' + s.quando.slice(11, 16);
    return s.feito ? 'Feito' : 'Programado para ' + dataBR(s.quando);
  }
  function cartaoStatus(s) {
    return '<div class="fcz-ag"><b>' + ico('statusic', 14) + ' Hora de postar o status</b><span>' + esc((s.nome || s.texto || '').slice(0, 80)) + '</span><div class="fcz-linha"><button type="button" class="fcz-mini" data-stabrir="' + esc(s.id) + '">Abrir Status</button><button type="button" class="fcz-mini" data-stok="' + esc(s.id) + '">Feito hoje</button></div></div>';
  }
  function stFeito(id) { fila().forEach(function (s) { if (s.id === id) s.feito = hoje(); }); salvar(); }

  function telaStatus(abrirId) {
    if (abrirId) { var it = fila().filter(function (x) { return x.id === abrirId; })[0]; if (it) { stRasc = JSON.parse(JSON.stringify(it)); stRasc.edicao = true; stBlob = null; } }
    if (!stRasc) { stRasc = stVazio(); stBlob = null; }
    abrirModal('Status do WhatsApp', 'statusic', desenharStatus, true);
  }
  function lerFormStatus() {
    var r = stRasc; if (!r || !el('#fcz-stn')) return;
    r.nome = el('#fcz-stn').value.trim(); r.texto = el('#fcz-stt').value;
    r.quando = el('#fcz-stp').checked ? (el('#fcz-std').value || hoje()) + 'T' + (el('#fcz-sth').value || '09:00') : '';
    r.repetir = !!r.quando && el('#fcz-str').checked;
  }
  function desenharStatus(c) {
    var r = stRasc, f = fila(), av = avisoArquivo(r.arquivo), dia = r.quando ? r.quando.slice(0, 10) : hoje(), hora = r.quando ? r.quando.slice(11, 16) : '09:00';
    var lista = f.length ? f.map(function (s) {
      var tp = s.tipo === 'video' ? 'Vídeo' : s.tipo === 'foto' ? 'Foto' : 'Texto', a2 = avisoArquivo(s.arquivo);
      return '<div class="fcz-stit' + (stDevido(s) ? ' hora' : '') + '"><div class="fcz-stinfo"><b>' + esc(s.nome || String(s.texto || '').slice(0, 40) || 'Sem nome') + '</b><small>' + tp + ' · ' + esc(stRotulo(s)) + (a2 && a2.nivel !== 'ok' ? ' · atenção no arquivo' : '') + '</small></div>' +
        '<button type="button" class="fcz-mini" data-ac="postar" data-id="' + esc(s.id) + '">Postar</button>' +
        (s.tipo === 'video' ? '<button type="button" class="fcz-mini" data-ac="baixar" data-id="' + esc(s.id) + '">Salvar vídeo</button>' : '') +
        '<button type="button" class="fcz-mini" data-ac="editar" data-id="' + esc(s.id) + '">Editar</button>' +
        '<button type="button" class="fcz-mini" data-ac="excluir" data-id="' + esc(s.id) + '">Excluir</button></div>';
    }).join('') : '<p class="fcz-dica">Nenhum status na fila. Monte o primeiro abaixo.</p>';
    var prev = stBlob && r.tipo === 'video' ? '<video class="fcz-stvid" id="fcz-stv" controls></video>' : r.foto ? '<img class="fcz-stimg" src="' + r.foto + '" alt="Foto escolhida">' : '';
    var info = r.arquivo ? '<p class="fcz-dica">Vídeo: ' + esc(r.arquivo.nome) + ' · ' + mbTxt(r.arquivo.bytes) + (r.arquivo.seg ? ' · ' + Math.round(r.arquivo.seg) + ' s' : '') + '</p>' : '';
    c.innerHTML = '<p class="fcz-rot">Fila de status (' + f.length + ')</p>' + lista +
      '<p class="fcz-rot">' + (r.edicao ? 'Editando este status' : 'Novo status') + '</p>' +
      '<input class="fcz-campo" id="fcz-stn" placeholder="Nome (ex.: Apartamento Itaim)" value="' + esc(r.nome || '') + '">' +
      '<textarea class="fcz-campo" id="fcz-stt" rows="3" placeholder="Texto ou legenda. Ex.: Novo imóvel no site! {link}">' + esc(r.texto || '') + '</textarea>' +
      '<div class="fcz-linha"><label class="fcz-btn fcz-linha2">Escolher foto ou vídeo<input type="file" id="fcz-stf" accept="image/*,video/*" hidden></label><select class="fcz-campo" id="fcz-sti"><option value="">ou um imóvel do site (código)...</option></select></div>' +
      '<div id="fcz-stprev">' + prev + '</div>' + info + (av ? '<div class="fcz-stav ' + av.nivel + '">' + esc(av.msg) + '</div>' : '') +
      '<label class="fcz-op"><input type="checkbox" id="fcz-stp"' + (r.quando ? ' checked' : '') + '> Programar (a sineta avisa na hora)</label>' +
      '<div class="fcz-linha"><input class="fcz-campo" type="date" id="fcz-std" value="' + esc(dia) + '"><input class="fcz-campo" type="time" id="fcz-sth" value="' + esc(hora) + '"></div>' +
      '<label class="fcz-op"><input type="checkbox" id="fcz-str"' + (r.repetir ? ' checked' : '') + '> Lembrar de repostar todo dia nesse horário</label>' +
      '<div class="fcz-linha"><button type="button" class="fcz-btn" data-ac="add">' + (r.edicao ? 'Salvar alterações' : 'Adicionar à fila') + '</button><button type="button" class="fcz-btn fcz-linha2" data-ac="agora">Postar agora</button><button type="button" class="fcz-mini" data-ac="novo">Limpar</button></div>' +
      '<p class="fcz-dica">O WFC não posta sozinho (evita bloqueio do número): na hora marcada a sineta avisa e você aperta Enviar. Foto: copia e você cola com Ctrl+V. Vídeo: tenta colocar no Status sozinho; se não entrar, use "Salvar vídeo" e escolha o arquivo no WhatsApp.</p>';
    carregarImoveisSel(el('#fcz-sti'));
    if (stBlob && r.tipo === 'video') { var v = el('#fcz-stv'); if (v) v.src = URL.createObjectURL(stBlob); }
    c.onchange = function (e) {
      var t = e.target;
      if (t.id === 'fcz-stf') { var fl = t.files[0]; if (fl) stArquivo(fl); }
      else if (t.id === 'fcz-sti') { var o = t.selectedOptions[0]; if (!o || !o.value) return; lerFormStatus(); stRasc.foto = o.dataset.foto || ''; stRasc.arquivo = null; stBlob = null; if (!stRasc.texto) stRasc.texto = o.textContent + '\n' + o.dataset.link; redesenhar(); }
    };
    c.onclick = function (e) {
      var b = e.target.closest('button[data-ac]'); if (!b) return;
      var ac = b.dataset.ac, id = b.dataset.id, s = fila().filter(function (x) { return x.id === id; })[0];
      if (ac === 'postar' && s) stPostar(s);
      else if (ac === 'baixar' && s) stBaixar(s);
      else if (ac === 'editar' && s) { stRasc = JSON.parse(JSON.stringify(s)); stRasc.edicao = true; stBlob = null; redesenhar(); }
      else if (ac === 'excluir' && s) { dados.statusFila = fila().filter(function (x) { return x.id !== id; }); midiaApagar(id); if (stRasc && stRasc.id === id) { stRasc = stVazio(); stBlob = null; } salvar(); sinal(); redesenhar(); }
      else if (ac === 'novo') { stRasc = stVazio(); stBlob = null; redesenhar(); }
      else if (ac === 'add') { var x = stSalvar(); if (x) { aviso(x.item.quando ? 'Na fila. Programado para ' + dataBR(x.item.quando) + '.' : 'Adicionado à fila.'); stRasc = stVazio(); stBlob = null; redesenhar(); } }
      else if (ac === 'agora') { var y = stSalvar(); if (y) stPostar(y.item, y.blob); }
    };
  }
  function stArquivo(file) {
    lerFormStatus();
    if (/^video\//.test(file.type) || /\.(mp4|mov|mkv|avi|3gp|flv)$/i.test(file.name)) {
      stBlob = file; stRasc.tipo = 'video'; stRasc.foto = '';
      stRasc.arquivo = { tipo: 'video', nome: file.name, bytes: file.size, mime: file.type || 'video/mp4', seg: 0 };
      redesenhar();
      lerVideoInfo(file, function (seg) { if (stRasc && stRasc.arquivo) { stRasc.arquivo.seg = seg; redesenhar(); } });
    } else {
      stBlob = null; stRasc.arquivo = null; stRasc.tipo = 'foto';
      reduzirFoto(file, function (d) { stRasc.foto = d; redesenhar(); });
    }
  }
  function stSalvar() {
    lerFormStatus(); var r = stRasc;
    if (!r.foto && !r.arquivo && !String(r.texto || '').trim()) { aviso('Escolha uma foto ou vídeo, ou escreva o texto.'); return null; }
    r.tipo = r.arquivo ? 'video' : r.foto ? 'foto' : 'texto';
    var item = JSON.parse(JSON.stringify(r)); delete item.edicao; var blob = stBlob;
    if (item.tipo === 'video' && blob) midiaSalvar(item.id, blob);
    var f = fila(), i, ok = false;
    for (i = 0; i < f.length; i++) { if (f[i].id === item.id) { f[i] = item; ok = true; } }
    if (!ok) f.push(item);
    salvar(); sinal();
    return { item: item, blob: blob };
  }
  function stBaixar(s) {
    midiaLer(s.id, function (b) {
      if (!b) { aviso('O arquivo do vídeo não está mais guardado. Edite o status e escolha o vídeo de novo.'); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (s.arquivo && s.arquivo.nome) || 'status.mp4';
      document.body.appendChild(a); a.click(); a.remove();
      aviso('Vídeo salvo na pasta Downloads. No Status do WhatsApp, escolha esse arquivo.');
    });
  }
  function abrirStatusWpp() {
    /* acha o botão Status do WhatsApp, ignorando os botões do próprio WFC */
    var sels = ['[data-icon="status-outline"]', '[data-icon="status-refreshed"]', '[aria-label="Status"]', 'button[aria-label*="Status"]'], i, k, l, b = null;
    for (i = 0; i < sels.length && !b; i++) {
      l = document.querySelectorAll(sels[i]);
      for (k = 0; k < l.length; k++) { if (!l[k].closest('#fcz-esq,#fcz-dir,#fcz-modal,#fcz-topo,#fcz-lado,#fcz-baixo')) { b = l[k]; break; } }
    }
    if (b) (b.closest('button,[role="button"]') || b).click();
  }
  /* tenta colocar o vídeo no campo de arquivo "Fotos e vídeos" quando o WhatsApp o criar (nunca no campo de documento) */
  function vigiarCampoArquivo() {
    var iv = setInterval(function () {
      if (!stArmado || Date.now() > stArmado.ate) { clearInterval(iv); stArmado = null; return; }
      var ins = document.querySelectorAll('input[type="file"]'), i, x;
      for (i = 0; i < ins.length; i++) {
        x = ins[i];
        if (x.closest('#fcz-modal') || x.dataset.fczUsado || !/video/.test(x.accept || '')) continue;
        try {
          var dt = new DataTransfer(); dt.items.add(stArmado.arq); x.files = dt.files; x.dataset.fczUsado = '1';
          x.dispatchEvent(new Event('change', { bubbles: true }));
          aviso('Vídeo colocado no Status. Confira e aperte Enviar.'); stArmado = null; clearInterval(iv);
        } catch (e) {}
        return;
      }
    }, 400);
  }
  function stPostar(s, blob) {
    var txt = String(s.texto || '').replace(/\{nome\}/g, '').trim();
    function marcar() { fila().forEach(function (x) { if (x.id === s.id) x.feito = hoje(); }); salvar(); }
    if (s.tipo === 'video') {
      var abrir = function (b) {
        if (!b) { aviso('O arquivo do vídeo não está mais guardado. Edite o status e escolha o vídeo de novo.'); return; }
        var arq = new File([b], (s.arquivo && s.arquivo.nome) || 'status.mp4', { type: (s.arquivo && s.arquivo.mime) || b.type || 'video/mp4' });
        stArmado = { arq: arq, ate: Date.now() + 120000 };
        if (txt && navigator.clipboard) navigator.clipboard.writeText(txt).catch(function () {});
        marcar(); fecharModal(); sinal(); abrirStatusWpp(); vigiarCampoArquivo();
        aviso('No Status, clique no + › Fotos e vídeos. Se o vídeo não entrar sozinho, escolha o arquivo "' + arq.name + '" (botão Salvar vídeo na fila).' + (txt ? ' O texto já está copiado: cole na legenda com Ctrl+V.' : ''));
      };
      if (blob) abrir(blob); else midiaLer(s.id, abrir);
      return;
    }
    var copiar = s.tipo === 'foto' && s.foto && window.ClipboardItem ? fetch(s.foto).then(function (r) { return r.blob(); }).then(function (b) {
      return createImageBitmap(b).then(function (bm) { var cv = document.createElement('canvas'); cv.width = bm.width; cv.height = bm.height; cv.getContext('2d').drawImage(bm, 0, 0); return new Promise(function (ok) { cv.toBlob(ok, 'image/png'); }); });
    }).then(function (png) { return navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]); }) : navigator.clipboard.writeText(txt);
    Promise.resolve(copiar).then(function () { aviso(s.tipo === 'foto' ? 'Foto copiada. No Status: clique no +, depois Ctrl+V.' + (txt ? ' A legenda você cola depois (Ctrl+V de novo no campo de legenda).' : '') : 'Texto copiado. No Status: clique no + › Texto e aperte Ctrl+V.'); })
      .catch(function () { aviso('Não consegui copiar. Clique na página do WhatsApp e tente de novo.'); });
    if (s.tipo === 'foto' && txt) { dados.ultimoTextoStatus = txt; }
    marcar(); fecharModal(); sinal(); abrirStatusWpp();
  }
  function carregarImoveisSel(sel) {
    carregarImoveis(function (l) {
      if (!l || !sel.isConnected) return;
      l.forEach(function (o) { var op = document.createElement('option'); op.value = o.codigo || o._id; op.textContent = (o.codigo || '') + ' — ' + (o.titulo || o.bairro || 'Imóvel'); op.dataset.link = linkImovel(o); var f = fotosImovel(o)[0]; if (f) op.dataset.foto = f; sel.appendChild(op); });
    });
  }

  /* ---------- WebHooks: avisar outro sistema (planilha, robô, CRM) quando algo acontece no WFC ---------- */
  var EVENTOS_WH = [['etiqueta', 'Etiqueta mudou'], ['crm', 'Mudou de etapa no funil'], ['agendamento', 'Agendamento criado'], ['follow', 'Follow up aberto'], ['encerrar', 'Atendimento encerrado']];
  function webhook(ev, nome, extra) {
    var w = dados.config.webhooks; if (!w || !w.url || !w.eventos || !w.eventos[ev]) return;
    var f = dados.contatos[nome] || { etiquetas: [] };
    var corpo = Object.assign({ evento: ev, quando: new Date().toISOString(), nome: nome, numero: f.tel || soNumero(nome) || '', etiquetas: f.etiquetas, imovel: f.imovel || '', origem: 'WFC' }, extra || {});
    var reg = { ev: ev, nome: nome, quando: agoraISO(), ok: '...' };
    fetch(w.url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(corpo) })
      .then(function () { reg.ok = 'enviado'; }).catch(function () { reg.ok = 'falhou'; })
      .then(function () { dados.whlog = [reg].concat(dados.whlog || []).slice(0, 30); salvar(); });
  }
  function telaWebhook() {
    abrirModal('WebHooks', 'gancho', function (c) {
      var w = dados.config.webhooks || { url: '', eventos: {} };
      c.innerHTML = '<p class="fcz-dica">Manda os dados do contato (nome, número, etiquetas, imóvel) para outro sistema quando algo acontece no WFC. Ex.: uma planilha do Google (Apps Script), a Caixa FCosta ou um robô.</p>' +
        '<p class="fcz-rot">URL do WebHook</p><input class="fcz-campo" id="fcz-whu" placeholder="https://..." value="' + esc(w.url || '') + '">' +
        '<p class="fcz-rot">Quando avisar</p>' + EVENTOS_WH.map(function (e) { return '<label class="fcz-op"><input type="checkbox" data-whe="' + e[0] + '"' + (w.eventos && w.eventos[e[0]] ? ' checked' : '') + '> ' + e[1] + '</label>'; }).join('') +
        '<p class="fcz-dica">As mensagens "Imóvel ..." da conversa com você mesmo continuam indo para o Robô de imóvel (botão do robô).</p>' +
        '<div class="fcz-linha"><button type="button" class="fcz-btn" id="fcz-whs">Salvar</button><button type="button" class="fcz-btn fcz-linha2" id="fcz-wht">Mandar um teste</button></div>' +
        '<details class="fcz-nova"><summary>Últimos 30 envios</summary>' + ((dados.whlog || []).map(function (r) { return '<div class="fcz-ag"><b>' + esc(r.ev) + '</b> <small>' + dataBR(r.quando) + '</small><span>' + esc(r.nome) + ' · ' + esc(r.ok) + '</span></div>'; }).join('') || '<p class="fcz-vazio">Nenhum ainda.</p>') + '</details>';
      function ler() { var e = {}; c.querySelectorAll('[data-whe]').forEach(function (i) { e[i.dataset.whe] = i.checked; }); dados.config.webhooks = { url: el('#fcz-whu').value.trim(), eventos: e }; }
      el('#fcz-whs').onclick = function () { ler(); if (dados.config.webhooks.url && !/^https:\/\//.test(dados.config.webhooks.url)) { aviso('A URL precisa começar com https://'); return; } salvar(); aviso('WebHook salvo.'); };
      el('#fcz-wht').onclick = function () { ler(); salvar(); var e0 = Object.keys(dados.config.webhooks.eventos).filter(function (k) { return dados.config.webhooks.eventos[k]; })[0]; if (!dados.config.webhooks.url || !e0) { aviso('Ponha a URL e marque um evento.'); return; } webhook(e0, conversaAtual() || 'Teste WFC', { teste: true }); aviso('Teste enviado.'); setTimeout(redesenhar, 1500); };
    });
  }

  /* Robô de imóvel (WebHook) */
  function mandarRobo(texto, idMsg, cb) {
    if (!/^\s*\*?(im[oó]vel|cadastrar|cadastro)\b/i.test(texto)) texto = 'Imóvel ' + texto;
    var reg = { id: idMsg || 'fczap' + Date.now(), quando: agoraISO(), texto: texto.slice(0, 300), status: '...' };
    var corpo = { eventDetails: { type: 'chat', body: texto, id: { fromMe: true, id: reg.id, remote: { user: MEU_NUMERO } } } };
    fetch(ROBO, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
      .then(function (r) { reg.status = r.status; }).catch(function () { reg.status = 'sem internet'; })
      .then(function () {
        reg.textoInteiro = texto;
        dados.envios = dados.envios.filter(function (x) { return x.id !== reg.id; }); dados.envios.unshift(reg); dados.envios = dados.envios.slice(0, 30); salvar();
        if (cb) cb(typeof reg.status === 'number' && reg.status < 400, reg);
        var m = el('#fcz-modal'); if (m && m._robo) m._re();
      });
  }
  function telaRobo() {
    abrirModal('Robô de imóvel (WebHook)', 'robo', function (c) {
      el('#fcz-modal')._robo = true;
      var eu = dados.config.eu, atual = conversaAtual();
      c.innerHTML = '<div class="fcz-2col"><div><p class="fcz-dica">Escreva os dados ou cole o link do anúncio. O robô monta a ficha e deixa um rascunho no Painel ADM (botão verde "Rascunhos do WhatsApp").</p>' +
        '<textarea class="fcz-campo" id="fcz-im" rows="5" placeholder="Ex.: Sobrado 2 quartos na Cidade Kemel, 2 vagas, 120 m², R$ 450 mil"></textarea>' +
        '<button type="button" class="fcz-btn" id="fcz-imenv">Mandar para o robô</button>' +
        '<a class="fcz-link" href="https://fcostacorretor.com/painel_adm.html" target="_blank" rel="noopener">Abrir o Painel ADM</a>' +
        '<p class="fcz-rot">Pela conversa com você mesmo</p>' +
        '<p class="fcz-dica">Ligado: mensagem sua nova que começa com "Imóvel", na conversa com você mesmo, vai sozinha para o robô (só para o robô; nada vai para cliente).</p>' +
        '<label class="fcz-check"><input type="checkbox" id="fcz-auto"' + (dados.config.autoImovel ? ' checked' : '') + '> Ler minhas mensagens "Imóvel"</label>' +
        '<p class="fcz-dica">Conversa com você mesmo: <b>' + (eu ? esc(eu) : 'ainda não marcada') + '</b></p>' +
        (atual ? '<button type="button" class="fcz-btn fcz-linha2" id="fcz-soueu">Marcar "' + esc(atual) + '" como conversa comigo</button>' : '') + '</div>' +
        '<div><p class="fcz-rot">Últimos envios (' + dados.envios.length + ')</p>' +
        (dados.envios.length ? dados.envios.map(function (x, i) {
          var ok = typeof x.status === 'number' && x.status < 400;
          return '<div class="fcz-ag"><small>' + dataBR(x.quando) + '</small> <b class="' + (ok ? 'fcz-ok' : 'fcz-erro') + '">' + esc(x.status) + (ok ? ' recebido' : ' erro') + '</b><span>' + esc(x.texto) + '</span><div class="fcz-linha"><button type="button" class="fcz-mini" data-reenv="' + i + '">Reenviar</button></div></div>';
        }).join('') : '<p class="fcz-vazio">Nenhum ainda.</p>') + '</div></div>';
      el('#fcz-imenv').onclick = function () {
        var t = el('#fcz-im').value.trim(); if (!t) { aviso('Escreva os dados do imóvel.'); return; }
        var b = this; b.disabled = true; b.textContent = 'Mandando...';
        mandarRobo(t, null, function (ok) { aviso(ok ? 'Mandado! Em 1 ou 2 minutos o rascunho aparece no Painel ADM.' : 'Não consegui mandar. Veja a internet e tente de novo.'); });
      };
      el('#fcz-auto').onchange = function () { dados.config.autoImovel = this.checked; salvar(); marcarVistos(); aviso(this.checked ? (dados.config.eu ? 'Ligado.' : 'Agora abra a conversa com você mesmo e marque ela aqui.') : 'Desligado.'); };
      var se = el('#fcz-soueu'); if (se) se.onclick = function () { dados.config.eu = atual; salvar(); marcarVistos(); redesenhar(); aviso('Pronto. Essa é a conversa com você mesmo.'); };
      c.onclick = function (e) { var b = e.target.closest('[data-reenv]'); if (!b) return; var x = dados.envios[+b.dataset.reenv]; mandarRobo(x.textoInteiro || x.texto, x.id, function (ok) { aviso(ok ? 'Reenviado.' : 'Não foi. Tente de novo.'); }); };
    }, true);
  }
  function minhasMensagens() {
    var main = el('#main'); if (!main) return [];
    return [].map.call(main.querySelectorAll('[data-id^="true_"]'), function (m) {
      var s = m.querySelector('span.selectable-text') || m.querySelector('.copyable-text span'), cp = m.querySelector('[data-pre-plain-text]');
      return { id: m.getAttribute('data-id'), texto: s ? (s.innerText || '').trim() : '', quando: cp ? cp.getAttribute('data-pre-plain-text') : '' };
    }).filter(function (x) { return x.texto; });
  }
  function marcarVistos() {
    if (!dados.config.eu || conversaAtual() !== dados.config.eu) return;
    var mudou = false;
    minhasMensagens().forEach(function (m) { if (dados.vistos.indexOf(m.id) < 0) { dados.vistos.push(m.id); mudou = true; } });
    if (mudou) { dados.vistos = dados.vistos.slice(-500); salvar(); }
  }
  function recente(q) {
    var m = String(q || '').match(/\[(\d{1,2}):(\d{2})(?:\s*([AP]M))?,\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\]/i);
    if (!m) return true;
    var h = +m[1] % 12 + (m[3] && /p/i.test(m[3]) ? 12 : (m[3] ? 0 : Math.floor(+m[1] / 12) * 12));
    var a = new Date(+m[6], +m[5] - 1, +m[4], h, +m[2]), b = new Date(+m[6], +m[4] - 1, +m[5], h, +m[2]), agora = Date.now();
    return [a, b].some(function (d) { return Math.abs(agora - d.getTime()) < 15 * 6e4; });
  }
  var abertaEm = 0;
  function vigiarImovel() {
    if (!dados.config.autoImovel || !dados.config.eu || conversaAtual() !== dados.config.eu) return;
    if (Date.now() - abertaEm < 4000) { marcarVistos(); return; }
    var mudou = false;
    minhasMensagens().forEach(function (m) {
      if (dados.vistos.indexOf(m.id) > -1) return;
      dados.vistos.push(m.id); mudou = true;
      if (!/^\s*\*?(im[oó]vel|cadastrar|cadastro)\b/i.test(m.texto) || !recente(m.quando)) return;
      mandarRobo(m.texto, (m.id.split('_').pop() || m.id).slice(0, 60), function (ok) { aviso(ok ? 'Imóvel mandado para o robô. O rascunho aparece no Painel ADM.' : 'O robô não recebeu. Veja no Robô e clique Reenviar.'); });
    });
    if (mudou) { dados.vistos = dados.vistos.slice(-500); salvar(); }
  }

  /* Links, Iniciar conversa, Atalhos Google */
  /* ---------- Imóveis do site: põe o link (com prévia da foto) e/ou as fotos na conversa. Não envia. ---------- */
  var cacheImoveis = null, cacheImoveisT = 0, carregandoIm = false, imFalhou = 0;
  function carregarImoveis(cb) {
    if (cacheImoveis && Date.now() - cacheImoveisT < 600000) { cb(cacheImoveis); return; }
    fetch(FB_IMOVEIS).then(function (r) { return r.json(); }).then(function (d) {
      var l = [];
      Object.keys(d || {}).forEach(function (k) { var o = d[k]; if (!o || typeof o !== 'object') return; if (o.status === 'panfleto' || o.status === 'vendido' || o.publicado === false) return; o._id = k; l.push(o); });
      l.sort(function (a, b) { return String(a.codigo || '') < String(b.codigo || '') ? -1 : 1; });
      cacheImoveis = l; cacheImoveisT = Date.now(); cb(l);
    }).catch(function () { cb(null); });
  }
  function linkImovel(o) {
    if (o.slug) { var sl = String(o.slug); return 'https://fcostacorretor.com' + (sl.charAt(0) === '/' ? '' : '/') + sl; }
    return 'https://fcostacorretor.com/imovel?id=' + encodeURIComponent(o._id);
  }
  function fotosImovel(o) {
    var a = [];
    if (o.fotoDestaque && /^http/.test(o.fotoDestaque)) a.push(o.fotoDestaque);
    if (o.fotos) (Array.isArray(o.fotos) ? o.fotos : Object.values(o.fotos)).forEach(function (u) { if (typeof u === 'object' && u) u = u.url || u.src; if (u && /^http/.test(u) && a.indexOf(u) < 0) a.push(u); });
    return a;
  }
  function precoImovel(o) {
    var p = o.preco; if (p == null || p === '') return '';
    var n = typeof p === 'number' ? p : Number(String(p).replace(/[^\d,]/g, '').replace(',', '.'));
    var t = n ? 'R$ ' + n.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) : String(p);
    if (o.status === 'aluguel' && !/m[eê]s/i.test(t)) t += '/mês';
    return t;
  }
  function textoImovel(o, nome) {
    var c = [];
    if (+o.quartos) c.push(o.quartos + ' quarto(s)'); if (+o.banheiros) c.push(o.banheiros + ' banheiro(s)'); if (+o.vagas) c.push(o.vagas + ' vaga(s)');
    if (o.area) c.push(String(o.area).replace(/\s*m.*$/i, '') + ' m²');
    var pr = precoImovel(o), pn = primeiroNome(nome);
    return (pn ? pn + ', olha' : 'Olha') + ' este imóvel:\n\n*' + (o.titulo || 'Imóvel') + '*' + (o.codigo ? ' (' + o.codigo + ')' : '') +
      (o.bairro ? '\n' + o.bairro + (o.cidade ? ' - ' + o.cidade : '') : '') + (c.length ? '\n' + c.join(' | ') : '') + (pr ? '\n' + pr : '') +
      '\n\nFotos e vídeo: ' + linkImovel(o) + '\n\nQuer marcar uma visita?';
  }
  /* Entende o pedido do cliente: código (FCV009), bairro do site, comprar/alugar e tipo (casa, apto...).
     Devolve os imóveis do site que combinam. Só sugere: quem envia é o Sérgio. */
  var TIPOS = [['apartamento', /\b(apartamento|apto|ap)\b/], ['casa', /\bcasa\b/], ['sobrado', /\bsobrado\b/], ['terreno', /\b(terreno|lote)\b/], ['salao', /\b(salao|comercial|loja|galpao)\b/], ['kitnet', /\b(kitnet|kit|studio)\b/]];
  function entenderPedido(texto, lista) {
    var t = ' ' + semAcento(texto).replace(/[^a-z0-9]+/g, ' ') + ' ', r = { codigos: [], bairros: [], quer: '', tipo: '', imoveis: [] };
    if (!lista || !t.trim()) return r;
    lista.forEach(function (o) { var c = semAcento(o.codigo).replace(/[^a-z0-9]/g, ''); if (c && t.indexOf(' ' + c + ' ') >= 0 && r.codigos.indexOf(o) < 0) r.codigos.push(o); });
    if (/ alug| locac| locar /.test(t)) r.quer = 'aluguel'; else if (/ compr| adquir| financ/.test(t)) r.quer = 'venda';
    var tps = TIPOS.filter(function (x) { return x[1].test(t); }); r.tipo = tps.length === 1 ? tps[0][0] : '';
    var bs = {};
    var GEN = /^(jardim|jd|vila|vl|parque|pq|cidade|conjunto|residencial|chacara|bairro|nova|novo|sao|santa|santo|centro|alto|recanto)$/;
    lista.forEach(function (o) {
      var b = semAcento(o.bairro).replace(/[^a-z0-9]+/g, ' ').trim(); if (b.length < 4) return;
      if (t.indexOf(' ' + b + ' ') >= 0 || b.split(' ').some(function (w) { return w.length >= 4 && !GEN.test(w) && t.indexOf(' ' + w + ' ') >= 0; })) bs[b] = 1;
    });
    r.bairros = Object.keys(bs);
    if (r.codigos.length) { r.imoveis = r.codigos.slice(0, 3); return r; }
    if (!r.bairros.length && !(r.quer && r.tipo)) return r;
    r.imoveis = lista.filter(function (o) {
      var b = semAcento(o.bairro).replace(/[^a-z0-9]+/g, ' ').trim(), tx = semAcento([o.tipo, o.titulo].join(' '));
      if (r.bairros.length && r.bairros.indexOf(b) < 0) return false;
      if (r.quer === 'aluguel' && o.status !== 'aluguel') return false;
      if (r.quer === 'venda' && o.status === 'aluguel') return false;
      if (r.tipo && tx.indexOf(r.tipo === 'apartamento' ? 'ap' : r.tipo) < 0) return false;
      return true;
    }).slice(0, 3);
    return r;
  }
  function textoVariosImoveis(l, nome) {
    var site = 'Meu site com todos os imóveis: https://fcostacorretor.com\n\n';
    if (l.length === 1) return site + textoImovel(l[0], nome);
    var pn = primeiroNome(nome);
    return site + (pn ? pn + ', separei' : 'Separei') + ' estas opções para você:\n\n' + l.map(function (o, i) {
      var pr = precoImovel(o);
      return (i + 1) + '. *' + (o.titulo || 'Imóvel') + '*' + (o.codigo ? ' (' + o.codigo + ')' : '') + (o.bairro ? ' - ' + o.bairro : '') + (pr ? '\n' + pr : '') + '\n' + linkImovel(o);
    }).join('\n\n') + '\n\nGostou de alguma? Posso marcar uma visita.';
  }

  /* cola as fotos na caixa como se fosse Ctrl+V: o WhatsApp abre a tela de envio de foto e o Sérgio confere e envia */
  function colarFotos(urls) {
    var cx = caixaMensagem(); if (!cx) { aviso('Abra uma conversa primeiro.'); return; }
    aviso('Buscando ' + urls.length + ' foto(s)...');
    Promise.all(urls.map(function (u, i) {
      return fetch(u).then(function (r) { return r.blob(); }).then(function (b) {
        var tipo = b.type && b.type.indexOf('image/') === 0 ? b.type : 'image/jpeg';
        return new File([b], 'imovel-' + (i + 1) + '.' + (tipo.split('/')[1] || 'jpg').replace('jpeg', 'jpg'), { type: tipo });
      }).catch(function () { return null; });
    })).then(function (fs) {
      fs = fs.filter(Boolean);
      if (!fs.length) { aviso('Não consegui baixar as fotos. Mande o link: ele mostra a foto.'); return; }
      var dt = new DataTransfer(); fs.forEach(function (f) { dt.items.add(f); });
      cx.focus();
      cx.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      aviso(fs.length + ' foto(s) colocadas. Confira e aperte Enviar.');
    });
  }
  function telaImoveis() {
    var busca = '';
    abrirModal('Imóveis do site', 'casa', function (c) {
      c.innerHTML = '<p class="fcz-dica">Escolha o imóvel. "Link" põe o texto com o link do site (o WhatsApp mostra a foto). "Fotos" põe as fotos na conversa. Você confere e aperte Enviar.</p>' +
        '<input class="fcz-campo" id="fcz-imb" placeholder="Procurar por código, bairro ou título" value="' + esc(busca) + '"><div id="fcz-iml"><p class="fcz-dica">Carregando os imóveis...</p></div>';
      var ib = el('#fcz-imb'); ib.focus();
      carregarImoveis(function (l) {
        var box = el('#fcz-iml'); if (!box) return;
        if (!l) { box.innerHTML = '<p class="fcz-dica">Não consegui abrir os imóveis do site agora. Confira a internet.</p>'; return; }
        function lista() {
          var q = semAcento(busca);
          var f = l.filter(function (o) { return !q || semAcento([o.codigo, o.titulo, o.bairro, o.cidade, o.tipo].join(' ')).indexOf(q) >= 0; }).slice(0, 40);
          box.innerHTML = f.length ? f.map(function (o) {
            var i = l.indexOf(o), fo = fotosImovel(o), pr = precoImovel(o);
            return '<div class="fcz-imc">' + (fo[0] ? '<img src="' + esc(fo[0]) + '" alt="" loading="lazy">' : '<span class="fcz-imsem">' + ico('casa', 22) + '</span>') +
              '<div class="fcz-imi"><b>' + esc((o.codigo ? o.codigo + ' · ' : '') + (o.titulo || 'Imóvel')) + '</b><small>' + esc([o.bairro, pr].filter(Boolean).join(' · ')) + ' · ' + fo.length + ' foto(s)</small>' +
              '<div class="fcz-imbt"><button type="button" class="fcz-btn" data-iml="' + i + '">Link</button><button type="button" class="fcz-btn sec" data-imf="' + i + '"' + (fo.length ? '' : ' disabled') + '>Fotos</button><button type="button" class="fcz-btn sec" data-imc="' + i + '">Copiar link</button></div></div></div>';
          }).join('') : '<p class="fcz-dica">Nenhum imóvel encontrado.</p>';
        }
        lista();
        ib.oninput = function () { busca = ib.value; lista(); };
        box.onclick = function (e) {
          var b = e.target.closest('[data-iml],[data-imf],[data-imc]'); if (!b) return;
          var o = l[+(b.dataset.iml || b.dataset.imf || b.dataset.imc)], nome = conversaAtual();
          if (b.dataset.imc) { copiar(linkImovel(o)); aviso('Link copiado.'); return; }
          if (!nome) { aviso('Abra a conversa do cliente primeiro.'); return; }
          if (o.codigo) { var fc = ficha(nome); fc.imovel = String(o.codigo).toUpperCase(); fc.atualizado = Date.now(); salvar(); }
          fecharModal();
          if (b.dataset.iml) { if (escreverNaCaixa(textoImovel(o, nome))) aviso('Texto com o link colocado. Confira e envie.'); }
          else colarFotos(fotosImovel(o).slice(0, 10));
        };
      });
    }, true);
  }

  function telaLinks() {
    abrirModal('Links', 'link', function (c) {
      c.innerHTML = '<p class="fcz-dica">Link de WhatsApp com mensagem pronta. Quem clica cai na sua conversa com o texto escrito. Para pôr no site, anúncio ou cartão.</p>' +
        '<textarea class="fcz-campo" id="fcz-lkt" rows="3">Olá Sérgio, vi seu anúncio e quero saber mais.</textarea>' +
        '<input class="fcz-campo" id="fcz-lkc" placeholder="Código do imóvel (opcional, ex.: FCV003)">' +
        '<button type="button" class="fcz-btn" id="fcz-lkger">Copiar o link</button><p class="fcz-dica" id="fcz-lkver"></p>';
      el('#fcz-lkger').onclick = function () {
        var t = el('#fcz-lkt').value.trim(), cod = el('#fcz-lkc').value.trim().toUpperCase(); if (cod) t += ' (imóvel ' + cod + ')';
        var u = 'https://wa.me/' + MEU_NUMERO + '?text=' + encodeURIComponent(t); el('#fcz-lkver').textContent = u; copiar(u);
      };
    });
  }
  function telaIniciar() {
    abrirModal('Iniciar uma conversa', 'nova', function (c) {
      c.innerHTML = '<p class="fcz-dica">Conversar com um número que não está salvo.</p>' +
        '<input class="fcz-campo" id="fcz-num" placeholder="(11) 91234-5678"><textarea class="fcz-campo" id="fcz-numt" rows="3" placeholder="Mensagem (opcional). Entra na caixa; você envia."></textarea>' +
        '<button type="button" class="fcz-btn" id="fcz-numir">Abrir conversa</button>';
      el('#fcz-numir').onclick = function () {
        var num = soNumero(el('#fcz-num').value); if (num.length < 12) { aviso('Número incompleto. Ponha DDD e número.'); return; }
        var t = el('#fcz-numt').value.trim(); if (t) { try { sessionStorage.setItem('fczap_depois', t); } catch (e) {} }
        location.href = 'https://web.whatsapp.com/send?phone=' + num;
      };
    });
  }
  function telaGoogle() {
    var L = [['Google Agenda', 'https://calendar.google.com/'], ['Google Contatos', 'https://contacts.google.com/'], ['Google Drive', 'https://drive.google.com/'], ['Planilhas', 'https://docs.google.com/spreadsheets/'], ['Documentos', 'https://docs.google.com/document/'], ['Gmail', 'https://mail.google.com/'], ['Google Maps', 'https://maps.google.com/'], ['Site FCosta', 'https://fcostacorretor.com/'], ['Painel ADM', 'https://fcostacorretor.com/painel_adm.html'], ['Central FCosta', 'https://serfico21-arch.github.io/central_fcosta/']];
    abrirModal('Atalhos Google', 'google', function (c) {
      c.innerHTML = '<div class="fcz-grade">' + L.map(function (x) { return '<a class="fcz-item" href="' + x[1] + '" target="_blank" rel="noopener"><b>' + esc(x[0]) + '</b></a>'; }).join('') + '</div>';
    });
  }

  /* ================= CONFIGURAÇÕES ================= */
  var SECOES = [['geral', 'Geral', 'engrenagem'], ['perfil', 'Perfil', 'user'], ['privacidade', 'Privacidade', 'escudo'], ['notificacoes', 'Notificações', 'sino'], ['menu', 'Funcionalidades do Menu', 'ajustes'], ['chat', 'Funcionalidades do Chat', 'chat']];
  var secCfg = 'geral';
  function abrirConfig(sec) {
    secCfg = sec || 'geral';
    abrirModal('Configurações', 'engrenagem', function (c) {
      c.classList.add('fcz-cfg');
      c.innerHTML = '<nav class="fcz-cnav">' + SECOES.map(function (s) { return '<button type="button" data-sec="' + s[0] + '" class="' + (s[0] === secCfg ? 'on' : '') + '">' + ico(s[2], 16) + s[1] + '</button>'; }).join('') + '</nav><div class="fcz-cconteudo" id="fcz-cc"></div>';
      c.querySelector('.fcz-cnav').onclick = function (e) { var b = e.target.closest('[data-sec]'); if (b) { secCfg = b.dataset.sec; redesenhar(); } };
      var cc = el('#fcz-cc');
      ({ geral: cfgGeral, perfil: cfgPerfil, privacidade: cfgPriv, notificacoes: dirCaixa, menu: cfgMenu, chat: cfgChat })[secCfg](cc);
    }, true);
  }
  function chave(id, on) { return '<label class="fcz-chave"><input type="checkbox" data-ch="' + id + '"' + (on ? ' checked' : '') + '><span></span></label>'; }
  function cartoes(lista, grupo, abrir) {
    return '<div class="fcz-cgrade">' + lista.map(function (x) {
      return '<div class="fcz-ccard"><span class="fcz-cic">' + ico(x.ico || 'bola', 18) + '</span><b>' + esc(x.nome) + '</b>' + (abrir ? '<button type="button" class="fcz-abrirb" data-abre="' + x.k + '">Abrir</button>' : '') + chave(grupo + '.' + x.k, dados.config[grupo][x.k]) + '</div>';
    }).join('') + '</div>';
  }
  function ligarChaves(c) {
    c.onchange = function (e) {
      var i = e.target.closest('[data-ch]'); if (!i) return;
      var p = i.dataset.ch.split('.'); dados.config[p[0]][p[1]] = i.checked; salvar();
      desenharBarraEsq(); barraTopo(); botoesConversa(); aplicarLayout(); atualizarBarra();
    };
  }
  function cfgMenu(c) {
    c.innerHTML = '<div class="fcz-chead">' + ico('ajustes', 20) + '<div><b>Funcionalidades do Menu</b><span>Ligue ou desligue os ícones da barra da esquerda.</span></div></div>' + cartoes(MENU, 'menu', true) +
      '<p class="fcz-dica">Envio em massa e respostas automáticas ficam na Caixa FCosta (API oficial da Meta, sem risco de bloqueio). No WhatsApp Web o WFC não envia sozinho.</p>';
    ligarChaves(c);
    c.onclick = function (e) { var b = e.target.closest('[data-abre]'); if (b) { fecharModal(); acaoMenu(b.dataset.abre, el('#fcz-esq [data-acao="' + b.dataset.abre + '"]') || el('#fcz-esq')); } };
  }
  function cfgChat(c) {
    c.innerHTML = '<div class="fcz-chead">' + ico('chat', 20) + '<div><b>Funcionalidades do Chat</b><span>Ligue ou desligue os botões da conversa.</span></div></div>' +
      '<p class="fcz-rot">Menu horizontal (em cima da conversa)</p>' + cartoes(CHAT_TOPO, 'chat') +
      '<p class="fcz-rot">Menu vertical (do lado da conversa)</p>' + cartoes(CHAT_LADO, 'chat') +
      '<p class="fcz-rot">Caixa de texto</p>' + cartoes(CHAT_BAIXO, 'chat') +
      '<p class="fcz-rot">Texto da assinatura</p><input class="fcz-campo" id="fcz-assin" value="' + esc(dados.config.assinaturaTexto) + '">';
    ligarChaves(c);
    el('#fcz-assin').onchange = function () { dados.config.assinaturaTexto = this.value.trim(); salvar(); aviso('Assinatura salva.'); };
  }
  function cfgPriv(c) {
    c.innerHTML = '<div class="fcz-chead">' + ico('escudo', 20) + '<div><b>Privacidade</b><span>Escolha o que fica embaçado enquanto você usa o WhatsApp Web. Passe o mouse em cima para ver.</span></div></div>' +
      '<div class="fcz-cgrade">' + PRIV.map(function (x) { return '<div class="fcz-ccard"><b>' + esc(x.nome) + '</b>' + chave('priv.' + x.k, dados.config.priv[x.k]) + '</div>'; }).join('') + '</div>';
    ligarChaves(c);
  }
  function cfgPerfil(c) {
    var n = Object.keys(dados.contatos).length;
    c.innerHTML = '<div class="fcz-2col"><div class="fcz-ccard fcz-alto"><span class="fcz-avg grande">SC</span><div><b style="font-size:18px">' + esc(dados.config.nome) + '</b><br><small>' + esc(dados.config.creci) + '</small><br><small>Uso pessoal, grátis</small></div></div>' +
      '<div class="fcz-ccard fcz-alto"><span class="fcz-logo-b pequeno">WFC</span><div><b>Versão WFC</b><br>' + VERSAO + '<br><small>' + n + ' contatos, ' + dados.respostas.length + ' respostas, ' + dados.etiquetas.length + ' etiquetas</small></div></div></div>' +
      '<p class="fcz-rot">Nome e CRECI</p><input class="fcz-campo" id="fcz-pnome" value="' + esc(dados.config.nome) + '"><input class="fcz-campo" id="fcz-pcreci" value="' + esc(dados.config.creci) + '">' +
      '<button type="button" class="fcz-btn" id="fcz-psalvar">Salvar</button>' +
      '<p class="fcz-rot">Links</p><div class="fcz-grade"><a class="fcz-item" href="https://serfico21-arch.github.io/central_fcosta/fcosta-zap.html" target="_blank" rel="noopener"><b>Como usar (demonstração)</b></a><a class="fcz-item" href="https://serfico21-arch.github.io/central_fcosta/" target="_blank" rel="noopener"><b>Central FCosta</b></a><a class="fcz-item" href="https://fcostacorretor.com/painel_adm.html" target="_blank" rel="noopener"><b>Painel ADM do site</b></a></div>';
    el('#fcz-psalvar').onclick = function () { dados.config.nome = el('#fcz-pnome').value.trim(); dados.config.creci = el('#fcz-pcreci').value.trim(); salvar(); aviso('Perfil salvo.'); };
  }
  function cfgGeral(c) {
    var cps = [];
    c.innerHTML = '<div class="fcz-clista">' +
      '<div class="fcz-clin">' + ico('olho', 18) + '<b>Modo escuro</b>' + chave('config.escuro', dados.config.escuro) + '</div>' +
      '<div class="fcz-clin">' + ico('pasta', 18) + '<b>Abas de etiquetas em cima das conversas</b>' + chave('config.barra', dados.config.barra) + '</div></div>' +
      '<div class="fcz-clista"><button type="button" class="fcz-clin" id="fcz-baixar">' + ico('baixar', 18) + '<b>Criar backup do sistema (arquivo)</b></button>' +
      '<label class="fcz-clin">' + ico('subir', 18) + '<b>Importar backup</b><input type="file" id="fcz-abrir" accept=".json,application/json" hidden></label>' +
      '<div class="fcz-clin">' + ico('follow', 18) + '<b>Backup automático (todo dia, guarda 7 dias neste Chrome)</b></div><div id="fcz-copias"></div></div>' +
      '<div class="fcz-clista"><button type="button" class="fcz-clin" id="fcz-expcsv">' + ico('user', 18) + '<b>Exportar todos os contatos (planilha .csv)</b></button></div>' +
      '<details class="fcz-nova"><summary>Etiquetas (criar, renomear, cor, ordem, etapa do funil)</summary><div class="fcz-linha"><input class="fcz-campo" id="fcz-etn" placeholder="Nova etiqueta"><input type="color" id="fcz-etc" value="#25D366"></div>' +
      '<label class="fcz-check"><input type="checkbox" id="fcz-etf"> É uma etapa do funil</label><button type="button" class="fcz-btn" id="fcz-etadd">Criar etiqueta</button><div id="fcz-etlista">' +
      dados.etiquetas.map(function (et, i) {
        return '<div class="fcz-etl"><input type="color" value="' + esc(et.cor) + '" data-etcor="' + i + '" title="Mudar cor"><button type="button" class="fcz-etnome" data-etren="' + i + '" title="Clique para renomear">' + esc(et.nome) + (et.funil ? ' <small>(funil)</small>' : '') + '</button>' +
          '<button type="button" class="fcz-mini" data-etfun="' + i + '">' + (et.funil ? 'Tirar do funil' : 'Pôr no funil') + '</button><button type="button" class="fcz-mini" data-etsob="' + i + '" aria-label="Subir">↑</button><button type="button" class="fcz-mini" data-etdes="' + i + '" aria-label="Descer">↓</button><button type="button" class="fcz-mini" data-etdel="' + i + '">Apagar</button></div>';
      }).join('') + '</div></details>' +
      '<p class="fcz-dica">Versão ' + VERSAO + '</p>';
    try { chrome.storage.local.get('fczap_copias', function (r) { cps = (r && r.fczap_copias) || []; var d = el('#fcz-copias'); if (d) d.innerHTML = cps.map(function (x, i) { return '<div class="fcz-etl">' + dataBR(x.dia) + ' — ' + Object.keys(x.dados.contatos || {}).length + ' contatos<button type="button" class="fcz-mini" data-volta="' + i + '">Voltar esta</button></div>'; }).join(''); }); } catch (e) {}
    c.onchange = function (e) {
      var t = e.target;
      if (t.dataset.ch) { var p = t.dataset.ch.split('.'); dados.config[p[1]] = t.checked; salvar(); aplicarLayout(); atualizarBarra(); return; }
      if (t.dataset.etcor != null) { dados.etiquetas[+t.dataset.etcor].cor = t.value; salvar(); atualizarBarra(); return; }
      if (t.id === 'fcz-abrir') {
        var f = t.files[0]; if (!f) return;
        f.text().then(function (tx) {
          var d = JSON.parse(tx); if (!d || !Array.isArray(d.respostas) || !Array.isArray(d.etiquetas) || typeof d.contatos !== 'object') throw new Error();
          usarCopia(d); aviso('Backup trazido de volta.');
        }).catch(function () { aviso('Esse arquivo não é um backup do WFC.'); });
      }
    };
    c.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var d = b.dataset, i;
      if (b.id === 'fcz-baixar') baixarCopia();
      else if (b.id === 'fcz-expcsv') exportarCSV();
      else if (b.id === 'fcz-etadd') {
        var n = el('#fcz-etn').value.trim(); if (!n) { aviso('Escreva o nome da etiqueta.'); return; }
        if (dados.etiquetas.some(function (x) { return x.nome === n; })) { aviso('Essa etiqueta já existe.'); return; }
        dados.etiquetas.push({ nome: n, cor: el('#fcz-etc').value, funil: el('#fcz-etf').checked }); fim();
      } else if (d.volta != null) {
        if (!confirmar('Voltar o backup de ' + dataBR(cps[+d.volta].dia) + '?', b)) return; usarCopia(cps[+d.volta].dados); aviso('Backup de volta.');
      } else if (d.etren != null) {
        i = +d.etren; var velho = dados.etiquetas[i].nome, novo = (window.prompt('Novo nome da etiqueta:', velho) || '').trim();
        if (!novo || novo === velho) return; if (dados.etiquetas.some(function (x) { return x.nome === novo; })) { aviso('Esse nome já existe.'); return; }
        dados.etiquetas[i].nome = novo;
        Object.keys(dados.contatos).forEach(function (k) { dados.contatos[k].etiquetas = dados.contatos[k].etiquetas.map(function (x) { return x === velho ? novo : x; }); }); (dados.cadencias || []).forEach(function (x) { if (x.etiqueta === velho) x.etiqueta = novo; }); fim();
      } else if (d.etfun != null) { dados.etiquetas[+d.etfun].funil = !dados.etiquetas[+d.etfun].funil; fim(); }
      else if (d.etsob != null || d.etdes != null) {
        i = +(d.etsob != null ? d.etsob : d.etdes); var j = d.etsob != null ? i - 1 : i + 1; if (j < 0 || j >= dados.etiquetas.length) return;
        var t = dados.etiquetas[i]; dados.etiquetas[i] = dados.etiquetas[j]; dados.etiquetas[j] = t; fim();
      } else if (d.etdel != null) {
        var et = dados.etiquetas[+d.etdel]; if (!confirmar('Apagar a etiqueta "' + et.nome + '"?', b)) return;
        dados.etiquetas.splice(+d.etdel, 1);
        Object.keys(dados.contatos).forEach(function (k) { dados.contatos[k].etiquetas = dados.contatos[k].etiquetas.filter(function (x) { return x !== et.nome; }); }); (dados.cadencias || []).forEach(function (x) { if (x.etiqueta === et.nome) x.etiqueta = ''; }); fim();
      }
      function fim() { salvar(); atualizarBarra(); redesenhar(); var dt = el('#fcz-mcorpo details'); if (dt) dt.open = true; }
    };
  }
  function usarCopia(d) {
    copiaAutomatica(true);
    dados = Object.assign(JSON.parse(JSON.stringify(PADRAO)), d, { versao: d.versao || 1 });
    atualizarDados(); salvar(); aplicarLayout(); desenharBarraEsq(); atualizarBarra(); redesenhar();
  }
  function baixarCopia() {
    var a = document.createElement('a'), d = new Date();
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }));
    a.download = 'fcosta-zap-backup_' + dd(d.getDate()) + '-' + dd(d.getMonth() + 1) + '-' + d.getFullYear() + '_' + dd(d.getHours()) + '-' + dd(d.getMinutes()) + '.json';
    document.body.appendChild(a); a.click(); a.remove(); aviso('Backup salvo na pasta Downloads.');
  }
  function exportarCSV() {
    var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var l = [['Nome', 'Telefone', 'Etiquetas', 'Imóvel', 'Anotação', 'Lembrete', 'Atendimento'].map(q).join(';')];
    Object.keys(dados.contatos).forEach(function (n) { var f = dados.contatos[n]; l.push([n, f.tel, f.etiquetas.join(', '), f.imovel, f.nota, f.lembrete, f.status].map(q).join(';')); });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + l.join('\r\n')], { type: 'text/csv' })); a.download = 'fcosta-zap-contatos_' + hoje() + '.csv';
    document.body.appendChild(a); a.click(); a.remove(); aviso('Planilha salva na pasta Downloads.');
  }
  function copiaAutomatica(forcar) {
    try {
      chrome.storage.local.get('fczap_copias', function (r) {
        var l = (r && r.fczap_copias) || [];
        if (!forcar && l[0] && l[0].dia === hoje()) return;
        l.unshift({ dia: forcar ? agoraISO() : hoje(), dados: JSON.parse(JSON.stringify(dados)) });
        chrome.storage.local.set({ fczap_copias: l.slice(0, 7) });
      });
    } catch (e) {}
  }

  /* ---------- todos os contatos ---------- */
  function listaConversas() {
    if (listaConversas._c && listaConversas._c.isConnected && listaConversas._c.scrollHeight > listaConversas._c.clientHeight) return listaConversas._c;
    var base = el('#pane-side') || el('#side [aria-label][role="grid"]') || el('#side'); if (!base) return null;
    /* o WhatsApp muda onde fica a rolagem: pega o primeiro que realmente rola */
    var cands = [base].concat([].slice.call(base.querySelectorAll('div')));
    for (var i = 0; i < cands.length && i < 400; i++) { var c = cands[i]; if (c.scrollHeight > c.clientHeight + 50) { var ov = getComputedStyle(c).overflowY; if (ov === 'auto' || ov === 'scroll' || c === base) return (listaConversas._c = c); } }
    return base;
  }
  /* Nome de cada conversa: 1º título de cada linha (o 2º costuma ser a última mensagem) */
  function lerNomesLista(lista) {
    var nomes = [], linhas = lista.querySelectorAll('[role="listitem"], [role="row"]');
    if (linhas.length) linhas.forEach(function (l) { var s = l.querySelector('span[title]'); if (s) nomes.push((s.getAttribute('title') || '').trim()); });
    else lista.querySelectorAll('span[dir="auto"][title]').forEach(function (s) { nomes.push((s.getAttribute('title') || '').trim()); });
    return nomes;
  }
  /* Leva os contatos (com etiquetas, imóvel e nota) para o WFC no celular SEM depender da nuvem:
     monta link(s) wfc-celular.html#imp=... (os dados vão no fim do link, não passam por servidor),
     põe na conversa com ele mesmo; ele envia e toca no link no celular. Listas grandes vão em partes. */


  function linksParaCelular(limite) {
    limite = limite || 15000;
    var nomes = Object.keys(dados.contatos), partes = [], atual = {}, tam = 0;
    function fecha() { if (!Object.keys(atual).length) return; partes.push('https://serfico21-arch.github.io/central_fcosta/wfc-celular.html#imp=' + btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, c: atual })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')); atual = {}; tam = 0; }
    nomes.forEach(function (n) {
      var f = dados.contatos[n] || {}, x = {}; if (f.tel) x.t = f.tel; if (f.etiquetas && f.etiquetas.length) x.e = f.etiquetas; if (f.imovel) x.i = f.imovel; if (f.nota) x.o = String(f.nota).slice(0, 200); if (f.lembrete) x.l = f.lembrete;
      var t = JSON.stringify(n).length + JSON.stringify(x).length + 2;
      if (tam + t > limite) fecha();
      atual[n] = x; tam += t;
    });
    fecha(); return partes;
  }
  /* aperta o botão Enviar do WhatsApp (só usado na conversa com ele mesmo, a pedido dele) */
  function clicarEnviar() {
    var b = el('footer button[aria-label="Enviar"]') || el('footer button[aria-label="Send"]') || el('footer [data-icon="send"]') || el('footer [data-icon="wds-ic-send-filled"]');
    if (b) { (b.closest('button') || b).click(); return true; }
    var cx = caixaMensagem(); if (!cx) return false;
    cx.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })); return true;
  }
  /* Um clique: 1) abre o WFC Celular no PC com os contatos (a nuvem leva ao celular);
     2) abre a conversa com ele mesmo e ENVIA o link sozinho (reserva, se a nuvem falhar). */
  function mandarParaCelular() {
    var partes = linksParaCelular();
    if (!partes.length) { aviso('Primeiro clique em "Puxar todas as conversas".'); return; }
    function vai(num) {
      var tudo = linksParaCelular(1e9)[0];
      try { window.open(tudo, '_blank'); } catch (e) {}
      var msgs = partes.map(function (l, i) { return (partes.length > 1 ? 'Contatos WFC parte ' + (i + 1) + '/' + partes.length : 'Contatos WFC') + ' (toque no link no celular):\n' + l; });
      if (location.hostname !== 'web.whatsapp.com') { if (escreverNaCaixa(msgs[0], true)) { clicarEnviar(); aviso('Pronto! (demonstração)'); } return; }
      try { sessionStorage.setItem('fczap_depois', msgs[0]); sessionStorage.setItem('fczap_enviar', JSON.stringify(msgs.slice(1))); } catch (e) {}
      location.href = 'https://web.whatsapp.com/send?phone=' + num;
    }
    var meu = soNumero(dados.config.meuNumero || '');
    if (meu.length >= 12) { aviso('Mandando os contatos para o seu WhatsApp...'); vai(meu); return; }
    abrirModal('Mandar contatos para o celular', 'user', function (c) {
      c.innerHTML = '<p class="fcz-dica">Só desta vez: qual é o <b>seu número</b> do WhatsApp? Depois é só um clique.</p>' +
        '<input class="fcz-campo" id="fcz-meunum" type="tel" placeholder="(11) 99999-9999">' +
        '<button type="button" class="fcz-btn" id="fcz-celvai">Mandar agora</button>';
      el('#fcz-celvai').onclick = function () {
        var n = soNumero(el('#fcz-meunum').value); if (n.length === 10 || n.length === 11) n = '55' + n;
        if (n.length < 12) { aviso('Coloque DDD + número.'); return; }
        dados.config.meuNumero = n; salvar(); fecharModal(); vai(n);
      };
    });
  }
  function puxarConversas(botao) {
    var lista = listaConversas(); if (!lista) { aviso('Não achei a lista de conversas.'); return; }
    botao.disabled = true;
    var achados = {}, parado = 0, ultimoTopo = -1, antes = Object.keys(dados.contatos).length;
    lista.scrollTop = 0;
    var iv = setInterval(function () {
      lerNomesLista(lista).forEach(function (n) { if (n && n.length < 80 && !/^(~|\d{1,2}:\d{2}$)/.test(n)) achados[n] = 1; });
      botao.textContent = 'Puxando... ' + Object.keys(achados).length;
      lista.scrollTop += Math.max(300, lista.clientHeight * 0.8);
      if (lista.scrollTop === ultimoTopo) parado++; else parado = 0; ultimoTopo = lista.scrollTop;
      if (parado >= 5) {
        clearInterval(iv); lista.scrollTop = 0;
        Object.keys(achados).forEach(function (n) { if (!dados.contatos[n]) { var num = soNumero(n); dados.contatos[n] = { etiquetas: [], nota: '', lembrete: '', imovel: '', tel: (ehNumero(n) && num.length >= 12) ? num : '', status: '', fixo: false, atualizado: 0 }; } });
        salvar(); botao.disabled = false; botao.textContent = 'Puxar todas as conversas';
        aviso(Object.keys(achados).length + ' conversas lidas, ' + (Object.keys(dados.contatos).length - antes) + ' contatos novos.'); redesenhar();
      }
    }, 700);
  }
  function importarCSV(t) {
    var linhas = lerCSV(t); if (linhas.length < 2) return 0;
    var cab = linhas[0].map(function (x) { return x.toLowerCase(); });
    function col(re) { for (var i = 0; i < cab.length; i++) if (re.test(cab[i])) return i; return -1; }
    var cNome = col(/^name$|^nome$|^display name$/), cPri = col(/^first name$|^given name$|^primeiro nome$/), cSob = col(/^last name$|^family name$|^sobrenome$/);
    var cTel = col(/phone 1 - value|telefone 1 - valor|^phone|^telefone|^celular|mobile/), cNota = col(/^notes$|^observa/), q = 0;
    linhas.slice(1).forEach(function (l) {
      var nome = (cNome > -1 ? l[cNome] : '') || [cPri > -1 ? l[cPri] : '', cSob > -1 ? l[cSob] : ''].join(' ').trim();
      var tel = cTel > -1 ? soNumero((l[cTel] || '').split(':::')[0]) : '';
      if (!nome && !tel) return; nome = nome || '+' + tel;
      var f = dados.contatos[nome];
      if (!f) { f = dados.contatos[nome] = { etiquetas: [], nota: '', lembrete: '', imovel: '', tel: '', status: '', fixo: false, atualizado: 0 }; q++; }
      if (tel.length >= 12 && !f.tel) f.tel = tel;
      if (cNota > -1 && l[cNota] && !f.nota) f.nota = l[cNota].slice(0, 300);
    });
    return q;
  }
  function lerCSV(t) {
    var out = [], lin = [], campo = '', aspas = false;
    for (var i = 0; i < t.length; i++) {
      var ch = t[i];
      if (aspas) { if (ch === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else aspas = false; } else campo += ch; }
      else if (ch === '"') aspas = true;
      else if (ch === ',' || ch === ';') { lin.push(campo); campo = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; lin.push(campo); out.push(lin); lin = []; campo = ''; }
      else campo += ch;
    }
    if (campo || lin.length) { lin.push(campo); out.push(lin); }
    return out.filter(function (l) { return l.join('').trim(); });
  }

  /* ---------- abas de etiquetas em cima das conversas ---------- */
  /* etiqueta colorida e cor do atendimento em cada conversa da lista; apaga as que não são do filtro */
  function marcarLista() {
    var lista = listaConversas(); if (!lista) return;
    lista.querySelectorAll('span[dir="auto"][title]').forEach(function (s) {
      var n = (s.getAttribute('title') || '').trim();
      var linha = s.closest('[role="listitem"]') || s.closest('[role="row"]') || s.closest('.conv');
      if (!linha) return;
      var f = dados.contatos[n], tag = linha.querySelector('.fcz-ltag');
      var h = f ? f.etiquetas.slice(0, 2).map(function (e) { return '<em style="--cor:' + esc(corEt(e)) + '">' + esc(e) + '</em>'; }).join('') : '';
      var st = f && STATUS.filter(function (x) { return x.k === f.status; })[0];
      if (st) h = '<i style="background:' + st.cor + '" title="' + st.nome + '"></i>' + h;
      if (f && f.fixo) h = ico('pino', 12) + h;
      if (h) {
        if (!tag) { tag = document.createElement('span'); tag.className = 'fcz-ltag'; linha.appendChild(tag); }
        if (tag._h !== h) { tag.innerHTML = h; tag._h = h; }
      } else if (tag) tag.remove();
      linha.classList.toggle('fcz-apagada', !!(filtroEt || filtroAba) && !passaFiltro(f));
    });
  }
  function atualizarSelo() {
    var cab = el('#main header'), velho = el('#fcz-selo'); if (velho) velho.remove();
    if (!cab) return;
    var f = dados.contatos[conversaAtual()]; if (!f || (!f.etiquetas.length && !f.imovel)) return;
    var s = document.createElement('div'); s.id = 'fcz-selo';
    s.innerHTML = f.etiquetas.map(function (n) { return '<span style="--cor:' + esc(corEt(n)) + '">' + esc(n) + '</span>'; }).join('') + (f.imovel ? '<span style="--cor:#54656f">' + esc(f.imovel) + '</span>' : '');
    s.onclick = function () { abrirDir('perfil'); };
    var t = el('#fcz-topo', cab); if (t) cab.insertBefore(s, t); else cab.appendChild(s);
  }

  /* ---------- relógio ---------- */
  var ultima = null;
  function relogio() {
    var n = conversaAtual();
    if (n !== ultima) {
      ultima = n; abertaEm = Date.now(); marcarVistos(); barraTopo(); atualizarSelo();
      if (dados.config.dirAberto && (abaDir === 'perfil' || abaDir === 'notas')) mostrarDir();
    }
    if (!el('#fcz-topo') && el('#main header')) { barraTopo(); atualizarSelo(); }
    if (!el('#fcz-barra') && dados.config.barra) atualizarBarra();
    botoesConversa(); marcarLista(); vigiarImovel();
  }

  /* Junta o que o Claude publicou: acrescenta e atualiza só os itens do Claude; os do Sérgio nunca são trocados nem apagados */
  function buscarConteudo(forcar) {
    try {
      fetch(CONTEUDO + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j || !j.versao) return;
        if (!forcar && j.versao <= (dados.config.conteudoVersao || 0)) return;
        var novos = 0;
        function juntar(lista, chave, itens) {
          (itens || []).forEach(function (it) {
            if (!it || !it[chave]) return;
            var a = lista.filter(function (x) { return x[chave] === it[chave]; })[0];
            var item = JSON.parse(JSON.stringify(it)); item.origem = 'claude';
            if (!a) { lista.push(item); novos++; }
            else if (a.origem === 'claude' && JSON.stringify(a) !== JSON.stringify(item)) { lista[lista.indexOf(a)] = item; novos++; }
          });
        }
        juntar(dados.respostas, 'atalho', j.respostas);
        juntar(dados.fluxos, 'nome', j.fluxos);
        (j.apagar_respostas || []).forEach(function (at) { dados.respostas = dados.respostas.filter(function (x) { return !(x.atalho === at && x.origem === 'claude'); }); });
        (j.apagar_fluxos || []).forEach(function (n) { dados.fluxos = dados.fluxos.filter(function (x) { return !(x.nome === n && x.origem === 'claude'); }); });
        dados.config.conteudoVersao = j.versao; salvar(); redesenhar();
        if (novos) aviso(novos + ' mensagem(ns) ou fluxo(s) novos chegaram do Claude.');
      }).catch(function () {});
    } catch (e) {}
  }

  /* ================= 2.11.0: mídia, respostas por categoria com leque, fluxo em cadeia, abas no topo ================= */
  Object.assign(P, {
    wimagem: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-9 9"/>',
    waudio: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    wvideo: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    wdoc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    wespera: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    wplay: '<path d="M7 4l13 8-13 8z"/>',
    wstop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    wpular: '<path d="M5 5l10 7-10 7zM19 5v14"/>',
    wsubir: '<path d="M6 15l6-6 6 6"/>',
    wdescer: '<path d="M6 9l6 6 6-6"/>'
  });
  var TIPOS_RESP = [
    { k: 'texto', nome: 'Texto', ico: 'nota' },
    { k: 'imagem', nome: 'Imagem', ico: 'wimagem', acc: 'image/*' },
    { k: 'audio', nome: 'Áudio', ico: 'waudio', acc: 'audio/*' },
    { k: 'video', nome: 'Vídeo', ico: 'wvideo', acc: 'video/*' },
    { k: 'doc', nome: 'Documento', ico: 'wdoc', acc: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip' },
    { k: 'agenda', nome: 'Agenda', ico: 'agenda' }
  ];
  function tipoDe(k) { return TIPOS_RESP.filter(function (t) { return t.k === k; })[0] || TIPOS_RESP[0]; }
  function ehMidia(k) { return k === 'imagem' || k === 'audio' || k === 'video' || k === 'doc'; }
  function achaResp(at) { return dados.respostas.filter(function (r) { return r.atalho === at; })[0]; }

  /* ---------- leque: botão + que abre os tipos em arco ---------- */
  function leque(id, itens, dir) {
    var cima = dir === 'cima', a0 = cima ? -175 : 100, a1 = cima ? -35 : 180, r = cima ? 104 : 144;
    return '<div class="fcz-leque" data-leque="' + id + '"><button type="button" class="fcz-lq-main" data-lqtoggle title="Adicionar" aria-label="Adicionar">' + ico('mais', 22) + '</button>' +
      itens.map(function (t, i) {
        var a = itens.length > 1 ? a0 + (a1 - a0) * i / (itens.length - 1) : a0;
        return '<button type="button" class="fcz-lq-i" data-lqnovo="' + t.k + '" title="' + esc(t.nome) + '" aria-label="' + esc(t.nome) + '" style="--a:' + a + 'deg;--r:' + r + 'px;--d:' + (i * 28) + 'ms">' + ico(t.ico, 18) + '<em>' + esc(t.nome) + '</em></button>';
      }).join('') + '</div>';
  }
  function lqClick(e, raiz, aoEscolher) {
    var t = e.target.closest('[data-lqtoggle]'), n = e.target.closest('[data-lqnovo]');
    raiz.querySelectorAll('.fcz-leque.aberto').forEach(function (q) { if (!t || !q.contains(t)) q.classList.remove('aberto'); });
    if (t) { t.closest('.fcz-leque').classList.toggle('aberto'); return true; }
    if (n) { n.closest('.fcz-leque').classList.remove('aberto'); aoEscolher(n.dataset.lqnovo); return true; }
    return false;
  }

  /* ---------- arquivos (imagem, áudio, vídeo, documento): ficam no IndexedDB do navegador ---------- */
  function guardarArquivo(file, cb) {
    var m = { id: 'm' + novoId(), nome: file.name || 'arquivo', mime: file.type || '', bytes: file.size || 0 };
    if (m.bytes > 64 * 1048576) aviso('Arquivo grande (mais de 64 MB). O WhatsApp pode recusar.');
    bdMidia(function (e, db) {
      if (e) { aviso('O navegador não deixou guardar o arquivo.'); cb(null); return; }
      var tx = db.transaction('midia', 'readwrite'); tx.objectStore('midia').put(file, m.id);
      tx.oncomplete = function () { cb(m); };
      tx.onerror = function () { aviso('Não consegui guardar o arquivo.'); cb(null); };
    });
  }
  function legendaCampo() {
    var cx = caixaMensagem();
    var l = [].slice.call(document.querySelectorAll('#app div[contenteditable="true"]')).filter(function (x) { return x !== cx && !x.closest('#side'); });
    return l.length ? l[l.length - 1] : null;
  }
  /* cola o arquivo na caixa como Ctrl+V: o WhatsApp abre a tela de envio e quem aperta Enviar é você */
  function colocarMidia(m, texto, cb) {
    var cx = caixaMensagem();
    if (!cx) { aviso('Abra uma conversa primeiro.'); if (cb) cb(false); return; }
    midiaLer(m.id, function (b) {
      if (!b) { aviso('O arquivo "' + m.nome + '" não está mais guardado. Escolha de novo.'); if (cb) cb(false); return; }
      var f = new File([b], m.nome || 'arquivo', { type: m.mime || b.type || '' });
      var dt = new DataTransfer(); dt.items.add(f); cx.focus();
      cx.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      if (texto) setTimeout(function () {
        var leg = legendaCampo();
        if (leg) { leg.focus(); document.execCommand('insertText', false, texto); } else copiar(texto);
      }, 1700);
      if (cb) cb(true);
    });
  }
  function entregar(it, cb) {
    if (it.midia) colocarMidia(it.midia, it.texto, cb);
    else if (it.texto) cb(escreverNaCaixa(it.texto, true));
    else cb(false);
  }

  /* ---------- usar uma resposta rápida ---------- */
  var agendaTexto = '';
  function usarResposta(r) {
    var txt = r.texto ? montarTexto(r.texto) : '';
    function contar() { dados.usos[r.atalho] = (dados.usos[r.atalho] || 0) + 1; salvar(); }
    if (r.midia && r.midia.id) { colocarMidia(r.midia, txt, function (ok) { if (ok) { contar(); aviso('Arquivo colocado. Confira e envie.'); } }); return; }
    if (r.tipo === 'agenda') { agendaTexto = txt; contar(); telaAgenda(conversaAtual()); return; }
    if (escreverNaCaixa(txt)) { contar(); aviso('Texto colocado. Confira e envie.'); }
  }

  /* ---------- painel direito: Respostas rápidas por categoria ---------- */
  var filtroResp = 'tudo', catResp = '', abertas = {}, formMidia = null, formTipo = 'texto';
  function resumoResp(r) {
    var t = tipoDe(r.tipo);
    if (r.midia) return t.nome + ': ' + r.midia.nome + (r.texto ? ' + legenda' : '');
    var x = (r.texto || '').replace(/\s+/g, ' ');
    return (r.tipo === 'agenda' ? 'Agenda: ' : '') + (x.length > 46 ? x.slice(0, 46) + '…' : x);
  }
  function dirRespostas(c) {
    var cats = [];
    dados.respostas.forEach(function (r) { var k = r.cat || 'Sem categoria'; if (cats.indexOf(k) < 0) cats.push(k); });
    cats.sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); });
    if (catResp && cats.indexOf(catResp) < 0) catResp = '';
    function nCat(k) { return dados.respostas.filter(function (r) { return (r.cat || 'Sem categoria') === k; }).length; }
    c.innerHTML = '<div class="fcz-linha fcz-rtop"><div class="fcz-busca">' + ico('lupa', 16) + '<input id="fcz-busca" placeholder="Pesquisar resposta rápida"></div>' + leque('resp', TIPOS_RESP, 'baixo') + '</div>' +
      '<div class="fcz-rcats"><button type="button" data-cat="" class="' + (!catResp ? 'on' : '') + '">Todas <b>' + dados.respostas.length + '</b></button>' +
      cats.map(function (k) { return '<button type="button" data-cat="' + esc(k) + '" style="--cc:' + corCat(k) + '" class="' + (catResp === k ? 'on' : '') + '">' + esc(k) + ' <b>' + nCat(k) + '</b></button>'; }).join('') + '</div>' +
      '<div class="fcz-filtros"><button type="button" data-f="tudo">Por categoria</button><button type="button" data-f="mais">Mais usadas</button></div>' +
      '<div id="fcz-lista"></div>' +
      '<div id="fcz-form" hidden><p class="fcz-rot" id="fcz-ftit"></p><input class="fcz-campo" id="fcz-at" placeholder="Atalho (ex.: oi)">' +
      '<input class="fcz-campo" id="fcz-ct" list="fcz-cats" placeholder="Categoria (ex.: Imóveis). Escreva um nome novo para criar."><datalist id="fcz-cats">' + cats.map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist>' +
      '<div id="fcz-fmidia" hidden><label class="fcz-btn sec fcz-arq"><input type="file" id="fcz-farq" hidden>' + ico('mais', 16) + ' Escolher arquivo</label><p class="fcz-dica" id="fcz-fnome"></p></div>' +
      '<textarea class="fcz-campo" id="fcz-tx" rows="5"></textarea>' +
      '<p class="fcz-dica">{nome} = primeiro nome. {imovel} = código do imóvel do contato. {link} = página do imóvel no site. Também: {bomdia}, {data}, {dia}, {meunome}, {creci}, {telefone}, {valor}. Na caixa do WhatsApp, digite /atalho e aperte Tab. O arquivo entra na conversa e você aperta Enviar. Áudio entra como arquivo de áudio, não como voz gravada.</p>' +
      '<div class="fcz-linha"><button type="button" class="fcz-btn" id="fcz-add">Salvar</button><button type="button" class="fcz-btn fcz-linha2" id="fcz-canc">Cancelar</button></div></div>';
    c.querySelectorAll('[data-f]').forEach(function (b) { b.classList.toggle('on', b.dataset.f === filtroResp); });
    function lin(x) {
      var r = x.r, a = abertas[r.atalho], t = tipoDe(r.tipo);
      return '<div class="fcz-rlin"><span class="fcz-rnome" data-usar="' + x.i + '"><i class="fcz-rtipo t-' + (r.tipo || 'texto') + '">' + ico(t.ico, 15) + '</i><span class="fcz-rtx"><b>/' + esc(r.atalho) + (filtroResp === 'mais' && dados.usos[r.atalho] ? ' <small>' + dados.usos[r.atalho] + 'x</small>' : '') + '</b><small>' + esc(resumoResp(r)) + '</small></span></span>' +
        '<button type="button" class="fcz-ri" data-menu="' + x.i + '" title="Editar ou apagar" aria-label="Editar ou apagar">' + ico('pontos', 18) + '</button>' +
        '<button type="button" class="fcz-ri' + (a ? ' on' : '') + '" data-ver="' + esc(r.atalho) + '" title="Ver o conteúdo" aria-label="Ver o conteúdo">' + ico('olho', 18) + '</button>' +
        '<button type="button" class="fcz-ri" data-usar="' + x.i + '" title="Pôr na conversa" aria-label="Pôr na conversa">' + ico('seta', 18) + '</button>' +
        (a ? '<div class="fcz-rtexto">' + (r.midia ? esc(t.nome + ': ' + r.midia.nome + ' (' + mbTxt(r.midia.bytes || 0) + ')') + (r.texto ? '\n' : '') : '') + esc(r.texto ? montarTexto(r.texto) : '') + '</div>' : '') + '</div>';
    }
    function lista() {
      var q = el('#fcz-busca').value.toLowerCase();
      var l = dados.respostas.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return (x.r.atalho + ' ' + x.r.texto).toLowerCase().indexOf(q) > -1; });
      if (catResp) l = l.filter(function (x) { return (x.r.cat || 'Sem categoria') === catResp; });
      if (!l.length) { el('#fcz-lista').innerHTML = '<p class="fcz-dica">Nenhuma resposta.</p>'; return; }
      if (filtroResp === 'mais') {
        l.sort(function (a, b) { return (dados.usos[b.r.atalho] || 0) - (dados.usos[a.r.atalho] || 0); });
        el('#fcz-lista').innerHTML = l.map(lin).join(''); return;
      }
      var grupos = {}; l.forEach(function (x) { var k = x.r.cat || 'Sem categoria'; (grupos[k] = grupos[k] || []).push(x); });
      el('#fcz-lista').innerHTML = Object.keys(grupos).sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); }).map(function (k) {
        return '<div class="fcz-rgrupo" style="--cc:' + corCat(k) + '"><span>' + ico('pasta', 15) + esc(k) + '</span><b>' + grupos[k].length + '</b></div><div class="fcz-rbloco" style="--cc:' + corCat(k) + '">' + grupos[k].map(lin).join('') + '</div>';
      }).join('');
    }
    lista();
    el('#fcz-busca').oninput = lista;
    function form(r, tipo) {
      editando = r || null; formTipo = r ? (r.tipo || 'texto') : (tipo || 'texto'); formMidia = r && r.midia ? r.midia : null;
      var t = tipoDe(formTipo);
      el('#fcz-form').hidden = false;
      el('#fcz-ftit').innerHTML = ico(t.ico, 16) + (r ? 'Editar resposta' : 'Nova resposta: ' + t.nome.toLowerCase());
      el('#fcz-at').value = r ? r.atalho : ''; el('#fcz-ct').value = r ? (r.cat || '') : (catResp || ''); el('#fcz-tx').value = r ? r.texto : '';
      el('#fcz-fmidia').hidden = !ehMidia(formTipo); el('#fcz-farq').accept = t.acc || '';
      el('#fcz-fnome').textContent = formMidia ? formMidia.nome : 'Nenhum arquivo escolhido.';
      el('#fcz-tx').placeholder = ehMidia(formTipo) ? 'Legenda (opcional)' : formTipo === 'agenda' ? 'Mensagem para agendar. Pode usar {nome}, {imovel} e {link}.' : 'Texto da resposta';
      el('#fcz-at').focus(); el('#fcz-form').scrollIntoView({ block: 'nearest' });
    }
    el('#fcz-farq').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      guardarArquivo(f, function (m) {
        if (!m) return;
        if (formMidia && formMidia.id !== m.id && !(editando && editando.midia && editando.midia.id === formMidia.id)) midiaApagar(formMidia.id);
        formMidia = m; el('#fcz-fnome').textContent = m.nome + ' (' + mbTxt(m.bytes) + ')';
      });
    };
    el('#fcz-canc').onclick = function () { el('#fcz-form').hidden = true; editando = null; };
    c.onclick = function (e) {
      if (lqClick(e, c, function (tipo) { form(null, tipo); })) return;
      var ct = e.target.closest('[data-cat]'), ff = e.target.closest('[data-f]');
      if (ct) { catResp = ct.dataset.cat; mostrarDir(); return; }
      if (ff) { filtroResp = ff.dataset.f; mostrarDir(); return; }
      var u = e.target.closest('[data-usar]'), v = e.target.closest('[data-ver]'), m = e.target.closest('[data-menu]');
      if (u) usarResposta(dados.respostas[+u.dataset.usar]);
      if (v) { abertas[v.dataset.ver] = !abertas[v.dataset.ver]; lista(); }
      if (m) {
        var i = +m.dataset.menu;
        menuPop(m, '<button type="button" data-v="ed">Editar</button><button type="button" data-v="del">Apagar</button>', function (op, b) {
          if (op === 'ed') { el('#fcz-pop').remove(); form(dados.respostas[i]); }
          if (op === 'del' && confirmar('Apagar /' + dados.respostas[i].atalho + '?', b)) {
            if (dados.respostas[i].midia) midiaApagar(dados.respostas[i].midia.id);
            dados.respostas.splice(i, 1); salvar(); el('#fcz-pop').remove(); mostrarDir();
          }
        });
      }
    };
    el('#fcz-add').onclick = function () {
      var at = el('#fcz-at').value.trim().replace(/^\//, '').replace(/\s+/g, ''), tx = el('#fcz-tx').value.trim(), ct = el('#fcz-ct').value.trim() || 'Sem categoria';
      if (!at) { aviso('Escolha um atalho.'); return; }
      if (ehMidia(formTipo) ? !formMidia : !tx) { aviso(ehMidia(formTipo) ? 'Escolha o arquivo.' : 'Escreva o texto.'); return; }
      if (editando && editando.midia && (!formMidia || editando.midia.id !== formMidia.id)) midiaApagar(editando.midia.id);
      var nova = { atalho: at, cat: ct, tipo: formTipo, texto: tx }; if (ehMidia(formTipo)) nova.midia = formMidia;
      dados.respostas = dados.respostas.filter(function (r) { return r.atalho !== at && r !== editando; });
      dados.respostas.push(nova); editando = null; salvar(); mostrarDir(); aviso('Resposta salva.');
    };
  }

  /* ---------- Fluxo em cadeia: cada passo é uma resposta rápida, texto, imagem, áudio, vídeo ou documento ---------- */
  var fluxoSel = 0, passoAberto = -1, run = null, runTimer = null;
  var NOVOS_PASSOS = [{ k: 'resposta', nome: 'Resposta rápida', ico: 'raio' }].concat(TIPOS_RESP.filter(function (t) { return t.k !== 'agenda'; }));
  function passoN(p) { return typeof p === 'string' ? { tipo: 'texto', texto: p, espera: 0 } : p; }
  function normalizarFluxo(fl) { fl.passos = (fl.passos || []).map(function (p, i) { var o = passoN(p); if (typeof p === 'string' && i > 0) o.espera = 3; return o; }); return fl; }
  function novoPasso(tipo) { return { tipo: tipo, texto: '', atalho: '', midia: null, espera: 3 }; }
  function passoInfo(p) {
    p = passoN(p);
    if (p.tipo === 'resposta') {
      var r = achaResp(p.atalho);
      return r ? { t: '/' + r.atalho, s: resumoResp(r), ico: tipoDe(r.tipo).ico, tipo: r.tipo || 'texto' } : { t: p.atalho ? '/' + p.atalho : 'Escolha a resposta', s: p.atalho ? 'Resposta não encontrada' : 'Toque para escolher', ico: 'raio', tipo: 'texto', erro: true };
    }
    var t = tipoDe(p.tipo);
    if (ehMidia(p.tipo)) return { t: p.midia ? p.midia.nome : t.nome, s: p.midia ? (p.texto ? 'Com legenda' : 'Sem legenda') : 'Toque para escolher o arquivo', ico: t.ico, tipo: p.tipo, erro: !p.midia };
    var x = (p.texto || '').replace(/\s+/g, ' ');
    return { t: 'Mensagem', s: x ? (x.length > 70 ? x.slice(0, 70) + '…' : x) : 'Toque para escrever', ico: 'nota', tipo: 'texto', erro: !x };
  }
  function editorPasso(p, i) {
    p = passoN(p);
    var h = '<div class="fcz-fxed">';
    if (p.tipo === 'resposta') {
      var g = {}; dados.respostas.forEach(function (r) { var k = r.cat || 'Sem categoria'; (g[k] = g[k] || []).push(r); });
      h += '<select class="fcz-campo" data-fcamp="atalho"><option value="">Escolha a resposta rápida…</option>' + Object.keys(g).sort().map(function (k) {
        return '<optgroup label="' + esc(k) + '">' + g[k].map(function (r) { return '<option value="' + esc(r.atalho) + '"' + (r.atalho === p.atalho ? ' selected' : '') + '>/' + esc(r.atalho) + ' · ' + esc(tipoDe(r.tipo).nome) + '</option>'; }).join('') + '</optgroup>';
      }).join('') + '</select>';
    } else if (ehMidia(p.tipo)) {
      h += '<label class="fcz-btn sec fcz-arq"><input type="file" hidden data-farq="' + i + '" accept="' + (tipoDe(p.tipo).acc || '') + '">' + ico(tipoDe(p.tipo).ico, 16) + ' ' + (p.midia ? 'Trocar arquivo' : 'Escolher arquivo') + '</label>' +
        (p.midia ? '<p class="fcz-dica">' + esc(p.midia.nome) + ' · ' + mbTxt(p.midia.bytes || 0) + '</p>' : '') +
        '<textarea class="fcz-campo" rows="2" data-fcamp="texto" placeholder="Legenda (opcional)">' + esc(p.texto || '') + '</textarea>';
    } else {
      h += '<textarea class="fcz-campo" rows="4" data-fcamp="texto" placeholder="Texto da mensagem. Pode usar {nome}, {imovel} e {link}.">' + esc(p.texto || '') + '</textarea>';
    }
    return h + '</div>';
  }
  function mesaFluxo(fl) {
    var h = '<div class="fcz-fxcab"><input class="fcz-campo" data-fnome value="' + esc(fl.nome) + '" aria-label="Nome do fluxo"><button type="button" class="fcz-btn" id="fcz-frodar">' + ico('wplay', 16) + ' Usar na conversa</button><button type="button" class="fcz-ri" id="fcz-fexcluir" title="Apagar este fluxo" aria-label="Apagar este fluxo">' + ico('x', 18) + '</button></div>' +
      '<p class="fcz-dica">Ligue os passos em ordem. Cada passo espera o tempo marcado e entra sozinho na caixa da conversa. Você confere e aperta Enviar, e o próximo vem em seguida.</p>' +
      '<div class="fcz-fxcadeia"><div class="fcz-fxno"><span class="fcz-fxbola">' + ico('wplay', 14) + '</span>Início</div>';
    fl.passos.forEach(function (p, i) {
      var inf = passoInfo(p), pp = passoN(p);
      h += '<div class="fcz-fxcon"><i></i><label class="fcz-fxesp" title="Segundos de espera antes deste passo">' + ico('wespera', 14) + '<input type="number" min="0" max="600" data-esp="' + i + '" value="' + (pp.espera || 0) + '" aria-label="Segundos de espera">s</label><i></i></div>' +
        '<div class="fcz-fxcard' + (inf.erro ? ' erro' : '') + (passoAberto === i ? ' aberto' : '') + '"><button type="button" class="fcz-fxcorpo" data-fedit="' + i + '"><span class="fcz-fxbadge t-' + inf.tipo + '">' + ico(inf.ico, 18) + '</span><span class="fcz-fxtxt"><b>' + esc(inf.t) + '</b><small>' + esc(inf.s) + '</small></span></button>' +
        '<button type="button" class="fcz-ri" data-fup="' + i + '" title="Subir" aria-label="Subir"' + (i === 0 ? ' disabled' : '') + '>' + ico('wsubir', 16) + '</button>' +
        '<button type="button" class="fcz-ri" data-fdn="' + i + '" title="Descer" aria-label="Descer"' + (i === fl.passos.length - 1 ? ' disabled' : '') + '>' + ico('wdescer', 16) + '</button>' +
        '<button type="button" class="fcz-ri" data-fdel="' + i + '" title="Tirar este passo" aria-label="Tirar este passo">' + ico('x', 16) + '</button></div>' +
        (passoAberto === i ? editorPasso(p, i) : '');
    });
    h += '<div class="fcz-fxcon"><i></i></div><div class="fcz-fxadd">' + leque('passo', NOVOS_PASSOS, 'cima') + '<span>Adicionar passo</span></div></div>';
    return h;
  }
  function telaFluxos() {
    abrirModal('Fluxo de mensagens', 'fluxo', function (c) {
      var L = dados.fluxos; if (fluxoSel >= L.length) fluxoSel = Math.max(0, L.length - 1);
      var fl = L[fluxoSel]; if (fl) normalizarFluxo(fl);
      c.innerHTML = '<div class="fcz-fx"><div class="fcz-fxlado">' + L.map(function (f, i) {
        return '<button type="button" class="fcz-fxit' + (i === fluxoSel ? ' on' : '') + '" data-fsel="' + i + '">' + ico('fluxo', 16) + '<span>' + esc(f.nome) + '</span><small>' + (f.passos || []).length + '</small></button>';
      }).join('') + '<button type="button" class="fcz-fxnovo" id="fcz-fnovo">' + ico('mais', 16) + ' Novo fluxo</button></div>' +
        '<div class="fcz-fxmesa">' + (fl ? mesaFluxo(fl) : '<p class="fcz-vaziog"><b>Nenhum fluxo ainda</b>Clique em Novo fluxo para montar o primeiro.</p>') + '</div></div>';
      c.onclick = function (e) {
        var fl = dados.fluxos[fluxoSel], b;
        if (fl && lqClick(e, c, function (tipo) { var np = novoPasso(tipo); if (!fl.passos.length) np.espera = 0; fl.passos.push(np); delete fl.origem; passoAberto = fl.passos.length - 1; salvar(); redesenhar(); })) return;
        if ((b = e.target.closest('[data-fsel]'))) { fluxoSel = +b.dataset.fsel; passoAberto = -1; redesenhar(); return; }
        if (e.target.closest('#fcz-fnovo')) { dados.fluxos.push({ nome: 'Novo fluxo', passos: [] }); fluxoSel = dados.fluxos.length - 1; passoAberto = -1; salvar(); redesenhar(); return; }
        if (!fl) return;
        if ((b = e.target.closest('[data-fedit]'))) { var k = +b.dataset.fedit; passoAberto = passoAberto === k ? -1 : k; redesenhar(); return; }
        if ((b = e.target.closest('[data-fup]')) || (b = e.target.closest('[data-fdn]'))) {
          var i = +(b.dataset.fup !== undefined ? b.dataset.fup : b.dataset.fdn), j = b.dataset.fup !== undefined ? i - 1 : i + 1;
          if (j < 0 || j >= fl.passos.length) return;
          var t = fl.passos[i]; fl.passos[i] = fl.passos[j]; fl.passos[j] = t; delete fl.origem; passoAberto = j; salvar(); redesenhar(); return;
        }
        if ((b = e.target.closest('[data-fdel]'))) {
          var d = +b.dataset.fdel, pd = passoN(fl.passos[d]); if (pd.midia) midiaApagar(pd.midia.id);
          fl.passos.splice(d, 1); delete fl.origem; passoAberto = -1; salvar(); redesenhar(); return;
        }
        if ((b = e.target.closest('#fcz-fexcluir'))) {
          if (!confirmar('Apagar o fluxo "' + fl.nome + '"?', b)) return;
          fl.passos.forEach(function (p) { p = passoN(p); if (p.midia) midiaApagar(p.midia.id); });
          dados.fluxos.splice(fluxoSel, 1); fluxoSel = 0; passoAberto = -1; salvar(); redesenhar(); return;
        }
        if (e.target.closest('#fcz-frodar')) {
          var n = conversaAtual();
          if (!n) { aviso('Abra uma conversa primeiro. Depois volte aqui e clique em Usar na conversa.'); return; }
          if (!fl.passos.length) { aviso('Este fluxo ainda não tem passos.'); return; }
          rodarFluxo(fl, n);
        }
      };
      c.onchange = function (e) {
        var fl = dados.fluxos[fluxoSel], t = e.target; if (!fl) return;
        if (t.dataset.fnome !== undefined) { fl.nome = t.value.trim() || 'Fluxo'; delete fl.origem; salvar(); redesenhar(); return; }
        if (t.dataset.esp !== undefined) { fl.passos[+t.dataset.esp].espera = Math.max(0, Math.min(600, +t.value || 0)); delete fl.origem; salvar(); return; }
        if (t.dataset.fcamp && passoAberto > -1) { fl.passos[passoAberto][t.dataset.fcamp] = t.value; delete fl.origem; salvar(); if (t.dataset.fcamp === 'atalho') redesenhar(); return; }
        if (t.dataset.farq !== undefined && t.files && t.files[0]) {
          var i = +t.dataset.farq;
          guardarArquivo(t.files[0], function (m) {
            if (!m) return;
            var p = fl.passos[i]; if (p.midia) midiaApagar(p.midia.id);
            p.midia = m; delete fl.origem; salvar(); redesenhar();
          });
        }
      };
    }, true);
  }

  /* quem executa: o passo entra na caixa, você aperta Enviar e o próximo entra depois da espera */
  function resolverPasso(p, nome) {
    p = passoN(p);
    if (p.tipo === 'resposta') {
      var r = achaResp(p.atalho); if (!r) return { erro: 'A resposta /' + (p.atalho || '?') + ' não existe mais.' };
      return { texto: r.texto ? montarTexto(r.texto, nome) : '', midia: r.midia || null, titulo: '/' + r.atalho };
    }
    var inf = passoInfo(p);
    if (ehMidia(p.tipo) && !p.midia) return { erro: 'Falta escolher o arquivo.' };
    return { texto: p.texto ? montarTexto(p.texto, nome) : '', midia: ehMidia(p.tipo) ? p.midia : null, titulo: inf.t };
  }
  function contarEnviadas() { return document.querySelectorAll('#main .message-out, #main div[data-id^="true_"]').length; }
  function enviarQualquer() {
    var b = el('[data-icon="send"]') || el('[data-icon="wds-ic-send-filled"]') || el('[aria-label="Enviar"]') || el('[aria-label="Send"]');
    if (b && !b.closest('#fcz-run')) { (b.closest('button') || b.closest('[role="button"]') || b).click(); return true; }
    return clicarEnviar();
  }
  function escolherFluxo(nome) {
    abrirModal('Iniciar um fluxo para ' + nome, 'fluxo', function (c) {
      c.innerHTML = '<p class="fcz-dica">Escolha o fluxo. Os passos entram na caixa um depois do outro, no tempo que você marcou.</p>' +
        (dados.fluxos.length ? dados.fluxos.map(function (fl, i) {
          return '<button type="button" class="fcz-item fcz-fxpick" data-fl="' + i + '"><b>' + ico('wplay', 16) + esc(fl.nome) + '</b><small>' + (fl.passos || []).length + ' passo(s)</small></button>';
        }).join('') : '<p class="fcz-vazio">Nenhum fluxo. Crie um em Fluxo, na barra da esquerda.</p>');
      c.onclick = function (e) { var b = e.target.closest('[data-fl]'); if (b) { var fl = dados.fluxos[+b.dataset.fl]; if (fl && (fl.passos || []).length) rodarFluxo(fl, nome); else aviso('Este fluxo não tem passos.'); } };
    });
  }
  function rodarFluxo(fl, nome) {
    fecharModal(); pararRun();
    var passos = (fl.passos || []).map(passoN);
    run = { nome: nome, fl: fl.nome, passos: passos, i: 0, est: 'espera', ate: Date.now() + (passos[0].espera || 0) * 1000, auto: false, base: 0, clicou: false, autoAt: 0, pintado: '' };
    var p = el('#fcz-run'); if (!p) {
      p = document.createElement('div'); p.id = 'fcz-run'; document.body.appendChild(p);
      p.onclick = function (e) {
        var b = e.target.closest('[data-rb]'); if (!b || !run) return;
        if (b.dataset.rb === 'parar') pararRun('Fluxo parado.');
        if (b.dataset.rb === 'pular') { run.i++; if (run.i >= run.passos.length) { pararRun('Fluxo concluído.'); return; } run.est = 'espera'; run.ate = Date.now() + (run.passos[run.i].espera || 0) * 1000; run.pintado = ''; }
        if (b.dataset.rb === 'agora') { if (run.est === 'espera') run.ate = 0; else colocarPasso(); }
      };
      p.onchange = function (e) {
        if (!e.target.matches('[data-runauto]') || !run) return;
        if (e.target.checked) {
          if (!ultimaRecebida()) { e.target.checked = false; aviso('O envio sozinho só liga quando o cliente já escreveu nesta conversa.'); return; }
          if (run.passos.length > 10) { e.target.checked = false; aviso('Para enviar sozinho o fluxo pode ter no máximo 10 passos.'); return; }
          if (!window.confirm('Enviar sozinho aperta Enviar por você. O WhatsApp pode bloquear números que mandam mensagens automáticas. Use só com cliente que já te escreveu. Ligar mesmo assim?')) { e.target.checked = false; return; }
        }
        run.auto = e.target.checked; run.pintado = '';
      };
    }
    runTimer = setInterval(runTick, 500); runTick();
  }
  function pararRun(msg) {
    if (runTimer) { clearInterval(runTimer); runTimer = null; }
    var p = el('#fcz-run'); if (p) p.remove();
    if (run && msg) aviso(msg);
    run = null;
  }
  function colocarPasso() {
    if (!run) return;
    var it = resolverPasso(run.passos[run.i], run.nome);
    run.est = 'caixa'; run.base = contarEnviadas(); run.clicou = false; run.autoAt = Infinity; run.pintado = '';
    if (it.erro) { aviso(it.erro + ' Passo pulado.'); avancarRun(); return; }
    entregar(it, function (ok) {
      if (!run) return;
      if (!ok) { pararRun('Não consegui colocar o passo na caixa. Fluxo parado.'); return; }
      run.autoAt = Date.now() + (it.midia ? 4500 : 1800);
    });
  }
  function avancarRun() {
    run.i++; run.pintado = '';
    if (run.i >= run.passos.length) { pararRun('Fluxo concluído.'); return; }
    run.est = 'espera'; run.ate = Date.now() + (run.passos[run.i].espera || 0) * 1000;
  }
  function runTick() {
    if (!run) return;
    if (conversaAtual() !== run.nome) { pararRun('Fluxo parado: você trocou de conversa.'); return; }
    if (run.est === 'caixa') {
      if (contarEnviadas() > run.base) { avancarRun(); if (!run) return; }
      else if (run.auto && !run.clicou && Date.now() >= run.autoAt) { run.clicou = true; enviarQualquer(); }
    }
    if (run && run.est === 'espera' && Date.now() >= run.ate) colocarPasso();
    if (run) desenharRun();
  }
  function desenharRun() {
    var p = el('#fcz-run'); if (!p || !run) return;
    var main = el('#main'); if (main) { var r = main.getBoundingClientRect(); p.style.left = (r.left + r.width / 2) + 'px'; }
    var seg = Math.max(0, Math.ceil((run.ate - Date.now()) / 1000));
    var prox = passoInfo(run.passos[Math.min(run.i, run.passos.length - 1)]);
    var chave = run.i + '|' + run.est + '|' + run.auto;
    if (run.pintado !== chave) {
      run.pintado = chave;
      var msg = run.est === 'espera'
        ? 'Próximo: <b>' + esc(prox.t) + '</b> em <b id="fcz-run-seg"></b>s'
        : (run.auto ? 'Passo na caixa. Enviando sozinho…' : 'Passo na caixa. Aperte <b>Enviar</b> e o próximo entra sozinho.');
      p.innerHTML = '<div class="fcz-run-lcd"><span>' + esc(run.fl) + '</span><b>' + (run.i + 1) + '/' + run.passos.length + '</b></div>' +
        '<div class="fcz-run-msg">' + msg + '</div>' +
        '<div class="fcz-run-bar"><i style="width:' + Math.round(run.i / run.passos.length * 100) + '%"></i></div>' +
        '<div class="fcz-run-bt"><button type="button" data-rb="agora">' + (run.est === 'espera' ? 'Colocar agora' : 'Colocar de novo') + '</button><button type="button" data-rb="pular">' + ico('wpular', 14) + ' Pular</button><button type="button" data-rb="parar" class="parar">' + ico('wstop', 14) + ' Parar</button></div>' +
        '<label class="fcz-run-auto"><input type="checkbox" data-runauto' + (run.auto ? ' checked' : '') + '> Enviar sozinho <small>(risco de bloqueio)</small></label>';
    }
    var s = el('#fcz-run-seg'); if (s) s.textContent = seg;
  }

  /* ---------- Abas e etiquetas na barra de cima ---------- */
  var filtroAba = '';
  function abaDe(id) { return (dados.abas || []).filter(function (a) { return a.id === id; })[0]; }
  function passaFiltro(f) {
    if (filtroEt) return !!(f && f.etiquetas.indexOf(filtroEt) > -1);
    if (filtroAba) { var a = abaDe(filtroAba); return !a || !!(f && f.etiquetas.some(function (e) { return a.etiquetas.indexOf(e) > -1; })); }
    return true;
  }
  function contaAba(a) { return Object.keys(dados.contatos).filter(function (n) { return dados.contatos[n].etiquetas.some(function (e) { return a.etiquetas.indexOf(e) > -1; }); }).length; }
  function atualizarBarra() {
    var side = el('#side'), velha = el('#fcz-barra');
    if (!side || !dados.config.barra || !dados.config.chat.abas) { if (velha) velha.remove(); return; }
    var conta = contagem(), total = Object.keys(dados.contatos).length;
    var abas = '<button type="button" class="fcz-aba' + (!filtroEt && !filtroAba ? ' on' : '') + '" data-filtro="">Tudo <b>' + total + '</b></button>' +
      '<button type="button" class="fcz-aba fcz-aba-fixa" data-top="crm">' + ico('crm', 15) + 'CRM</button>' +
      '<button type="button" class="fcz-aba fcz-aba-fixa" data-top="funil">' + ico('funil', 15) + 'Funil</button>' +
      (dados.abas || []).map(function (a) {
        var on = filtroAba === a.id;
        return '<button type="button" class="fcz-aba' + (on ? ' on' : '') + '" data-aba="' + esc(a.id) + '">' + esc(a.nome) + ' <b>' + contaAba(a) + '</b></button>' + (on ? '<button type="button" class="fcz-aba-ed" data-abaed="' + esc(a.id) + '" title="Editar esta aba" aria-label="Editar esta aba">' + ico('caneta', 13) + '</button>' : '');
      }).join('') +
      '<button type="button" class="fcz-aba fcz-aba-mais" data-top="novaaba">' + ico('mais', 14) + ' Nova aba</button>';
    var et = dados.etiquetas.map(function (e) {
      return '<button type="button" class="fcz-et' + (filtroEt === e.nome ? ' on' : '') + '" style="--cor:' + esc(e.cor) + '" data-filtro="' + esc(e.nome) + '">' + esc(e.nome) + ' <b>' + (conta[e.nome] || 0) + '</b></button>';
    }).join('') + '<button type="button" class="fcz-et fcz-et-mais" data-top="novaet">' + ico('mais', 13) + ' Nova etiqueta</button>';
    var html = '<div class="fcz-abas">' + abas + '</div><div class="fcz-etqs">' + et + '</div>';
    if (!velha || velha.parentNode !== side) {
      if (velha) velha.remove();
      velha = document.createElement('div'); velha.id = 'fcz-barra';
      velha.onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.top) { ({ crm: telaCRM, funil: telaFunil, novaaba: function () { telaAba(''); }, novaet: telaNovaEtiqueta })[b.dataset.top](); return; }
        if (b.dataset.abaed) { telaAba(b.dataset.abaed); return; }
        if (b.dataset.aba !== undefined) { filtroAba = b.dataset.aba; filtroEt = ''; }
        else if (b.dataset.filtro !== undefined) { filtroEt = b.dataset.filtro; filtroAba = ''; }
        atualizarBarra(); desenharBarraEsq(); marcarLista();
      };
      side.insertBefore(velha, side.firstChild);
    }
    if (velha._h !== html) { velha.innerHTML = html; velha._h = html; }
  }
  function chipsEtiquetas(sel) {
    return dados.etiquetas.map(function (e) { return '<button type="button" class="fcz-chip' + (sel.indexOf(e.nome) > -1 ? ' on' : '') + '" style="--cor:' + esc(e.cor) + '" data-e="' + esc(e.nome) + '">' + esc(e.nome) + '</button>'; }).join('');
  }
  function telaAba(id) {
    var a = id ? abaDe(id) : null, sel = a ? a.etiquetas.slice() : [];
    abrirModal(a ? 'Editar aba' : 'Nova aba', 'pasta', function (c) {
      c.innerHTML = '<p class="fcz-dica">Uma aba junta várias etiquetas. Ao clicar nela, a lista mostra só as conversas que têm alguma dessas etiquetas.</p>' +
        '<input class="fcz-campo" id="fcz-abn" placeholder="Nome da aba (ex.: Quentes)" value="' + esc(a ? a.nome : '') + '">' +
        '<p class="fcz-rot">Etiquetas da aba</p><div class="fcz-chips" id="fcz-abe">' + chipsEtiquetas(sel) + '</div>' +
        '<div class="fcz-linha" style="margin-top:14px"><button type="button" class="fcz-btn" id="fcz-abs">Salvar aba</button>' + (a ? '<button type="button" class="fcz-btn fcz-linha2" id="fcz-abx">Apagar aba</button>' : '') + '</div>';
      el('#fcz-abe').onclick = function (e) {
        var b = e.target.closest('[data-e]'); if (!b) return;
        var i = sel.indexOf(b.dataset.e); if (i > -1) sel.splice(i, 1); else sel.push(b.dataset.e);
        b.classList.toggle('on', i < 0);
      };
      el('#fcz-abs').onclick = function () {
        var nome = el('#fcz-abn').value.trim();
        if (!nome) { aviso('Dê um nome para a aba.'); return; }
        if (!sel.length) { aviso('Marque pelo menos uma etiqueta.'); return; }
        if (!Array.isArray(dados.abas)) dados.abas = [];
        if (a) { a.nome = nome; a.etiquetas = sel; } else { var n = { id: 'ab' + novoId(), nome: nome, etiquetas: sel }; dados.abas.push(n); filtroAba = n.id; filtroEt = ''; }
        salvar(); fecharModal(); atualizarBarra(); marcarLista(); aviso('Aba salva.');
      };
      var x = el('#fcz-abx'); if (x) x.onclick = function () {
        if (!confirmar('Apagar a aba "' + a.nome + '"? As etiquetas continuam.', x)) return;
        dados.abas = dados.abas.filter(function (y) { return y.id !== a.id; }); if (filtroAba === a.id) filtroAba = '';
        salvar(); fecharModal(); atualizarBarra(); marcarLista();
      };
      focar('#fcz-abn');
    });
  }
  var CORES_ET = ['#E0533F', '#E3A13F', '#C9A96E', '#9AA05A', '#25D366', '#2BB3A3', '#3F8FE0', '#6FA8D8', '#8E6FD8', '#D86FA8'];
  function telaNovaEtiqueta() {
    var cor = CORES_ET[4];
    abrirModal('Nova etiqueta', 'etiqueta', function (c) {
      c.innerHTML = '<input class="fcz-campo" id="fcz-etn" placeholder="Nome da etiqueta (ex.: Quente)">' +
        '<p class="fcz-rot">Cor</p><div class="fcz-cores" id="fcz-etc">' + CORES_ET.map(function (k) { return '<button type="button" class="fcz-cor' + (k === cor ? ' on' : '') + '" data-c="' + k + '" style="--cor:' + k + '" aria-label="Cor ' + k + '"></button>'; }).join('') + '<input type="color" id="fcz-etp" value="' + cor + '" aria-label="Outra cor"></div>' +
        '<label class="fcz-opc"><input type="checkbox" id="fcz-etf"> Faz parte do funil (vira uma coluna)</label>' +
        (conversaAtual() ? '<label class="fcz-opc"><input type="checkbox" id="fcz-eta" checked> Já colocar em ' + esc(conversaAtual()) + '</label>' : '') +
        '<button type="button" class="fcz-btn" id="fcz-ets" style="margin-top:12px">Criar etiqueta</button>';
      el('#fcz-etc').onclick = function (e) {
        var b = e.target.closest('[data-c]'); if (!b) return; cor = b.dataset.c; el('#fcz-etp').value = cor;
        c.querySelectorAll('.fcz-cor').forEach(function (x) { x.classList.toggle('on', x === b); });
      };
      el('#fcz-etp').oninput = function () { cor = this.value; c.querySelectorAll('.fcz-cor').forEach(function (x) { x.classList.remove('on'); }); };
      el('#fcz-ets').onclick = function () {
        var nome = el('#fcz-etn').value.trim();
        if (!nome) { aviso('Dê um nome para a etiqueta.'); return; }
        if (dados.etiquetas.some(function (e) { return e.nome.toLowerCase() === nome.toLowerCase(); })) { aviso('Já existe uma etiqueta com esse nome.'); return; }
        var n = { nome: nome, cor: cor }; if (el('#fcz-etf').checked) n.funil = true;
        dados.etiquetas.push(n);
        var ap = el('#fcz-eta'); if (ap && ap.checked) { var f = ficha(conversaAtual()); f.etiquetas.push(nome); f.atualizado = Date.now(); }
        salvar(); fecharModal(); atualizarBarra(); atualizarSelo(); marcarLista(); aviso('Etiqueta criada.');
      };
      focar('#fcz-etn');
    });
  }

  function cadAtivasHtml(nome) {
    return (dados.cadencias || []).map(function (c) { var n = pendentesCad(c.id, nome).length; return n ? '<div class="fcz-cadativa"><span>' + esc(c.nome) + ': ' + n + ' lembrete(s)</span><button type="button" class="fcz-mini" data-cadx="' + esc(c.id) + '">Cancelar</button></div>' : ''; }).join('');
  }
  /* ================= 2.12.0: busca rápida (Ctrl+K), simulador de financiamento, cadências de follow-up ================= */
  Object.assign(P, {
    wcalc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
    wcadencia: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5"/>'
  });

  /* ---------- Busca rápida: contatos, respostas, fluxos, etiquetas e telas num lugar só ---------- */
  function itensPaleta() {
    var tel = [
      ['CRM (contatos)', 'crm', telaCRM], ['Funil CRM', 'funil', telaFunil], ['Central de agendamentos', 'agenda', telaAgenda],
      ['Fluxo de mensagens', 'fluxo', telaFluxos], ['Follow up', 'follow', telaFollow], ['Imóveis do site', 'casa', telaImoveis],
      ['Painel de resultados', 'grafico', telaPainelRes], ['Status do WhatsApp', 'statusic', telaStatus],
      ['Simulador de financiamento', 'wcalc', telaSimulador], ['Cadências de follow-up', 'wcadencia', telaCadencias],
      ['Links', 'link', telaLinks], ['Iniciar uma conversa', 'nova', telaIniciar], ['Configurações', 'engrenagem', function () { abrirConfig('geral'); }],
      ['Respostas rápidas (painel)', 'raio', function () { abrirDir('respostas'); }], ['Notas do contato', 'nota', function () { abrirDir('notas'); }]
    ].map(function (t) { return { g: 'Telas', t: t[0], s: '', ico: t[1], run: t[2] }; });
    var it = tel.slice();
    Object.keys(dados.contatos).forEach(function (n) {
      var f = dados.contatos[n];
      it.push({ g: 'Contatos', t: n, s: (f.etiquetas || []).join(', ') + (f.imovel ? ' · ' + f.imovel : ''), ico: 'user', at: f.atualizado || 0, run: function () { abrirConversa(n); } });
    });
    dados.respostas.forEach(function (r) { it.push({ g: 'Respostas', t: '/' + r.atalho, s: resumoResp(r), ico: tipoDe(r.tipo).ico, run: function () { if (!conversaAtual()) { aviso('Abra uma conversa para usar a resposta.'); return; } usarResposta(r); } }); });
    dados.fluxos.forEach(function (fl) { it.push({ g: 'Fluxos', t: fl.nome, s: (fl.passos || []).length + ' passo(s)', ico: 'fluxo', run: function () { var n = conversaAtual(); if (n && (fl.passos || []).length) rodarFluxo(fl, n); else telaFluxos(); } }); });
    dados.etiquetas.forEach(function (e) { it.push({ g: 'Etiquetas', t: e.nome, s: 'Mostrar só estas conversas', ico: 'etiqueta', run: function () { filtroEt = e.nome; filtroAba = ''; atualizarBarra(); desenharBarraEsq(); marcarLista(); } }); });
    (dados.cadencias || []).forEach(function (c) { it.push({ g: 'Cadências', t: 'Aplicar: ' + c.nome, s: (c.passos || []).length + ' lembretes', ico: 'wcadencia', run: function () { var n = conversaAtual(); if (!n) { aviso('Abra uma conversa primeiro.'); return; } aviso('Cadência aplicada: ' + aplicarCadencia(c, n) + ' lembretes.'); } }); });
    return it;
  }
  function abrirPaleta() {
    var velha = el('#fcz-paleta'); if (velha) { velha.remove(); return; }
    var pop = el('#fcz-pop'); if (pop) pop.remove();
    var p = document.createElement('div'); p.id = 'fcz-paleta';
    p.innerHTML = '<div class="fcz-pl-caixa" role="dialog" aria-label="Busca rápida"><div class="fcz-pl-campo">' + ico('lupa', 18) + '<input id="fcz-pl-q" placeholder="Buscar contato, resposta, fluxo ou tela" autocomplete="off" aria-label="Buscar"><kbd>Esc</kbd></div><div class="fcz-pl-lista" id="fcz-pl-l" role="listbox"></div><div class="fcz-pl-rodape">↑ ↓ escolher, Enter abrir. Ctrl+K abre e fecha.</div></div>';
    document.body.appendChild(p);
    var todos = itensPaleta(), sel = 0, lista = [], q = el('#fcz-pl-q');
    function filtrar() {
      var termos = semAcento(q.value).split(/\s+/).filter(Boolean);
      if (!termos.length) {
        var rec = todos.filter(function (x) { return x.g === 'Contatos'; }).sort(function (a, b) { return b.at - a.at; }).slice(0, 5);
        lista = rec.concat(todos.filter(function (x) { return x.g === 'Telas'; }).slice(0, 8));
      } else {
        lista = todos.map(function (x) {
          var alvo = semAcento(x.t + ' ' + x.s + ' ' + x.g);
          if (!termos.every(function (t) { return alvo.indexOf(t) > -1; })) return null;
          return { x: x, pt: semAcento(x.t).indexOf(termos[0]) === 0 ? 0 : semAcento(x.t).indexOf(termos[0]) > -1 ? 1 : 2 };
        }).filter(Boolean).sort(function (a, b) { return a.pt - b.pt; }).slice(0, 30).map(function (o) { return o.x; });
        var ordem = []; lista.forEach(function (x) { if (ordem.indexOf(x.g) < 0) ordem.push(x.g); });
        lista = ordem.reduce(function (ac, g) { return ac.concat(lista.filter(function (x) { return x.g === g; })); }, []);
      }
      sel = 0; pintar();
    }
    function pintar() {
      var g = '';
      el('#fcz-pl-l').innerHTML = lista.length ? lista.map(function (x, i) {
        var cab = x.g !== g ? '<p class="fcz-pl-g">' + esc(x.g) + '</p>' : ''; g = x.g;
        return cab + '<button type="button" role="option" class="fcz-pl-i' + (i === sel ? ' on' : '') + '" data-i="' + i + '">' + ico(x.ico, 17) + '<span><b>' + esc(x.t) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</span></button>';
      }).join('') : '<p class="fcz-pl-vazio">Nada encontrado. Tente outro nome.</p>';
      var on = el('#fcz-pl-l .on'); if (on) on.scrollIntoView({ block: 'nearest' });
    }
    function rodar(i) { var x = lista[i]; if (!x) return; p.remove(); setTimeout(x.run, 0); }
    q.oninput = filtrar;
    q.onkeydown = function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(lista.length - 1, sel + 1); pintar(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); pintar(); }
      else if (e.key === 'Enter') { e.preventDefault(); rodar(sel); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); p.remove(); }
    };
    p.onclick = function (e) { var b = e.target.closest('[data-i]'); if (b) rodar(+b.dataset.i); else if (e.target === p) p.remove(); };
    filtrar(); q.focus();
  }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); abrirPaleta(); }
  }, true);

  /* ---------- Simulador de financiamento (estimativa: taxa e seguros quem informa é você, conforme o banco) ---------- */
  function calcFin(s) {
    var P0 = Math.max(0, s.valor - s.entrada), n = Math.max(1, Math.round(s.prazo)), i = Math.pow(1 + s.taxa / 100, 1 / 12) - 1, ex = s.extras || 0, r = { P: P0, n: n, i: i, ex: ex };
    if (s.sistema === 'sac') {
      var am = P0 / n; r.p1 = am + P0 * i + ex; r.pn = am + am * i + ex; r.total = P0 + i * P0 * (n + 1) / 2 + ex * n;
    } else {
      var pm = i > 0 ? P0 * i / (1 - Math.pow(1 + i, -n)) : P0 / n; r.p1 = r.pn = pm + ex; r.total = (pm + ex) * n;
    }
    r.juros = r.total - P0 - ex * n; r.renda = r.p1 / 0.3; r.pct = s.valor ? s.entrada / s.valor * 100 : 0;
    return r;
  }
  function resumoSim(s, r) {
    return 'Segue a simulação, {nome}. É uma estimativa, sujeita à aprovação e às taxas do banco:\n' +
      'Imóvel: ' + reais(s.valor) + '\nEntrada: ' + reais(s.entrada) + ' (' + r.pct.toFixed(0) + '%)\nFinanciado: ' + reais(r.P) + '\n' +
      'Prazo: ' + r.n + ' meses (' + (r.n / 12).toFixed(r.n % 12 ? 1 : 0).replace('.', ',') + ' anos), tabela ' + (s.sistema === 'sac' ? 'SAC' : 'Price') + '\n' +
      (s.sistema === 'sac' ? '1ª parcela: ' + reais(r.p1) + '\nÚltima parcela: ' + reais(r.pn) : 'Parcela: ' + reais(r.p1)) + '\n' +
      'Renda familiar sugerida: ' + reais(r.renda);
  }
  function telaSimulador() {
    var s = Object.assign({ valor: 500000, entrada: 100000, prazo: 360, taxa: 11, sistema: 'price', extras: 0, comissao: 6 }, dados.simulador || {});
    function pct(t) { return Math.max(0, parseFloat(String(t).replace(/[^\d,.]/g, '').replace(',', '.')) || 0); }
    function br(v) { return String(v).replace('.', ','); }
    function campo(id, rot, v) { return '<label class="fcz-simc"><span>' + rot + '</span><input class="fcz-campo" id="' + id + '" inputmode="decimal" value="' + esc(br(v)) + '"></label>'; }
    abrirModal('Simulador de financiamento', 'wcalc', function (c) {
      c.innerHTML = '<div class="fcz-2col"><div>' + campo('fcz-s-valor', 'Valor do imóvel (R$)', s.valor) + campo('fcz-s-entrada', 'Entrada (R$)', s.entrada) +
        '<div class="fcz-linha"><div style="flex:1">' + campo('fcz-s-prazo', 'Prazo (meses)', s.prazo) + '</div><div style="flex:1">' + campo('fcz-s-taxa', 'Juros (% ao ano)', s.taxa) + '</div></div>' +
        campo('fcz-s-extras', 'Seguros e taxas por mês (R$)', s.extras) +
        '<label class="fcz-simc"><span>Tabela</span><select class="fcz-campo" id="fcz-s-sis"><option value="price"' + (s.sistema === 'price' ? ' selected' : '') + '>Price (parcela fixa)</option><option value="sac"' + (s.sistema === 'sac' ? ' selected' : '') + '>SAC (parcela cai todo mês)</option></select></label>' +
        campo('fcz-s-com', 'Comissão (%)', s.comissao) +
        '<p class="fcz-dica">Taxa e seguros você coloca conforme a simulação do banco do cliente. O resultado é uma estimativa e não substitui a análise de crédito.</p></div><div><div id="fcz-s-res"></div><div class="fcz-linha"><button type="button" class="fcz-btn" id="fcz-s-pr">Pôr resumo na conversa</button><button type="button" class="fcz-btn fcz-linha2" id="fcz-s-cp">Copiar</button></div></div></div>';
      function ler() {
        s.valor = soValor(el('#fcz-s-valor').value); s.entrada = soValor(el('#fcz-s-entrada').value); s.prazo = soValor(el('#fcz-s-prazo').value) || 1;
        s.taxa = Math.min(100, pct(el('#fcz-s-taxa').value)); s.extras = soValor(el('#fcz-s-extras').value); s.sistema = el('#fcz-s-sis').value; s.comissao = pct(el('#fcz-s-com').value);
      }
      function mostrar() {
        ler(); var r = calcFin(s), av = [];
        if (s.entrada >= s.valor) av.push('A entrada cobre todo o valor: não há financiamento.');
        else if (r.pct < 20) av.push('Entrada abaixo de 20%: muitos bancos pedem entrada maior.');
        if (r.n > 420) av.push('Prazo acima de 35 anos: a maioria dos bancos não aceita.');
        el('#fcz-s-res').innerHTML = '<div class="fcz-lcd"><small>' + (s.sistema === 'sac' ? '1ª parcela' : 'Parcela mensal') + '</small><b>' + reais(r.p1) + '</b>' + (s.sistema === 'sac' ? '<small>Última parcela ' + reais(r.pn) + '</small>' : '') + '</div>' +
          '<div class="fcz-simg"><div><small>Financiado</small><b>' + reais(r.P) + '</b></div><div><small>Entrada</small><b>' + r.pct.toFixed(0) + '%</b></div><div><small>Total pago</small><b>' + reais(r.total) + '</b></div><div><small>Juros no total</small><b>' + reais(r.juros) + '</b></div><div><small>Renda sugerida</small><b>' + reais(r.renda) + '</b></div><div><small>Comissão ' + br(s.comissao) + '%</small><b>' + reais(s.valor * s.comissao / 100) + '</b></div></div>' +
          av.map(function (a) { return '<p class="fcz-sim-av">' + esc(a) + '</p>'; }).join('') +
          '<p class="fcz-dica">Renda sugerida: parcela de até 30% da renda familiar.</p>';
        el('#fcz-s-pr').onclick = function () { if (escreverNaCaixa(montarTexto(resumoSim(s, r)), true)) { fecharModal(); aviso('Resumo colocado. Confira e envie.'); } };
        el('#fcz-s-cp').onclick = function () { copiar(montarTexto(resumoSim(s, r))); };
      }
      c.oninput = mostrar; c.onchange = function () { ler(); dados.simulador = Object.assign({}, s); salvar(); };
      mostrar();
    }, true);
  }

  /* ---------- Cadências: sequência de lembretes de follow-up. Só cria lembretes na Caixa; nada é enviado sozinho ---------- */
  var cadSel = 0;
  function cadPorId(id) { return (dados.cadencias || []).filter(function (c) { return c.id === id; })[0]; }
  function pendentesCad(id, nome) { return dados.agendados.filter(function (a) { return a.cad === id && !a.feito && (!nome || a.nome === nome); }); }
  function cancelarCadencia(id, nome) {
    var n = pendentesCad(id, nome).length;
    dados.agendados = dados.agendados.filter(function (a) { return !(a.cad === id && !a.feito && a.nome === nome); });
    salvar(); sinal(); return n;
  }
  function aplicarCadencia(cad, nome) {
    cancelarCadencia(cad.id, nome);
    var hora = cad.hora || '09:00', k = 0;
    (cad.passos || []).forEach(function (p, i) {
      if (!p.texto) return;
      dados.agendados.push({ id: 'ag' + novoId() + i, nome: nome, texto: p.texto, quando: maisDias(+p.dias || 0) + 'T' + hora, feito: false, cad: cad.id }); k++;
    });
    var f = ficha(nome), num = soNumero(nome); if (ehNumero(nome) && num.length >= 12) f.tel = num;
    f.atualizado = Date.now(); salvar(); sinal(); redesenhar();
    return k;
  }
  function cadPorEtiqueta(nome, etiqueta) {
    if (!etiqueta) return;
    setTimeout(function () {
      (dados.cadencias || []).forEach(function (c) {
        if (c.etiqueta !== etiqueta || pendentesCad(c.id, nome).length) return;
        aviso('Cadência "' + c.nome + '" começou para ' + nome + ': ' + aplicarCadencia(c, nome) + ' lembretes.');
      });
    }, 0);
  }
  function telaCadencias() {
    abrirModal('Cadências de follow-up', 'wcadencia', function (c) {
      var L = dados.cadencias; if (cadSel >= L.length) cadSel = Math.max(0, L.length - 1);
      var cd = L[cadSel], nome = conversaAtual();
      var ed = cd ? '<div class="fcz-fxcab"><input class="fcz-campo" data-cn value="' + esc(cd.nome) + '" aria-label="Nome da cadência"><button type="button" class="fcz-ri" id="fcz-cadexc" title="Apagar esta cadência" aria-label="Apagar esta cadência">' + ico('x', 18) + '</button></div>' +
        '<p class="fcz-dica">Cada passo vira um lembrete na Caixa de entrada, no dia marcado. Você abre, confere e envia. Nada sai sozinho.</p>' +
        '<div class="fcz-linha"><label class="fcz-simc" style="flex:2"><span>Começa sozinha quando a etiqueta for colocada</span><select class="fcz-campo" data-ce><option value="">Não começar sozinha</option>' + dados.etiquetas.map(function (e) { return '<option value="' + esc(e.nome) + '"' + (cd.etiqueta === e.nome ? ' selected' : '') + '>' + esc(e.nome) + '</option>'; }).join('') + '</select></label>' +
        '<label class="fcz-simc" style="flex:1"><span>Hora do lembrete</span><input type="time" class="fcz-campo" data-chora value="' + esc(cd.hora || '09:00') + '"></label></div>' +
        (cd.passos || []).map(function (p, i) {
          return '<div class="fcz-cadp"><label class="fcz-fxesp" title="Dias depois de aplicar">' + ico('wespera', 14) + 'em <input type="number" min="0" max="365" data-cd="' + i + '" value="' + (+p.dias || 0) + '"> dia(s)</label>' +
            '<textarea class="fcz-campo" rows="2" data-ct="' + i + '" placeholder="Mensagem. Pode usar {nome}, {bomdia}, {imovel}, {link}.">' + esc(p.texto || '') + '</textarea><button type="button" class="fcz-ri" data-cdel="' + i + '" title="Tirar este passo" aria-label="Tirar este passo">' + ico('x', 16) + '</button></div>';
        }).join('') +
        '<button type="button" class="fcz-btn fcz-linha2" id="fcz-cadnp">' + ico('mais', 16) + ' Novo passo</button>' +
        (nome ? '<button type="button" class="fcz-btn" id="fcz-cadap">Aplicar em ' + esc(nome) + '</button>' + (pendentesCad(cd.id, nome).length ? '<button type="button" class="fcz-btn fcz-linha2" id="fcz-cadcn">Cancelar os ' + pendentesCad(cd.id, nome).length + ' lembretes de ' + esc(nome) + '</button>' : '') : '<p class="fcz-dica">Abra uma conversa para aplicar esta cadência a um contato.</p>') : '<p class="fcz-vaziog"><b>Nenhuma cadência</b>Clique em Nova cadência.</p>';
      c.innerHTML = '<div class="fcz-fx"><div class="fcz-fxlado">' + L.map(function (x, i) {
        return '<button type="button" class="fcz-fxit' + (i === cadSel ? ' on' : '') + '" data-csel="' + i + '">' + ico('wcadencia', 16) + '<span>' + esc(x.nome) + '</span><small>' + (x.passos || []).length + '</small></button>';
      }).join('') + '<button type="button" class="fcz-fxnovo" id="fcz-cadnova">' + ico('mais', 16) + ' Nova cadência</button></div><div class="fcz-fxmesa">' + ed + '</div></div>';
      c.onclick = function (e) {
        var cd = dados.cadencias[cadSel], b, nome = conversaAtual();
        if ((b = e.target.closest('[data-csel]'))) { cadSel = +b.dataset.csel; redesenhar(); return; }
        if (e.target.closest('#fcz-cadnova')) { dados.cadencias.push({ id: 'cad' + novoId(), nome: 'Nova cadência', etiqueta: '', hora: '09:00', passos: [{ dias: 1, texto: 'Oi {nome}, {bomdia}! Tudo bem?' }] }); cadSel = dados.cadencias.length - 1; salvar(); redesenhar(); return; }
        if (!cd) return;
        if (e.target.closest('#fcz-cadnp')) { var ult = cd.passos.length ? +cd.passos[cd.passos.length - 1].dias || 0 : 0; cd.passos.push({ dias: ult + 2, texto: '' }); salvar(); redesenhar(); return; }
        if ((b = e.target.closest('[data-cdel]'))) { cd.passos.splice(+b.dataset.cdel, 1); salvar(); redesenhar(); return; }
        if ((b = e.target.closest('#fcz-cadexc'))) { if (!confirmar('Apagar a cadência "' + cd.nome + '"? Os lembretes já criados continuam.', b)) return; dados.cadencias.splice(cadSel, 1); cadSel = 0; salvar(); redesenhar(); return; }
        if (e.target.closest('#fcz-cadap') && nome) { aviso('Cadência aplicada: ' + aplicarCadencia(cd, nome) + ' lembretes na Caixa.'); return; }
        if (e.target.closest('#fcz-cadcn') && nome) { aviso(cancelarCadencia(cd.id, nome) + ' lembretes cancelados.'); redesenhar(); }
      };
      c.onchange = function (e) {
        var cd = dados.cadencias[cadSel], t = e.target; if (!cd) return;
        if (t.dataset.cn !== undefined) { cd.nome = t.value.trim() || 'Cadência'; salvar(); redesenhar(); return; }
        if (t.dataset.ce !== undefined) cd.etiqueta = t.value;
        if (t.dataset.chora !== undefined) cd.hora = t.value || '09:00';
        if (t.dataset.cd !== undefined) cd.passos[+t.dataset.cd].dias = Math.max(0, Math.min(365, +t.value || 0));
        if (t.dataset.ct !== undefined) cd.passos[+t.dataset.ct].texto = t.value;
        salvar();
      };
    }, true);
  }

  carregar(function () {
    buscarConteudo(false); setInterval(function () { buscarConteudo(false); }, 30 * 60 * 1000);
    carregarImoveis(function () {});
    criarBarraEsq(); criarPainelDir(); aplicarLayout(); atualizarBarra(); sinal(); copiaAutomatica(); relogio();
    if (dados.config.verVista !== VERSAO) { var antiga = dados.config.verVista; dados.config.verVista = VERSAO; salvar(); setTimeout(function () { aviso(antiga ? 'WFC atualizado: versão ' + VERSAO + ' (antes ' + antiga + ').' : 'WFC versão ' + VERSAO + '.'); }, 2500); }
    try {
      var dep = sessionStorage.getItem('fczap_depois');
      if (dep) { sessionStorage.removeItem('fczap_depois'); var t0 = Date.now(); var iv = setInterval(function () { if (caixaMensagem()) { clearInterval(iv); setTimeout(function () {
        var resto = null; try { resto = JSON.parse(sessionStorage.getItem('fczap_enviar') || 'null'); sessionStorage.removeItem('fczap_enviar'); } catch (e) {}
        escreverNaCaixa(dep, true);
        if (!resto) { aviso('Texto colocado. Confira e envie.'); return; }
        /* contatos para o celular: envia sozinho na conversa com ele mesmo */
        var fila = resto.slice();
        (function envia() { setTimeout(function () { clicarEnviar(); if (fila.length) { setTimeout(function () { escreverNaCaixa(fila.shift(), true); envia(); }, 1500); } else aviso('Pronto! Os contatos foram para o seu WhatsApp. No celular, toque no link.'); }, 900); })();
      }, 800); } else if (Date.now() - t0 > 60000) clearInterval(iv); }, 500); }
    } catch (e) {}
    setInterval(relogio, 1000);
    window.addEventListener('resize', botoesConversa);
    setInterval(function () { sinal(); copiaAutomatica(); }, 30000);
  });
})();
