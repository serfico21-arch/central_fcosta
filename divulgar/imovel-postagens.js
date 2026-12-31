/* Usado por proprietarios.html (Central) e meu-imovel.html (página do dono). 30/12/2026
   Junta: imóveis do Painel ADM (Firebase, só leitura) + postagens do robô diário (postagens.json) + pedidos do botão (pedidos-status.json).
   Arquivo público: aqui nunca entra nome nem telefone do proprietário. */
var FCP = (function () {
  var RAW = 'https://raw.githubusercontent.com/serfico21-arch/central_fcosta/main/divulgar/', DB = 'https://fcosta2026-847c3-default-rtdb.firebaseio.com/fcosta_imoveis.json', SITE = 'https://fcostacorretor.com';
  function json(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
  function arq(n) { return json(RAW + n).catch(function () { return json('divulgar/' + n); }); }
  function dia(q) { var t = Date.parse(q || ''); return t ? new Date(t - 3 * 3600e3).toISOString().slice(0, 10) : ''; } /* dia de Brasília */
  function foto(d) {
    var l = [d.fotoDestaque].concat(Array.isArray(d.fotos) ? d.fotos : Object.keys(d.fotos || {}).map(function (k) { return d.fotos[k]; }), d.foto, d.imagem, d.capa).map(function (f) { return f && typeof f === 'object' ? f.url || f.src : f; });
    return l.filter(function (u) { return typeof u === 'string' && /^https:\/\/\S+$/.test(u) && !/\.(mp4|mov|webm|pdf)(\?|$)/i.test(u); })[0] || '';
  }
  function norm(id, d) {
    var s = String(d.slug || '').replace(/^\/+|\/+$/g, '');
    return { id: id, codigo: String(d.codigo || ''), titulo: String(d.titulo || 'Imóvel').replace(/[*_]+/g, '').replace(/[\s–—|(-]*(\bRef\.?:?\s*)?FC[A-Z]\d+\)?\s*$/i, '').trim() || 'Imóvel', status: d.status || 'venda',
      onde: [d.bairro, d.cidade].filter(Boolean).join(', '), foto: foto(d), link: SITE + '/' + (/^[a-z0-9-]+$/i.test(s) ? s + '/' : 'imovel?id=' + encodeURIComponent(id)) };
  }
  function imoveis() {
    return json(DB).then(function (d) {
      return Object.keys(d || {}).filter(function (k) { var x = d[k]; return x && typeof x === 'object' && x.publicado !== false && x._del !== true && x._excluido !== true && x.status !== 'panfleto' && x.status !== 'vendido'; }).map(function (k) { return norm(k, d[k]); });
    });
  }
  /* devolve uma função: imóvel -> lista [{d, n, u}], a mais nova primeiro */
  function postagens() {
    return Promise.all([arq('postagens.json'), arq('pedidos-status.json')]).then(function (r) {
      return function (im) {
        var l = (r[0][im.codigo] || []).concat(r[0][im.id] || []), vi = {};
        Object.keys(r[1]).forEach(function (k) {
          var p = r[1][k]; if (!(p.codigo && p.codigo === im.codigo) && !(p.imovelId && p.imovelId === im.id)) return;
          if (p.links && p.links.length) p.links.forEach(function (x) { if (!/Miss/.test(x.n)) l.push({ d: dia(p.quando), n: /^Insta/.test(x.n) ? 'Instagram' : 'Facebook', u: x.u }); });
          else if (p.posts && p.posts[0]) l.push({ d: dia(p.quando), n: 'Facebook', u: 'https://www.facebook.com/' + p.posts[0] });
        });
        return l.sort(function (a, b) { return a.d.localeCompare(b.d); }).filter(function (x) { if (vi[x.u] || !/^https:\/\/www\.(facebook|instagram)\.com\//.test(x.u)) return false; return vi[x.u] = 1; }).reverse();
      };
    });
  }
  /* 31/12/2026, "em todos os locais de divulgação": lugares que ele posta à mão no Divulgar em Tudo (k = LUGARES de divulgar-tudo.html).
     u = endereço fixo da conta. Sem u: o lugar não dá link sozinho (grupo de WhatsApp, Status, Messenger, Marketplace, OLX). */
  var LUGARES = [
    { k: 'mkt', n: 'Marketplace' }, { k: 'olx', n: 'OLX' },
    { k: 'gmn', n: 'Google', u: 'https://g.co/kgs/fruxBv3' },
    { k: 'grfb', n: 'Grupos do Facebook (conheça o meu)', c: 'Grupos do Facebook', u: 'https://www.facebook.com/groups/1630461899124443/' },
    { k: 'fbperfil', n: 'Meu perfil do Facebook' },
    { k: 'tiktok', n: 'TikTok', u: 'https://www.tiktok.com/@fcosta.corretor' },
    { k: 'youtube', n: 'YouTube', u: 'https://www.youtube.com/@fcostacorretor' },
    { k: 'x', n: 'X (Twitter)', u: 'https://x.com/fcosta_s87688' },
    { k: 'threads', n: 'Threads', u: 'https://www.threads.com/@f.costa_corretor' },
    { k: 'linkedin', n: 'LinkedIn', u: 'https://www.linkedin.com/in/sergio-costa-corretor-b6a984371/' },
    { k: 'wagr', n: 'Grupos do WhatsApp' }, { k: 'wast', n: 'Status do WhatsApp' }, { k: 'msgr', n: 'Messenger' }];
  return { lugares: LUGARES, imoveis: imoveis, postagens: postagens, chave: function (i) { return i.codigo || i.id; }, br: function (d) { return d.split('-').reverse().join('/'); },
    app: 'https://play.google.com/store/apps/details?id=meu.fcosta.app2026', google: 'https://g.co/kgs/fruxBv3', face: 'https://www.facebook.com/510205592173482', perfil: 'https://www.facebook.com/SergioCostaRCM', /* perfil pessoal: o robô NÃO posta nele; só convidar para seguir */ insta: 'https://www.instagram.com/f.costa_corretor/' };
})();
