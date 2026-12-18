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

  var VERSAO = '2.9.1';
  var ROBO = 'https://ephemeral-kitten-41b175.netlify.app/.netlify/functions/whatsapp-robo';
  var MEU_NUMERO = '5511993509109';
  /* Mensagens rápidas e fluxos que o Claude mantém no repositório (sem chave, só texto público) */
  var CONTEUDO = 'https://serfico21-arch.github.io/central_fcosta/extensao-whatsapp/zap-conteudo.json';
  var SITE_IMOVEL = 'https://fcostacorretor.com/imovel.html?id=';
  var LARG_DIR = 340;
  /* imóveis publicados no site (Firebase, leitura pública; só leitura) */
  var FB_IMOVEIS = 'https://fcosta2026-847c3-default-rtdb.firebaseio.com/fcosta_imoveis.json';

  /* ---------- funções que podem ser ligadas e desligadas ---------- */
  var MENU = [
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

  var PADRAO = {
    respostas: [
      { atalho: 'oi', cat: 'Atendimento', texto: 'Olá {nome}! Aqui é o Sérgio Costa, corretor de imóveis (CRECI-SP 294791-F). Como posso te ajudar?' },
      { atalho: 'imoveis', cat: 'Imóveis', texto: 'Veja os imóveis que tenho disponíveis: https://fcostacorretor.com/comprar.html\nSe algum te interessar, me fala o código que eu te passo todos os detalhes.' },
      { atalho: 'imovel', cat: 'Imóveis', texto: '{nome}, segue o imóvel {imovel} com fotos e valores:\n{link}\nQuer marcar uma visita?' },
      { atalho: 'visita', cat: 'Visitas', texto: '{nome}, vamos marcar a visita? Me diga o melhor dia e horário para você.' },
      { atalho: 'vender', cat: 'Proprietário', texto: 'Quer vender ou alugar seu imóvel? Me mande o endereço, o valor que deseja e algumas fotos. Eu faço a avaliação sem compromisso.' },
      { atalho: 'docs', cat: 'Documentação', texto: 'Para dar andamento, preciso destes documentos:\n- RG e CPF\n- Comprovante de residência\n- Comprovante de renda\n- Certidão de estado civil' },
      { atalho: 'retorno', cat: 'Atendimento', texto: 'Oi {nome}, tudo bem? Passando para saber se ainda procura imóvel. Posso te ajudar?' },
      { atalho: 'obrigado', cat: 'Atendimento', texto: 'Obrigado pelo contato, {nome}! Qualquer dúvida estou à disposição. Sérgio Costa, CRECI-SP 294791-F.' }
    ],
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
    contatos: {},  /* nome -> { etiquetas:[], nota, lembrete, imovel, tel, status, fixo, atualizado } */
    agendados: [],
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
    return t.replace(/\{imovel\}/g, cod)
      .replace(/\{link\}/g, im ? linkImovel(im) : cod ? SITE_IMOVEL + encodeURIComponent(cod) : 'https://fcostacorretor.com/comprar.html')
      .replace(/\s+([!,.?])/g, '$1').replace(/ {2,}/g, ' ');
  }
  function usarResposta(r) {
    if (escreverNaCaixa(montarTexto(r.texto))) { dados.usos[r.atalho] = (dados.usos[r.atalho] || 0) + 1; salvar(); aviso('Texto colocado. Confira e envie.'); }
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
      MENU.filter(function (x) { return m[x.k]; }).map(function (x) { return botao('fcz-eb' + (x.k === 'filtro' && filtroEt ? ' on' : ''), x.ico, x.nome, x.k); }).join('') +
      '<span class="fcz-esp"></span>' +
      '<button type="button" class="fcz-eb" data-acao="caixa" title="Notificações e lembretes" aria-label="Notificações e lembretes">' + ico('sino') + '<span id="fcz-bolinha" hidden></span></button>' +
      '<button type="button" class="fcz-eb" data-acao="chatbot" title="Chatbot FCosta (responder sozinho)" aria-label="Chatbot FCosta">' + ico('robo') + '<span id="fcz-robo-on" class="fcz-robo-on"' + (dados.config.chatbot ? '' : ' hidden') + '>ON</span></button>' +
      botao('fcz-eb', 'engrenagem', 'Configurações', 'config') +
      '<button type="button" class="fcz-avatar" data-acao="perfilmeu" title="Meu perfil">SC</button>' +
      '<small class="fcz-ver" title="Versão do WFC">v' + VERSAO + '</small>';
    sinal();
  }
  function acaoMenu(k, x) {
    if (k === 'painel') { dados.config.dirAberto = !dados.config.dirAberto; salvar(); aplicarLayout(); return; }
    if (k === 'caixa') { abrirDir('caixa'); return; }
    if (k === 'config') { abrirConfig('geral'); return; }
    if (k === 'chatbot') { abrirConfig('chatbot'); return; }
    if (k === 'perfilmeu') { abrirConfig('perfil'); return; }
    if (k === 'resposta') { abrirDir('respostas'); return; }
    if (k === 'filtro') { menuFiltro(x); return; }
    ({ crm: telaCRM, funil: telaFunil, agenda: telaAgenda, fluxo: telaFluxos, follow: telaFollow, imoveis: telaImoveis, robo: telaRobo, links: telaLinks, iniciar: telaIniciar, google: telaGoogle, painelres: telaPainelRes, status: telaStatus, webhook: telaWebhook })[k]();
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
          if (ped.quer === 'aluguel' && (fc.etiquetas || []).indexOf('Lead de locação') < 0) { fc.etiquetas = (fc.etiquetas || []).concat('Lead de locação'); }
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
    var hl = CHAT_LADO.filter(function (x) { return c[x.k]; }).map(function (x) { return botao('fcz-lb', x.ico, x.nome, x.k); }).join('');
    if (lado._h !== hl) { lado.innerHTML = hl; lado._h = hl; }
    var hb = CHAT_BAIXO.filter(function (x) { return c[x.k]; }).map(function (x) { return botao('fcz-bb' + (x.k === 'assinatura' && dados.config.assinatura ? ' on' : ''), x.ico, x.nome, x.k); }).join('');
    if (baixo._h !== hb) { baixo.innerHTML = hb; baixo._h = hb; }
    lado.hidden = !hl; baixo.hidden = !hb; raio.hidden = !c.respb;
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
      if (i > -1) f.etiquetas.splice(i, 1); else f.etiquetas.push(v);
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
    }).join(''), function (v) { filtroEt = v; el('#fcz-pop').remove(); desenharBarraEsq(); atualizarBarra(); marcarLista(); aviso(v ? 'Mostrando só "' + v + '". As outras conversas ficam apagadas.' : 'Mostrando todas.'); });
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
      fi.etiquetas = [].map.call(c.querySelectorAll('.fcz-chip.on'), function (b) { return b.dataset.et; });
      var antes = (dados.contatos[nome] && dados.contatos[nome].etiquetas || []).join('|');
      fi.valor = soValor(el('#fcz-valor').value);
      fi.lembrete = el('#fcz-lem').value; fi.imovel = el('#fcz-imv').value.trim().toUpperCase(); fi.atualizado = Date.now();
      var num = soNumero(nome); if (ehNumero(nome) && num.length >= 12) fi.tel = num;
      limparFicha(nome); salvar(); atualizarSelo(); atualizarBarra(); sinal();
      if (fi.etiquetas.join('|') !== antes) webhook('etiqueta', nome);
    }
    el('#fcz-salvar').onclick = function () { gravar(); aviso('Contato salvo.'); };
    el('#fcz-imvmand').onclick = function () {
      gravar(); if (!el('#fcz-imv').value.trim()) { aviso('Escreva o código do imóvel.'); return; }
      var r = dados.respostas.filter(function (x) { return x.atalho === 'imovel'; })[0];
      if (escreverNaCaixa(montarTexto(r ? r.texto : '{nome}, segue o imóvel {imovel}: {link}', nome))) aviso('Texto colocado. Confira e envie.');
    };
    el('#fcz-agendar').onclick = function () { gravar(); telaAgenda(nome); };
    el('#fcz-gcal').onclick = function () { gravar(); googleAgenda(nome); };
  }

  /* ---------- painel direito: Respostas rápidas ---------- */
  var filtroResp = 'tudo', catResp = '', abertas = {};
  function dirRespostas(c) {
    var cats = [];
    dados.respostas.forEach(function (r) { if (cats.indexOf(r.cat || 'Sem categoria') < 0) cats.push(r.cat || 'Sem categoria'); });
    if (!catResp || cats.indexOf(catResp) < 0) catResp = cats[0] || '';
    c.innerHTML = '<div class="fcz-linha"><div class="fcz-busca">' + ico('lupa', 16) + '<input id="fcz-busca" placeholder="Pesquisar resposta rápida"></div>' +
      '<button type="button" class="fcz-quad" id="fcz-nova" title="Nova resposta" aria-label="Nova resposta">' + ico('mais', 18) + '</button></div>' +
      '<div class="fcz-filtros"><button type="button" data-f="tudo">Tudo</button><button type="button" data-f="cat">Por categoria</button><button type="button" data-f="mais">Mais usadas</button></div>' +
      '<select class="fcz-campo" id="fcz-cat" ' + (filtroResp === 'cat' ? '' : 'hidden') + '>' + cats.map(function (k) { return '<option' + (k === catResp ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select>' +
      '<div id="fcz-lista"></div>' +
      '<div id="fcz-form" hidden><p class="fcz-rot">Resposta</p><input class="fcz-campo" id="fcz-at" placeholder="Atalho (ex.: oi)">' +
      '<input class="fcz-campo" id="fcz-ct" list="fcz-cats" placeholder="Categoria (ex.: Imóveis)"><datalist id="fcz-cats">' + cats.map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist>' +
      '<textarea class="fcz-campo" id="fcz-tx" rows="5" placeholder="Texto da resposta"></textarea>' +
      '<p class="fcz-dica">{nome} = primeiro nome. {imovel} = código do imóvel do contato. {link} = página do imóvel no site. Na caixa do WhatsApp, digite /atalho e aperte Tab.</p>' +
      '<div class="fcz-linha"><button type="button" class="fcz-btn" id="fcz-add">Salvar</button><button type="button" class="fcz-btn fcz-linha2" id="fcz-canc">Cancelar</button></div></div>';
    c.querySelectorAll('[data-f]').forEach(function (b) { b.classList.toggle('on', b.dataset.f === filtroResp); });
    function lista() {
      var q = el('#fcz-busca').value.toLowerCase();
      var l = dados.respostas.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return (x.r.atalho + ' ' + x.r.texto).toLowerCase().indexOf(q) > -1; });
      if (filtroResp === 'cat') l = l.filter(function (x) { return (x.r.cat || 'Sem categoria') === catResp; });
      if (filtroResp === 'mais') l.sort(function (a, b) { return (dados.usos[b.r.atalho] || 0) - (dados.usos[a.r.atalho] || 0); });
      el('#fcz-lista').innerHTML = l.length ? l.map(function (x) {
        var a = abertas[x.r.atalho];
        return '<div class="fcz-rlin"><span class="fcz-rnome" data-usar="' + x.i + '">' + ico('nota', 16) + '/' + esc(x.r.atalho) + (filtroResp === 'mais' && dados.usos[x.r.atalho] ? ' <small>' + dados.usos[x.r.atalho] + 'x</small>' : '') + '</span>' +
          '<button type="button" class="fcz-ri" data-menu="' + x.i + '" title="Editar ou apagar" aria-label="Editar ou apagar">' + ico('pontos', 18) + '</button>' +
          '<button type="button" class="fcz-ri' + (a ? ' on' : '') + '" data-ver="' + esc(x.r.atalho) + '" title="Ver o texto" aria-label="Ver o texto">' + ico('olho', 18) + '</button>' +
          '<button type="button" class="fcz-ri" data-usar="' + x.i + '" title="Pôr na conversa" aria-label="Pôr na conversa">' + ico('seta', 18) + '</button>' +
          (a ? '<div class="fcz-rtexto">' + esc(montarTexto(x.r.texto)) + '</div>' : '') + '</div>';
      }).join('') : '<p class="fcz-dica">Nenhuma resposta.</p>';
    }
    lista();
    el('#fcz-busca').oninput = lista;
    el('#fcz-cat').onchange = function () { catResp = this.value; lista(); };
    c.querySelector('.fcz-filtros').onclick = function (e) { var b = e.target.closest('[data-f]'); if (!b) return; filtroResp = b.dataset.f; mostrarDir(); };
    function form(r) {
      el('#fcz-form').hidden = false; editando = r || null;
      el('#fcz-at').value = r ? r.atalho : ''; el('#fcz-ct').value = r ? (r.cat || '') : (filtroResp === 'cat' ? catResp : ''); el('#fcz-tx').value = r ? r.texto : '';
      el('#fcz-at').focus();
    }
    el('#fcz-nova').onclick = function () { form(null); };
    el('#fcz-canc').onclick = function () { el('#fcz-form').hidden = true; editando = null; };
    el('#fcz-lista').onclick = function (e) {
      var u = e.target.closest('[data-usar]'), v = e.target.closest('[data-ver]'), m = e.target.closest('[data-menu]');
      if (u) usarResposta(dados.respostas[+u.dataset.usar]);
      if (v) { abertas[v.dataset.ver] = !abertas[v.dataset.ver]; lista(); }
      if (m) {
        var i = +m.dataset.menu;
        menuPop(m, '<button type="button" data-v="ed">Editar</button><button type="button" data-v="del">Apagar</button>', function (op, b) {
          if (op === 'ed') { el('#fcz-pop').remove(); form(dados.respostas[i]); }
          if (op === 'del' && confirmar('Apagar /' + dados.respostas[i].atalho + '?', b)) { dados.respostas.splice(i, 1); salvar(); el('#fcz-pop').remove(); lista(); }
        });
      }
    };
    el('#fcz-add').onclick = function () {
      var at = el('#fcz-at').value.trim().replace(/^\//, '').replace(/\s+/g, ''), tx = el('#fcz-tx').value.trim(), ct = el('#fcz-ct').value.trim() || 'Sem categoria';
      if (!at || !tx) { aviso('Preencha o atalho e o texto.'); return; }
      dados.respostas = dados.respostas.filter(function (r) { return r.atalho !== at && r !== editando; });
      dados.respostas.push({ atalho: at, cat: ct, texto: tx }); editando = null; salvar(); mostrarDir(); aviso('Resposta salva.');
    };
  }
  /* /atalho + Tab */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var cx = caixaMensagem(); if (!cx || !cx.contains(e.target)) return;
    var m = (cx.innerText || '').trim().match(/^\/(\S+)$/); if (!m) return;
    var r = dados.respostas.filter(function (x) { return x.atalho.toLowerCase() === m[1].toLowerCase(); })[0]; if (!r) return;
    e.preventDefault(); e.stopPropagation();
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
      (statusVencido() ? '<div class="fcz-ag"><b>' + ico('statusic', 14) + ' Hora de postar o status</b><span>' + esc((dados.statusDiario.nome || dados.statusDiario.texto || '').slice(0, 80)) + '</span><div class="fcz-linha"><button type="button" class="fcz-mini" data-stabrir="1">Abrir Status</button><button type="button" class="fcz-mini" data-stok="1">Feito hoje</button></div></div>' : '') +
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
    else if (d.stabrir) { telaStatus(); return; }
    else if (d.stok) { dados.statusDiario.ultimo = hoje(); salvar(); }
    else return;
    sinal(); redesenhar();
  }
  function redesenhar() { if (dados.config.dirAberto) mostrarDir(); var m = el('#fcz-modal'); if (m && m._re) m._re(); }
  function sinal() {
    var n = vencidosAgenda().length + lembretesHoje().length + (statusVencido() ? 1 : 0);
    var b = el('#fcz-bolinha'); if (b) { b.hidden = !n; b.textContent = n > 9 ? '9+' : n; }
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
        f.etiquetas = f.etiquetas.filter(function (x) { return nomesEt.indexOf(x) < 0; }); f.etiquetas.push(alvo);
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
  function escolherFluxo(nome) {
    abrirModal('Iniciar um fluxo para ' + nome, 'fluxo', function (c) {
      c.innerHTML = '<p class="fcz-dica">Escolha o roteiro. Cada clique põe aquele passo na caixa da conversa; você confere e envia.</p>' +
        dados.fluxos.map(function (fl, i) {
          return '<div class="fcz-ag"><b>' + esc(fl.nome) + '</b><span>' + fl.passos.length + ' passos</span><div class="fcz-linha">' +
            fl.passos.map(function (p, j) { return '<button type="button" class="fcz-mini" data-fl="' + i + '" data-p="' + j + '" title="' + esc(p) + '">Passo ' + (j + 1) + '</button>'; }).join('') + '</div></div>';
        }).join('');
      c.onclick = function (e) {
        var b = e.target.closest('[data-fl]'); if (!b) return;
        if (escreverNaCaixa(montarTexto(dados.fluxos[+b.dataset.fl].passos[+b.dataset.p], nome), true)) { b.classList.add('on'); aviso('Passo ' + (+b.dataset.p + 1) + ' na caixa. Envie e clique no próximo.'); }
      };
    });
  }
  function telaFluxos() {
    abrirModal('Fluxo', 'fluxo', function (c) {
      c.innerHTML = '<p class="fcz-dica">Roteiros de conversa. Na conversa, use o botão de fluxo (em cima) para ir colocando os passos um por um.</p>' +
        dados.fluxos.map(function (fl, i) {
          return '<div class="fcz-ag"><div class="fcz-linha"><input class="fcz-campo" data-fnome="' + i + '" value="' + esc(fl.nome) + '"><button type="button" class="fcz-mini" data-fdel="' + i + '">Apagar</button></div>' +
            '<textarea class="fcz-campo" rows="' + Math.max(3, fl.passos.length + 1) + '" data-fpassos="' + i + '">' + esc(fl.passos.join('\n')) + '</textarea></div>';
        }).join('') +
        '<p class="fcz-dica">Um passo por linha. Pode usar {nome}, {imovel} e {link}.</p>' +
        '<div class="fcz-linha"><button type="button" class="fcz-btn" id="fcz-fsalvar">Salvar fluxos</button><button type="button" class="fcz-btn fcz-linha2" id="fcz-fnovo">Novo fluxo</button></div>';
      function ler() {
        dados.fluxos.forEach(function (fl, i) {
          fl.nome = el('[data-fnome="' + i + '"]').value.trim() || 'Fluxo';
          fl.passos = el('[data-fpassos="' + i + '"]').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        });
      }
      el('#fcz-fsalvar').onclick = function () { ler(); salvar(); aviso('Fluxos salvos.'); };
      el('#fcz-fnovo').onclick = function () { ler(); dados.fluxos.push({ nome: 'Novo fluxo', passos: ['Olá {nome}!'] }); salvar(); redesenhar(); };
      c.onclick = function (e) { var b = e.target.closest('[data-fdel]'); if (b && confirmar('Apagar este fluxo?', b)) { ler(); dados.fluxos.splice(+b.dataset.fdel, 1); salvar(); redesenhar(); } };
    });
  }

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
    if (dados.statusDiario && dados.statusDiario.ativo && dia >= hoje()) l.push({ t: (dados.statusDiario.hora || '09:00') + ' Status', f: false });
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

  /* ---------- Status: preparar, programar e lembrar de repostar (quem posta é você) ---------- */
  var statusImg = null;
  function telaStatus() {
    abrirModal('Criar status', 'statusic', function (c) {
      var sd = dados.statusDiario || {};
      c.innerHTML = '<p class="fcz-rot">Nome do status (opcional)</p><input class="fcz-campo" id="fcz-stn" placeholder="Ex.: Apartamento Itaim" value="' + esc(sd.nome || '') + '">' +
        '<p class="fcz-rot">Texto (vai junto da foto, ou sozinho)</p><textarea class="fcz-campo" id="fcz-stt" rows="4" placeholder="Ex.: Novo imóvel no site! {link}">' + esc(sd.texto || '') + '</textarea>' +
        '<div class="fcz-linha"><label class="fcz-btn fcz-linha2">Escolher foto<input type="file" id="fcz-stf" accept="image/*" hidden></label><select class="fcz-campo" id="fcz-sti"><option value="">ou um imóvel do site (código)...</option></select></div>' +
        '<div id="fcz-stprev">' + (statusImg ? '<img class="fcz-stimg" src="' + statusImg + '" alt="Foto escolhida">' : '') + '</div>' +
        '<label class="fcz-op"><input type="checkbox" id="fcz-stp"' + (sd.programado ? ' checked' : '') + '> Programar o status</label>' +
        '<div class="fcz-linha"><input class="fcz-campo" type="date" id="fcz-std" value="' + esc(sd.dia || hoje()) + '"><input class="fcz-campo" type="time" id="fcz-sth" value="' + esc(sd.hora || '09:00') + '"></div>' +
        '<label class="fcz-op"><input type="checkbox" id="fcz-str"' + (sd.ativo ? ' checked' : '') + '> Lembrar de repostar a cada 24 horas</label>' +
        '<div class="fcz-linha"><button type="button" class="fcz-btn" id="fcz-stok">Postar agora</button><button type="button" class="fcz-btn fcz-linha2" id="fcz-stsalvar">Salvar programação</button></div>' +
        '<p class="fcz-dica">"Postar agora" copia a foto (ou o texto) e abre o Status do WhatsApp. Lá, clique no + e aperte Ctrl+V. O WFC não posta sozinho (evita bloqueio); na hora marcada o sino avisa.</p>';
      carregarImoveisSel(el('#fcz-sti'));
      el('#fcz-stf').onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { statusImg = r.result; redesenhar(); }; r.readAsDataURL(f); };
      el('#fcz-sti').onchange = function () { var o = this.selectedOptions[0]; if (!o || !o.value) return; statusImg = o.dataset.foto || null; var t = el('#fcz-stt'); if (!t.value) t.value = o.textContent + '\n' + o.dataset.link; ler(); redesenhar(); };
      function ler() { dados.statusDiario = { nome: el('#fcz-stn').value.trim(), texto: el('#fcz-stt').value, programado: el('#fcz-stp').checked, dia: el('#fcz-std').value, hora: el('#fcz-sth').value || '09:00', ativo: el('#fcz-str').checked, ultimo: (dados.statusDiario || {}).ultimo || '' }; }
      el('#fcz-stsalvar').onclick = function () { ler(); salvar(); sinal(); aviso(dados.statusDiario.ativo ? 'Salvo. Todo dia às ' + dados.statusDiario.hora + ' o sino lembra de repostar.' : dados.statusDiario.programado ? 'Programado para ' + dataBR(dados.statusDiario.dia + 'T' + dados.statusDiario.hora) + '.' : 'Salvo.'); };
      el('#fcz-stok').onclick = function () { ler(); dados.statusDiario.ultimo = hoje(); salvar(); postarStatus(); };
    });
  }
  function statusVencido() {
    var s = dados.statusDiario; if (!s || s.ultimo === hoje()) return false;
    var agora = agoraISO();
    if (s.ativo) return agora.slice(11, 16) >= (s.hora || '09:00');
    if (s.programado && s.dia) return agora >= s.dia + 'T' + (s.hora || '09:00');
    return false;
  }
  function postarStatus() {
    var s = dados.statusDiario || {}, txt = String(s.texto || '').replace(/\{nome\}/g, '').trim();
    var copiar = statusImg && window.ClipboardItem ? fetch(statusImg).then(function (r) { return r.blob(); }).then(function (b) {
      return createImageBitmap(b).then(function (bm) { var cv = document.createElement('canvas'); cv.width = bm.width; cv.height = bm.height; cv.getContext('2d').drawImage(bm, 0, 0); return new Promise(function (ok) { cv.toBlob(ok, 'image/png'); }); });
    }).then(function (png) { return navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]); }) : navigator.clipboard.writeText(txt);
    Promise.resolve(copiar).then(function () { aviso(statusImg ? 'Foto copiada. No Status: clique no +, depois Ctrl+V. A legenda: ' + (txt ? 'cole com Ctrl+V depois de colar o texto que fica na Caixa.' : 'opcional.') : 'Texto copiado. No Status: clique no + › Texto e aperte Ctrl+V.'); })
      .catch(function () { aviso('Não consegui copiar. Clique na página do WhatsApp e tente de novo.'); });
    if (statusImg && txt) { dados.ultimoTextoStatus = txt; salvar(); }
    fecharModal(); sinal();
    var b = el('[data-icon="status-outline"]') || el('[data-icon="status-refreshed"]') || el('[aria-label="Status"]') || el('button[aria-label*="Status"]');
    if (b) (b.closest('button,[role="button"]') || b).click();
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
  var SECOES = [['geral', 'Geral', 'engrenagem'], ['perfil', 'Perfil', 'user'], ['privacidade', 'Privacidade', 'escudo'], ['notificacoes', 'Notificações', 'sino'], ['menu', 'Funcionalidades do Menu', 'ajustes'], ['chat', 'Funcionalidades do Chat', 'chat'], ['chatbot', 'Chatbot FCosta', 'robo']];
  var secCfg = 'geral';
  function abrirConfig(sec) {
    secCfg = sec || 'geral';
    abrirModal('Configurações', 'engrenagem', function (c) {
      c.classList.add('fcz-cfg');
      c.innerHTML = '<nav class="fcz-cnav">' + SECOES.map(function (s) { return '<button type="button" data-sec="' + s[0] + '" class="' + (s[0] === secCfg ? 'on' : '') + '">' + ico(s[2], 16) + s[1] + '</button>'; }).join('') + '</nav><div class="fcz-cconteudo" id="fcz-cc"></div>';
      c.querySelector('.fcz-cnav').onclick = function (e) { var b = e.target.closest('[data-sec]'); if (b) { secCfg = b.dataset.sec; redesenhar(); } };
      var cc = el('#fcz-cc');
      ({ geral: cfgGeral, perfil: cfgPerfil, privacidade: cfgPriv, notificacoes: dirCaixa, menu: cfgMenu, chat: cfgChat, chatbot: cfgChatbot })[secCfg](cc);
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
      '<p class="fcz-dica">Envio em massa e respostas automáticas ficam na Caixa FCosta (API oficial da Meta, sem risco de bloqueio). No WhatsApp Web o WFC não envia sozinho. O robô que responde sozinho fica em Configurações › Chatbot FCosta.</p>';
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
        Object.keys(dados.contatos).forEach(function (k) { dados.contatos[k].etiquetas = dados.contatos[k].etiquetas.map(function (x) { return x === velho ? novo : x; }); }); fim();
      } else if (d.etfun != null) { dados.etiquetas[+d.etfun].funil = !dados.etiquetas[+d.etfun].funil; fim(); }
      else if (d.etsob != null || d.etdes != null) {
        i = +(d.etsob != null ? d.etsob : d.etdes); var j = d.etsob != null ? i - 1 : i + 1; if (j < 0 || j >= dados.etiquetas.length) return;
        var t = dados.etiquetas[i]; dados.etiquetas[i] = dados.etiquetas[j]; dados.etiquetas[j] = t; fim();
      } else if (d.etdel != null) {
        var et = dados.etiquetas[+d.etdel]; if (!confirmar('Apagar a etiqueta "' + et.nome + '"?', b)) return;
        dados.etiquetas.splice(+d.etdel, 1);
        Object.keys(dados.contatos).forEach(function (k) { dados.contatos[k].etiquetas = dados.contatos[k].etiquetas.filter(function (x) { return x !== et.nome; }); }); fim();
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

  /* ---------- CHATBOT FCOSTA (escolha do Sérgio, 17/12/2026: "No PC, igual WaSeller") ----------
     Responde SOZINHO quem manda mensagem nova, pelo WhatsApp Web, só com o PC ligado e esta aba aberta.
     Ele foi avisado: o WhatsApp não permite robôs assim e pode bloquear o número.
     Cuidados: começa DESLIGADO; 1 resposta por contato a cada X horas; no máximo N por hora;
     espera ele ficar 1 minuto sem mexer; pausa de 3 a 8 segundos antes de enviar; pula grupos
     e quem tem a etiqueta "Sem robô". Guarda a lista do que respondeu. */
  var botOcupado = false, ultimoMexer = 0;
  ['keydown', 'mousedown', 'touchstart', 'wheel'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.isTrusted) ultimoMexer = Date.now(); }, true); });
  function botDados() { if (!dados.bot || typeof dados.bot !== 'object') dados.bot = { resp: {}, log: [] }; if (!dados.bot.resp) dados.bot.resp = {}; if (!Array.isArray(dados.bot.log)) dados.bot.log = []; return dados.bot; }
  function linhasLista() { var l = listaConversas(); return l ? [].slice.call(l.querySelectorAll('[role="listitem"], [role="row"], .conv')) : []; }
  function naoLida(linha) {
    var x = linha.querySelectorAll('[aria-label]');
    for (var i = 0; i < x.length; i++) if (/n[aã]o lida|unread/i.test(x[i].getAttribute('aria-label') || '')) return true;
    return false;
  }
  function ehGrupo(linha) { return !!linha.querySelector('[data-icon*="group"]'); }
  function nomeLinha(linha) { var s = linha.querySelector('span[title]'); return s ? (s.getAttribute('title') || '').trim() : ''; }
  function clicarLinha(linha) {
    var alvo = linha.querySelector('[role="gridcell"]') || linha;
    ['mousedown', 'mouseup', 'click'].forEach(function (t) { alvo.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })); });
  }
  function textoDoRobo(txt, nome) {
    var pf = perfilConversa(), ped = entenderPedido(txt, cacheImoveis || []);
    if (ped.imoveis.length && pf !== 'Pastor') return textoVariosImoveis(ped.imoveis, nome);
    var h = respostaHumana(txt, nome, pf, []);
    if (h) return h.t;
    var pn = primeiroNome(nome);
    if (pf === 'Corretor') return periodoDia() + (pn ? ', ' + pn : '') + '! Aqui é o Sérgio Costa, corretor de imóveis (' + dados.config.creci + '). Recebi sua mensagem. Você procura imóvel para comprar, alugar ou quer vender? Veja os imóveis com fotos: https://fcostacorretor.com';
    return periodoDia() + (pn ? ', ' + pn : '') + '! Vi sua mensagem e logo te respondo. Abraço, Sérgio Costa.';
  }
  function botPasso() {
    var c = dados.config;
    if (!c.chatbot || botOcupado || !caixaOuLista()) return;
    if (Date.now() - ultimoMexer < 60000) return;
    var b = botDados(), hora = Date.now() - 3600000, intervalo = (c.botHoras || 12) * 3600000;
    if (b.log.filter(function (x) { return x.q > hora; }).length >= (c.botMax || 20)) return;
    var alvo = null;
    linhasLista().some(function (l) {
      if (!naoLida(l) || ehGrupo(l)) return false;
      var n = nomeLinha(l); if (!n) return false;
      var f = dados.contatos[n];
      if (f && (f.etiquetas || []).indexOf('Sem robô') >= 0) return false;
      if (b.resp[n] && Date.now() - b.resp[n] < intervalo) return false;
      alvo = { l: l, n: n }; return true;
    });
    if (!alvo) return;
    botOcupado = true;
    if (!cacheImoveis && Date.now() - imFalhou > 300000) carregarImoveis(function (l) { if (!l) imFalhou = Date.now(); });
    clicarLinha(alvo.l);
    var t0 = Date.now();
    (function espera() {
      if (conversaAtual() !== alvo.n || !caixaMensagem()) { if (Date.now() - t0 > 8000) { botOcupado = false; return; } setTimeout(espera, 400); return; }
      setTimeout(function () {
        var txt = ultimaRecebida();
        if (!txt.trim()) { b.resp[alvo.n] = Date.now(); salvar(); botOcupado = false; return; }
        var resp = textoDoRobo(txt, alvo.n);
        if (Date.now() - ultimoMexer < 60000 || !dados.config.chatbot) { botOcupado = false; return; }
        if (!escreverNaCaixa(resp, true)) { botOcupado = false; return; }
        setTimeout(function () {
          if (Date.now() - ultimoMexer < 8000 || !dados.config.chatbot) { botOcupado = false; aviso('Robô parou: você mexeu. O texto ficou na caixa.'); return; }
          clicarEnviar();
          b.resp[alvo.n] = Date.now(); b.log.unshift({ q: Date.now(), n: alvo.n, c: txt.slice(0, 120), r: resp.slice(0, 200) }); b.log = b.log.slice(0, 50);
          var f = ficha(alvo.n); f.atualizado = Date.now();
          salvar(); botOcupado = false; aviso('Robô respondeu ' + alvo.n + '.'); sinalRobo();
        }, 3000 + Math.floor(Math.random() * 5000));
      }, 1500);
    })();
  }
  function caixaOuLista() { return !!listaConversas(); }
  function sinalRobo() { var x = el('#fcz-robo-on'); if (x) x.hidden = !dados.config.chatbot; }
  function cfgChatbot(c) {
    var b = botDados(), cf = dados.config;
    c.innerHTML = '<div class="fcz-chead">' + ico('robo', 20) + '<div><b>Chatbot FCosta</b><span>Responde sozinho quem manda mensagem nova. Só funciona com o computador ligado e o WhatsApp Web aberto.</span></div></div>' +
      '<div class="fcz-ccard" style="max-width:none"><b>' + (cf.chatbot ? 'Robô LIGADO' : 'Robô desligado') + '</b>' + chave('config.chatbot', cf.chatbot) + '</div>' +
      '<p class="fcz-dica" style="color:#b45309">⚠ O WhatsApp não permite robôs pelo WhatsApp Web e pode bloquear o número. Para diminuir o risco: 1 resposta por contato, pausa antes de enviar, limite por hora. Se o WhatsApp avisar algo, desligue aqui.</p>' +
      '<p class="fcz-rot">Responder o mesmo contato de novo só depois de</p><select class="fcz-campo" id="fcz-bh">' + [6, 12, 24, 48].map(function (h) { return '<option value="' + h + '"' + ((cf.botHoras || 12) === h ? ' selected' : '') + '>' + h + ' horas</option>'; }).join('') + '</select>' +
      '<p class="fcz-rot">No máximo por hora</p><select class="fcz-campo" id="fcz-bm">' + [5, 10, 20, 30].map(function (h) { return '<option value="' + h + '"' + ((cf.botMax || 20) === h ? ' selected' : '') + '>' + h + ' respostas</option>'; }).join('') + '</select>' +
      '<p class="fcz-dica">Quem você não quer que o robô responda: ponha a etiqueta <b>Sem robô</b> no contato. Grupos nunca são respondidos. Se você estiver mexendo no WhatsApp, o robô espera 1 minuto.</p>' +
      '<p class="fcz-rot">O que o robô respondeu</p>' + (b.log.length ? b.log.slice(0, 15).map(function (x) { return '<div class="fcz-etl"><b>' + esc(x.n) + '</b> · ' + new Date(x.q).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '<br><small>Cliente: ' + esc(x.c) + '</small><br><small>Robô: ' + esc(x.r) + '</small></div>'; }).join('') : '<p class="fcz-dica">Nada ainda.</p>');
    c.onchange = function (e) {
      var i = e.target.closest('[data-ch="config.chatbot"]');
      if (i) {
        if (i.checked && !confirm('Ligar o Chatbot FCosta?\n\nEle vai responder sozinho quem mandar mensagem nova.\nO WhatsApp pode bloquear o número por usar robô.\n\nOK = ligar')) { i.checked = false; return; }
        cf.chatbot = i.checked; if (cf.chatbot && dados.etiquetas && !dados.etiquetas.some(function (x) { return x.nome === 'Sem robô'; })) dados.etiquetas.push({ nome: 'Sem robô', cor: '#64748b' });
        salvar(); sinalRobo(); aviso(cf.chatbot ? 'Chatbot LIGADO. Deixe o WhatsApp Web aberto.' : 'Chatbot desligado.'); redesenhar(); return;
      }
      if (e.target.id === 'fcz-bh') { cf.botHoras = +e.target.value; salvar(); aviso('Salvo.'); }
      if (e.target.id === 'fcz-bm') { cf.botMax = +e.target.value; salvar(); aviso('Salvo.'); }
    };
  }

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
  function atualizarBarra() {
    var side = el('#side'), velha = el('#fcz-barra');
    if (!side || !dados.config.barra || !dados.config.chat.abas) { if (velha) velha.remove(); return; }
    var conta = contagem();
    var html = '<button type="button" data-filtro=""' + (!filtroEt ? ' class="on"' : '') + ' style="--cor:#128C4C">Tudo</button>' + dados.etiquetas.map(function (et) {
      return '<button type="button" style="--cor:' + esc(et.cor) + '" data-filtro="' + esc(et.nome) + '"' + (filtroEt === et.nome ? ' class="on"' : '') + '>' + esc(et.nome) + ' <b>' + (conta[et.nome] || 0) + '</b></button>';
    }).join('');
    if (!velha || velha.parentNode !== side) {
      if (velha) velha.remove();
      velha = document.createElement('div'); velha.id = 'fcz-barra';
      velha.onclick = function (e) { var b = e.target.closest('[data-filtro]'); if (!b) return; filtroEt = b.dataset.filtro; atualizarBarra(); desenharBarraEsq(); marcarLista(); };
      side.insertBefore(velha, side.firstChild);
    }
    if (velha._h !== html) { velha.innerHTML = html; velha._h = html; }
  }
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
      linha.classList.toggle('fcz-apagada', !!filtroEt && !(f && f.etiquetas.indexOf(filtroEt) > -1));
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
    setInterval(botPasso, 15000);
  });
})();
