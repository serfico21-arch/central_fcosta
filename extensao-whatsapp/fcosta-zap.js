/* FCosta Zap — extensão pessoal do Sérgio Costa para o WhatsApp Web.
   Faz: respostas rápidas, etiquetas e funil, anotação e lembrete por contato,
   cadastro de imóvel pelo robô (Netlify) e cópia de segurança.
   Não manda nada sozinho: o texto entra na caixa de mensagem e o Sérgio aperta Enviar.
   Os dados ficam guardados no próprio Chrome (chrome.storage.local). */
(function () {
  'use strict';
  if (window.__fcZap) return;
  window.__fcZap = true;

  var ROBO = 'https://ephemeral-kitten-41b175.netlify.app/.netlify/functions/whatsapp-robo-background';
  var MEU_NUMERO = '5511993509109';

  var PADRAO = {
    respostas: [
      { atalho: 'oi', texto: 'Olá {nome}! Aqui é o Sérgio Costa, corretor de imóveis (CRECI-SP 294791-F). Como posso te ajudar?' },
      { atalho: 'imoveis', texto: 'Veja os imóveis que tenho disponíveis: https://fcostacorretor.com/comprar.html\nSe algum te interessar, me fala o código que eu te passo todos os detalhes.' },
      { atalho: 'visita', texto: '{nome}, vamos marcar a visita? Me diga o melhor dia e horário para você.' },
      { atalho: 'vender', texto: 'Quer vender ou alugar seu imóvel? Me mande o endereço, o valor que deseja e algumas fotos. Eu faço a avaliação sem compromisso.' },
      { atalho: 'docs', texto: 'Para dar andamento, preciso destes documentos:\n- RG e CPF\n- Comprovante de residência\n- Comprovante de renda\n- Certidão de estado civil' },
      { atalho: 'obrigado', texto: 'Obrigado pelo contato, {nome}! Qualquer dúvida estou à disposição. Sérgio Costa, CRECI-SP 294791-F.' }
    ],
    etiquetas: [
      { nome: 'Novo contato', cor: '#E0533F' },
      { nome: 'Em conversa', cor: '#E3A13F' },
      { nome: 'Visita marcada', cor: '#8E6FD8' },
      { nome: 'Proposta', cor: '#3F8FE0' },
      { nome: 'Documentação', cor: '#2BB3A3' },
      { nome: 'Fechado', cor: '#25D366' },
      { nome: 'Proprietário', cor: '#D86FA8' },
      { nome: 'Lead de locação', cor: '#C9A96E' }
    ],
    contatos: {} /* nome do contato -> { etiquetas:[], nota:'', lembrete:'AAAA-MM-DD', atualizado: número } */
  };

  var dados = JSON.parse(JSON.stringify(PADRAO));
  var aba = 'respostas';
  var editando = null;

  /* ---------- guardar ---------- */
  function carregar(cb) {
    try {
      chrome.storage.local.get('fczap', function (r) {
        if (r && r.fczap) dados = Object.assign({}, PADRAO, r.fczap);
        cb();
      });
    } catch (e) { cb(); }
  }
  function salvar() { try { chrome.storage.local.set({ fczap: dados }); } catch (e) {} }

  /* ---------- utilidades ---------- */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(sel, raiz) { return (raiz || document).querySelector(sel); }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dataBR(s) { if (!s) return ''; var p = s.split('-'); return p[2] + '/' + p[1]; }
  function aviso(txt) {
    var a = el('#fcz-aviso'); if (!a) return;
    a.textContent = txt; a.classList.add('ver'); clearTimeout(a._t);
    a._t = setTimeout(function () { a.classList.remove('ver'); }, 3000);
  }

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
  function montarTexto(t) {
    return t.replace(/\{nome\}/g, primeiroNome(conversaAtual())).replace(/\s+([!,.?])/g, '$1').replace(/ {2,}/g, ' ');
  }

  /* ---------- tela ---------- */
  function criarTela() {
    var b = document.createElement('button');
    b.id = 'fcz-botao'; b.type = 'button'; b.title = 'FCosta Zap'; b.textContent = 'F';
    b.onclick = function () { painel.classList.toggle('aberto'); if (painel.classList.contains('aberto')) mostrar(); };
    document.body.appendChild(b);

    var painel = document.createElement('aside');
    painel.id = 'fcz-painel';
    painel.innerHTML =
      '<div class="fcz-topo"><b>FCosta Zap</b><button type="button" class="fcz-x" aria-label="Fechar">×</button></div>' +
      '<nav class="fcz-abas">' +
      '<button data-aba="respostas">Respostas</button><button data-aba="contato">Contato</button>' +
      '<button data-aba="funil">Funil</button><button data-aba="imovel">Imóvel</button><button data-aba="copia">Cópia</button>' +
      '</nav><div class="fcz-corpo" id="fcz-corpo"></div><div id="fcz-aviso" role="status"></div>';
    document.body.appendChild(painel);
    painel.querySelector('.fcz-x').onclick = function () { painel.classList.remove('aberto'); };
    painel.querySelectorAll('[data-aba]').forEach(function (x) {
      x.onclick = function () { aba = x.dataset.aba; mostrar(); };
    });
    window.__fczPainel = painel;
  }

  function mostrar() {
    var painel = window.__fczPainel; if (!painel) return;
    painel.querySelectorAll('[data-aba]').forEach(function (x) { x.classList.toggle('ativa', x.dataset.aba === aba); });
    var c = el('#fcz-corpo');
    ({ respostas: telaRespostas, contato: telaContato, funil: telaFunil, imovel: telaImovel, copia: telaCopia })[aba](c);
    atualizarSelo();
  }

  /* ---------- Respostas rápidas ---------- */
  function telaRespostas(c) {
    c.innerHTML = '<p class="fcz-dica">Clique para pôr na conversa. Ou digite /atalho na caixa e aperte Tab.</p>' +
      '<input class="fcz-campo" id="fcz-busca" placeholder="Procurar resposta">' +
      '<div id="fcz-lista"></div>' +
      '<details class="fcz-nova"><summary>+ Nova resposta</summary>' +
      '<input class="fcz-campo" id="fcz-at" placeholder="Atalho (ex.: oi)">' +
      '<textarea class="fcz-campo" id="fcz-tx" rows="4" placeholder="Texto. Use {nome} para o primeiro nome do cliente."></textarea>' +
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
    botao.dataset.ok = '1'; botao.textContent = 'Confirmar'; aviso(txt + ' Clique de novo para confirmar.');
    setTimeout(function () { delete botao.dataset.ok; botao.textContent = 'Apagar'; }, 4000);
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

  /* ---------- Contato: etiquetas, anotação e lembrete ---------- */
  function ficha(nome) {
    if (!dados.contatos[nome]) dados.contatos[nome] = { etiquetas: [], nota: '', lembrete: '', atualizado: Date.now() };
    return dados.contatos[nome];
  }
  function telaContato(c) {
    var nome = conversaAtual();
    if (!nome) { c.innerHTML = '<p class="fcz-dica">Abra uma conversa para pôr etiqueta, anotação ou lembrete.</p>'; return; }
    var f = dados.contatos[nome] || { etiquetas: [], nota: '', lembrete: '' };
    c.innerHTML = '<h3 class="fcz-nome">' + esc(nome) + '</h3>' +
      '<p class="fcz-rot">Etiquetas</p><div class="fcz-chips">' + dados.etiquetas.map(function (et) {
        var on = f.etiquetas.indexOf(et.nome) > -1;
        return '<button type="button" class="fcz-chip' + (on ? ' on' : '') + '" style="--cor:' + esc(et.cor) + '" data-et="' + esc(et.nome) + '">' + esc(et.nome) + '</button>';
      }).join('') + '</div>' +
      '<p class="fcz-rot">Anotação</p><textarea class="fcz-campo" id="fcz-nota" rows="4" placeholder="Ex.: procura casa 2 quartos até 300 mil, Itaim">' + esc(f.nota) + '</textarea>' +
      '<p class="fcz-rot">Lembrar de chamar em</p><input class="fcz-campo" type="date" id="fcz-lem" value="' + esc(f.lembrete) + '">' +
      '<button type="button" class="fcz-btn" id="fcz-salvar">Salvar</button>' +
      '<details class="fcz-nova"><summary>Gerenciar etiquetas</summary>' +
      '<div class="fcz-linha"><input class="fcz-campo" id="fcz-etn" placeholder="Nova etiqueta"><input type="color" id="fcz-etc" value="#C9A96E"></div>' +
      '<button type="button" class="fcz-btn" id="fcz-etadd">Criar etiqueta</button>' +
      '<div id="fcz-etlista">' + dados.etiquetas.map(function (et, i) { return '<div class="fcz-etl"><span style="background:' + esc(et.cor) + '"></span>' + esc(et.nome) + '<button type="button" class="fcz-mini" data-etdel="' + i + '">Apagar</button></div>'; }).join('') + '</div></details>';
    c.querySelector('.fcz-chips').onclick = function (e) {
      var b = e.target.closest('[data-et]'); if (!b) return; b.classList.toggle('on');
    };
    el('#fcz-salvar').onclick = function () {
      var fi = ficha(nome);
      fi.etiquetas = [].map.call(c.querySelectorAll('.fcz-chip.on'), function (b) { return b.dataset.et; });
      fi.nota = el('#fcz-nota').value.trim(); fi.lembrete = el('#fcz-lem').value; fi.atualizado = Date.now();
      if (!fi.etiquetas.length && !fi.nota && !fi.lembrete) delete dados.contatos[nome];
      salvar(); aviso('Contato salvo.'); atualizarSelo();
    };
    el('#fcz-etadd').onclick = function () {
      var n = el('#fcz-etn').value.trim(); if (!n) { aviso('Escreva o nome da etiqueta.'); return; }
      if (dados.etiquetas.some(function (x) { return x.nome === n; })) { aviso('Essa etiqueta já existe.'); return; }
      dados.etiquetas.push({ nome: n, cor: el('#fcz-etc').value }); salvar(); mostrar();
    };
    el('#fcz-etlista').onclick = function (e) {
      var b = e.target.closest('[data-etdel]'); if (!b) return;
      var et = dados.etiquetas[+b.dataset.etdel];
      if (!confirmar('Apagar a etiqueta "' + et.nome + '"?', b)) return;
      dados.etiquetas.splice(+b.dataset.etdel, 1);
      Object.keys(dados.contatos).forEach(function (k) { dados.contatos[k].etiquetas = dados.contatos[k].etiquetas.filter(function (x) { return x !== et.nome; }); });
      salvar(); mostrar();
    };
  }

  /* ---------- Funil ---------- */
  function abrirConversa(nome) {
    var num = nome.replace(/\D/g, '');
    if (/^\+?[\d\s()-]+$/.test(nome) && num.length >= 10) { location.href = 'https://web.whatsapp.com/send?phone=' + num; return; }
    var busca = el('#side div[contenteditable="true"]');
    if (!busca) { aviso('Procure "' + nome + '" na lista de conversas.'); return; }
    busca.focus(); document.execCommand('selectAll', false, null); document.execCommand('insertText', false, nome);
    aviso('Procurando "' + nome + '". Clique na conversa.');
  }
  function telaFunil(c) {
    var nomes = Object.keys(dados.contatos), h = hoje();
    var vencidos = nomes.filter(function (n) { var l = dados.contatos[n].lembrete; return l && l <= h; });
    var html = '';
    if (vencidos.length) {
      html += '<div class="fcz-col"><p class="fcz-coltit" style="--cor:#E0533F">Chamar hoje <span>' + vencidos.length + '</span></p>' +
        vencidos.map(function (n) { return item(n, true); }).join('') + '</div>';
    }
    dados.etiquetas.forEach(function (et) {
      var l = nomes.filter(function (n) { return dados.contatos[n].etiquetas.indexOf(et.nome) > -1; })
        .sort(function (a, b) { return dados.contatos[b].atualizado - dados.contatos[a].atualizado; });
      html += '<div class="fcz-col"><p class="fcz-coltit" style="--cor:' + esc(et.cor) + '">' + esc(et.nome) + ' <span>' + l.length + '</span></p>' +
        (l.length ? l.map(function (n) { return item(n, false); }).join('') : '<p class="fcz-vazio">Ninguém aqui.</p>') + '</div>';
    });
    c.innerHTML = '<p class="fcz-dica">Clique no nome para abrir a conversa.</p>' + html;
    function item(n, lem) {
      var f = dados.contatos[n];
      return '<button type="button" class="fcz-item" data-abrir="' + esc(n) + '"><b>' + esc(n) + '</b>' +
        (f.nota ? '<small>' + esc(f.nota.slice(0, 70)) + '</small>' : '') +
        (f.lembrete ? '<small class="' + (lem ? 'fcz-atrasado' : '') + '">Lembrete: ' + dataBR(f.lembrete) + '</small>' : '') + '</button>';
    }
    c.onclick = function (e) { var b = e.target.closest('[data-abrir]'); if (b) abrirConversa(b.dataset.abrir); };
  }

  /* ---------- Imóvel: manda para o robô de cadastro ---------- */
  function telaImovel(c) {
    c.onclick = null;
    c.innerHTML = '<p class="fcz-dica">Escreva os dados ou cole o link do anúncio. O robô monta a ficha e deixa um rascunho no Painel ADM (aba Adicionar) para você conferir e pôr as fotos.</p>' +
      '<textarea class="fcz-campo" id="fcz-im" rows="6" placeholder="Ex.: Sobrado 2 quartos na Cidade Kemel, 2 vagas, 120 m², R$ 450 mil"></textarea>' +
      '<button type="button" class="fcz-btn" id="fcz-imenv">Mandar para o robô</button>' +
      '<a class="fcz-link" href="https://fcostacorretor.com/painel_adm.html" target="_blank" rel="noopener">Abrir o Painel ADM</a>';
    el('#fcz-imenv').onclick = function () {
      var t = el('#fcz-im').value.trim(); if (!t) { aviso('Escreva os dados do imóvel.'); return; }
      if (!/^\s*\*?(im[oó]vel|cadastrar|cadastro)\b/i.test(t)) t = 'Imóvel ' + t;
      var b = this; b.disabled = true; b.textContent = 'Mandando...';
      var corpo = { eventDetails: { type: 'chat', body: t, id: { fromMe: true, id: 'fczap' + Date.now(), remote: { user: MEU_NUMERO } } } };
      fetch(ROBO, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
        .then(function (r) {
          if (r.status >= 400) throw new Error('erro ' + r.status);
          el('#fcz-im').value = ''; aviso('Mandado! Em 1 ou 2 minutos o rascunho aparece no Painel ADM.');
        })
        .catch(function () { aviso('Não consegui mandar. Veja a internet e tente de novo.'); })
        .then(function () { b.disabled = false; b.textContent = 'Mandar para o robô'; });
    };
  }

  /* ---------- Cópia de segurança ---------- */
  function telaCopia(c) {
    c.onclick = null;
    var n = Object.keys(dados.contatos).length;
    c.innerHTML = '<p class="fcz-dica">Guardado neste Chrome: ' + dados.respostas.length + ' respostas, ' + dados.etiquetas.length + ' etiquetas e ' + n + ' contatos.</p>' +
      '<p class="fcz-dica">Salve uma cópia de vez em quando. Para levar para outro computador, salve aqui e abra lá.</p>' +
      '<button type="button" class="fcz-btn" id="fcz-baixar">Salvar cópia (arquivo)</button>' +
      '<label class="fcz-btn fcz-linha2">Trazer de volta uma cópia<input type="file" id="fcz-abrir" accept=".json,application/json" hidden></label>';
    el('#fcz-baixar').onclick = function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }));
      a.download = 'fcosta-zap-copia-' + hoje() + '.json'; document.body.appendChild(a); a.click(); a.remove();
      aviso('Cópia salva na pasta Downloads.');
    };
    el('#fcz-abrir').onchange = function () {
      var f = this.files[0]; if (!f) return;
      f.text().then(function (t) {
        var d = JSON.parse(t);
        if (!d || !Array.isArray(d.respostas) || !Array.isArray(d.etiquetas) || typeof d.contatos !== 'object') throw new Error();
        dados = { respostas: d.respostas, etiquetas: d.etiquetas, contatos: d.contatos || {} };
        salvar(); mostrar(); aviso('Cópia trazida de volta.');
      }).catch(function () { aviso('Esse arquivo não é uma cópia do FCosta Zap.'); });
    };
  }

  /* ---------- selo da conversa aberta (etiquetas no topo da conversa) ---------- */
  function atualizarSelo() {
    var cab = el('#main header'); var velho = el('#fcz-selo'); if (velho) velho.remove();
    if (!cab) return;
    var f = dados.contatos[conversaAtual()]; if (!f || !f.etiquetas.length) return;
    var s = document.createElement('div'); s.id = 'fcz-selo';
    s.innerHTML = f.etiquetas.map(function (n) {
      var et = dados.etiquetas.filter(function (x) { return x.nome === n; })[0];
      return '<span style="--cor:' + esc(et ? et.cor : '#C9A96E') + '">' + esc(n) + '</span>';
    }).join('');
    s.onclick = function () { aba = 'contato'; window.__fczPainel.classList.add('aberto'); mostrar(); };
    cab.appendChild(s);
  }
  var ultima = '';
  setInterval(function () {
    var n = conversaAtual();
    if (n !== ultima) { ultima = n; atualizarSelo(); if (window.__fczPainel && window.__fczPainel.classList.contains('aberto') && aba === 'contato') mostrar(); }
  }, 1000);

  carregar(function () { criarTela(); });
})();
