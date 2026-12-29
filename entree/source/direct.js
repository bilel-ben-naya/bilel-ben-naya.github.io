/* Le film joué en direct. Les plans sous l'abribus, le bureau et les photos sont calculés d'avance, tout le reste est dessiné à l'instant.
   L'horloge du film est celle de la musique ; aux deux pauses, elle s'arrête et attend le visiteur. */
import {film,env,placeTouche,oublie,DEC,PAUSE1,ENTREE1,PAUSE2,ENTREE2,LECON,BUREAU,BUREAUFIN,D2,PHOTOS,MUR,LOGO,RECULE,FIN,DUREE} from '../film2/film.js';
import POSE from './pose.json';
const $=i=>document.getElementById(i),corps=document.body,ecran=$('ecran'),scene=$('scene'),carte=$('carte'),halo=$('halo'),hx=halo.getContext('2d',{alpha:false}),cf=$('film'),ctx=cf.getContext('2d',{alpha:false}),dit=$('dit'),bt=$('touche');
const mobile=matchMedia('(max-width:760px),(pointer:coarse)').matches,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,S=(x,a,b)=>cl((x-a)/(b-a)),attends=ms=>new Promise(r=>setTimeout(r,ms));
let W=1,H=1,P=false,u=1,phase='attente',seg=0,t=0,h=0,visible=true,tapes=[],texte='';
env.visages=Object.fromEntries(['patron','guide'].map(n=>[n,Object.assign(new Image(),{src:`img/${n}.jpg`})]));

/* ---------- le son : il donne l'heure ---------- */
let ac=null,maitre,muet=false,src=null,dep=0,base=0,lis=null,pause0=0,dernier=0;const buf={};
const decode=Promise.all(['a','b','c','tic','clic0','clic1','clic2','clic3'].map(async n=>{try{const r=await fetch(`sons/${n}.mp3`),d=await r.arrayBuffer(),O=window.OfflineAudioContext||window.webkitOfflineAudioContext,o=new O(2,1,44100);buf[n]=await new Promise((ok,ko)=>{const p=o.decodeAudioData(d,ok,ko);p?.then?.(ok,ko)})}catch{}}));
function ouvreSon(){if(ac){ac.resume?.();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A()}catch{return}maitre=ac.createGain();maitre.gain.value=muet?0:1;maitre.connect(ac.destination);ac.resume?.()}
function joue(n,quand=0){if(!ac||!buf[n])return null;const s=ac.createBufferSource();s.buffer=buf[n];s.connect(maitre);s.start(quand);return s}
const brut=()=>ac&&ac.state==='running'?ac.currentTime-(ac.outputLatency||0):null;
function maintenant(){const p=performance.now()/1000,a=brut();if(a===null)return ac?(lis?lis.e:p):p;if(!lis||lis.k!==1)lis={p,a,k:1,e:a};let e=lis.a+(p-lis.p);if(Math.abs(e-a)>.07){lis.p=p;lis.a=a;e=a}else lis.a+=(a-e)*.04;return lis.e=e}
const coupe=()=>{if(src){try{src.stop()}catch{}src=null}};
function lance(i){seg=i;base=[0,ENTREE1,ENTREE2][i];coupe();if(ac)ac.resume?.();const q=ac?ac.currentTime+.03:0;src=joue(['a','b','c'][i],q);dep=ac&&ac.state==='running'?q:maintenant();phase='joue';classe()}

/* ---------- les plans calculés d'avance ---------- */
const V={debut:{a:0,b:LECON},bureau:{a:BUREAU,b:BUREAUFIN},sortie:{a:PHOTOS,b:DUREE-.1}};for(const k in V){const v=V[k];v.el=$(k);v.el.addEventListener('loadeddata',()=>v.pret=true)}
function choisit(){const n=P?'p':'l';for(const k in V){const v=V[k];if(v.n===n||(phase==='joue'&&t>v.a-.6&&t<v.b))continue;v.n=n;v.pret=false;if(k==='debut')v.el.poster=`img/attente-${n}.jpg`;v.el.src=`${k}-${n}.mp4`;v.el.load();if(k==='sortie')soir.src=`img/soir-${n}.jpg`}}
const soir=new Image();
const amorce=v=>v.el.play()?.then?.(()=>{if(phase!=='joue'||t<v.a-.1){v.el.pause();v.el.currentTime=0}}).catch(()=>{});
function suit(v){const e=v.el,q=t-v.a;if(q>-.02&&t<v.b){if(e.paused&&v.pret&&!e.ended){if(Math.abs(e.currentTime-Math.max(0,q))>.1)e.currentTime=Math.max(0,q);e.play().catch(()=>{})}const d=e.currentTime-q;if(Math.abs(d)>.3&&!e.seeking&&v.pret)e.currentTime=Math.max(0,q);else e.playbackRate=cl(1-d*.9,.88,1.12)}else if(!e.paused&&(t>=v.b||t<v.a-.1))e.pause()}

