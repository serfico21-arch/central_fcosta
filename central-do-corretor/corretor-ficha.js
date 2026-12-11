/* SUA IMOBILIÁRIA — FICHA COMUM: as ferramentas "conversam entre si".
   O que você digita numa ferramenta (nome do cliente, CPF, telefone, endereço, área, quartos, valor...)
   fica guardado em localStorage 'fc_ficha' e aparece sozinho nas outras ferramentas, nos campos vazios.
   Nunca apaga o que já está escrito na página. Botão "Novo cliente / imóvel" limpa a ficha.
   Uso: <script src="corretor-google.js" defer></script><script src="corretor-ficha.js" defer></script> antes do </body>.
   Para ligar mais uma ferramenta: acrescente a página em MAPA abaixo  { 'id-do-campo': 'nome-na-ficha' }. */
(function () {
  var K = 'fc_ficha';
  var NOMES = {
    cliente_nome: 'Cliente', cliente_cpf: 'CPF', cliente_tel: 'Telefone', cliente_renda: 'Renda',
    imovel_endereco: 'Endereço', imovel_bairro: 'Bairro', imovel_codigo: 'Código', imovel_area: 'Área',
    imovel_quartos: 'Quartos', imovel_suites: 'Suítes', imovel_banheiros: 'Banheiros', imovel_vagas: 'Vagas',
    imovel_valor: 'Valor', imovel_condominio: 'Condomínio', imovel_iptu: 'IPTU'
  };
  var MAPA = {
    'consulta_locatario.html': { nome: 'cliente_nome', cpf: 'cliente_cpf', tel: 'cliente_tel', renda: 'cliente_renda' },
    'analise-cadastro.html': { nome: 'cliente_nome', cpf: 'cliente_cpf', tel: 'cliente_tel', renda: 'cliente_renda', imov: 'imovel_endereco' },
    'opiniao-valor-ovm.html': { cliente: 'cliente_nome', cliente_tel: 'cliente_tel', endereco: 'imovel_endereco', area: 'imovel_area', dorm: 'imovel_quartos', vagas: 'imovel_vagas', condominio: 'imovel_condominio', iptu: 'imovel_iptu' },
    'vistoria_pro.html': { 'f-cliente': 'cliente_nome', 'f-endereco': 'imovel_endereco' },
    'descricao-imovel.html': { 'desc-bairro': 'imovel_bairro', 'desc-quartos': 'imovel_quartos', 'desc-suites': 'imovel_suites', 'desc-banheiros': 'imovel_banheiros', 'desc-vagas': 'imovel_vagas', 'desc-area': 'imovel_area', 'desc-valor': 'imovel_valor', 'desc-condominio': 'imovel_condominio' },
    'precificacao-imovel.html': { 'prec-endereco-alvo': 'imovel_endereco', 'prec-area-alvo': 'imovel_area' },
    'banner-imovel.html': { 'banner-preco': 'imovel_valor', 'banner-quartos': 'imovel_quartos', 'banner-area': 'imovel_area' },
    'tour-aereo.html': { end: 'imovel_endereco', bairro: 'imovel_bairro', area: 'imovel_area', cod: 'imovel_codigo' },
    'raio-x-endereco.html': { q: 'imovel_endereco' }
  };
  var pg = (location.pathname.split('/').pop() || 'index.html').toLowerCase(), M = MAPA[pg];
  if (!M) return;

  function ler() { try { var o = JSON.parse(localStorage.getItem(K)); return o && o.c ? o : { c: {} }; } catch (e) { return { c: {} }; } }
  function gravar(f) { f.t = Date.now(); try { localStorage.setItem(K, JSON.stringify(f)); } catch (e) {} }
  function numero(v) { /* "R$ 350.000,00" -> "350000" para campos de número */
    var s = String(v).replace(/[^\d,.-]/g, '');
    if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/[.,](?=\d{3}(\D|$))/g, '');
    var n = parseFloat(s); return isNaN(n) ? '' : String(n);
  }
  function preencher() {
    var f = ler(), n = 0;
    Object.keys(M).forEach(function (id) {
      var el = document.getElementById(id), v = f.c[M[id]];
      if (!el || !v || el.value || el.type === 'range' || el.type === 'hidden') return;
      el.value = el.type === 'number' ? numero(v) : v;
      if (!el.value) return;
      n++; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    return n;
  }
  function guardar(e) {
    var el = e.target; if (!el || !el.id || !M[el.id]) return;
    var v = String(el.value || '').trim(); if (!v) return;
    var f = ler(); if (f.c[M[el.id]] === v) return;
    f.c[M[el.id]] = v; gravar(f); chip();
  }
  document.addEventListener('change', guardar, true);
  document.addEventListener('input', function (e) { clearTimeout(guardar._t); guardar._t = setTimeout(function () { guardar(e); }, 700); }, true);

  var box;
  function chip() {
    var f = ler(), quem = f.c.cliente_nome || f.c.imovel_endereco || f.c.imovel_codigo, q = Object.keys(f.c).length;
    if (!box) {
      box = document.createElement('div');
      box.style.cssText = 'position:fixed;right:10px;bottom:calc(64px + env(safe-area-inset-bottom,0px));z-index:99999;display:flex;align-items:center;gap:8px;max-width:calc(100% - 20px);padding:8px 10px;border-radius:14px;background:#1E3A5F;color:#fff;font:600 14px/1.3 system-ui,sans-serif;box-shadow:0 4px 14px #0004';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.a === 'ver') {
          var c = ler().c, t = Object.keys(c).map(function (k) { return (NOMES[k] || k) + ': ' + c[k]; }).join('\n');
          alert(t ? 'Ficha guardada (aparece nas outras ferramentas):\n\n' + t : 'A ficha está vazia.');
        } else if (b.dataset.a === 'novo') {
          if (!confirm('Começar um cliente/imóvel novo?\nA ficha comum fica vazia. O que está nesta página continua.')) return;
          gravar({ c: {} }); chip();
        } else if (b.dataset.a === 'doc') lerDocumento();
        else if (b.dataset.a === 'fechar') box.style.display = 'none';
      });
    }
    var bt = 'border:0;border-radius:10px;padding:7px 10px;font:600 13px system-ui,sans-serif;cursor:pointer;';
    box.innerHTML = '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">📋 ' + (q ? 'Ficha: ' + esc(quem || q + ' dados') : 'Ficha vazia') + '</span>' +
      (q ? '<button data-a="ver" style="' + bt + 'background:#3B9BD6;color:#fff">Ver</button><button data-a="novo" style="' + bt + 'background:#D6B266;color:#1b2635">Novo</button>' : '') +
      (window.FCG && FCG.chave('gemini') ? '<button data-a="doc" title="Tirar foto do RG, CNH, IPTU ou matrícula e preencher sozinho" style="' + bt + 'background:#16a34a;color:#fff">📷 Documento</button>' : '') +
      '<button data-a="fechar" aria-label="Esconder" style="' + bt + 'background:transparent;color:#fff">✕</button>';
  }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 40); }
  /* 📷 Documento: foto do RG/CNH/CPF/IPTU/matrícula → o Google (Gemini) lê e preenche a ficha */
  function reduzir(arq) {
    return new Promise(function (ok, no) {
      var fr = new FileReader();
      fr.onerror = function () { no(new Error('Não consegui abrir o arquivo.')); };
      fr.onload = function () {
        if (!/^image\//.test(arq.type)) return ok(fr.result);
        var im = new Image();
        im.onload = function () {
          var e = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * e); c.height = Math.round(im.height * e);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.85));
        };
        im.onerror = function () { ok(fr.result); }; im.src = fr.result;
      };
      fr.readAsDataURL(arq);
    });
  }
  function lerDocumento() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*,application/pdf';
    inp.onchange = function () {
      var arq = inp.files && inp.files[0]; if (!arq) return;
      var aviso = box.querySelector('span'); if (aviso) aviso.textContent = '⏳ O Google está lendo o documento…';
      reduzir(arq).then(function (foto) {
        return FCG.gemini('Você lê documentos brasileiros (RG, CNH, CPF, comprovante de endereço, carnê de IPTU, matrícula de imóvel, contrato). ' +
          'Devolva SÓ um JSON com as chaves que encontrar, sem inventar nada: ' +
          'cliente_nome, cliente_cpf (000.000.000-00), cliente_tel, imovel_endereco (rua, número, bairro, cidade/UF), imovel_bairro, imovel_area (só número, m²), imovel_iptu (valor anual em reais, só número). ' +
          'Deixe fora a chave que não aparecer no documento.', { foto: foto, json: true });
      }).then(function (r) {
        var f = ler(), n = 0;
        Object.keys(r || {}).forEach(function (k) { var v = String(r[k] == null ? '' : r[k]).trim(); if (NOMES[k] && v) { f.c[k] = v; n++; } });
        gravar(f); var q = preencher(); chip();
        alert(n ? 'Pronto! Li ' + n + ' dado(s) do documento e guardei na ficha.' + (q ? '\n' + q + ' campo(s) desta página foram preenchidos.' : '') + '\n\nConfira se está tudo certo.' : 'Não achei nome, CPF ou endereço neste documento. Tente uma foto mais nítida.');
      }).catch(function (e) { chip(); alert(e.message || 'Não deu certo. Tente de novo.'); });
    };
    inp.click();
  }
  function ligarEnderecos() { if (!window.FCG) return; Object.keys(M).forEach(function (id) { if (M[id] === 'imovel_endereco') FCG.autoEndereco(document.getElementById(id)); }); }
  function iniciar() { preencher(); chip(); ligarEnderecos(); setTimeout(ligarEnderecos, 1200); setTimeout(preencher, 900); setTimeout(preencher, 2500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
