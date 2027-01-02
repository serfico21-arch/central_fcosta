/* passeio-virtual.js — motor do Passeio Virtual (Central, 02/01/2027). Ajuda no alto de passeio-virtual.html.
   O mesmo desenho (quadro) serve para a prévia e para o arquivo final: o que se vê é o que sai. */
(function(){
'use strict';
var $=function(i){return document.getElementById(i)},SANS='"Inter","Helvetica Neue",Arial,system-ui,"Segoe UI",Roboto,sans-serif',SERIF='"Playfair Display",Georgia,"Times New Roman",serif',OURO='#E7CF9B';
var TR=.7,CTA=3.6,FPS=30,LIMITE=10*1000*1000; /* vídeo nunca passa de 10 MB */
var COMODOS=['Chegada','Fachada','Portaria','Garagem','Pátio','Entrada','Sala','Sala de jantar','Cozinha','Área de serviço','Corredor','Quarto','Quartos','Suíte','Quartos com beliche','Banheiro','Varanda','Quintal','Salão coberto','Salão de jogos','Churrasqueira','Piscina','Quadra','Playground','Área de lazer','Vista'];
var FRASES=[{re:/beliche|hospedagem|alojamento/,k:'HOSPEDAGEM',a:'Quartos',b:'para o grupo'},{re:/churrasq/,k:'ÁREA COBERTA',a:'Churrasco',b:'com a turma'},{re:/quadra|playground|campo/,k:'QUADRA E PLAYGROUND',a:'Diversão',b:'para todos'},{re:/piscina/,k:'PISCINA',a:'Pronto para',b:'o fim de semana'}];
var MUS=[['Luxo cinematográfico',80],['Lançamento épico',110],['Piano elegante',72],['Chillout lounge',100],['Bossa nova sofisticada',96],['Deep house moderno',120],['Corporativo inspirador',105],['Acústico familiar',100],['Pop animado',118],['Jazz suave',90]];
var ITENS=[],LOGO=null,BLD=null,NARR=null,MINHA=null,ocupado=false,seq=0;

/* ===== guardar as escolhas ===== */
var PADRAO={tipo:'Conheça este imóvel',ab1:'Vem conhecer',ab2:'por dentro',fi1:'Gostou?',fi2:'Agende sua visita',faixa:'FCOSTA CORRETOR • ZONA LESTE SP',voz:'',texto:'',mus:'7',mVol:'30',lgOn:true,lgPos:'sd',lgTam:'20',seg:'3.5',adv:'1.4',cabe:'enche',fimOn:true},CF=Object.assign({},PADRAO);
try{Object.assign(CF,JSON.parse(localStorage.getItem('fc_passeio')||'{}'))}catch(e){}
function salva(){try{localStorage.setItem('fc_passeio',JSON.stringify(CF))}catch(e){}}
$('mus').innerHTML='<option value="">Sem música</option>'+MUS.map(function(m,i){return'<option value="'+i+'">'+m[0]+'</option>'}).join('')+'<option value="arq">Usar uma música minha</option>';
Object.keys(PADRAO).forEach(function(k){var e=$(k),c=e.type==='checkbox';if(c)e.checked=CF[k];else{e.value=CF[k];if(e.tagName==='SELECT'&&e.selectedIndex<0)e.value=CF[k]=PADRAO[k]}
  e.addEventListener(c||e.tagName==='SELECT'?'change':'input',function(){CF[k]=c?e.checked:e.value;salva();telaSom();mudou()})});
function telaSom(){$('nTxt').hidden=!CF.voz||CF.voz==='arq';$('nArq').hidden=CF.voz!=='arq';$('mArq').hidden=CF.mus!=='arq';$('mVolN').textContent=CF.mVol}

/* ===== contas pequenas ===== */
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}function sm(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function limpo(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
function tela(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function mmss(t){t=Math.max(0,t);return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function num(t){return t.toFixed(0)}
function fala(id,t){var e=$(id);e.hidden=!t;e.textContent=t||''}

/* ===== fotos e vídeos ===== */
function achaFrase(r){var n=limpo(r);return FRASES.filter(function(f){return f.re.test(n)})[0]}
function ponto(t,room){return{t:t,room:room||'',f1:'',f2:'',dono:false}}
function trocaRoom(p,r){p.room=r;if(!p.dono){var f=achaFrase(r);p.f1=f?f.a:'';p.f2=f?f.b:''}}
async function poeFoto(blob,nome){
  var b=await createImageBitmap(blob,{imageOrientation:'from-image'}),k=Math.min(1,1920/Math.max(b.width,b.height)),c=tela(Math.round(b.width*k),Math.round(b.height*k)),g=c.getContext('2d');
  g.imageSmoothingQuality='high';g.drawImage(b,0,0,c.width,c.height);b.close();
  var m=tela(114,150),s=Math.max(114/c.width,150/c.height);m.getContext('2d').drawImage(c,(114-c.width*s)/2,(150-c.height*s)/2,c.width*s,c.height*s);
  ITENS.push({id:++seq,tipo:'foto',nome:nome,src:c,w:c.width,h:c.height,mini:m.toDataURL('image/jpeg',.7),pontos:[ponto(0)]});
}
function poeVideo(file){return new Promise(function(ok,ruim){
  var url=URL.createObjectURL(file),v=document.createElement('video'),t=setTimeout(function(){falha()},20000);v.muted=true;v.playsInline=true;v.preload='auto';
  function falha(){clearTimeout(t);URL.revokeObjectURL(url);ruim(new Error('Este vídeo não abriu aqui: '+file.name))}
  v.onerror=falha;v.onloadeddata=function(){clearTimeout(t);v.onerror=v.onloadeddata=null;var d=isFinite(v.duration)?v.duration:0;if(!d)return falha();
    ITENS.push({id:++seq,tipo:'video',nome:file.name,file:file,url:url,v:v,w:v.videoWidth,h:v.videoHeight,durTotal:d,a:0,b:d,vel:d>75?2:d>25?1.5:1,pontos:[ponto(0,'Chegada')]});ok()};
  v.src=url})}
async function recebe(fs){var ruins=[];fala('aviso1','⏳ Abrindo…');
  for(var i=0;i<fs.length;i++){try{if(/^video\//.test(fs[i].type)||/\.(mp4|mov|m4v|webm|3gp)$/i.test(fs[i].name))await poeVideo(fs[i]);else await poeFoto(fs[i],fs[i].name)}catch(e){ruins.push(fs[i].name)}}
  fala('aviso1',ruins.length?'⚠️ Não abriu: '+ruins.join(', '):'');lista();mudou()}
$('arq').onchange=function(){var f=[].slice.call(this.files);this.value='';if(f.length)recebe(f)};

function campoPonto(it,p,n){var fora=p.room&&COMODOS.indexOf(p.room)<0,b=' data-i="'+it.id+'" data-p="'+n+'"';
  return'<label>'+(it.tipo==='video'?'📍 Em '+mmss(p.t)+', o cômodo é':'Cômodo')+'</label><select data-f="room"'+b+'><option value="">Sem nome</option>'+COMODOS.map(function(c){return'<option'+(c===p.room?' selected':'')+'>'+c+'</option>'}).join('')+'<option value="*"'+(fora||p.outro?' selected':'')+'>✏️ Outro nome…</option></select>'
  +(fora||p.outro?'<input type="text" maxlength="28" data-f="livre"'+b+' aria-label="Nome do cômodo" placeholder="Escreva o nome" value="'+esc(p.room)+'" style="margin-top:8px">':'')
  +'<details'+(p.f1||p.f2?' open':'')+'><summary>Frase grande neste cômodo</summary><div class="dois"><input type="text" maxlength="22" data-f="f1"'+b+' aria-label="Frase, linha branca" placeholder="Churrasco" value="'+esc(p.f1)+'"><input type="text" maxlength="24" data-f="f2"'+b+' aria-label="Frase, linha dourada" placeholder="com a turma" value="'+esc(p.f2)+'"></div></details>'}
function lista(){
  $('itens').innerHTML=ITENS.map(function(it,k){var bt=function(a,t,d){return'<button type="button" class="mini" data-a="'+a+'" data-i="'+it.id+'"'+(d?' disabled':'')+'>'+t+'</button>'},
    ordem='<div class="tres">'+bt('sobe','⬆ Subir',!k)+bt('desce','⬇ Descer',k===ITENS.length-1)+bt('tira','✕ Tirar')+'</div>';
    if(it.tipo==='foto')return'<div class="item"><div class="cab"><img src="'+it.mini+'" alt="Foto '+(k+1)+'"><div>'+campoPonto(it,it.pontos[0],0)+'</div></div>'+ordem+'</div>';
    return'<div class="item"><video controls playsinline muted preload="metadata" data-v="'+it.id+'" src="'+it.url+'"></video><p class="mut" style="margin:8px 0 0">Ande no vídeo até o lugar certo e toque no botão.</p>'
      +'<button type="button" class="az mini" data-a="marca" data-i="'+it.id+'">📍 Aqui começa outro cômodo</button>'
      +'<div class="dois">'+bt('ini','✂ Começar aqui')+bt('fim','✂ Terminar aqui')+'</div>'
      +'<p class="mut" style="margin:8px 0 0">Usando de '+mmss(it.a)+' até '+mmss(it.b)+' ('+num((it.b-it.a)/it.vel)+' segundos no vídeo pronto).'+(it.a>0||it.b<it.durTotal?' <a href="#" data-a="tudo" data-i="'+it.id+'">Usar inteiro</a>':'')+'</p>'
      +'<label>Velocidade</label><select data-f="vel" data-i="'+it.id+'">'+[[1,'Normal'],[1.5,'Um pouco mais rápido'],[2,'Rápido (2x)'],[3,'Bem rápido (3x)'],[4,'Muito rápido (4x)']].map(function(o){return'<option value="'+o[0]+'"'+(o[0]===it.vel?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'
      +it.pontos.map(function(p,n){return'<div class="ponto">'+campoPonto(it,p,n)+(n?'<button type="button" class="mini" data-a="tirap" data-p="'+n+'" data-i="'+it.id+'">✕ Tirar este ponto</button>':'')+'</div>'}).join('')+ordem+'</div>'}).join('')}
function acha(id){return ITENS.filter(function(x){return x.id===+id})[0]}
$('itens').addEventListener('click',function(e){var t=e.target.closest('[data-a]');if(!t)return;e.preventDefault();var it=acha(t.dataset.i),k=ITENS.indexOf(it),a=t.dataset.a,el=document.querySelector('[data-v="'+it.id+'"]'),T=el?el.currentTime:0;if(ocupado)return;
  if(a==='sobe'||a==='desce'){ITENS.splice(k,1);ITENS.splice(k+(a==='sobe'?-1:1),0,it)}
  else if(a==='tira'){ITENS.splice(k,1);if(it.url)URL.revokeObjectURL(it.url)}
  else if(a==='ini'){if(T>=it.b-1)return fala('aviso1','⚠️ O começo precisa vir antes do fim.');it.a=T}
  else if(a==='fim'){if(T<=it.a+1)return fala('aviso1','⚠️ Ande no vídeo até onde quer terminar e toque de novo.');it.b=T}
  else if(a==='tudo'){it.a=0;it.b=it.durTotal}
  else if(a==='tirap')it.pontos.splice(+t.dataset.p,1);
  else if(a==='marca'){if(it.pontos.some(function(p){return Math.abs(p.t-T)<.5}))return fala('aviso1','⚠️ Já tem um cômodo neste ponto. Ande mais no vídeo e toque de novo.');it.pontos.push(ponto(T));it.pontos.sort(function(x,y){return x.t-y.t})}
  fala('aviso1','');lista();if(el){var n=document.querySelector('[data-v="'+it.id+'"]');if(n&&T)n.currentTime=T}mudou()});
$('itens').addEventListener('input',function(e){var t=e.target,f=t.dataset.f;if(!f||t.tagName==='SELECT')return;var p=acha(t.dataset.i).pontos[+t.dataset.p];if(f==='livre')trocaRoom(p,t.value);else{p[f]=t.value;p.dono=true}mudou()});
$('itens').addEventListener('change',function(e){var t=e.target,f=t.dataset.f;if(!f||t.tagName!=='SELECT')return;var it=acha(t.dataset.i);
  if(f==='vel')it.vel=+t.value;else{var p=it.pontos[+t.dataset.p];p.outro=t.value==='*';trocaRoom(p,p.outro?'':t.value)}
  var el=document.querySelector('[data-v="'+it.id+'"]'),T=el?el.currentTime:0;lista();if(T)document.querySelector('[data-v="'+it.id+'"]').currentTime=T;mudou()});

/* ===== imóvel do site (só leitura, mesma lista do Vídeo Automático) ===== */
$('bSite').onclick=async function(){var d=$('site');if(!d.hidden){d.hidden=true;return}d.hidden=false;d.innerHTML='<p role="status">🔄 Buscando…</p>';
  try{var l=await FCVideo.imoveis();d.innerHTML=l.filter(function(i){return i.fotos.length}).map(function(i){return'<button type="button" class="site" data-s="'+esc(i.id)+'">'+esc((i.codigo?i.codigo+' · ':'')+i.titulo.replace(/\*+/g,''))+' ('+i.fotos.length+' fotos)</button>'}).join('');
    d.onclick=async function(e){var b=e.target.closest('[data-s]');if(!b)return;d.hidden=true;var i=l.filter(function(x){return x.id===b.dataset.s})[0],ruim=0,n=Math.min(12,i.fotos.length);
      for(var k=0;k<n;k++){fala('aviso1','⏳ Trazendo a foto '+(k+1)+' de '+n+'…');try{var r=await fetch(i.fotos[k]);if(!r.ok)throw 0;await poeFoto(await r.blob(),'Foto '+(k+1))}catch(x){ruim++}}
      fala('aviso1',ruim?'⚠️ '+ruim+' foto(s) não abriram.':'✅ Fotos prontas. Agora escolha o cômodo de cada uma.');lista();mudou()}}
  catch(e){d.innerHTML='<p class="av">⚠️ Não consegui buscar os imóveis. Confira a internet.</p>'}};

/* ===== linha do tempo ===== */
function monta(){
  var L={seg:[],ev:[],total:0},t=0,ultimo='',usados={};
  ITENS.forEach(function(it,k){var d=it.tipo==='foto'?+CF.seg:Math.max(1,(it.b-it.a)/it.vel),s={it:it,k:k,ini:t,fim:t+d};L.seg.push(s);
    it.pontos.forEach(function(p,n){var q=it.pontos[n+1],a=it.tipo==='foto'?0:(Math.max(p.t,it.a)-it.a)/it.vel,b=q?(Math.min(q.t,it.b)-it.a)/it.vel:d;if(n===0)a=0;if(b-a<.2)return;
      var e={ini:t+a,fim:t+b,room:p.room,h:null},u=L.ev[L.ev.length-1];
      if((p.f1||p.f2)&&!(p.room&&p.room===ultimo)&&!usados[p.f1+p.f2]){var f=achaFrase(p.room);e.h={k:f?f.k:p.room,a:p.f1,b:p.f2};usados[p.f1+p.f2]=1}
      if(u&&u.room===e.room&&!e.h)u.fim=e.fim;else L.ev.push(e);ultimo=p.room});t+=d});
  if(L.ev[0]&&(CF.ab1||CF.ab2))L.ev[0].h={k:CF.tipo,a:CF.ab1,b:CF.ab2};
  L.corpo=t;L.cta=t&&CF.fimOn?CTA:0;if(L.cta&&NARR)L.cta=clamp(NARR.duration+1-t,CTA,9); /* a voz pode acabar na tela final */
  L.total=t+L.cta;return L}

/* ===== desenho ===== */
var peq=tela(8,8),pg=peq.getContext('2d');
function borra(g,src,W,H,f){var w=Math.max(8,Math.round(W/f)),h=Math.max(8,Math.round(H/f));if(peq.width!==w||peq.height!==h){peq.width=w;peq.height=h}pg.imageSmoothingQuality='high';pg.drawImage(src,0,0,w,h);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(peq,0,0,w,h,0,0,W,H)}
var guard={};function cv(n,W,H){var c=guard[n]||(guard[n]=tela(W,H));if(c.width!==W||c.height!==H){c.width=W;c.height=H}return c}
function parado(g,W,H,src,iw,ih){var s=Math.max(W/iw,H/ih);
  if(CF.cabe==='inteira'&&iw/ih>W/H*1.15){var m=cv('m',54,96),mg=m.getContext('2d'),q=Math.max(54/iw,96/ih);mg.drawImage(src,(54-iw*q)/2,(96-ih*q)/2,iw*q,ih*q);borra(g,m,W,H,24);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(0,0,W,H);s=W/iw}
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(src,(W-iw*s)/2,(H-ih*s)/2,iw*s,ih*s)}
/* movimentos do Cinema antigo ("associado"): [x de, x até, y de, y até, afasta?] */
var MOV=[[0,0,0,0,0],[-.45,.45,0,0,0],[0,0,0,0,1],[.45,-.45,0,0,0],[-.3,.25,.15,-.1,0],[.3,-.25,-.1,.15,0]],NN=18;
function anda(g,W,H,s,u){ /* caminhada: centro e bordas em velocidades diferentes, dá profundidade */
  var it=s.it,src=it.src,iw=it.w,ih=it.h,e=sm(u),m=MOV[s.k%6],S=+CF.adv,i,j,d;
  if(CF.cabe==='inteira'&&iw/ih>W/H*1.15){if(!it.comp||it.compW!==W){it.comp=tela(W,H);it.compW=W;parado(it.comp.getContext('2d'),W,H,src,iw,ih)}src=it.comp;iw=W;ih=H;S=1+(S-1)*.35}
  var k0=Math.max(W/iw,H/ih),vw=W/(k0*iw),vh=H/(k0*ih),cx=.5+(m[0]+(m[1]-m[0])*e)*(.5-vw/2),cy=.5+(m[2]+(m[3]-m[2])*e)*(.5-vh/2);
  var x0=(cx-vw/2)*iw,y0=(cy-vh/2)*ih,sw=vw*iw,sh=vh*ih,w=.55*e+.45*u;if(m[4])w=1-w;
  var z=1+(S-1)*w,c=.22*(S-1)*w,xs=[],ys=[];
  for(i=0;i<=NN;i++){d=i/NN-.5;xs.push((.5+d*z+c*d*Math.abs(d))*W);d=i/NN-.46;ys.push((.46+d*z+c*d*Math.abs(d))*H)}
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  for(j=0;j<NN;j++)for(i=0;i<NN;i++)g.drawImage(src,x0+i*sw/NN,y0+j*sh/NN,sw/NN,sh/NN,xs[i],ys[j],xs[i+1]-xs[i]+1,ys[j+1]-ys[j]+1)}
function cena(g,W,H,s,T){var it=s.it;if(it.tipo==='foto')return anda(g,W,H,s,clamp((T-s.ini+TR)/(s.fim-s.ini+TR),0,1));
  var f=it.quadro||it.v;if(f===it.v&&it.v.readyState<2){g.fillStyle='#000';g.fillRect(0,0,W,H);return}
  if(it.quadro)parado(g,W,H,f,f.width,f.height);else parado(g,W,H,f,it.w,it.h)}
function larg(g,t,sp){var w=0;for(var i=0;i<t.length;i++)w+=g.measureText(t[i]).width+sp;return Math.max(0,w-sp)}
function solto(g,t,x,y,sp,meio){if(meio)x-=larg(g,t,sp)/2;for(var i=0;i<t.length;i++){g.fillText(t[i],x,y);x+=g.measureText(t[i]).width+sp}}
function pill(g,x,y,w,h){var r=h/2;g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fill()}
function cabe(g,t,est,tam,fam,max){do{g.font=est+' '+tam+'px '+fam;tam*=.96}while(g.measureText(t).width>max&&tam>10)}
function etiqueta(g,W,H,t,a){var u=W/1080,fs=22*u,sp=2.2*u,h=58*u,x=72*u,y=.104*H-h/2;g.save();g.globalAlpha=a;g.font='700 '+fs+'px '+SANS;t=t.toUpperCase();var w=52*u+14*u+14*u+larg(g,t,sp);
  g.shadowColor='rgba(0,0,0,.25)';g.shadowBlur=14*u;g.fillStyle='rgba(255,255,255,.93)';pill(g,x,y,w,h);g.shadowBlur=0;g.fillStyle='#E3B95F';g.beginPath();g.arc(x+33*u,y+h/2,7*u,0,7);g.fill();g.fillStyle='#1B1B1B';solto(g,t,x+54*u,y+h/2+fs*.36,sp);g.restore()}
function frase(g,W,H,h,a){var u=W/1080,x=72*u,dy=(1-a)*24*u,max=W-2*x;g.save();var gr=g.createLinearGradient(0,H*.5,0,H);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,'+(.62*a).toFixed(3)+')');g.fillStyle=gr;g.fillRect(0,H*.5,W,H*.5);
  g.globalAlpha=a;g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=18*u;
  if(h.k){g.font='700 '+22*u+'px '+SANS;g.fillStyle='rgba(236,222,192,.9)';solto(g,h.k.toUpperCase(),x,.628*H+dy,4*u)}
  if(h.a){cabe(g,h.a,'700',84*u,SANS,max);g.fillStyle='#fff';g.fillText(h.a,x,.706*H+dy)}if(h.b){cabe(g,h.b,'italic 400',82*u,SERIF,max);g.fillStyle=OURO;g.fillText(h.b,x,.78*H+dy*1.2)}g.restore()}
function final(g,W,H,t){var u=W/1080,st=function(k){return sm((t-TR*.6-k*.2)/.55)},a;g.save();g.textAlign='center';g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=20*u;
  if(CF.tipo){g.textAlign='left';a=st(0);g.globalAlpha=a;g.font='700 '+23*u+'px '+SANS;g.fillStyle='rgba(236,222,192,.9)';solto(g,CF.tipo.toUpperCase(),W/2,.382*H+(1-a)*18*u,4.5*u,true);g.textAlign='center'}
  a=st(1);g.globalAlpha=a;cabe(g,CF.fi1,'700',108*u,SANS,W*.88);g.fillStyle='#fff';g.fillText(CF.fi1,W/2,.468*H+(1-a)*20*u);a=st(2);g.globalAlpha=a;cabe(g,CF.fi2,'italic 400',84*u,SERIF,W*.88);g.fillStyle=OURO;g.fillText(CF.fi2,W/2,.552*H+(1-a)*20*u);
  if(CF.faixa){a=st(3);g.globalAlpha=a;g.shadowBlur=0;g.textAlign='left';var fs=25*u,sp=3*u,w,m=W*.88-76*u;g.font='700 '+fs+'px '+SANS;w=larg(g,CF.faixa,sp);if(w>m){fs*=m/w;sp*=m/w;g.font='700 '+fs+'px '+SANS;w=larg(g,CF.faixa,sp)}var h=76*u,y=.64*H-h/2+(1-a)*16*u;g.fillStyle='#F3DDB0';pill(g,(W-w)/2-38*u,y,w+76*u,h);g.fillStyle='#2A2118';solto(g,CF.faixa,(W-w)/2,y+h/2+fs*.36,sp)}g.restore()}
function logos(g,W,H){var l=[];if(CF.lgOn&&LOGO)l.push(LOGO);if(BLD)l.push(BLD);if(!l.length)return;var q=W*CF.lgTam/100,m=.045*W,x,y=CF.lgPos==='sd'?.104*H-q/2:H*.93-q;g.save();g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=W*.012;
  l.forEach(function(im,n){x=CF.lgPos==='ie'?m+n*(q+m/2):W-m-q-n*(q+m/2);var s=Math.min(q/im.width,q/im.height),w=im.width*s,h=im.height*s;g.drawImage(im,x+(q-w)/2,Math.max(m,y)+(q-h)/2,w,h)});g.restore()}
function quadro(g,W,H,L,T){
  var S=L.seg,n=S.length-1,k=0;g.globalAlpha=1;if(n<0){g.fillStyle='#101a28';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.textAlign='center';g.font='700 '+W/18+'px '+SANS;g.fillText('Escolha as fotos ou o vídeo',W/2,H/2);g.textAlign='left';return}
  while(k<n&&T>=S[k].fim)k++;
  if(T>=L.corpo&&L.cta){var z=cv('z',W,H),x0=sm((T-L.corpo)/TR);cena(z.getContext('2d'),W,H,S[n],Math.min(T,L.corpo));g.drawImage(z,0,0);borra(g,z,W,H,1+7*x0);g.fillStyle='rgba(10,12,16,'+.46*x0+')';g.fillRect(0,0,W,H)}
  else{var x=k<n?clamp((T-S[k].fim+TR)/TR,0,1):0;
    if(x<=0)cena(g,W,H,S[k],T);
    else{var A=cv('a',W,H),B=cv('b',W,H),c=A.getContext('2d'),s=Math.sin(Math.PI*x),b=1+.05*s;cena(c,W,H,S[k],T);cena(B.getContext('2d'),W,H,S[k+1],T);c.globalAlpha=sm(x);c.drawImage(B,0,0);c.globalAlpha=1;
      g.save();g.translate(W/2,H/2);g.scale(b,b);g.translate(-W/2,-H/2);borra(g,A,W,H,1+8*s);g.restore()}}
  L.ev.forEach(function(e,i){var fim=e.fim,a=Math.min(i?sm((T-e.ini)/.4):sm(T/.35),sm((fim-T)/.4));if(T<e.ini||T>fim||a<=.01)return;
    if(e.h){var ha=Math.min(a,sm((T-e.ini-.3)/.55),sm((e.ini+4.6-T)/.5));if(ha>.01)frase(g,W,H,e.h,ha)}if(e.room)etiqueta(g,W,H,e.room,a)});
  if(T>=L.corpo&&L.cta)final(g,W,H,T-L.corpo);logos(g,W,H)}

/* ===== logo ===== */
function leImg(u){return new Promise(function(ok,r){var i=new Image();i.onload=function(){ok(i)};i.onerror=r;i.src=u})}
async function logoPadrao(){try{LOGO=await leImg('sen_fundo_logo.png')}catch(e){}mudou()}
function trocaLogo(id,f){$(id).onchange=async function(){if(this.files[0])try{f(await leImg(URL.createObjectURL(this.files[0])))}catch(e){alert('Essa imagem não abriu.')}mudou()}}
trocaLogo('lgFile',function(i){LOGO=i});trocaLogo('lgBld',function(i){BLD=i});$('lgVolta').onclick=function(){$('lgFile').value=$('lgBld').value='';BLD=null;logoPadrao()};logoPadrao();

/* ===== som ===== */
function decodifica(b){return VozSergio.buffer(b)}
function wav(b){var d=b.getChannelData(0),n=d.length,o=new DataView(new ArrayBuffer(44+n*2)),w=function(p,s){for(var i=0;i<s.length;i++)o.setUint8(p+i,s.charCodeAt(i))};w(0,'RIFF');o.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,1,true);o.setUint32(24,b.sampleRate,true);o.setUint32(28,b.sampleRate*2,true);o.setUint16(32,2,true);o.setUint16(34,16,true);w(36,'data');o.setUint32(40,n*2,true);for(var i=0;i<n;i++)o.setInt16(44+i*2,clamp(d[i],-1,1)*32767,true);return new Blob([o],{type:'audio/wav'})}
function temVoz(b){NARR=b;var a=$('nOuve');if(a.src)URL.revokeObjectURL(a.src);a.hidden=!b;if(b)a.src=URL.createObjectURL(wav(b));
  fala('nMsg',b?'✅ Narração pronta: '+num(b.duration)+' segundos. Ela já entra no vídeo.':'');mudou()}
async function google(txt,voz){var k=(window.FCK&&FCK.chave('gemini'))||'';try{k=k||localStorage.getItem('tv2ai_key')||localStorage.getItem('fc-gemini-key')||''}catch(e){}if(!k)throw new Error('Falta a chave do Google. Abra "Chaves Google" na Central, ou escolha a voz Sérgio Costa.');
  var ult='',ms=['gemini-3.1-flash-tts-preview','gemini-2.5-flash-preview-tts'];
  for(var i=0;i<ms.length;i++){var r;try{r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+ms[i]+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':k},body:JSON.stringify({contents:[{parts:[{text:'Fale em português do Brasil, com voz calorosa e convidativa, como quem mostra um imóvel: '+txt}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:voz}}}}})})}catch(e){throw new Error('Sem internet. Tente de novo.')}
    var t=await r.text();if(r.ok){var j=JSON.parse(t),p=j.candidates&&j.candidates[0]&&j.candidates[0].content&&(j.candidates[0].content.parts||[]).filter(function(x){return x.inlineData})[0];
      if(p){var s=atob(p.inlineData.data),n=s.length>>1,sr=+((p.inlineData.mimeType||'').match(/rate=(\d+)/)||[0,24000])[1],b=new AudioBuffer({length:n,numberOfChannels:1,sampleRate:sr}),d=b.getChannelData(0);for(var q=0;q<n;q++){var v=s.charCodeAt(q*2)|s.charCodeAt(q*2+1)<<8;d[q]=(v>32767?v-65536:v)/32768}return b}continue}
    ult=t;if(/API key/i.test(t)||r.status===401||r.status===403)break}
  throw new Error(/quota|RESOURCE_EXHAUSTED/i.test(ult)?'O Google chegou no limite de hoje. Tente mais tarde ou use a voz Sérgio Costa.':/API key|PERMISSION/i.test(ult)?'A chave do Google não foi aceita.':'O Google não respondeu. Tente de novo.')}
function escreve(){var r=[];ITENS.forEach(function(i){i.pontos.forEach(function(p){var n=p.room&&p.room.toLowerCase();if(n&&r.indexOf(n)<0&&!/chegada|fachada|entrada|corredor/.test(n))r.push(n)})});
  var l=r.length>1?r.slice(0,-1).join(', ')+' e '+r[r.length-1]:r[0];return CF.ab1.replace(/[.!?]*$/,'')+' '+CF.ab2.replace(/[.!?]*$/,'')+'! '+(l?'Veja comigo cada ambiente: '+l+'. ':'Veja comigo cada ambiente deste imóvel. ')+'Imagine você e a sua família aqui. Gostou? Fale comigo e agende a sua visita.'}
$('bTexto').onclick=function(){if(CF.texto.trim()&&!confirm('Trocar o texto que já está escrito?'))return;$('texto').value=CF.texto=escreve();salva()};
$('bVoz').onclick=async function(){var t=CF.texto.trim(),b=this;if(!t)return fala('nMsg','Escreva o texto primeiro, ou toque em "Escrever um texto para mim".');b.disabled=true;
  try{fala('nMsg','⏳ Fazendo a voz…');temVoz(CF.voz==='sergio'?await decodifica(await VozSergio.gerar(t,'caloroso',function(m){fala('nMsg',m)})):await google(t,CF.voz))}catch(e){fala('nMsg','⚠️ '+(e.message||e))}b.disabled=false};
$('nFile').onchange=async function(){if(this.files[0])try{temVoz(await decodifica(this.files[0]))}catch(e){fala('nMsg','⚠️ Esse áudio não abriu. Tente outro.')}};
var mic=null;$('bMic').onclick=async function(){var b=this;if(mic){mic.stop();return}
  try{var s=await navigator.mediaDevices.getUserMedia({audio:true}),p=[];mic=new MediaRecorder(s);mic.ondataavailable=function(e){p.push(e.data)};mic.onstop=async function(){s.getTracks().forEach(function(t){t.stop()});mic=null;b.textContent='🔴 Gravar de novo';try{temVoz(await decodifica(new Blob(p)))}catch(e){fala('nMsg','⚠️ A gravação não saiu. Tente de novo.')}};mic.start();b.textContent='⏹ Parar a gravação';fala('nMsg','🎙 Gravando… pode falar.')}catch(e){mic=null;fala('nMsg','⚠️ O microfone não abriu. Permita o microfone e tente de novo.')}};
$('mFile').onchange=async function(){if(this.files[0])try{MINHA=await decodifica(this.files[0])}catch(e){alert('Essa música não abriu.')}};
$('voz').addEventListener('change',function(){if(!CF.voz)temVoz(null)});
$('bTempo').onclick=function(){var L=monta(),f=L.seg.filter(function(s){return s.it.tipo==='foto'}).length,o=[2.5,3,3.5,4,5,6,8],q=(NARR.duration+1-CTA-(L.corpo-f*CF.seg))/f;CF.seg=$('seg').value=String(o.filter(function(x){return x>=q})[0]||8);salva();mudou()};
var musGuard={};
async function mistura(L){var mus=null,total=L.total;if(CF.mus==='arq')mus=MINHA;else if(CF.mus!==''){var k=CF.mus+'|'+Math.ceil(total/10);mus=musGuard[k]||(musGuard={},musGuard[k]=await FCMusica.gerar(Math.min(120,Math.ceil(total/10)*10+4),+CF.mus,MUS[+CF.mus][1]))}
  if(!mus&&!NARR)return null;var oc=new OfflineAudioContext(2,Math.ceil(total*48000),48000),s,g,v=CF.mVol/100;
  if(NARR){s=oc.createBufferSource();s.buffer=NARR;s.connect(oc.destination);s.start(.5)}
  if(mus){s=oc.createBufferSource();g=oc.createGain();s.buffer=mus;s.loop=true;s.connect(g);g.connect(oc.destination);if(!NARR)v=Math.min(1,v*2);g.gain.setValueAtTime(v,0);
    if(NARR){var f=Math.min(total,.5+NARR.duration),b=v*.45;g.gain.linearRampToValueAtTime(b,.5);g.gain.setValueAtTime(b,f);g.gain.linearRampToValueAtTime(v,Math.min(total,f+.8))}
    var z=oc.createGain();g.disconnect();g.connect(z);z.connect(oc.destination);z.gain.setValueAtTime(1,Math.max(0,total-1.5));z.gain.linearRampToValueAtTime(0,total);s.start(0)}
  return oc.startRendering()}

/* ===== prévia ===== */
var PV=null,gp=$('tela').getContext('2d'),raf=0;
function letras(){return document.fonts&&document.fonts.load?Promise.race([Promise.all(['700 40px Inter','italic 400 40px "Playfair Display"'].map(function(f){return document.fonts.load(f).catch(function(){})})),new Promise(function(r){setTimeout(r,4000)})]):Promise.resolve()}
function pintaParado(){raf=0;if(PV||ocupado)return;var L=monta();quadro(gp,540,960,L,Math.min(1.6,L.total/2))}
function mudou(){if(ocupado)return;if(PV)para();var L=monta(),f=L.seg.some(function(s){return s.it.tipo==='foto'});$('dur').textContent=L.total?'O vídeo vai ter '+num(L.total)+' segundos.'+(NARR&&NARR.duration+.5>L.total?' ⚠️ A narração é maior e vai ser cortada.':'')+(L.total>90?' Vídeo curto funciona melhor: tente até 60 segundos.':''):'';
  $('bTempo').hidden=!(NARR&&f&&NARR.duration+.5>L.corpo);
  ITENS.forEach(function(it){var q=it.v&&Math.min(it.a+1,it.b);if(it.v&&Math.abs(it.v.currentTime-q)>.05){it.v.onseeked=function(){if(!raf)raf=requestAnimationFrame(pintaParado)};try{it.v.currentTime=q}catch(e){}}});if(!raf)raf=requestAnimationFrame(pintaParado)}
function para(){var p=PV;PV=null;$('bVer').textContent='▶ Ver como fica';if(p){try{p.src&&p.src.stop()}catch(e){}p.ac&&p.ac.close()}ITENS.forEach(function(i){if(i.v)i.v.pause()})}
$('bVer').onclick=async function(){if(PV){para();mudou();return}if(!ITENS.length)return fala('aviso1','Escolha primeiro as fotos ou o vídeo.');
  var ac=null;try{ac=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}
  var L=monta(),p=PV={ac:ac},b=this;b.textContent='⏳ Preparando…';await letras();var som=null;try{som=await mistura(L)}catch(e){}if(PV!==p)return;
  b.textContent='⏹ Parar';if(som&&ac){p.src=ac.createBufferSource();p.src.buffer=som;p.src.connect(ac.destination);p.src.start()}
  ITENS.forEach(function(i){if(i.v){i.v.currentTime=i.a;i.v.playbackRate=i.vel}});var t0=performance.now();
  (function roda(){if(PV!==p)return;var T=(performance.now()-t0)/1000;if(T>=L.total){para();mudou();return}
    L.seg.forEach(function(s){var v=s.it.v;if(!v)return;var on=T>=s.ini-TR&&T<s.fim;if(on){var q=clamp(s.it.a+(T-s.ini)*s.it.vel,s.it.a,s.it.b);if(T>=s.ini&&v.paused)v.play().catch(function(){});if(Math.abs(v.currentTime-q)>.5&&!v.seeking)v.currentTime=q}else if(!v.paused)v.pause()});
    quadro(gp,540,960,L,T);requestAnimationFrame(roda)})()};

/* ===== fazer o arquivo (rápido, no próprio aparelho) ===== */
var lib=null,ULT=null;
function carrega(){return lib||(lib=import(new URL('libs/mediabunny-1.66.8.min.mjs',location.href).href).catch(function(){lib=null;throw new Error('Faltou uma parte da página. Confira a internet e tente de novo.')}))}
function respira(){return new Promise(function(r){var c=new MessageChannel();c.port1.onmessage=function(){c.port1.close();r()};c.port2.postMessage(0)})}
/* quadros do vídeo filmado: leitor rápido; se o aparelho não abrir, anda no vídeo quadro a quadro (mais lento) */
async function leitor(M,s,W,H,tempos){var it=s.it;
  try{var inp=new M.Input({source:new M.BlobSource(it.file),formats:M.ALL_FORMATS}),tr=await inp.getPrimaryVideoTrack();if(tr&&await tr.canDecode()){var k=Math.min(1,Math.max(W/it.w,H/it.h)),sink=new M.CanvasSink(tr,{width:Math.round(it.w*k/2)*2,height:Math.round(it.h*k/2)*2,fit:'fill',poolSize:3}),t0=await tr.getFirstTimestamp(),gen=sink.canvasesAtTimestamps(tempos.map(function(t){return Math.max(t,t0)}));
      return{prox:async function(){var r=await gen.next();if(r.value)it.quadro=r.value.canvas},fim:function(){try{gen.return();inp.dispose&&inp.dispose()}catch(e){}it.quadro=null}}}}catch(e){console.warn('leitor rápido:',e)}
  var n=0;return{prox:function(){var t=tempos[n++];return new Promise(function(ok){if(t==null||Math.abs(it.v.currentTime-t)<.005)return ok();var q=setTimeout(ok,3000);it.v.onseeked=function(){clearTimeout(q);it.v.onseeked=null;ok()};it.v.currentTime=t})},fim:function(){}}}
async function grava(M,codec,W,H,L,som,taxa,v,passo){
  var c=tela(W,H),g=c.getContext('2d',{alpha:false}),out=new M.Output({format:new M.Mp4OutputFormat({fastStart:'in-memory'}),target:new M.BufferTarget()}),vs=new M.CanvasSource(c,{codec:'avc',bitrate:taxa,keyFrameInterval:3}),as=som&&new M.AudioBufferSource({codec:codec,bitrate:128e3}),n=Math.round(L.total*FPS),lei=new Map(),f;
  out.addVideoTrack(vs,{frameRate:FPS});if(as)out.addAudioTrack(as);
  try{await out.start();if(as){await as.add(som);as.close()}
    var usa=function(s,f){var T=f/FPS;return s.it.tipo==='video'&&T>=s.ini-TR-1/FPS&&T<s.fim+1/FPS};
    for(f=0;f<n;f++){if(v.parar)throw new Error('parou');
      for(var i=0;i<L.seg.length;i++){var s=L.seg[i];
        if(usa(s,f)){if(!lei.has(s)){var tp=[];for(var q=f;q<n&&usa(s,q);q++)tp.push(clamp(s.it.a+(q/FPS-s.ini)*s.it.vel,s.it.a,Math.max(s.it.a,s.it.b-.04)));lei.set(s,await leitor(M,s,W,H,tp))}await lei.get(s).prox()}
        else if(lei.get(s)&&i<L.seg.length-1){lei.get(s).fim();lei.set(s,null)}}
      quadro(g,W,H,L,f/FPS);await vs.add(f/FPS,1/FPS);if(f%8===0){passo(f/n);await respira()}}
    vs.close();await out.finalize()}catch(e){try{await out.cancel()}catch(x){}throw e}finally{lei.forEach(function(l){l&&l.fim()})}
  return new Blob([out.target.buffer],{type:'video/mp4'})}
async function fazer(v,passo){
  var L=monta();passo(0,'⏳ Preparando o som…');await letras();var som=await mistura(L);if(!window.VideoEncoder)throw new Error('Este navegador não faz o vídeo. Abra no Google Chrome atualizado.');
  var M=await carrega(),codec='aac',aviso='',taxa=Math.min(5e6,LIMITE*.9*8/L.total-130e3),W=1080,H=1920;if(taxa<25e5){W=720;H=1280}taxa=Math.round(Math.max(taxa,4e5));
  if(W===1080&&!await M.canEncodeVideo('avc',{width:W,height:H,bitrate:taxa})){W=720;H=1280}if(!await M.canEncodeVideo('avc',{width:W,height:H,bitrate:taxa}))throw new Error('Este aparelho não faz vídeo MP4. Use o Google Chrome no computador.');
  if(som&&!await M.canEncodeAudio('aac',{numberOfChannels:2,sampleRate:48000,bitrate:128e3})){codec='opus';aviso='O som deste vídeo pode não tocar em todo celular. Para garantir, faça no Google Chrome do Windows ou do Android.'}
  for(var k=0;;k++){var b=await grava(M,codec,W,H,L,som,taxa,v,function(x){passo(x,k?'🗜 Deixando mais leve…':'🎬 Fazendo o vídeo…')});if(b.size<=LIMITE||k>1){if(b.size>LIMITE)aviso='O vídeo passou de 10 MB. Corte um pouco ou aumente a velocidade.';return{blob:b,aviso:aviso}}taxa=Math.round(taxa*.9*LIMITE/b.size)}}
$('bFaz').onclick=async function(){if(ocupado)return;if(!ITENS.length)return fala('aviso1','Escolha primeiro as fotos ou o vídeo.'),$('aviso1').scrollIntoView({block:'center'});para();
  var v={parar:false},d=$('saida'),trava=null;ocupado=true;if(ULT){URL.revokeObjectURL(ULT);ULT=null}$('bFaz').disabled=$('bVer').disabled=true;
  d.innerHTML='<p id="st" role="status" style="margin-top:14px"></p><div class="barra"><i id="pr"></i></div><p class="mut">Deixe esta tela aberta até terminar.</p><button type="button" id="bPara">Parar</button>';$('bPara').onclick=function(){v.parar=true};
  try{trava=await navigator.wakeLock.request('screen')}catch(e){}
  try{var r=await fazer(v,function(x,t){$('pr').style.width=Math.round(x*100)+'%';$('st').textContent=t+(x?' '+Math.round(x*100)+'%':'')});
    ULT=URL.createObjectURL(r.blob);var nome='FCOSTA-passeio-virtual.mp4',arq=new File([r.blob],nome,{type:'video/mp4'}),manda=false;try{manda=navigator.canShare&&navigator.canShare({files:[arq]})}catch(e){}
    d.innerHTML='<h2 style="margin-top:16px">✅ Vídeo pronto!</h2><p class="mut">'+(r.blob.size/1e6).toFixed(1).replace('.',',')+' MB. Assista antes de postar.</p>'+(r.aviso?'<p class="av" style="margin-bottom:10px">⚠️ '+esc(r.aviso)+'</p>':'')+'<video controls playsinline src="'+ULT+'"></video><a class="btn ok" href="'+ULT+'" download="'+nome+'">⬇️ Baixar o vídeo</a>'+(manda?'<button type="button" class="az" id="bEnv">📲 Enviar (WhatsApp, Instagram…)</button>':'');
    if(manda)$('bEnv').onclick=function(){navigator.share({files:[arq]}).catch(function(){})}}
  catch(e){console.warn(e);d.innerHTML=v.parar?'':'<p class="av">⚠️ '+esc(/^(Este|Faltou)/.test(e&&e.message)?e.message:'O vídeo não saiu. Tente de novo.')+'</p>'}
  ocupado=false;$('bFaz').disabled=$('bVer').disabled=false;if(trava)try{trava.release()}catch(e){}mudou()};

telaSom();mudou();letras().then(mudou);
window.FCPasseio={itens:ITENS,monta:monta,quadro:quadro,voz:temVoz};
})();
