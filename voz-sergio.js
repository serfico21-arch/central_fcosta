/* FCOSTA — VOZ "SÉRGIO COSTA" nos editores (jan/2027)
   Uso: VozSergio.gerar(texto, estilo, aviso, velocidade) → Promise com o MP3 (Blob). Velocidade 1 = normal.
   estilo: empolgante, luxuoso, urgente, caloroso, confiante, suave, radio ou cinema.
   Quem narra é um robô do GitHub (.github/workflows/voz-sergio.yml), de graça. Leva alguns minutos.
   Usa a mesma "chave do robô" do Divulgar em Tudo. Pedir o mesmo texto de novo devolve o áudio já pronto. */
(function(){'use strict';
var REPO='https://api.github.com/repos/serfico21-arch/central_fcosta',RAW='https://raw.githubusercontent.com/serfico21-arch/central_fcosta/voz-pronta/',CH='robo_github_chave',PED='fc_voz_sergio',VERSAO='1';
var ESPERA=6000,LIMITE=40*60000,MAX=1500;
function chave(){var c='';try{c=(localStorage.getItem(CH)||'').trim()}catch(e){}return/^(github_pat_|ghp_)\w{20,}$/.test(c)?c:''}
function pedidos(x){try{if(x)localStorage.setItem(PED,JSON.stringify(x));return JSON.parse(localStorage.getItem(PED))||{}}catch(e){return{}}}
function marca(id,t){var p=pedidos(),k;for(k in p)if(Date.now()-p[k]>LIMITE)delete p[k];if(t)p[id]=t;else delete p[id];pedidos(p)}
async function codigo(s){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0')}).join('').slice(0,24)}
function dorme(ms){return new Promise(function(r){setTimeout(r,ms)})}
/* Devolve o MP3, 'erro' ou null (ainda não está pronto). */
async function busca(id){
  var c=chave(),r,lista;
  try{r=await fetch(REPO+'/contents/?ref=voz-pronta',{cache:'no-store',headers:c?{Authorization:'Bearer '+c,Accept:'application/vnd.github+json'}:{}});
    if(!r.ok)return null;lista=await r.json()}catch(e){return null}
  var tem=function(n){return lista.some(function(x){return x.name===n})};
  if(tem(id+'.mp3')){r=await fetch(REPO+'/contents/'+id+'.mp3?ref=voz-pronta',{cache:'no-store',headers:Object.assign({Accept:'application/vnd.github.raw+json'},c?{Authorization:'Bearer '+c}:{})}).catch(function(){return null});
    if(!r||!r.ok)r=await fetch(RAW+id+'.mp3').catch(function(){return null});
    return r&&r.ok?new Blob([await r.arrayBuffer()],{type:'audio/mpeg'}):null}
  return tem(id+'.txt')?'erro':null}
/* Quantos computadores narram juntos: mais ou menos 1 para cada frase, até 10. */
function partes(t){var n=Math.max(1,Math.min(10,Math.ceil(t.length/80)));return JSON.stringify(Array.from({length:n},function(_,i){return i}))}
async function chama(id,estilo,texto,vel){
  var r;try{r=await fetch(REPO+'/actions/workflows/voz-sergio.yml/dispatches',{method:'POST',headers:{Authorization:'Bearer '+chave(),Accept:'application/vnd.github+json'},body:JSON.stringify({ref:'main',inputs:{id:id,estilo:estilo,velocidade:vel,partes:partes(texto),texto:texto}})})}catch(e){throw new Error('Sem internet. Tente de novo.')}
  if(r.status===401||r.status===403||r.status===404){var e=new Error('A chave do robô não vale mais.');e.chave=1;throw e}
  if(!r.ok)throw new Error('O robô não respondeu. Tente de novo daqui a pouco.')}
/* Janela para pôr a chave do robô (só 1 vez; é a mesma do Divulgar em Tudo). */
function pedeChave(){return new Promise(function(ok,nao){
  var m=document.createElement('div');m.setAttribute('style','position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:2147483600;overflow:auto;padding:16px;font:17px/1.45 system-ui,sans-serif');
  var bt='display:block;width:100%;min-height:50px;border:0;border-radius:10px;padding:12px;margin-top:10px;font:700 17px system-ui,sans-serif;text-align:center;text-decoration:none;box-sizing:border-box;cursor:pointer;';
  m.innerHTML='<div role="dialog" aria-modal="true" aria-label="Chave do robô" style="max-width:480px;margin:20px auto;background:#fff;color:#1b2635;border-radius:14px;padding:18px"><b style="font-size:20px">Ligar a voz Sérgio Costa (só 1 vez)</b><ol style="padding-left:22px;margin:10px 0"><li>Toque no botão azul. Entre no GitHub com a conta <b>serfico21-arch</b>.</li><li>Em <b>Repository access</b>, marque <b>Only select repositories</b> e escolha <b>central_fcosta</b>.</li><li>No fim da página, toque em <b>Generate token</b> e copie o código.</li><li>Volte aqui e cole o código.</li></ol>'
   +'<a target="_blank" rel="noopener" style="'+bt+'background:#1d4ed8;color:#fff" href="https://github.com/settings/personal-access-tokens/new?name=Robo+da+Central&description=Chama+os+robos+da+Central&target_name=serfico21-arch&expires_in=365&actions=write">Abrir o GitHub</a>'
   +'<label style="display:block;margin:14px 0 0;font-weight:700;color:#1b2635">Cole o código aqui<input type="password" autocomplete="off" placeholder="github_pat_…" style="width:100%;box-sizing:border-box;padding:12px;margin-top:6px;border:2px solid #94a3b8;border-radius:10px;font:16px system-ui;background:#fff;color:#1b2635"></label><p data-m role="status" style="color:#b91c1c;font-weight:600;margin:8px 0 0"></p><p style="margin:8px 0 0">Não mande este código para ninguém, nem no chat.</p>'
   +'<button type="button" data-s style="'+bt+'background:#15803d;color:#fff">Salvar</button><button type="button" data-f style="'+bt+'background:#e2e8f0;color:#1b2635">Fechar</button></div>';
  document.body.appendChild(m);var q=function(s){return m.querySelector(s)};
  q('[data-f]').onclick=function(){m.remove();nao(new Error('Falta a chave do robô para usar a voz Sérgio Costa.'))};
  q('[data-s]').onclick=async function(){var v=q('input').value.trim(),b=this;
    if(!/^(github_pat_|ghp_)\w{20,}$/.test(v)){q('[data-m]').textContent='Esse não é o código. Ele começa com github_pat_';return}
    b.disabled=true;var r=await fetch(REPO+'/actions/workflows/voz-sergio.yml',{headers:{Authorization:'Bearer '+v,Accept:'application/vnd.github+json'}}).catch(function(){return null});b.disabled=false;
    if(!r||!r.ok){q('[data-m]').textContent=r?'O GitHub não aceitou este código. Confira e tente de novo.':'Sem internet. Tente de novo.';return}
    try{localStorage.setItem(CH,v)}catch(e){}m.remove();ok()}})}
async function gerar(texto,estilo,aviso,velocidade){
  aviso=aviso||function(){};var vel=String(Math.round(Math.max(.7,Math.min(1.4,+velocidade||1))*100)/100);texto=String(texto||'').trim();
  if(!texto)throw new Error('Escreva o texto da narração.');
  if(texto.length>MAX)throw new Error('O texto está grande. Use até '+MAX+' letras (agora tem '+texto.length+').');
  var id=await codigo([VERSAO,estilo,vel,texto].join('|'));
  aviso('Procurando a narração…');
  var a=await busca(id),t=pedidos()[id];
  if(a instanceof Blob){marca(id);return a}
  if(!t||Date.now()-t>LIMITE||a==='erro'){
    if(!chave())await pedeChave();
    try{await chama(id,estilo,texto,vel)}catch(e){if(!e.chave)throw e;await pedeChave();await chama(id,estilo,texto,vel)}
    t=Date.now();marca(id,t)}
  var velho=a==='erro';
  while(Date.now()-t<LIMITE){
    var min=Math.floor((Date.now()-t)/60000);
    aviso('A voz Sérgio Costa está narrando'+(min?' (há '+min+' min)':'')+'. Costuma levar uns 3 minutos. Se sair, volte e toque de novo no mesmo texto.');
    await dorme(ESPERA);a=await busca(id);
    if(a instanceof Blob){marca(id);return a}
    /* o aviso de erro antigo some quando o robô termina o pedido novo */
    if(a==='erro'&&(!velho||Date.now()-t>20*60000)){marca(id);throw new Error('O robô não conseguiu narrar. Toque de novo para tentar outra vez.')}
  }
  marca(id);throw new Error('O robô demorou demais. Toque de novo para tentar outra vez.')}
async function buffer(blob){var C=window.AudioContext||window.webkitAudioContext,c=new C();try{return await c.decodeAudioData(await blob.arrayBuffer())}finally{c.close()}}
window.VozSergio={NOME:'Sérgio Costa',ESTILOS:['empolgante','luxuoso','urgente','caloroso','confiante','suave','radio','cinema'],gerar:gerar,buffer:buffer,_t:function(e){ESPERA=e}};
})();
