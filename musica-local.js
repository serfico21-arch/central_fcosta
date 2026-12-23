/* musica-local.js — trilha de fundo feita no próprio aparelho (grátis, sem internet e sem chave).
   23/12/2026: o Google desligou o Lyria RealTime em 15/12/2026; esta trilha entrou no lugar.
   Uso: const buf = await FCMusica.gerar(segundos, indiceDoEstilo, bpm)  -> AudioBuffer estéreo.
   Os 24 estilos seguem a ordem da lista MUS das páginas de vídeo. Cada vez sai uma variação diferente. */
window.FCMusica=(function(){
const SR=44100,hz=m=>440*Math.pow(2,(m-69)/12);
/* i=instrumento da melodia, a=acompanhamento, b=bateria, x=baixo (0 sem, 1 longo, 2 marcado, 3 sincopado), t=tom, m=1 menor */
const E=[
 {i:'piano',a:'cordas',b:'',x:1,t:0,m:1},{i:'cordas',a:'cordas',b:'epica',x:2,t:2,m:1},{i:'piano',a:'cordas',b:'',x:1,t:5},{i:'rhodes',a:'pad',b:'house',x:3,t:9,m:1},
 {i:'violao',a:'violao',b:'bossa',x:3,t:2},{i:'pluck',a:'pad',b:'house',x:3,t:7,m:1},{i:'piano',a:'violao',b:'pop',x:2,t:0},{i:'violao',a:'violao',b:'leve',x:1,t:7},
 {i:'pluck',a:'pad',b:'pop',x:2,t:2},{i:'sax',a:'rhodes',b:'jazz',x:2,t:5},{i:'pluck',a:'pad',b:'pop',x:3,t:9},{i:'rhodes',a:'rhodes',b:'soul',x:3,t:3},
 {i:'rhodes',a:'rhodes',b:'soul',x:1,t:5,m:1},{i:'violao',a:'violao',b:'bossa',x:2,t:9,m:1},{i:'violao',a:'rhodes',b:'samba',x:3,t:0},{i:'violao',a:'violao',b:'leve',x:1,t:2},
 {i:'sino',a:'pad',b:'',x:1,t:0},{i:'pluck',a:'pad',b:'house',x:2,t:5},{i:'cordas',a:'cordas',b:'',x:1,t:7,m:1},{i:'pluck',a:'pad',b:'house',x:3,t:4,m:1},
 {i:'rhodes',a:'pluck',b:'funk',x:3,t:9,m:1},{i:'flauta',a:'violao',b:'',x:1,t:7},{i:'cordas',a:'piano',b:'epica',x:2,t:0,m:1},{i:'rhodes',a:'skank',b:'reggae',x:3,t:7}];
/* acordes: [semitons a partir do tom, menor?]; com sétima para soar cheio */
const MA=[[[0,0],[9,1],[5,0],[7,0]],[[0,0],[7,0],[9,1],[5,0]],[[5,0],[7,0],[4,1],[9,1]],[[2,1],[7,0],[0,0],[9,1]]],
      ME=[[[0,1],[8,0],[3,0],[10,0]],[[0,1],[5,1],[8,0],[7,0]],[[0,1],[3,0],[10,0],[5,1]]];
/* bateria em 16 passos: bumbo, caixa, chimbal */
const B={house:['x...x...x...x...','....x.......x...','..x...x...x...x.'],pop:['x.....x.x.......','....x.......x...','x.x.x.x.x.x.x.x.'],leve:['x.......x.......','............x...','..x...x...x...x.'],
 soul:['x......x..x.....','....x.......x...','x.x.x.x.x.xxx.x.'],bossa:['x..xx..xx..xx..x','x..x..x...x..x..','x.x.x.x.x.x.x.x.'],samba:['x..xx..xx..xx..x','x.x..x.x.x..x.x.','xxxxxxxxxxxxxxxx'],
 jazz:['x.......x.......','','x...x.x.x...x.x.'],funk:['x..x..x...x.....','....x..x.x..x...','xxxxxxxxxxxxxxxx'],reggae:['........x.......','........x.......','x.x.x.x.x.x.x.x.'],epica:['x.....x.x.....x.','............x.xx','']};
async function gerar(segs,idx,bpm){
  const e=E[((idx|0)%E.length+E.length)%E.length],bt=60/(bpm||90),s16=bt/4,comp=bt*4,secs=Math.max(8,Math.ceil(segs)),fimN=secs-.6;
  const oc=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,secs*SR,SR),R=Math.random,um=a=>a[Math.floor(R()*a.length)];
  const mst=oc.createGain(),comPr=oc.createDynamicsCompressor();mst.connect(comPr);comPr.connect(oc.destination);
  const bus=oc.createGain(),wet=oc.createGain(),rev=oc.createConvolver(),ir=oc.createBuffer(2,SR*2,SR);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(R()*2-1)*Math.pow(1-i/d.length,3)}
  rev.buffer=ir;wet.gain.value=e.b&&e.b!=='epica'?.16:.32;bus.connect(mst);bus.connect(rev);rev.connect(wet);wet.connect(mst);
  const ruido=oc.createBuffer(1,SR/2,SR);{const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}
  /* uma nota: P=[parciais [múltiplo,força,onda]], ataque, queda (0 = sustenta até o fim), corte do filtro */
  const T={piano:[[[1,1,'triangle'],[2,.35,'sine'],[3,.12,'sine'],[4.01,.06,'sine']],.005,1,3200],rhodes:[[[1,1,'sine'],[2,.18,'sine'],[7,.05,'sine']],.008,1,2600],
    violao:[[[1,1,'triangle'],[2,.5,'triangle'],[3,.25,'sine']],.004,.75,2400],pluck:[[[1,.7,'sawtooth'],[1.006,.6,'sawtooth']],.004,.45,2200],sino:[[[1,1,'sine'],[2.76,.25,'sine'],[5.4,.08,'sine']],.01,2,6000],
    cordas:[[[1,.5,'sawtooth'],[1.005,.5,'sawtooth'],[.995,.4,'sawtooth']],.35,0,1500],pad:[[[1,.7,'triangle'],[1.004,.5,'sawtooth'],[.997,.4,'triangle']],.5,0,900],
    sax:[[[1,.7,'sawtooth'],[2,.2,'triangle']],.06,0,1500],flauta:[[[1,1,'sine'],[2,.15,'sine']],.08,0,3500],baixo:[[[1,1,'triangle'],[2,.25,'sine']],.01,1.2,600],skank:[[[1,.8,'triangle'],[2,.5,'square']],.004,.12,2000]};
  function nota(tp,m,t,v,dur,pan){if(t>=fimN)return;t=Math.max(0,t);const [P,at,q,cut]=T[tp],g=oc.createGain(),lp=oc.createBiquadFilter(),d=Math.min(dur,secs-t-.15);if(d<.08)return;
    const a=Math.min(at,d*.4);lp.type='lowpass';lp.frequency.value=cut;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+a);
    const f=q?Math.max(a+.03,Math.min(d,q*1.6)):d;if(q)g.gain.exponentialRampToValueAtTime(.0002,t+f);else{g.gain.setValueAtTime(v,t+Math.max(a,d*.75));g.gain.linearRampToValueAtTime(0.0001,t+d)}
    lp.connect(g);let o2=g;if(pan&&oc.createStereoPanner){o2=oc.createStereoPanner();o2.pan.value=pan;g.connect(o2)}o2.connect(bus);
    P.forEach(([mu,fo,on])=>{const o=oc.createOscillator(),og=oc.createGain();o.type=on;o.frequency.value=hz(m)*mu;og.gain.value=fo;o.connect(og);og.connect(lp);o.start(t);o.stop(t+f+.05)})}
  function bumbo(t,v){const o=oc.createOscillator(),g=oc.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);o.connect(g);g.connect(mst);o.start(t);o.stop(t+.3)}
  function chiado(t,v,tipo,fr,d,dst){const s=oc.createBufferSource(),f=oc.createBiquadFilter(),g=oc.createGain();s.buffer=ruido;f.type=tipo;f.frequency.value=fr;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(g);g.connect(dst||mst);s.start(t);s.stop(t+d+.02)}
  const prog=um(e.m?ME:MA),suave=/bossa|samba|jazz|leve/.test(e.b),n=Math.ceil(secs/comp);
  /* frase da melodia: 8 colcheias com pausas; 2 frases que se alternam */
  const frase=()=>Array.from({length:8},(_,j)=>R()<(j%2?.45:.8)?Math.floor(R()*5):-1),F=[frase(),frase()],arp=um([[0,1,2,3,2,1,2,3],[0,2,1,3,2,3,1,2],[3,2,1,0,1,2,3,2]]);
  for(let k=0;k<n;k++){const t0=k*comp,[gr,me]=prog[k%4],r=48+e.t%12+gr,raiz=r>59?r-12:r,q=me?[0,3,7,10]:gr===7&&!e.m?[0,4,7,10]:[0,4,7,11],ac=q.map(s=>raiz+s);
    const intro=k<2&&n>6,lento=e.a==='pad'||e.a==='cordas';
    if(lento)ac.forEach((m,j)=>nota(e.a,m+(j===0?0:0),t0,.05,comp*1.08,(j-1.5)*.3));
    else if(e.a==='skank')[1,3].forEach(b=>ac.slice(1).forEach(m=>nota('skank',m+12,t0+b*bt,.09,.2,.25)));
    else if(e.a==='violao'||e.a==='pluck')arp.forEach((j,z)=>nota(e.a,ac[j]+(e.a==='pluck'?12:0),t0+z*bt/2,.1,bt*1.5,z%2?.3:-.3));
    else [0,bt*(e.b==='jazz'||e.b==='soul'||e.b==='samba'?1.5:2)].forEach((d,z)=>ac.forEach((m,j)=>nota(e.a,m,t0+d+j*.012,z?.06:.085,bt*2.2,(j-1.5)*.2)));
    if(e.i==='piano'&&lento)arp.forEach((j,z)=>nota('piano',ac[j]+12,t0+z*bt/2,.1+.03*R(),bt*2,z%2?.2:-.2));
    if(!intro){const f=F[(k>>1)%2],esc=[ac[0]+12,ac[1]+12,ac[2]+12,ac[0]+24,ac[1]+24].map(m=>m>84?m-12:m),longa=e.i==='cordas'||e.i==='sax'||e.i==='flauta';
      f.forEach((x,j)=>{if(x<0||(longa&&j%2)||(e.i==='piano'&&lento&&j%4))return;nota(e.i,esc[x],t0+j*bt/2+(suave&&j%2?bt*.06:0),(longa?.075:.13)*(.85+.3*R()),longa?bt*(e.i==='cordas'?2:1.1):bt*1.6,.1)})}
    if(e.x){const bx=raiz-12;(e.x===1?[[0,0,4]]:e.x===2?[[0,0,1],[1,0,1],[2,7,1],[3,0,1]]:[[0,0,1.4],[1.5,0,.5],[2,7,1],[3.5,0,.5]]).forEach(([b,s,d])=>nota('baixo',bx+(s&&bx+s>50?s-12:s),t0+b*bt,.24,d*bt))}
    if(e.b&&!intro){const [bu,cx,ch]=B[e.b],vir=k%8===7;for(let z=0;z<16;z++){const t=t0+z*s16;if(t>=fimN)break;
      if(bu[z]==='x')bumbo(t,suave?.22:e.b==='epica'?.55:.4);
      if(cx[z]==='x'||(vir&&!suave&&z>13)){suave||e.b==='reggae'?chiado(t,.16,'bandpass',2200,.05,bus):e.b==='epica'?chiado(t,.25,'lowpass',900,.3,bus):chiado(t,.17,'bandpass',1800,.14,bus)}
      if(ch[z]==='x')chiado(t,z%4===2?.06:.035,'highpass',7500,.05)}}}
  const b=await oc.startRendering();
  /* volume igual para todos os estilos + entrada e saída suaves */
  let pico=0,soma=0;const ch=[b.getChannelData(0),b.getChannelData(1)],L=b.length;for(const d of ch)for(let i=0;i<L;i++){const v=Math.abs(d[i]);if(v>pico)pico=v;soma+=v*v}
  const g=Math.min(.85/(pico||1),.16/(Math.sqrt(soma/(2*L))||1)),fi=SR*.3,fo=SR*1.5;
  for(const d of ch)for(let i=0;i<L;i++)d[i]*=g*Math.min(1,i/fi,(L-1-i)/fo);
  return b}
return{gerar,total:E.length}})();
