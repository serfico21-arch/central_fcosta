/* FCOSTA Vitrine de Imóveis — versão pessoal do Sérgio (teste).
   Mostra os imóveis do Painel ADM (Firebase) com fotos do Cloudinary. */

const NOME_SISTEMA = 'FCOSTA <span>Imóveis</span>';

/* ---------- guardar e ler ---------- */
function ler(chave, padrao){ try{ return JSON.parse(localStorage.getItem(chave)) ?? padrao }catch(e){ return padrao } }
function gravar(chave, valor){ try{ localStorage.setItem(chave, JSON.stringify(valor)); return true }catch(e){ alertaGrave(); return false } }
function alertaGrave(){ console.warn('Não foi possível gravar (memória cheia ou modo anônimo).') }
function novoId(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7) }
function slug(t){ return (t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') }
async function resumo(txt){
  const dados = new TextEncoder().encode(txt);
  const h = await crypto.subtle.digest('SHA-256', dados);
  return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function esc(t){ return String(t ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])) }
function reais(v){ return Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}) }
function soNumeros(t){ return String(t||'').replace(/\D/g,'') }

/* ---------- banco de dados (versão pessoal do Sérgio) ----------
   Os imóveis vêm do mesmo Firebase do site fcostacorretor.com (lista "fcosta_imoveis").
   Para colocar, mudar ou tirar imóvel, use o Painel ADM do site (login e fotos no Cloudinary).
   Aqui só se lê: nada é gravado no Firebase.
   Clientes: cadastro e favoritos ficam guardados só no aparelho do cliente. */
const FIREBASE = 'https://fcosta2026-847c3-default-rtdb.firebaseio.com';
const PAINEL_ADM = 'https://fcostacorretor.com/painel_adm.html';
const CORRETOR = { id:'sergio', tipo:'corretor', nome:'Sérgio Costa', whatsapp:'11993509109', creci:'294791-F', slug:'sergio-costa' };

