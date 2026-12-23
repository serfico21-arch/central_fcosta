/* ═══════════════════════════════════════════════════════════════════
   juntar.js — Central FCosta v71 (10/12/2026), grupos novos na v146
   Junta ferramentas que faziam a mesma coisa num botão só.
   Cada página do grupo ganha uma faixa no alto com abas para as outras.
   NÃO MEXE EM NENHUM DADO: cada página continua com os seus dados
   guardados no navegador (localStorage) e na nuvem (nuvem-sync.js).
   Para pôr uma página num grupo: acrescente [arquivo, nome] na lista.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  var GRUPOS = [
    { n: 'Locação', p: [['recibos.html', '🧾 Recibos e Inquilinos'], ['alugueis.html', '🏠 Controle de Aluguéis']] },
    { n: 'Clientes', p: [['followup-leads.html', '📋 Follow-up'], ['gestor-leads.html', '👥 Leads'], ['central-fcosta.html', '🗂️ Clientes e Imóveis']] },
    { n: 'Financiamento', p: [['simulador-financiamento-fcosta.html', '🏦 Simulador MCMV x SBPE'], ['financiamento-sac.html', '📉 SAC rápido']] },
    { n: 'Voz', p: [['texto-em-voz.html', '🔊 Texto em Voz'], ['narrador-google.html', '🎙️ Narrador Google']] },
    { n: 'Anúncio', p: [['descricao-imovel.html', '📝 Descrição do Imóvel'], ['anuncio-ia.html', '✨ Anúncio com IA']] },
    { n: 'Vistoria', p: [['vistoria_pro.html', '📸 Vistoria e Laudo'], ['checklist-vistoria.html', '✅ Checklist']] },
    { n: 'Documentos', p: [['documentacao-imoveis.html', '📂 Documentação Imobiliária'], ['documentos-compra-imovel.html', '📄 Para Comprar Imóvel']] },
    /* v146 (15/12/2026): mais grupos juntados a pedido do Sérgio */
    { n: 'Divulgação', p: [['publicacao.html', '📣 Publicador'], ['divulgar-tudo.html', '🚀 Divulgar em Tudo'], ['grupo-facebook.html', '📣 Vídeo no Grupo'], ['roteiro-video.html', '🎬 Roteiro de Vídeo'], ['painel-divulgacao.html', '📅 Divulgar Hoje'], ['marketplace.html', '🛒 Marketplace'], ['conectar-meta.html', '📘 Meta (Face + Insta)'], ['divulgacao.html', '🔄 Sincronizar']] },
    { n: 'CDHU', p: [['cdhu-corretor.html', '🏘️ Painel CDHU'], ['guia-venda-imovel-cdhu.html', '🧭 Guia de Venda'], ['regras-cdhu-sp.html', '📘 Regras CDHU-SP']] },
    { n: 'Valor', p: [['opiniao-valor-ovm.html', '📊 Opinião de Valor'], ['precificacao-imovel.html', '🏷️ Precificação rápida']] },
    { n: 'Aéreo', p: [['tour-aereo.html', '🛰️ Tour Aéreo'], ['voo-globo.html', '🌍 Voo do Globo']] }
  ];
  var aqui = (location.pathname.split('/').pop() || '').toLowerCase();
  var g = null;
  GRUPOS.forEach(function (x) { x.p.forEach(function (p) { if (p[0] === aqui) g = x; }); });
  if (!g) return;

  function montar() {
    if (document.getElementById('fc-juntar')) return;
    var bar = document.createElement('nav');
    bar.id = 'fc-juntar';
    bar.setAttribute('aria-label', 'Partes desta ferramenta');
    bar.style.cssText = 'all:initial;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px;margin:0 0 12px;' +
      'background:#0b1324;border-bottom:2px solid #fbbf24;font:600 15px system-ui,Segoe UI,Arial,sans-serif;color:#eaf0ff;box-sizing:border-box;width:100%;position:relative;z-index:50';
    var t = document.createElement('span');
    t.textContent = 'Tudo junto:';
    t.style.cssText = 'all:initial;font:700 14px system-ui,Segoe UI,Arial,sans-serif;color:#fbbf24;margin-right:4px';
    bar.appendChild(t);
    g.p.forEach(function (p) {
      var a = document.createElement('a');
      var eu = p[0] === aqui;
      a.href = p[0];
      a.textContent = p[1];
      if (eu) a.setAttribute('aria-current', 'page');
      a.style.cssText = 'all:initial;cursor:pointer;display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:12px;' +
        'font:700 15px system-ui,Segoe UI,Arial,sans-serif;text-decoration:none;box-sizing:border-box;' +
        (eu ? 'background:#fbbf24;color:#1a1200' : 'background:#1e293b;color:#eaf0ff;border:1px solid rgba(148,163,184,.35)');
      bar.appendChild(a);
    });
    document.body.insertBefore(bar, document.body.firstChild);
  }
  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
})();