/* ---------- le déroulé ---------- */
let ouvert=false,clair=false,bouge=0;
function classe(){corps.className=[ouvert?'pret':'',phase,phase==='joue'?'':'arret',P?'haut':'large',clair?'clair':'',bouge?'bouge':''].filter(Boolean).join(' ')}
function remue(ms=1700){clearTimeout(bouge);const a=!bouge;bouge=setTimeout(()=>{bouge=0;classe()},ms);if(a)classe()}
async function demarre(){ouvreSon();const d=V.debut;amorce(V.bureau);amorce(V.sortie);let p=d.el.play();p?.catch?.(()=>{});d.el.pause();if(d.el.currentTime>.02)d.el.currentTime=0;
  const e=$('depart').querySelector('p'),x=e.textContent,m=setTimeout(()=>e.textContent='Un instant…',400),fin=performance.now()+12000,assez=()=>{const b=d.el.buffered;return d.el.readyState>=4||(d.el.readyState>=3&&b.length&&b.end(b.length-1)>5)};
  await Promise.race([decode,attends(12000)]);while(!assez()&&performance.now()<fin)await attends(80);
  if(ac&&ac.state!=='running')await Promise.race([ac.resume?.()?.catch?.(()=>{})??attends(300),attends(900)]);clearTimeout(m);e.textContent=x;if(ac&&ac.state!=='running')ac=null;lis=null;
  try{await Promise.race([d.el.play(),attends(1200)])}catch{}lance(0)}
document.addEventListener('visibilitychange',()=>regle());new IntersectionObserver(e=>{visible=e[0].intersectionRatio>.25;regle()},{threshold:[0,.25,.6]}).observe(ecran);
function regle(){const ok=visible&&!document.hidden;if(ac){ok?ac.resume?.():ac.suspend?.()}if(!ok)for(const k in V)V[k].el.pause()}
function entree(){
  if(phase==='attente'||phase==='fin'){ouvreSon();$('go').classList.add('enfonce');setTimeout(()=>$('go').classList.remove('enfonce'),180);tapes=null;texte='';dit.value='';t=0;clair=false;if(phase==='fin'){phase='attente';classe()}if(!demarre.en){demarre.en=1;demarre().finally(()=>demarre.en=0)}}
  else if(phase==='pause1'){texte=dit.value.trim().slice(0,46);tapes=null;dit.blur();dit.disabled=true;ecran.style.transform='';lance(1)}
  else if(phase==='pause2')lance(2)}
addEventListener('keydown',e=>{if(e.key==='Enter'){if(e.repeat||/^(A|SUMMARY)$/.test(document.activeElement?.tagName)||(document.activeElement?.tagName==='BUTTON'&&!['go','touche'].includes(document.activeElement.id))||!visible)return;if(phase!=='joue'){e.preventDefault();entree()}}else if(phase==='pause1'&&visible&&e.key.length===1&&!e.ctrlKey&&!e.metaKey&&document.activeElement!==dit)dit.focus({preventScroll:true});
  else if(e.key==='Escape'&&phase==='joue')passer()});
$('go').addEventListener('click',entree);bt.addEventListener('click',()=>{if(phase!=='joue')entree()});$('dis').addEventListener('submit',e=>{e.preventDefault();if(phase==='pause1')entree()});
dit.addEventListener('input',()=>{const n=dit.value.length,v=[],q=tapes||[];for(let i=0;i<n;i++)v.push(i<q.length&&dit.value[i]===texte[i]?q[i]:h);if(n>=texte.length&&ac)joue('clic'+(Math.random()*4|0));tapes=n?v:null;texte=dit.value});
function passer(){coupe();for(const k in V)V[k].el.pause();const v=V.sortie.el;t=FIN;try{v.currentTime=FIN-PHOTOS-.02}catch{}finir()}
function finir(){phase='fin';t=FIN;clair=false;pause0=maintenant();classe()}
$('passe').addEventListener('click',passer);$('revoir').addEventListener('click',entree);
$('son').addEventListener('click',()=>{muet=!muet;if(maitre)maitre.gain.setTargetAtTime(muet?0:1,ac.currentTime,.03);$('son').setAttribute('aria-pressed',!muet);$('son').setAttribute('aria-label',muet?'Remettre le son':'Couper le son')});
document.querySelectorAll('[data-vers]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.vers).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})));
ecran.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&phase==='joue')remue()});ecran.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&phase==='joue')remue(3000)});

