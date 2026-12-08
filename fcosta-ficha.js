/* FCOSTA — FICHA COMUM: as ferramentas "conversam entre si".
   O que você digita numa ferramenta (nome do cliente, CPF, telefone, endereço, área, quartos, valor...)
   fica guardado em localStorage 'fc_ficha' e aparece sozinho nas outras ferramentas, nos campos vazios.
   Nunca apaga o que já está escrito na página. Botão "Novo cliente / imóvel" limpa a ficha.
   Uso: <script src="fcosta-ficha.js" defer></script> antes do </body>.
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
      box.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:99999;display:flex;align-items:center;gap:8px;max-width:calc(100% - 20px);padding:8px 10px;border-radius:14px;background:#1E3A5F;color:#fff;font:600 14px/1.3 system-ui,sans-serif;box-shadow:0 4px 14px #0004';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.a === 'ver') {
          var c = ler().c, t = Object.keys(c).map(function (k) { return (NOMES[k] || k) + ': ' + c[k]; }).join('\n');
          alert(t ? 'Ficha guardada (aparece nas outras ferramentas):\n\n' + t : 'A ficha está vazia.');
        } else if (b.dataset.a === 'novo') {
          if (!confirm('Começar um cliente/imóvel novo?\nA ficha comum fica vazia. O que está nesta página continua.')) return;
          gravar({ c: {} }); chip();
        } else if (b.dataset.a === 'fechar') box.style.display = 'none';
      });
    }
    var bt = 'border:0;border-radius:10px;padding:7px 10px;font:600 13px system-ui,sans-serif;cursor:pointer;';
    box.innerHTML = '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">📋 ' + (q ? 'Ficha: ' + esc(quem || q + ' dados') : 'Ficha vazia') + '</span>' +
      (q ? '<button data-a="ver" style="' + bt + 'background:#3B9BD6;color:#fff">Ver</button><button data-a="novo" style="' + bt + 'background:#D6B266;color:#1b2635">Novo</button>' : '') +
      '<button data-a="fechar" aria-label="Esconder" style="' + bt + 'background:transparent;color:#fff">✕</button>';
  }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 40); }
  function iniciar() { preencher(); chip(); setTimeout(preencher, 900); setTimeout(preencher, 2500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
