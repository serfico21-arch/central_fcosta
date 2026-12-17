/* FCosta Zap — extensão pessoal do Sérgio Costa para o WhatsApp Web (também WhatsApp Business).
   Faz: respostas rápidas (com dados do imóvel), barra de etiquetas com contador, funil de arrastar,
   anotação, lembrete e follow-up por contato, mensagens agendadas (avisa na hora, não envia sozinho),
   cadastro de imóvel pelo robô (Netlify) com lista de últimos envios, leitura das mensagens "Imóvel"
   na conversa com você mesmo, todos os contatos (lista de conversas ou arquivo do Google Contatos),
   links de WhatsApp e cópia de segurança automática.
   Não manda mensagem sozinho: o texto entra na caixa e o Sérgio aperta Enviar. Sem envio em massa.
   Os dados ficam guardados no próprio Chrome (chrome.storage.local). */
(function () {
  'use strict';
  if (window.__fcZap) return;
  window.__fcZap = true;

  /* porta de entrada do robô (responde com CORS e repassa para o whatsapp-robo-background) */
  var ROBO = 'https://ephemeral-kitten-41b175.netlify.app/.netlify/functions/whatsapp-robo';
  var MEU_NUMERO = '5511993509109';
  var SITE_IMOVEL = 'https://fcostacorretor.com/imovel.html?id=';

  var PADRAO = {
    respostas: [
      { atalho: 'oi', texto: 'Olá {nome}! Aqui é o Sérgio Costa, corretor de imóveis (CRECI-SP 294791-F). Como posso te ajudar?' },
      { atalho: 'imoveis', texto: 'Veja os imóveis que tenho disponíveis: https://fcostacorretor.com/comprar.html\nSe algum te interessar, me fala o código que eu te passo todos os detalhes.' },
      { atalho: 'imovel', texto: '{nome}, segue o imóvel {imovel} com fotos e valores:\n{link}\nQuer marcar uma visita?' },
      { atalho: 'visita', texto: '{nome}, vamos marcar a visita? Me diga o melhor dia e horário para você.' },
      { atalho: 'vender', texto: 'Quer vender ou alugar seu imóvel? Me mande o endereço, o valor que deseja e algumas fotos. Eu faço a avaliação sem compromisso.' },
      { atalho: 'docs', texto: 'Para dar andamento, preciso destes documentos:\n- RG e CPF\n- Comprovante de residência\n- Comprovante de renda\n- Certidão de estado civil' },
      { atalho: 'retorno', texto: 'Oi {nome}, tudo bem? Passando para saber se ainda procura imóvel. Posso te ajudar?' },
      { atalho: 'obrigado', texto: 'Obrigado pelo contato, {nome}! Qualquer dúvida estou à disposição. Sérgio Costa, CRECI-SP 294791-F.' }
    ],
    /* funil:true = coluna do funil (arrastar de uma para outra) */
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
    contatos: {}, /* nome -> { etiquetas:[], nota, lembrete:'AAAA-MM-DD', imovel:'FCV003', tel, atualizado } */
    agendados: [], /* { id, nome, texto, quando:'AAAA-MM-DDTHH:MM', feito } */
    envios: [],    /* últimos envios ao robô: { id, quando, texto, status } */
    vistos: [],    /* ids de mensagens "Imóvel" já lidas na conversa com você mesmo */
    config: { eu: '', autoImovel: false, followDias: 3, barra: true },
    versao: 2
  };

  var dados = JSON.parse(JSON.stringify(PADRAO));
  var aba = 'respostas';
  var filtroEt = '';
  var editando = null;

  /* ---------- guardar ---------- */
  function carregar(cb) {
    try {
      chrome.storage.local.get('fczap', function (r) {
        if (r && r.fczap) dados = Object.assign(JSON.parse(JSON.stringify(PADRAO)), r.fczap);
        atualizarDados();
        cb();
      });
    } catch (e) { cb(); }
  }
  /* quem já usava a versão 1 ganha as etiquetas e campos novos, sem perder nada */
  function atualizarDados() {
    dados.config = Object.assign({}, PADRAO.config, dados.config || {});
    ['agendados', 'envios', 'vistos'].forEach(function (k) { if (!Array.isArray(dados[k])) dados[k] = []; });
    if (!dados.contatos || typeof dados.contatos !== 'object') dados.contatos = {};
    if ((dados.versao || 1) < 2) {
      PADRAO.etiquetas.forEach(function (p) {
        var achou = dados.etiquetas.filter(function (x) { return x.nome === p.nome; })[0];
        if (achou) { if (p.funil) achou.funil = true; } else dados.etiquetas.push(JSON.parse(JSON.stringify(p)));
      });
      PADRAO.respostas.forEach(function (p) {
        if (!dados.respostas.some(function (x) { return x.atalho === p.atalho; })) dados.respostas.push(JSON.parse(JSON.stringify(p)));
      });
      dados.versao = 2; salvar();
    }
  }
  function salvar() { try { chrome.storage.local.set({ fczap: dados }); } catch (e) {} }

  /* ---------- utilidades ---------- */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(sel, raiz) { return (raiz || document).querySelector(sel); }
  function doisDig(n) { return String(n).padStart(2, '0'); }
  function diaISO(d) { return d.getFullYear() + '-' + doisDig(d.getMonth() + 1) + '-' + doisDig(d.getDate()); }
  function hoje() { return diaISO(new Date()); }
  function maisDias(n) { var d = new Date(); d.setDate(d.getDate() + n); return diaISO(d); }
  function agoraISO() { var d = new Date(); return diaISO(d) + 'T' + doisDig(d.getHours()) + ':' + doisDig(d.getMinutes()); }
  function dataBR(s) { if (!s) return ''; var p = s.slice(0, 10).split('-'); return p[2] + '/' + p[1] + (s.length > 10 ? ' ' + s.slice(11, 16) : ''); }
  function aviso(txt) {
    var a = el('#fcz-aviso'); if (!a) return;
    a.textContent = txt; a.classList.add('ver'); clearTimeout(a._t);
    a._t = setTimeout(function () { a.classList.remove('ver'); }, 3500);
  }
  function corEt(nome) { var et = dados.etiquetas.filter(function (x) { return x.nome === nome; })[0]; return et ? et.cor : '#C9A96E'; }
  function soNumero(t) { var n = String(t || '').replace(/\D/g, ''); if (n.length === 10 || n.length === 11) n = '55' + n; return n; }

  /* conversa aberta agora (nome que aparece no topo da conversa) */
  function conversaAtual() {
    var cab = el('#main header'); if (!cab) return '';
    var s = cab.querySelector('span[dir="auto"]') || cab.querySelector('span[title]');
    return s ? (s.getAttribute('title') || s.textContent || '').trim() : '';
  }
  function primeiroNome(n) {
    if (!n || /^\+?[\d\s()-]+$/.test(n)) return '';
    return n.split(/\s+/)[0];
  }
  function caixaMensagem() {
    return el('footer div[contenteditable="true"]') || el('#main div[contenteditable="true"][role="textbox"]');
  }
  /* coloca o texto na caixa de mensagem (não envia) */
  function escreverNaCaixa(texto, trocarTudo) {
    var cx = caixaMensagem();
    if (!cx) { aviso('Abra uma conversa primeiro.'); return false; }
    cx.focus();
    if (trocarTudo) document.execCommand('selectAll', false, null);
    var dt = new DataTransfer();
    dt.setData('text/plain', texto);
    var ok = cx.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    /* se o WhatsApp não aceitou a colagem, escreve direto */
    if (ok) document.execCommand('insertText', false, texto);
    return true;
  }
  function montarTexto(t, nome) {
    nome = nome || conversaAtual();
    var f = dados.contatos[nome] || {}, cod = (f.imovel || '').toUpperCase();
    return t.replace(/\{nome\}/g, primeiroNome(nome))
      .replace(/\{imovel\}/g, cod)
      .replace(/\{link\}/g, cod ? SITE_IMOVEL + encodeURIComponent(cod) : 'https://fcostacorretor.com/comprar.html')
      .replace(/\s+([!,.?])/g, '$1').replace(/ {2,}/g, ' ');
  }
  function copiar(t) {
    try { navigator.clipboard.writeText(t).then(function () { aviso('Copiado. Cole onde quiser.'); }); }
    catch (e) { aviso('Não consegui copiar.'); }
  }

  /* ---------- tela ---------- */
  function criarTela() {
    var b = document.createElement('button');
    b.id = 'fcz-botao'; b.type = 'button'; b.title = 'FCosta Zap'; b.innerHTML = 'WFC<span id="fcz-bolinha" hidden></span>';
    b.onclick = function () { painel.classList.toggle('aberto'); if (painel.classList.contains('aberto')) mostrar(); };
    document.body.appendChild(b);

    var painel = document.createElement('aside');
    painel.id = 'fcz-painel';
    painel.innerHTML =
      '<div class="fcz-topo"><b><span class="fcz-logo">WFC</span>FCosta Zap</b><button type="button" class="fcz-x" aria-label="Fechar">×</button></div>' +
      '<nav class="fcz-abas">' +
      '<button data-aba="respostas">Respostas</button><button data-aba="contato">Contato</button>' +
      '<button data-aba="funil">Funil</button><button data-aba="agenda">Agenda</button>' +
      '<button data-aba="imovel">Imóvel</button><button data-aba="mais">Mais</button>' +
      '</nav><div class="fcz-corpo" id="fcz-corpo"></div><div id="fcz-aviso" role="status"></div>';
    document.body.appendChild(painel);
    painel.querySelector('.fcz-x').onclick = function () { painel.classList.remove('aberto'); };
    painel.querySelectorAll('[data-aba]').forEach(function (x) {
      x.onclick = function () { aba = x.dataset.aba; if (aba !== 'funil') filtroEt = ''; mostrar(); };
    });
    window.__fczPainel = painel;
  }
  function abrirPainel(qual) { aba = qual; window.__fczPainel.classList.add('aberto'); mostrar(); }

  function mostrar() {
    var painel = window.__fczPainel; if (!painel) return;
    painel.querySelectorAll('[data-aba]').forEach(function (x) { x.classList.toggle('ativa', x.dataset.aba === aba); });
    var c = el('#fcz-corpo');
    c.onclick = null; c.ondragover = null; c.ondrop = null;
    ({ respostas: telaRespostas, contato: telaContato, funil: telaFunil, agenda: telaAgenda, imovel: telaImovel, mais: telaMais })[aba](c);
    atualizarSelo(); atualizarBarra();
  }

  /* ---------- Respostas rápidas ---------- */
  function telaRespostas(c) {
    c.innerHTML = '<p class="fcz-dica">Clique para pôr na conversa. Ou digite /atalho na caixa e aperte Tab.</p>' +
      '<input class="fcz-campo" id="fcz-busca" placeholder="Procurar resposta">' +
      '<div id="fcz-lista"></div>' +
      '<details class="fcz-nova"><summary>+ Nova resposta</summary>' +
      '<input class="fcz-campo" id="fcz-at" placeholder="Atalho (ex.: oi)">' +
      '<textarea class="fcz-campo" id="fcz-tx" rows="4" placeholder="Texto da resposta"></textarea>' +
      '<p class="fcz-dica">{nome} = primeiro nome do cliente. {imovel} = código do imóvel do contato. {link} = página do imóvel no site.</p>' +
      '<button type="button" class="fcz-btn" id="fcz-add">Salvar resposta</button></details>';
    function lista() {
      var q = el('#fcz-busca').value.toLowerCase();
      var l = dados.respostas.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return (x.r.atalho + ' ' + x.r.texto).toLowerCase().indexOf(q) > -1; });
      el('#fcz-lista').innerHTML = l.length ? l.map(function (x) {
        return '<div class="fcz-resp"><button type="button" class="fcz-usar" data-i="' + x.i + '"><b>/' + esc(x.r.atalho) + '</b><span>' + esc(x.r.texto) + '</span></button>' +
          '<button type="button" class="fcz-mini" data-edit="' + x.i + '">Editar</button><button type="button" class="fcz-mini" data-del="' + x.i + '">Apagar</button></div>';
      }).join('') : '<p class="fcz-dica">Nenhuma resposta.</p>';
    }
    lista();
    el('#fcz-busca').oninput = lista;
    el('#fcz-lista').onclick = function (e) {
      var u = e.target.closest('[data-i]'), ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]');
      if (u) { if (escreverNaCaixa(montarTexto(dados.respostas[+u.dataset.i].texto))) aviso('Texto colocado. Confira e envie.'); }
      if (ed) {
        var r = dados.respostas[+ed.dataset.edit];
        el('.fcz-nova').open = true; el('#fcz-at').value = r.atalho; el('#fcz-tx').value = r.texto;
        editando = r; aviso('Edite e clique em Salvar resposta.');
      }
      if (dl && confirmar('Apagar a resposta /' + dados.respostas[+dl.dataset.del].atalho + '?', dl)) {
        dados.respostas.splice(+dl.dataset.del, 1); salvar(); lista();
      }
    };
    el('#fcz-add').onclick = function () {
      var at = el('#fcz-at').value.trim().replace(/^\//, '').replace(/\s+/g, ''), tx = el('#fcz-tx').value.trim();
      if (!at || !tx) { aviso('Preencha o atalho e o texto.'); return; }
      dados.respostas = dados.respostas.filter(function (r) { return r.atalho !== at && r !== editando; });
      editando = null;
      dados.respostas.push({ atalho: at, texto: tx }); salvar();
      el('#fcz-at').value = ''; el('#fcz-tx').value = ''; el('.fcz-nova').open = false; lista(); aviso('Resposta salva.');
    };
  }
  /* pede confirmação clicando duas vezes no mesmo botão (sem janela do navegador) */
  function confirmar(txt, botao) {
    if (botao.dataset.ok) return true;
    var antes = botao.textContent;
    botao.dataset.ok = '1'; botao.textContent = 'Confirmar'; aviso(txt + ' Clique de novo para confirmar.');
    setTimeout(function () { delete botao.dataset.ok; botao.textContent = antes; }, 4000);
    return false;
  }

  /* /atalho + Tab na caixa de mensagem */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var cx = caixaMensagem(); if (!cx || !cx.contains(e.target)) return;
    var t = (cx.innerText || '').trim(), m = t.match(/^\/(\S+)$/);
    if (!m) return;
    var r = dados.respostas.filter(function (x) { return x.atalho.toLowerCase() === m[1].toLowerCase(); })[0];
    if (!r) return;
    e.preventDefault(); e.stopPropagation();
    escreverNaCaixa(montarTexto(r.texto), true);
  }, true);

  /* ---------- Contato: etiquetas, imóvel, anotação, lembrete e follow-up ---------- */
  function ficha(nome) {
    if (!dados.contatos[nome]) dados.contatos[nome] = { etiquetas: [], nota: '', lembrete: '', imovel: '', tel: '', atualizado: Date.now() };
    return dados.contatos[nome];
  }
  function telaContato(c) {
    var nome = conversaAtual();
    if (!nome) { c.innerHTML = '<p class="fcz-dica">Abra uma conversa para pôr etiqueta, anotação ou lembrete.</p>'; return; }
    var f = dados.contatos[nome] || { etiquetas: [], nota: '', lembrete: '', imovel: '' };
    c.innerHTML = '<h3 class="fcz-nome">' + esc(nome) + '</h3>' +
      '<p class="fcz-rot">Etiquetas</p><div class="fcz-chips">' + dados.etiquetas.map(function (et) {
        var on = f.etiquetas.indexOf(et.nome) > -1;
        return '<button type="button" class="fcz-chip' + (on ? ' on' : '') + '" style="--cor:' + esc(et.cor) + '" data-et="' + esc(et.nome) + '">' + esc(et.nome) + '</button>';
      }).join('') + '</div>' +
      '<p class="fcz-rot">Imóvel de interesse (código)</p>' +
      '<div class="fcz-linha"><input class="fcz-campo" id="fcz-imv" placeholder="Ex.: FCV003" value="' + esc(f.imovel || '') + '"><button type="button" class="fcz-mini" id="fcz-imvmand">Pôr na conversa</button></div>' +
      '<p class="fcz-rot">Anotação</p><textarea class="fcz-campo" id="fcz-nota" rows="3" placeholder="Ex.: procura casa 2 quartos até 300 mil, Itaim">' + esc(f.nota) + '</textarea>' +
      '<p class="fcz-rot">Lembrar de chamar em (follow-up)</p><input class="fcz-campo" type="date" id="fcz-lem" value="' + esc(f.lembrete) + '">' +
      '<div class="fcz-chips fcz-rapidos"><button type="button" class="fcz-mini" data-dias="1">Amanhã</button><button type="button" class="fcz-mini" data-dias="3">3 dias</button><button type="button" class="fcz-mini" data-dias="7">7 dias</button><button type="button" class="fcz-mini" data-dias="0">Sem lembrete</button></div>' +
      '<button type="button" class="fcz-btn" id="fcz-salvar">Salvar</button>' +
      '<button type="button" class="fcz-btn fcz-linha2" id="fcz-agendar">Agendar mensagem para este contato</button>' +
      '<details class="fcz-nova"><summary>Gerenciar etiquetas</summary>' +
      '<div class="fcz-linha"><input class="fcz-campo" id="fcz-etn" placeholder="Nova etiqueta"><input type="color" id="fcz-etc" value="#C9A96E"></div>' +
      '<label class="fcz-check"><input type="checkbox" id="fcz-etf"> É uma etapa do funil</label>' +
      '<button type="button" class="fcz-btn" id="fcz-etadd">Criar etiqueta</button>' +
      '<p class="fcz-dica">Clique no nome para renomear. Setas mudam a ordem.</p>' +
      '<div id="fcz-etlista">' + dados.etiquetas.map(function (et, i) {
        return '<div class="fcz-etl"><input type="color" value="' + esc(et.cor) + '" data-etcor="' + i + '" title="Mudar cor">' +
          '<button type="button" class="fcz-etnome" data-etren="' + i + '">' + esc(et.nome) + (et.funil ? ' <small>(funil)</small>' : '') + '</button>' +
          '<button type="button" class="fcz-mini" data-etsob="' + i + '" aria-label="Subir">↑</button><button type="button" class="fcz-mini" data-etdes="' + i + '" aria-label="Descer">↓</button>' +
          '<button type="button" class="fcz-mini" data-etdel="' + i + '">Apagar</button></div>';
      }).join('') + '</div></details>';
    c.querySelector('.fcz-chips').onclick = function (e) {
      var b = e.target.closest('[data-et]'); if (!b) return; b.classList.toggle('on');
    };
    c.querySelector('.fcz-rapidos').onclick = function (e) {
      var b = e.target.closest('[data-dias]'); if (!b) return;
      el('#fcz-lem').value = +b.dataset.dias ? maisDias(+b.dataset.dias) : '';
      gravar(); aviso(+b.dataset.dias ? 'Lembrete para ' + dataBR(el('#fcz-lem').value) + '.' : 'Lembrete tirado.');
    };
    function gravar() {
      var fi = ficha(nome);
      fi.etiquetas = [].map.call(c.querySelectorAll('.fcz-chip.on'), function (b) { return b.dataset.et; });
      fi.nota = el('#fcz-nota').value.trim(); fi.lembrete = el('#fcz-lem').value;
      fi.imovel = el('#fcz-imv').value.trim().toUpperCase(); fi.atualizado = Date.now();
      var num = soNumero(nome); if (/^\+?[\d\s()-]+$/.test(nome) && num.length >= 12) fi.tel = num;
      if (!fi.etiquetas.length && !fi.nota && !fi.lembrete && !fi.imovel && !fi.tel) delete dados.contatos[nome];
      salvar(); atualizarSelo(); atualizarBarra();
    }
    el('#fcz-salvar').onclick = function () { gravar(); aviso('Contato salvo.'); };
    el('#fcz-imvmand').onclick = function () {
      gravar();
      if (!el('#fcz-imv').value.trim()) { aviso('Escreva o código do imóvel.'); return; }
      var r = dados.respostas.filter(function (x) { return x.atalho === 'imovel'; })[0];
      if (escreverNaCaixa(montarTexto(r ? r.texto : '{nome}, segue o imóvel {imovel}: {link}', nome))) aviso('Texto colocado. Confira e envie.');
    };
    el('#fcz-agendar').onclick = function () { gravar(); aba = 'agenda'; mostrar(); var n = el('#fcz-agn'); if (n) { n.value = nome; el('#fcz-agt').focus(); } };
    el('#fcz-etadd').onclick = function () {
      var n = el('#fcz-etn').value.trim(); if (!n) { aviso('Escreva o nome da etiqueta.'); return; }
      if (dados.etiquetas.some(function (x) { return x.nome === n; })) { aviso('Essa etiqueta já existe.'); return; }
      dados.etiquetas.push({ nome: n, cor: el('#fcz-etc').value, funil: el('#fcz-etf').checked }); salvar(); mostrar(); el('.fcz-nova').open = true;
    };
    var etl = el('#fcz-etlista');
    etl.onchange = function (e) {
      var i = e.target.dataset.etcor; if (i == null) return;
      dados.etiquetas[+i].cor = e.target.value; salvar(); atualizarBarra(); atualizarSelo();
    };
    etl.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var d = b.dataset, i;
      if (d.etren != null) {
        i = +d.etren; var velho = dados.etiquetas[i].nome;
        var novo = (window.prompt('Novo nome da etiqueta:', velho) || '').trim();
        if (!novo || novo === velho) return;
        if (dados.etiquetas.some(function (x) { return x.nome === novo; })) { aviso('Esse nome já existe.'); return; }
        dados.etiquetas[i].nome = novo;
        Object.keys(dados.contatos).forEach(function (k) { dados.contatos[k].etiquetas = dados.contatos[k].etiquetas.map(function (x) { return x === velho ? novo : x; }); });
      } else if (d.etsob != null || d.etdes != null) {
        i = +(d.etsob != null ? d.etsob : d.etdes); var j = d.etsob != null ? i - 1 : i + 1;
        if (j < 0 || j >= dados.etiquetas.length) return;
        var t = dados.etiquetas[i]; dados.etiquetas[i] = dados.etiquetas[j]; dados.etiquetas[j] = t;
      } else if (d.etdel != null) {
        var et = dados.etiquetas[+d.etdel];
        if (!confirmar('Apagar a etiqueta "' + et.nome + '"?', b)) return;
        dados.etiquetas.splice(+d.etdel, 1);
        Object.keys(dados.contatos).forEach(function (k) { dados.contatos[k].etiquetas = dados.contatos[k].etiquetas.filter(function (x) { return x !== et.nome; }); });
      } else return;
      salvar(); mostrar(); el('.fcz-nova').open = true;
    };
  }

  /* ---------- abrir conversa ---------- */
  function abrirConversa(nome, depois) {
    var f = dados.contatos[nome] || {};
    var num = f.tel || soNumero(nome);
    if ((f.tel || /^\+?[\d\s()-]+$/.test(nome)) && num.length >= 12) {
      if (depois) { try { sessionStorage.setItem('fczap_depois', depois); } catch (e) {} }
      location.href = 'https://web.whatsapp.com/send?phone=' + num; return;
    }
    var busca = el('#side div[contenteditable="true"]');
    if (!busca) { aviso('Procure "' + nome + '" na lista de conversas.'); return; }
    busca.focus(); document.execCommand('selectAll', false, null); document.execCommand('insertText', false, nome);
    if (!depois) { aviso('Procurando "' + nome + '". Clique na conversa.'); return; }
    aviso('Procurando "' + nome + '". Clique na conversa: o texto entra na caixa sozinho.');
    esperarConversa(nome, depois);
  }
  /* quando a conversa certa abrir, põe o texto na caixa (não envia) */
  function esperarConversa(nome, texto) {
    var t0 = Date.now();
    var iv = setInterval(function () {
      if (conversaAtual() === nome && caixaMensagem()) { clearInterval(iv); setTimeout(function () { escreverNaCaixa(texto, true); aviso('Texto colocado. Confira e envie.'); }, 400); }
      else if (Date.now() - t0 > 60000) clearInterval(iv);
    }, 500);
  }

  /* ---------- Funil (arrastar de uma etapa para outra) ---------- */
  function telaFunil(c) {
    var nomes = Object.keys(dados.contatos), h = hoje(), limite = Date.now() - (dados.config.followDias || 3) * 864e5;
    var etapas = dados.etiquetas.filter(function (x) { return x.funil; }).map(function (x) { return x.nome; });
    var html = '<input class="fcz-campo" id="fcz-fbusca" placeholder="Procurar contato (' + nomes.length + ' guardados)">';
    if (filtroEt) {
      var l0 = nomes.filter(function (n) { return dados.contatos[n].etiquetas.indexOf(filtroEt) > -1; });
      html += '<p class="fcz-dica">Só a etiqueta "' + esc(filtroEt) + '". <button type="button" class="fcz-mini" id="fcz-tirafiltro">Ver tudo</button></p>' +
        coluna(filtroEt, corEt(filtroEt), l0, false);
    } else {
      var vencidos = nomes.filter(function (n) { var l = dados.contatos[n].lembrete; return l && l <= h; });
      if (vencidos.length) html += coluna('Chamar hoje', '#E0533F', vencidos, true, true);
      var parados = nomes.filter(function (n) {
        var f = dados.contatos[n], ets = f.etiquetas.filter(function (x) { return etapas.indexOf(x) > -1 && x !== 'Fechado'; });
        return ets.length && !f.lembrete && (f.atualizado || 0) < limite;
      });
      if (parados.length) html += coluna('Sem resposta há ' + dados.config.followDias + ' dias ou mais', '#E3A13F', parados, false, true);
      html += '<p class="fcz-dica">Arraste o nome para outra etapa. Clique para abrir a conversa.</p>';
      etapas.forEach(function (et) {
        html += coluna(et, corEt(et), nomes.filter(function (n) { return dados.contatos[n].etiquetas.indexOf(et) > -1; }), false);
      });
      dados.etiquetas.filter(function (x) { return !x.funil; }).forEach(function (et) {
        var l = nomes.filter(function (n) { return dados.contatos[n].etiquetas.indexOf(et.nome) > -1; });
        html += '<details class="fcz-col"><summary class="fcz-coltit" style="--cor:' + esc(et.cor) + '">' + esc(et.nome) + ' <span>' + l.length + '</span></summary>' + itens(l) + '</details>';
      });
      var sem = nomes.filter(function (n) { return !dados.contatos[n].etiquetas.length; });
      if (sem.length) html += '<details class="fcz-col"><summary class="fcz-coltit" style="--cor:#6f6a61">Sem etiqueta <span>' + sem.length + '</span></summary>' + itens(sem.slice(0, 300)) + (sem.length > 300 ? '<p class="fcz-vazio">Use a busca para achar os outros.</p>' : '') + '</details>';
    }
    c.innerHTML = html + '<div id="fcz-achados"></div>';
    function itens(l) {
      l.sort(function (a, b) { return (dados.contatos[b].atualizado || 0) - (dados.contatos[a].atualizado || 0); });
      return l.length ? l.map(function (n) { return item(n); }).join('') : '<p class="fcz-vazio">Ninguém aqui.</p>';
    }
    function coluna(tit, cor, l, lem, fixa) {
      return '<div class="fcz-col"' + (fixa ? '' : ' data-etapa="' + esc(tit) + '"') + '><p class="fcz-coltit" style="--cor:' + esc(cor) + '">' + esc(tit) + ' <span>' + l.length + '</span></p>' + itens(l) + '</div>';
    }
    function item(n) {
      var f = dados.contatos[n];
      return '<button type="button" class="fcz-item" draggable="true" data-abrir="' + esc(n) + '"><b>' + esc(n) + '</b>' +
        (f.imovel ? '<small>Imóvel ' + esc(f.imovel) + '</small>' : '') +
        (f.nota ? '<small>' + esc(f.nota.slice(0, 70)) + '</small>' : '') +
        (f.lembrete ? '<small class="' + (f.lembrete <= h ? 'fcz-atrasado' : '') + '">Lembrete: ' + dataBR(f.lembrete) + '</small>' : '') + '</button>';
    }
    c.onclick = function (e) {
      if (e.target.id === 'fcz-tirafiltro') { filtroEt = ''; mostrar(); return; }
      var b = e.target.closest('[data-abrir]'); if (b) abrirConversa(b.dataset.abrir);
    };
    el('#fcz-fbusca').oninput = function () {
      var q = this.value.trim().toLowerCase(), a = el('#fcz-achados');
      if (q.length < 2) { a.innerHTML = ''; return; }
      var l = nomes.filter(function (n) { var f = dados.contatos[n]; return (n + ' ' + (f.nota || '') + ' ' + (f.imovel || '') + ' ' + (f.tel || '')).toLowerCase().indexOf(q) > -1; }).slice(0, 30);
      a.innerHTML = '<div class="fcz-col fcz-achou"><p class="fcz-coltit" style="--cor:#C9A96E">Achados <span>' + l.length + '</span></p>' + (l.length ? l.map(item).join('') : '<p class="fcz-vazio">Nada.</p>') + '</div>';
      a.scrollIntoView({ block: 'nearest' });
    };
    /* arrastar */
    var arrastado = '';
    c.ondragstart = function (e) { var b = e.target.closest('[data-abrir]'); if (!b) return; arrastado = b.dataset.abrir; e.dataTransfer.setData('text/plain', arrastado); };
    c.ondragover = function (e) { var col = e.target.closest('[data-etapa]'); if (col && arrastado) { e.preventDefault(); col.classList.add('fcz-alvo'); } };
    c.ondragleave = function (e) { var col = e.target.closest('[data-etapa]'); if (col) col.classList.remove('fcz-alvo'); };
    c.ondrop = function (e) {
      var col = e.target.closest('[data-etapa]'); if (!col || !arrastado) return;
      e.preventDefault();
      var f = ficha(arrastado), alvo = col.dataset.etapa;
      if (etapas.indexOf(alvo) > -1) f.etiquetas = f.etiquetas.filter(function (x) { return etapas.indexOf(x) < 0; });
      if (f.etiquetas.indexOf(alvo) < 0) f.etiquetas.push(alvo);
      f.atualizado = Date.now(); salvar(); aviso(arrastado + ' agora está em ' + alvo + '.'); arrastado = ''; mostrar();
    };
  }

  /* ---------- Agenda: mensagens agendadas e lembretes (avisa; quem envia é o Sérgio) ---------- */
  function vencidosAgenda() {
    var a = agoraISO();
    return dados.agendados.filter(function (x) { return !x.feito && x.quando <= a; });
  }
  function telaAgenda(c) {
    var vence = vencidosAgenda(), prox = dados.agendados.filter(function (x) { return !x.feito && vence.indexOf(x) < 0; }).sort(function (a, b) { return a.quando < b.quando ? -1 : 1; });
    var feitos = dados.agendados.filter(function (x) { return x.feito; }).slice(-10).reverse();
    var lem = Object.keys(dados.contatos).filter(function (n) { var l = dados.contatos[n].lembrete; return l && l <= hoje(); });
    var d = new Date(Date.now() + 36e5);
    c.innerHTML = '<p class="fcz-dica">Na hora marcada aparece uma bolinha vermelha no botão WFC e a mensagem aparece aqui. Você clica e ela entra na caixa da conversa. Nada é enviado sozinho.</p>' +
      (vence.length ? '<p class="fcz-rot">Hora de mandar</p>' + vence.map(cartao).join('') : '') +
      (lem.length ? '<p class="fcz-rot">Lembretes de hoje (follow-up)</p>' + lem.map(function (n) {
        return '<div class="fcz-ag"><b>' + esc(n) + '</b><small>' + esc((dados.contatos[n].nota || '').slice(0, 80)) + '</small>' +
          '<div class="fcz-linha"><button type="button" class="fcz-mini" data-lemabrir="' + esc(n) + '">Abrir e pôr /retorno</button><button type="button" class="fcz-mini" data-lemok="' + esc(n) + '">Feito</button></div></div>';
      }).join('') : '') +
      '<p class="fcz-rot">Agendar mensagem</p>' +
      '<input class="fcz-campo" id="fcz-agn" list="fcz-agnl" placeholder="Nome do contato (como aparece no WhatsApp) ou número" value="' + esc(conversaAtual()) + '">' +
      '<datalist id="fcz-agnl">' + Object.keys(dados.contatos).slice(0, 500).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
      '<textarea class="fcz-campo" id="fcz-agt" rows="3" placeholder="Mensagem. Pode usar {nome}, {imovel} e {link}."></textarea>' +
      '<div class="fcz-linha"><input class="fcz-campo" type="date" id="fcz-agd" value="' + diaISO(d) + '"><input class="fcz-campo" type="time" id="fcz-agh" value="' + doisDig(d.getHours()) + ':00"></div>' +
      '<button type="button" class="fcz-btn" id="fcz-agadd">Agendar</button>' +
      '<p class="fcz-rot">Próximas (' + prox.length + ')</p>' + (prox.length ? prox.map(cartao).join('') : '<p class="fcz-vazio">Nenhuma.</p>') +
      (feitos.length ? '<details class="fcz-nova"><summary>Já feitas</summary>' + feitos.map(cartao).join('') + '</details>' : '');
    function cartao(x) {
      return '<div class="fcz-ag' + (x.feito ? ' fcz-feito' : '') + '"><b>' + esc(x.nome) + '</b> <small>' + dataBR(x.quando) + '</small><span>' + esc(x.texto) + '</span>' +
        '<div class="fcz-linha">' + (x.feito ? '' : '<button type="button" class="fcz-mini" data-agabrir="' + x.id + '">Abrir e pôr na caixa</button><button type="button" class="fcz-mini" data-agok="' + x.id + '">Feito</button>') +
        '<button type="button" class="fcz-mini" data-agdel="' + x.id + '">Apagar</button></div></div>';
    }
    el('#fcz-agadd').onclick = function () {
      var n = el('#fcz-agn').value.trim(), t = el('#fcz-agt').value.trim(), dd = el('#fcz-agd').value, hh = el('#fcz-agh').value || '09:00';
      if (!n || !t || !dd) { aviso('Preencha contato, mensagem e dia.'); return; }
      var f = ficha(n); var num = soNumero(n); if (/^\+?[\d\s()-]+$/.test(n) && num.length >= 12) f.tel = num;
      dados.agendados.push({ id: 'ag' + Date.now(), nome: n, texto: t, quando: dd + 'T' + hh, feito: false });
      salvar(); mostrar(); sinal(); aviso('Agendado para ' + dataBR(dd + 'T' + hh) + '.');
    };
    c.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var d2 = b.dataset, x;
      if (d2.agabrir || d2.agok || d2.agdel) x = dados.agendados.filter(function (y) { return y.id === (d2.agabrir || d2.agok || d2.agdel); })[0];
      if (d2.agabrir && x) { abrirConversa(x.nome, montarTexto(x.texto, x.nome)); x.feito = true; salvar(); sinal(); }
      else if (d2.agok && x) { x.feito = true; salvar(); mostrar(); sinal(); }
      else if (d2.agdel && x) { if (!confirmar('Apagar este agendamento?', b)) return; dados.agendados = dados.agendados.filter(function (y) { return y !== x; }); salvar(); mostrar(); sinal(); }
      else if (d2.lemabrir) {
        var r = dados.respostas.filter(function (y) { return y.atalho === 'retorno'; })[0];
        abrirConversa(d2.lemabrir, montarTexto(r ? r.texto : 'Oi {nome}, tudo bem?', d2.lemabrir));
      } else if (d2.lemok) {
        var f = ficha(d2.lemok); f.lembrete = ''; f.atualizado = Date.now(); salvar(); mostrar(); sinal();
      }
    };
  }
  /* bolinha vermelha no botão WFC quando há algo para fazer */
  function sinal() {
    var n = vencidosAgenda().length + Object.keys(dados.contatos).filter(function (k) { var l = dados.contatos[k].lembrete; return l && l <= hoje(); }).length;
    var b = el('#fcz-bolinha'); if (!b) return;
    b.hidden = !n; b.textContent = n > 9 ? '9+' : n;
    var novos = vencidosAgenda().filter(function (x) { return !x.avisado; });
    if (novos.length) {
      novos.forEach(function (x) { x.avisado = true; }); salvar();
      aviso('Hora de mandar mensagem para ' + novos[0].nome + '. Abra a aba Agenda.');
    }
  }

  /* ---------- Imóvel: manda para o robô de cadastro ---------- */
  function mandarRobo(texto, idMsg, cb) {
    if (!/^\s*\*?(im[oó]vel|cadastrar|cadastro)\b/i.test(texto)) texto = 'Imóvel ' + texto;
    var reg = { id: idMsg || 'fczap' + Date.now(), quando: agoraISO(), texto: texto.slice(0, 300), status: '...' };
    var corpo = { eventDetails: { type: 'chat', body: texto, id: { fromMe: true, id: reg.id, remote: { user: MEU_NUMERO } } } };
    fetch(ROBO, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
      .then(function (r) { reg.status = r.status; })
      .catch(function () { reg.status = 'sem internet'; })
      .then(function () {
        reg.textoInteiro = texto;
        dados.envios = dados.envios.filter(function (x) { return x.id !== reg.id; });
        dados.envios.unshift(reg); dados.envios = dados.envios.slice(0, 30); salvar();
        if (cb) cb(typeof reg.status === 'number' && reg.status < 400, reg);
        if (aba === 'imovel' && window.__fczPainel.classList.contains('aberto')) mostrar();
      });
  }
  function telaImovel(c) {
    var eu = dados.config.eu, atual = conversaAtual();
    c.innerHTML = '<p class="fcz-dica">Escreva os dados ou cole o link do anúncio. O robô monta a ficha e deixa um rascunho no Painel ADM (botão verde "Rascunhos do WhatsApp") para você conferir e pôr as fotos.</p>' +
      '<textarea class="fcz-campo" id="fcz-im" rows="5" placeholder="Ex.: Sobrado 2 quartos na Cidade Kemel, 2 vagas, 120 m², R$ 450 mil"></textarea>' +
      '<button type="button" class="fcz-btn" id="fcz-imenv">Mandar para o robô</button>' +
      '<a class="fcz-link" href="https://fcostacorretor.com/painel_adm.html" target="_blank" rel="noopener">Abrir o Painel ADM</a>' +
      '<p class="fcz-rot">Pela conversa com você mesmo</p>' +
      '<p class="fcz-dica">Ligado: toda mensagem sua que começa com "Imóvel", na conversa com você mesmo, vai sozinha para o robô (só para o robô; nada vai para cliente). Só lê mensagens novas, com essa conversa aberta.</p>' +
      '<label class="fcz-check"><input type="checkbox" id="fcz-auto"' + (dados.config.autoImovel ? ' checked' : '') + '> Ler minhas mensagens "Imóvel"</label>' +
      '<p class="fcz-dica">Conversa com você mesmo: <b>' + (eu ? esc(eu) : 'ainda não marcada') + '</b></p>' +
      (atual ? '<button type="button" class="fcz-btn fcz-linha2" id="fcz-soueu">Marcar "' + esc(atual) + '" como conversa comigo</button>' : '<p class="fcz-dica">Abra a conversa com você mesmo para marcar.</p>') +
      '<p class="fcz-rot">Últimos envios (' + dados.envios.length + ')</p>' +
      (dados.envios.length ? dados.envios.map(function (x, i) {
        var ok = typeof x.status === 'number' && x.status < 400;
        return '<div class="fcz-ag"><small>' + dataBR(x.quando) + '</small> <b class="' + (ok ? 'fcz-ok' : 'fcz-erro') + '">' + esc(x.status) + (ok ? ' recebido' : ' erro') + '</b><span>' + esc(x.texto) + '</span>' +
          '<div class="fcz-linha"><button type="button" class="fcz-mini" data-reenv="' + i + '">Reenviar</button></div></div>';
      }).join('') : '<p class="fcz-vazio">Nenhum ainda.</p>');
    el('#fcz-imenv').onclick = function () {
      var t = el('#fcz-im').value.trim(); if (!t) { aviso('Escreva os dados do imóvel.'); return; }
      var b = this; b.disabled = true; b.textContent = 'Mandando...';
      mandarRobo(t, null, function (ok) {
        b.disabled = false; b.textContent = 'Mandar para o robô';
        if (ok) { el('#fcz-im').value = ''; aviso('Mandado! Em 1 ou 2 minutos o rascunho aparece no Painel ADM.'); }
        else aviso('Não consegui mandar. Veja a internet e tente de novo.');
      });
    };
    el('#fcz-auto').onchange = function () {
      dados.config.autoImovel = this.checked; salvar();
      if (this.checked && !dados.config.eu) aviso('Agora abra a conversa com você mesmo e marque ela aqui.');
      else aviso(this.checked ? 'Ligado.' : 'Desligado.');
      marcarVistos();
    };
    var se = el('#fcz-soueu');
    if (se) se.onclick = function () { dados.config.eu = atual; salvar(); marcarVistos(); mostrar(); aviso('Pronto. Essa é a conversa com você mesmo.'); };
    c.onclick = function (e) {
      var b = e.target.closest('[data-reenv]'); if (!b) return;
      var x = dados.envios[+b.dataset.reenv];
      mandarRobo(x.textoInteiro || x.texto, x.id, function (ok) { aviso(ok ? 'Reenviado.' : 'Não foi. Tente de novo.'); });
    };
  }
  /* mensagens minhas na conversa aberta: [{id, texto}] */
  function minhasMensagens() {
    var main = el('#main'); if (!main) return [];
    return [].map.call(main.querySelectorAll('[data-id^="true_"]'), function (m) {
      var s = m.querySelector('span.selectable-text') || m.querySelector('.copyable-text span');
      var cp = m.querySelector('[data-pre-plain-text]');
      return { id: m.getAttribute('data-id'), texto: s ? (s.innerText || '').trim() : '', quando: cp ? cp.getAttribute('data-pre-plain-text') : '' };
    }).filter(function (x) { return x.texto; });
  }
  /* o que já está na tela conta como visto (não manda mensagens antigas) */
  function marcarVistos() {
    if (!dados.config.eu || conversaAtual() !== dados.config.eu) return;
    var mudou = false;
    minhasMensagens().forEach(function (m) { if (dados.vistos.indexOf(m.id) < 0) { dados.vistos.push(m.id); mudou = true; } });
    if (mudou) { dados.vistos = dados.vistos.slice(-500); salvar(); }
  }
  /* só mensagem de agora (até 15 minutos), pela hora que o WhatsApp mostra: "[14:05, 17/12/2026] Sérgio:" */
  function recente(q) {
    var m = String(q || '').match(/\[(\d{1,2}):(\d{2})(?:\s*([AP]M))?,\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\]/i);
    if (!m) return true;
    var h = +m[1] % 12 + (m[3] && /p/i.test(m[3]) ? 12 : (m[3] ? 0 : Math.floor(+m[1] / 12) * 12));
    var a = new Date(+m[6], +m[5] - 1, +m[4], h, +m[2]), b = new Date(+m[6], +m[4] - 1, +m[5], h, +m[2]);
    var agora = Date.now();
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
      var idCurto = (m.id.split('_').pop() || m.id).slice(0, 60);
      mandarRobo(m.texto, idCurto, function (ok) { aviso(ok ? 'Imóvel mandado para o robô. O rascunho aparece no Painel ADM.' : 'O robô não recebeu. Veja a aba Imóvel e clique Reenviar.'); });
    });
    if (mudou) { dados.vistos = dados.vistos.slice(-500); salvar(); }
  }

  /* ---------- Mais: nova conversa, links, todos os contatos, cópia ---------- */
  function telaMais(c) {
    var n = Object.keys(dados.contatos).length, cps = [];
    try { chrome.storage.local.get('fczap_copias', function (r) { cps = (r && r.fczap_copias) || []; desenharCopias(); }); } catch (e) {}
    c.innerHTML =
      '<p class="fcz-rot">Conversar com número não salvo</p>' +
      '<div class="fcz-linha"><input class="fcz-campo" id="fcz-num" placeholder="(11) 91234-5678"><button type="button" class="fcz-mini" id="fcz-numir">Abrir</button></div>' +
      '<p class="fcz-rot">Link de WhatsApp com mensagem pronta</p>' +
      '<p class="fcz-dica">Para pôr no site, anúncio ou cartão. Quem clica cai na sua conversa com a mensagem escrita.</p>' +
      '<textarea class="fcz-campo" id="fcz-lkt" rows="2">Olá Sérgio, vi seu anúncio e quero saber mais.</textarea>' +
      '<button type="button" class="fcz-btn fcz-linha2" id="fcz-lkger">Copiar o link</button>' +
      '<p class="fcz-rot">Todos os meus contatos (' + n + ')</p>' +
      '<p class="fcz-dica">Funciona no WhatsApp normal e no WhatsApp Business (pelo WhatsApp Web). Puxa os nomes de todas as conversas para o Funil e a Agenda.</p>' +
      '<button type="button" class="fcz-btn" id="fcz-puxar">Puxar todas as conversas</button>' +
      '<label class="fcz-btn fcz-linha2">Trazer contatos do Google (arquivo .csv)<input type="file" id="fcz-csv" accept=".csv,text/csv" hidden></label>' +
      '<p class="fcz-dica">No Google Contatos: Exportar &gt; CSV do Google. Depois escolha o arquivo aqui.</p>' +
      '<label class="fcz-check"><input type="checkbox" id="fcz-barra"' + (dados.config.barra ? ' checked' : '') + '> Mostrar a barra de etiquetas em cima das conversas</label>' +
      '<p class="fcz-rot">Follow-up</p><div class="fcz-linha"><span class="fcz-dica" style="margin:8px 0">Avisar quem está sem resposta há</span><input class="fcz-campo" type="number" min="1" max="60" id="fcz-fdias" value="' + (dados.config.followDias || 3) + '" style="width:70px"><span class="fcz-dica" style="margin:8px 0">dias</span></div>' +
      '<p class="fcz-rot">Cópia de segurança</p>' +
      '<p class="fcz-dica">Guardado neste Chrome: ' + dados.respostas.length + ' respostas, ' + dados.etiquetas.length + ' etiquetas, ' + n + ' contatos e ' + dados.agendados.filter(function (x) { return !x.feito; }).length + ' agendamentos. Todo dia o FCosta Zap faz uma cópia sozinho (guarda 7 dias).</p>' +
      '<button type="button" class="fcz-btn" id="fcz-baixar">Salvar cópia (arquivo)</button>' +
      '<label class="fcz-btn fcz-linha2">Trazer de volta uma cópia<input type="file" id="fcz-abrir" accept=".json,application/json" hidden></label>' +
      '<div id="fcz-copias"></div>';
    function desenharCopias() {
      var d = el('#fcz-copias'); if (!d) return;
      d.innerHTML = cps.length ? '<p class="fcz-rot">Cópias automáticas</p>' + cps.map(function (x, i) {
        return '<div class="fcz-etl">' + dataBR(x.dia) + ' — ' + Object.keys(x.dados.contatos || {}).length + ' contatos<button type="button" class="fcz-mini" data-volta="' + i + '">Voltar esta</button></div>';
      }).join('') : '';
    }
    el('#fcz-numir').onclick = function () {
      var num = soNumero(el('#fcz-num').value);
      if (num.length < 12) { aviso('Número incompleto. Ponha DDD e número.'); return; }
      location.href = 'https://web.whatsapp.com/send?phone=' + num;
    };
    el('#fcz-lkger').onclick = function () { copiar('https://wa.me/' + MEU_NUMERO + '?text=' + encodeURIComponent(el('#fcz-lkt').value.trim())); };
    el('#fcz-puxar').onclick = function () { puxarConversas(this); };
    el('#fcz-csv').onchange = function () {
      var f = this.files[0]; if (!f) return;
      f.text().then(function (t) { var q = importarCSV(t); salvar(); mostrar(); aviso(q + ' contatos trazidos do arquivo.'); })
        .catch(function () { aviso('Não consegui ler esse arquivo.'); });
    };
    el('#fcz-barra').onchange = function () { dados.config.barra = this.checked; salvar(); atualizarBarra(); };
    el('#fcz-fdias').onchange = function () { dados.config.followDias = Math.max(1, Math.min(60, +this.value || 3)); salvar(); };
    el('#fcz-baixar').onclick = function () { baixarCopia(); };
    el('#fcz-abrir').onchange = function () {
      var f = this.files[0]; if (!f) return;
      f.text().then(function (t) {
        var d = JSON.parse(t);
        if (!d || !Array.isArray(d.respostas) || !Array.isArray(d.etiquetas) || typeof d.contatos !== 'object') throw new Error();
        usarCopia(d); aviso('Cópia trazida de volta.');
      }).catch(function () { aviso('Esse arquivo não é uma cópia do FCosta Zap.'); });
    };
    c.onclick = function (e) {
      var b = e.target.closest('[data-volta]'); if (!b) return;
      if (!confirmar('Voltar a cópia de ' + dataBR(cps[+b.dataset.volta].dia) + '? O que está agora vira uma cópia também.', b)) return;
      usarCopia(cps[+b.dataset.volta].dados); aviso('Cópia de volta.');
    };
  }
  function usarCopia(d) {
    copiaAutomatica(true);
    dados = Object.assign(JSON.parse(JSON.stringify(PADRAO)), d, { versao: d.versao || 1 });
    atualizarDados(); salvar(); mostrar();
  }
  function baixarCopia() {
    var a = document.createElement('a'), d = new Date();
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }));
    a.download = 'fcosta-zap-backup_' + doisDig(d.getDate()) + '-' + doisDig(d.getMonth() + 1) + '-' + d.getFullYear() + '_' + doisDig(d.getHours()) + '-' + doisDig(d.getMinutes()) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    aviso('Cópia salva na pasta Downloads.');
  }
  /* uma cópia por dia dentro do Chrome, guarda as 7 últimas */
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

  /* rola a lista de conversas até o fim e guarda todos os nomes (não abre nem manda nada) */
  function puxarConversas(botao) {
    var lista = el('#pane-side') || el('#side [aria-label][role="grid"]') || el('#side');
    if (!lista) { aviso('Não achei a lista de conversas.'); return; }
    botao.disabled = true;
    var achados = {}, parado = 0, ultimoTopo = -1, antes = Object.keys(dados.contatos).length;
    lista.scrollTop = 0;
    var iv = setInterval(function () {
      lista.querySelectorAll('span[dir="auto"][title]').forEach(function (s) {
        var n = (s.getAttribute('title') || '').trim();
        if (n && n.length < 80 && !/^(~|\d{1,2}:\d{2}$)/.test(n)) achados[n] = 1;
      });
      botao.textContent = 'Puxando... ' + Object.keys(achados).length;
      lista.scrollTop += Math.max(300, lista.clientHeight * 0.8);
      if (lista.scrollTop === ultimoTopo) parado++; else parado = 0;
      ultimoTopo = lista.scrollTop;
      if (parado >= 3) {
        clearInterval(iv); lista.scrollTop = 0;
        Object.keys(achados).forEach(function (n) {
          if (dados.contatos[n]) return;
          var num = soNumero(n);
          dados.contatos[n] = { etiquetas: [], nota: '', lembrete: '', imovel: '', tel: (/^\+?[\d\s()-]+$/.test(n) && num.length >= 12) ? num : '', atualizado: 0 };
        });
        salvar();
        var novos = Object.keys(dados.contatos).length - antes;
        botao.disabled = false; botao.textContent = 'Puxar todas as conversas';
        aviso(Object.keys(achados).length + ' conversas lidas, ' + novos + ' contatos novos.');
        if (aba === 'mais') mostrar();
      }
    }, 700);
  }
  /* arquivo CSV do Google Contatos (ou outro com nome e telefone) */
  function importarCSV(t) {
    var linhas = lerCSV(t); if (linhas.length < 2) return 0;
    var cab = linhas[0].map(function (x) { return x.toLowerCase(); });
    function col(re) { for (var i = 0; i < cab.length; i++) if (re.test(cab[i])) return i; return -1; }
    var cNome = col(/^name$|^nome$|^display name$/), cPri = col(/^first name$|^given name$|^primeiro nome$/), cSob = col(/^last name$|^family name$|^sobrenome$/);
    var cTel = col(/phone 1 - value|telefone 1 - valor|^phone|^telefone|^celular|mobile/);
    var cNota = col(/^notes$|^observa/);
    var q = 0;
    linhas.slice(1).forEach(function (l) {
      var nome = (cNome > -1 ? l[cNome] : '') || [cPri > -1 ? l[cPri] : '', cSob > -1 ? l[cSob] : ''].join(' ').trim();
      var tel = cTel > -1 ? soNumero((l[cTel] || '').split(':::')[0]) : '';
      if (!nome && !tel) return;
      nome = nome || '+' + tel;
      var f = dados.contatos[nome];
      if (!f) { f = dados.contatos[nome] = { etiquetas: [], nota: '', lembrete: '', imovel: '', tel: '', atualizado: 0 }; q++; }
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

  /* ---------- barra de etiquetas em cima da lista de conversas ---------- */
  function atualizarBarra() {
    var side = el('#side'), velha = el('#fcz-barra');
    if (!side || !dados.config.barra) { if (velha) velha.remove(); return; }
    var conta = {};
    Object.keys(dados.contatos).forEach(function (n) { dados.contatos[n].etiquetas.forEach(function (e) { conta[e] = (conta[e] || 0) + 1; }); });
    var html = dados.etiquetas.map(function (et) {
      return '<button type="button" style="--cor:' + esc(et.cor) + '" data-filtro="' + esc(et.nome) + '"' + (filtroEt === et.nome ? ' class="on"' : '') + '>' + esc(et.nome) + ' <b>' + (conta[et.nome] || 0) + '</b></button>';
    }).join('');
    if (!velha || velha.parentNode !== side) {
      if (velha) velha.remove();
      velha = document.createElement('div'); velha.id = 'fcz-barra';
      velha.onclick = function (e) {
        var b = e.target.closest('[data-filtro]'); if (!b) return;
        filtroEt = filtroEt === b.dataset.filtro ? '' : b.dataset.filtro; abrirPainel('funil');
      };
      side.insertBefore(velha, side.firstChild);
    }
    if (velha._html !== html) { velha.innerHTML = html; velha._html = html; }
  }

  /* ---------- selo da conversa aberta (etiquetas no topo da conversa) ---------- */
  function atualizarSelo() {
    var cab = el('#main header'); var velho = el('#fcz-selo'); if (velho) velho.remove();
    if (!cab) return;
    var f = dados.contatos[conversaAtual()]; if (!f || (!f.etiquetas.length && !f.imovel)) return;
    var s = document.createElement('div'); s.id = 'fcz-selo';
    s.innerHTML = f.etiquetas.map(function (n) { return '<span style="--cor:' + esc(corEt(n)) + '">' + esc(n) + '</span>'; }).join('') +
      (f.imovel ? '<span style="--cor:#EDE8DF">' + esc(f.imovel) + '</span>' : '');
    s.onclick = function () { abrirPainel('contato'); };
    cab.appendChild(s);
  }

  var ultima = '';
  function relogio() {
    var n = conversaAtual();
    if (n !== ultima) {
      ultima = n; abertaEm = Date.now(); atualizarSelo(); marcarVistos();
      if (window.__fczPainel && window.__fczPainel.classList.contains('aberto') && (aba === 'contato' || aba === 'imovel')) mostrar();
    }
    vigiarImovel();
    if (!el('#fcz-barra') && dados.config.barra) atualizarBarra();
  }

  carregar(function () {
    criarTela(); atualizarBarra(); sinal(); copiaAutomatica();
    /* texto que ficou esperando a conversa abrir (ex.: agendamento para número) */
    try {
      var dep = sessionStorage.getItem('fczap_depois');
      if (dep) { sessionStorage.removeItem('fczap_depois'); var t0 = Date.now(); var iv = setInterval(function () { if (caixaMensagem()) { clearInterval(iv); setTimeout(function () { escreverNaCaixa(dep, true); aviso('Texto colocado. Confira e envie.'); }, 800); } else if (Date.now() - t0 > 60000) clearInterval(iv); }, 500); }
    } catch (e) {}
    setInterval(relogio, 1000);
    setInterval(function () { sinal(); copiaAutomatica(); }, 30000);
  });
})();