/* ---------- une image ---------- */
// les plans gardent toujours leur cadre : 16/9 ou 9/16, entiers et centrés ; le dessin, lui, remplit toute la fenêtre à la même échelle
function taille(){W=ecran.clientWidth;H=ecran.clientHeight;P=H>W*1.05;const f=P?9/16:16/9,e=W/H/f,plein=Math.abs(e-1)<(P?.035:.06);let bw,bh;if((e>1)===plein){bw=W;bh=W/f}else{bh=H;bw=H*f}u=(P?bw:bh)/900;
  Object.assign(scene.style,{width:bw+'px',height:bh+'px',left:(W-bw)/2+'px',top:(H-bh)/2+'px'});
  const p=POSE[P?'p':'l'];Object.assign(carte.style,{left:p[0]*100+'%',top:p[1]*100+'%',width:(p[2]-p[0])*100+'%',height:(p[3]-p[1])*100+'%'});
  const r=Math.min(devicePixelRatio||1,Math.sqrt((mobile?1.5e6:2.6e6)/(W*H)));cf.width=Math.round(W*r);cf.height=Math.round(H*r);
  const q=placeTouche(W/u,H/u),x=q.k*u;Object.assign(bt.style,{left:W/2-75*x+'px',top:H/2+q.y*u-82*x+'px',width:150*x+'px',height:164*x+'px'});choisit();classe()}
addEventListener('resize',taille);
const vv=window.visualViewport;vv?.addEventListener('resize',()=>{const c=phase==='pause1'&&vv.height<H*.8;ecran.style.transform=c?`translateY(${-Math.max(0,H*.60-vv.height*.94)}px)`:''});
function avance(){const n=maintenant();
  if(phase==='attente'){h=n;t=0}
  else if(phase==='joue'){t=Math.max(base,base+n-dep);h=t;
    if(seg===0&&t>=PAUSE1){t=PAUSE1;phase='pause1';pause0=n;dernier=Math.floor(PAUSE1-DEC);tapes=null;texte='';dit.value='';dit.disabled=false;if(!mobile)dit.focus({preventScroll:true});classe()}
    else if(seg===1&&t>=PAUSE2){t=PAUSE2;phase='pause2';pause0=n;dernier=Math.floor(PAUSE2-D2);classe()}
    else if(seg===2&&t>=FIN)finir();
    if(phase==='joue')for(const k in V)suit(V[k])}
  else{h=(phase==='pause1'?PAUSE1:phase==='pause2'?PAUSE2:FIN)+n-pause0;const e=Math.floor(h-(phase==='pause1'?DEC:D2));if(e>dernier&&phase!=='fin'){dernier=e;joue('tic')}}
  const c=t>LECON-.12&&t<ENTREE1+.12;if(c!==clair){clair=c;classe()}}
function image(){requestAnimationFrame(image);if(!visible||document.hidden)return;avance();dessine()}
const plein={debut:()=>Math.max(S(t,17.7,17.98)*(1-S(t,18.05,18.3)),S(t,LECON-.36,LECON-.04)),bureau:()=>Math.max(1-S(t,BUREAU+.05,BUREAU+.45),S(t,BUREAUFIN-.45,BUREAUFIN-.1)),sortie:()=>t<MUR?1-S(t,PHOTOS+.02,PHOTOS+.36):Math.min(S(t,MUR+.12,MUR+.5),1-S(t,RECULE+.5,RECULE+1.9))};
function dessine(){const k=t<LECON?'debut':t>=BUREAU&&t<BUREAUFIN?'bureau':t>=PHOTOS?'sortie':null,e=k&&V[k].el,ok=k&&(k==='debut'||(e.readyState>=2&&(e.currentTime>.01||phase==='fin')));
  cf.style.visibility=ok?'hidden':'visible';for(const n of['debut','bureau','sortie'])V[n].el.style.visibility=ok&&n===k?'visible':'hidden';
  if(ok){const f=plein[k]();if(e.readyState>=2)hx.drawImage(e,0,0,halo.width,halo.height);else if(phase==='attente'){hx.fillStyle='#0b0d12';hx.fillRect(0,0,99,99)}if(f<1){hx.fillStyle=`rgba(7,10,18,${.62*(1-f)})`;hx.fillRect(0,0,99,99)}return}
  const p1=phase==='pause1';film(ctx,cf.width,cf.height,t,{h,u:u*cf.width/W,P,direct:true,leger:mobile,consigne:texte||undefined,tapes:p1&&tapes?tapes:undefined,rue:()=>soir.complete&&soir.naturalWidth?soir:null,pose:()=>POSE[P?'p':'l']})}
(async()=>{taille();try{await Promise.race([Promise.all(['FrauncesN','FrauncesI','InstrumentS','InstrumentB'].map(f=>document.fonts.load('40px '+f,'Aé1'))),attends(4000)])}catch{}oublie();
  taille();ouvert=true;classe();image();window.__f={etat:()=>({phase,t:+t.toFixed(3),h,seg,texte,v:Object.fromEntries(Object.entries(V).map(([k,v])=>[k,[+v.el.currentTime.toFixed(2),v.el.readyState,v.el.paused]])),ac:ac?.state,son:Object.keys(buf).length}),va:(x,s=2)=>{coupe();seg=s;base=x;dep=maintenant();phase='joue';classe()},entree,passer}})();