function listaDe(v){ return Array.isArray(v) ? v.filter(Boolean) : Object.keys(v||{}).map(k=>v[k]).filter(Boolean) }
function fotoBoa(u){ return u && typeof u==='string' && !/supabase\.co\//i.test(u) }
function numeroDe(t){ const s = String(t||'').replace(/[^\d,]/g,'').split(',')[0]; return Number(s)||0 }
function converter(id, d){
  const fotos = listaDe(d.fotos).filter(fotoBoa);
  if(fotoBoa(d.fotoDestaque) && !fotos.includes(d.fotoDestaque)) fotos.unshift(d.fotoDestaque);
  else if(fotoBoa(d.fotoDestaque)) { fotos.splice(fotos.indexOf(d.fotoDestaque),1); fotos.unshift(d.fotoDestaque) }
  return { id, codigo:d.codigo||'', titulo:d.titulo||'Imóvel', tipo:d.tipo||'Imóvel',
    finalidade: d.status==='aluguel' ? 'aluguel' : 'venda', lancamento: d.status==='lancamento',
    preco: numeroDe(d.preco), precoTxt: String(d.preco||'').trim(),
    bairro:d.bairro||'', cidade:d.cidade||'', quartos:+d.quartos||0, banheiros:+d.banheiros||0, vagas:+d.vagas||0,
    area: numeroDe(d.area), descricao:d.descricao||'', fotos, destaque:!!d.destaque, atualizado:String(d.atualizado||''),
    corretorId: CORRETOR.id };
}
let _imoveis = [];
const BD = {
  erro: false,
  pronto: fetch(FIREBASE + '/fcosta_imoveis.json')
    .then(r=>{ if(!r.ok) throw new Error('Firebase ' + r.status); return r.json() })
    .then(d=>{
      _imoveis = Object.keys(d||{}).map(k=>({k, d:d[k]}))
        .filter(x=>x.d && x.d.publicado!==false && !['vendido','panfleto'].includes(x.d.status))
        .map(x=>converter(x.k, x.d))
        .sort((a,b)=>(b.destaque-a.destaque) || b.atualizado.localeCompare(a.atualizado));
      gravar('fv_copia', _imoveis);
    })
    .catch(e=>{ console.warn(e); BD.erro = true; _imoveis = ler('fv_copia', []) }),

  usuarios(){ return ler('fv_usuarios', []).filter(u=>u.tipo==='cliente') },
  imoveis(){ return _imoveis },
  sessao(){ const id = ler('fv_sessao', null); return id ? this.usuarios().find(u=>u.id===id) || null : null },

  async cadastrar({nome, email, senha, whatsapp}){
    email = (email||'').trim().toLowerCase();
    if(!nome || !email || !senha) throw new Error('Preencha nome, e-mail e senha.');
    if(senha.length < 6) throw new Error('A senha precisa ter pelo menos 6 letras ou números.');
    const us = this.usuarios();
    if(us.some(u=>u.email===email)) throw new Error('Este e-mail já tem cadastro. Use "Entrar".');
    const u = { id:novoId(), tipo:'cliente', nome:nome.trim(), email, senha: await resumo(email+'|'+senha),
                whatsapp: soNumeros(whatsapp), favoritos:[], criadoEm:Date.now() };
    us.push(u); gravar('fv_usuarios', us); gravar('fv_sessao', u.id);
    return u;
  },
  async entrar(email, senha){
    email = (email||'').trim().toLowerCase();
    const h = await resumo(email+'|'+senha);
    const u = this.usuarios().find(x=>x.email===email && x.senha===h);
    if(!u) throw new Error('E-mail ou senha não conferem.');
    gravar('fv_sessao', u.id); return u;
  },
  sair(){ localStorage.removeItem('fv_sessao') },
  atualizarUsuario(u){ gravar('fv_usuarios', this.usuarios().map(x=>x.id===u.id?u:x)) },
  corretorPorId(id){ return id===CORRETOR.id ? CORRETOR : null },
  corretorPorSlug(s){ return s===CORRETOR.slug ? CORRETOR : null },

  alternarFavorito(imId){
    const u = this.sessao(); if(!u) return null;
    u.favoritos = u.favoritos || [];
    u.favoritos = u.favoritos.includes(imId) ? u.favoritos.filter(x=>x!==imId) : [...u.favoritos, imId];
    this.atualizarUsuario(u); return u.favoritos.includes(imId);
  }
};
/* limpa os exemplos da versão de demonstração, se o aparelho tiver */
try{ ['fv_imoveis','fv_exemplos2'].forEach(k=>localStorage.removeItem(k)) }catch(e){}

/* ---------- ícones (traço fino) ---------- */
const ICONE = {
  coracao:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.3-9C1.2 7.6 3.4 4 7 4c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.6 0 5.8 3.6 4.3 7-2.3 4.6-9.3 9-9.3 9z"/></svg>',
  ant:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  prox:'<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  zap:'<svg viewBox="0 0 32 32"><path d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.4.7 4.7 1.9 6.6L3 29l7-2.1c1.9 1 4 1.6 6 1.6 7 0 12.7-5.6 12.7-12.6S23 3 16 3zm0 23c-1.9 0-3.8-.5-5.4-1.5l-.4-.2-4.1 1.2 1.2-4-.3-.4c-1.1-1.7-1.7-3.6-1.7-5.6C5.3 9.8 10.1 5.2 16 5.2s10.6 4.6 10.6 10.4S21.9 26 16 26zm5.8-7.8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 2.9 1.1 3.4.9 4 .8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>',
  casa:'<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  pessoa:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  link:'<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  busca:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'
};

/* ---------- partes comuns da tela ---------- */
function montarTopo(){
  const u = BD.sessao(), el = document.getElementById('topo'); if(!el) return;
  let links = `<a href="index.html" class="esconde-cel">Imóveis</a>`;
  if(!u) links += `<a href="entrar.html">Entrar</a><a class="btn peq" href="entrar.html#cadastro">Cadastre-se</a>`;
  else links += `<a href="favoritos.html">Favoritos</a><button class="btn-sair" onclick="BD.sair();location.href='index.html'">Sair</button>`;
  el.innerHTML = `<div class="wrap"><a class="marca" href="index.html">${NOME_SISTEMA}</a><nav>${links}</nav></div>`;
}
function montarRodape(){
  const el = document.getElementById('rodape'); if(!el) return;
  el.innerHTML = `<div class="wrap">Sérgio Costa · Corretor de imóveis · CRECI-SP 294791-F<br><a href="https://fcostacorretor.com/" target="_blank" rel="noopener">fcostacorretor.com</a> · <a href="${PAINEL_ADM}" target="_blank" rel="noopener">Área do corretor</a></div>`;
}
function linhaCarac(im){
  const p = [];
  if(+im.quartos) p.push(im.quartos + (im.quartos==1?' quarto':' quartos'));
  if(+im.banheiros) p.push(im.banheiros + (im.banheiros==1?' banheiro':' banheiros'));
  if(+im.vagas) p.push(im.vagas + (im.vagas==1?' vaga':' vagas'));
  return p.join(' | ');
}
function precoTexto(im){
  if(!im.preco) return im.precoTxt || 'Consulte';
  return reais(im.preco) + (im.finalidade==='aluguel' ? ' /mês' : '');
}
function cartaoImovel(im){
  const u = BD.sessao(), fav = u && u.tipo==='cliente' && (u.favoritos||[]).includes(im.id);
  const foto = (im.fotos||[])[0] || '';
  return `<a class="cartao" href="imovel.html#${encodeURIComponent(im.id)}">
    <div class="foto" style="background-image:url('${esc(foto)}')"></div>
    <span class="selo">${im.lancamento?'Lançamento':im.finalidade==='aluguel'?'Aluguel':'Venda'}</span>
    <button class="fav ${fav?'on':''}" aria-label="Salvar nos favoritos" data-fav="${esc(im.id)}">${ICONE.coracao}</button>
    <div class="info"><p class="preco">${precoTexto(im)}</p>
      <p class="tit">${esc(im.tipo)} · ${esc(im.titulo)}</p>
      <p class="local">${esc(im.bairro)}${im.cidade?', '+esc(im.cidade):''}</p>
      <div class="carac">${linhaCarac(im)}</div></div></a>`;
}
/* coração: cliente salva; quem não tem conta é levado ao cadastro */
document.addEventListener('click', e=>{
  const b = e.target.closest('[data-fav]'); if(!b) return;
  e.preventDefault(); e.stopPropagation();
  const u = BD.sessao();
  if(!u){ guardarVolta(); location.href = 'entrar.html#cadastro-cliente'; return }
  if(u.tipo!=='cliente'){ recado('Favoritos são para clientes. Você entrou como corretor.'); return }
  const on = BD.alternarFavorito(b.dataset.fav); b.classList.toggle('on', on);
});
function linkZap(numero, texto){ return 'https://wa.me/55' + soNumeros(numero) + '?text=' + encodeURIComponent(texto) }
/* os endereços usam # (ex.: imovel.html#id) para funcionar em qualquer hospedagem */
function hash(){ return decodeURIComponent(location.hash.slice(1)) }
function guardarVolta(){ try{ sessionStorage.setItem('fv_volta', location.href) }catch(e){} }
function pegarVolta(){ try{ const v = sessionStorage.getItem('fv_volta'); sessionStorage.removeItem('fv_volta'); return v }catch(e){ return null } }
function recado(txt){
  let d = document.getElementById('recado');
  if(!d){ d = document.createElement('div'); d.id = 'recado'; d.className = 'recado'; d.setAttribute('role','status'); document.body.appendChild(d) }
  d.textContent = txt; d.classList.add('ver'); clearTimeout(d._t); d._t = setTimeout(()=>d.classList.remove('ver'), 3200);
}

/* ---------- app no celular ---------- */
if('serviceWorker' in navigator) window.addEventListener('load', ()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
let pedidoInstalar = null;
window.addEventListener('beforeinstallprompt', e=>{
  e.preventDefault(); pedidoInstalar = e;
  if(ler('fv_nao_instalar', false)) return;
  const d = document.createElement('div'); d.className = 'instalar';
  d.innerHTML = `<p>Instalar a vitrine como app no celular?</p><button class="btn peq">Instalar</button><button class="btn-sair" aria-label="Fechar">Agora não</button>`;
  d.querySelector('.btn').onclick = async()=>{ d.remove(); pedidoInstalar.prompt(); };
  d.querySelector('.btn-sair').onclick = ()=>{ d.remove(); gravar('fv_nao_instalar', true) };
  document.body.appendChild(d);
});

document.addEventListener('DOMContentLoaded', ()=>{ montarTopo(); montarRodape(); });
