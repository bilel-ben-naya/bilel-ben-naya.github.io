/* ------------------------------------------------------------------
   « Appuyez sur Entrée »
   Tout le film est une fonction du temps : film(ctx, largeur, hauteur, t).
   Un seul personnage : le curseur. Il ne quitte jamais l'écran.
   Unité de dessin : le petit côté de l'écran vaut 900, l'origine est au centre.
   ------------------------------------------------------------------ */
export const BLEU='#2349FF',CREME='#FAF6EA',ENCRE='#0B0D12',BLEU2='#4A66FF';
export const env={toile:(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})};
// l'ouverture se joue dans l'abribus : le problème, puis un dialogue avec l'affiche ; ensuite quelqu'un vient s'asseoir
export const POP=6,CLAC=6.5,VERS=7.7,DIT=[8.4,10,11.5,13,14.5],SORT=17.3,ECOUTE=18,FORME=24,LECON=27,ENTREE1=35.5,PAUSE1=35.1,DEC=ENTREE1-33;
const iENTREE1=33,iENTREE2=41,iRECULE=59.2;
// les scènes d'origine comptent leur propre temps : DB, D2 et D3 disent de combien elles sont décalées
export const BUREAU=ENTREE1+.4,BUREAUFIN=BUREAU+7.1,DB=BUREAU-18.9,D2=BUREAUFIN-38.5;
export const PAUSE2=40.6+D2,ENTREE2=iENTREE2+D2,RESTE=55+D2,REP=RESTE+1.8,PHOTOS=RESTE+3.5,MOIS=[PHOTOS,PHOTOS+2,PHOTOS+4],MUR=PHOTOS+6,D3=D2+15.5,LOGO=55+D3,RECULE=iRECULE+D3,BLAGUE=RECULE+3,CENTRE=RECULE+5.1,FIN=RECULE+7.8,DUREE=RECULE+8.3;
export const CONSIGNE='Prépare les relances. Je valide.';

let U=1,OX=0,OY=0,g,A,B,P,o,h_;                                       // contexte, demi-largeur, demi-hauteur, portrait ?, options, horloge
const PI=Math.PI,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,S=(t,a,b)=>cl((t-a)/(b-a)),M=(a,b,k)=>a+(b-a)*k;
const io=k=>k<.5?4*k*k*k:1-(-2*k+2)**3/2,in2=k=>k*k,in3=k=>k*k*k,out=k=>1-(1-k)**3,exo=k=>k>=1?1:k<=0?0:1-2**(-10*k);
const back=(k,c=1.9)=>k<=0?0:k>=1?1:1+(c+1)*(k-1)**3+c*(k-1)**2;
const H=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const frac=x=>x-Math.floor(x),blink=t=>frac(t)<.55;

/* ---------- lettres ---------- */
const FN={n:'FrauncesN',i:'FrauncesI',s:'InstrumentS',b:'InstrumentB',l:'FrauncesN'},LS={n:-.032,i:-.02,s:0,b:0,l:-.055};
const natif=typeof CanvasRenderingContext2D==='undefined'||'letterSpacing'in CanvasRenderingContext2D.prototype;
const mem=new Map();
function mes(f,s){const k=f+s;let r=mem.get(k);if(r)return r;g.save();g.font=`100px ${FN[f]}`;g.letterSpacing=LS[f]*100+'px';r=[0];for(let i=1;i<=s.length;i++)r.push(g.measureText(s.slice(0,i)).width/100+(natif?0:i*LS[f]));g.restore();if(mem.size>600)mem.clear();mem.set(k,r);return r}
const larg=(f,s)=>{const r=mes(f,s);return r[r.length-1]};
export const oublie=()=>{mem.clear();dispo.clear();coupes.clear()};
function police(f,c){g.font=`200px ${FN[f]}`;g.letterSpacing=LS[f]*200+'px';g.fillStyle=c;g.textBaseline='alphabetic';g.textAlign='left'}
function ecris(s,x,y,sz,f='n',c=ENCRE,al=0){g.save();g.translate(x-larg(f,s)*sz*al,y);g.scale(sz/200,sz/200);police(f,c);if(natif||!LS[f])g.fillText(s,0,0);else{const xs=mes(f,s);for(let i=0;i<s.length;i++)g.fillText(s[i],xs[i]*200,0)}g.restore()}
// une lettre à la fois : fn(i) renvoie {x,y,r,s,a} à ajouter, ou null pour la cacher
function lettres(s,x,y,sz,f,c,al,fn){const xs=mes(f,s),x0=x-xs[s.length]*sz*al;for(let i=0;i<s.length;i++){if(s[i]===' '||s[i]===' ')continue;const q=fn(i,s.length);if(!q)continue;const l=(xs[i+1]-xs[i])*sz,k=(q.s??1)*sz/200;g.save();g.globalAlpha*=q.a??1;g.translate(x0+xs[i]*sz+l/2+(q.x||0),y-.33*sz+(q.y||0));if(q.r)g.rotate(q.r);g.scale(k,k);police(f,c);g.fillText(s[i],-l/2/sz*200,.33*200);g.restore()}}
const coupes=new Map();
function couper(s,f,maxW,maxS,maxL){const cle=[s,f,maxW|0,maxS|0,maxL].join('|');let b=coupes.get(cle);if(b)return b;const mots=s.split(' ');
  for(let n=1;n<=Math.min(maxL,mots.length);n++){let lo=0,hi=larg(f,s)+.01,li=[s];for(let q=0;q<18;q++){const mi=(lo+hi)/2,r=[];let a='';for(const m of mots){const e=a?a+' '+m:m;if(a&&larg(f,e)>mi){r.push(a);a=m}else a=e}r.push(a);if(r.length<=n&&Math.max(...r.map(l=>larg(f,l)))<=mi){hi=mi;li=r}else lo=mi}
    const sz=Math.min(maxS,maxW/Math.max(...li.map(l=>larg(f,l))));if(!b||sz>b.sz*1.1)b={li,sz}}
  if(coupes.size>300)coupes.clear();coupes.set(cle,b);return b}

/* ---------- formes ---------- */
const fond=c=>{g.fillStyle=c;g.fillRect(-A-9,-B-9,2*A+18,2*B+18)};
const RC=.089;                                          // largeur du curseur, rapportée à sa hauteur
function barre(x,y,w,h,c,r=0){g.save();g.translate(x,y);if(r)g.rotate(r);g.fillStyle=c;g.fillRect(-w/2,-h/2,w,h);g.restore()}
const trait=(x,y,l,e,deg,c)=>barre(x,y,l,e,c,deg*PI/180);
function rond(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,Math.max(0,r),0,2*PI);g.fill()}
function boite(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,r);g.fill()}
const dans=(chemin,f)=>{g.save();g.beginPath();chemin();g.clip();f();g.restore()};

/* ---------- le curseur écrit, sélectionne, efface ---------- */
function tape(xs,n,t,t0,dt){let w=0;for(let i=0;i<n;i++){const k=S(t,t0+i*dt,t0+i*dt+.17);if(k<=0)break;w+=(xs[i+1]-xs[i])*exo(k)}return w}
function ligne(s,t,t0,dt,sz,c=ENCRE,cb=BLEU,y=0){const xs=mes('n',s),w=tape(xs,s.length,t,t0,dt)*sz,hb=.92*sz,wb=hb*RC,gap=w>0?.055*sz*Math.min(1,w/sz*2):0,x0=-(w+gap+wb)/2,xb=x0+w+gap+wb/2;
  if(w>0)dans(()=>g.rect(x0-sz,y-2*sz,w+sz+gap*.6,4*sz),()=>ecris(s,x0,y+.32*sz,sz,'n',c));
  if(t<t0+s.length*dt+.18||blink(h_))barre(xb,y,wb,hb,cb);return{x0,xb,hb,wb,w}}
function gomme(s,t,t0,sz,c=ENCRE,cb=BLEU,ci=CREME){const w=larg('n',s)*sz,hb=.92*sz,wb=hb*RC,gap=.055*sz,x0=-(w+gap+wb)/2,xr=-x0,a=exo(S(t,t0,t0+.22)),b=io(S(t,t0+.24,t0+.46)),l=M(M(xr-wb,x0-.03*sz,a),-wb/2,b),r=M(xr,wb/2,b);
  if(!b)dans(()=>g.rect(x0-sz,-2*sz,l-x0+sz,4*sz),()=>ecris(s,x0,.32*sz,sz,'n',c));
  g.fillStyle=cb;g.fillRect(l,-hb/2,r-l,hb);dans(()=>g.rect(l,-hb/2,Math.max(0,r-l-wb*b),hb),()=>ecris(s,x0,.32*sz,sz,'n',ci))}

/* ---------- la touche Entrée d'un clavier français ---------- */
const chemT=(x)=>new x('M16 4H134a12 12 0 0 1 12 12V132a12 12 0 0 1-12 12H48a12 12 0 0 1-12-12V88a8 8 0 0 0-8-8H16A12 12 0 0 1 4 68V16A12 12 0 0 1 16 4z');
let forme=null;
export function placeTouche(W,Hh){const u=Math.min(W,Hh)/900,p=Hh>W*1.05,b=Hh/u/2,k=p?1.6:1.34;return{x:0,y:p?b-262:b-140,k,u}}
function touche(t,t0,tp,clair){const k=back(S(t,t0,t0+.42),1.3);if(k<=0||t>tp+.62)return;forme??=chemT(env.Path2D||Path2D);const q=placeTouche(2*A,2*B),y=q.y+(1-k)*420,at=t>t0+.5&&t<tp?Math.max(0,Math.sin(frac(h_-.72)*PI/.28))*(frac(h_-.72)<.28)*7:0,e=t<tp?at:13*(1-exo(S(t,tp+.12,tp+.4)))*exo(S(t,tp-.02,tp+.03)+.0);
  g.save();g.translate(q.x,y+520*in3(S(t,tp+.26,tp+.6)));g.scale(q.k,q.k);g.translate(-75,-82);const[f1,f2,f3]=clair?[CREME,'#c4b994',BLEU]:[BLEU,'#1531b8',CREME];
  g.fillStyle=f2;for(let i=15;i>=e;i-=3){g.save();g.translate(0,i);g.fill(forme);g.restore()}
  g.translate(0,e);g.fillStyle=f1;g.fill(forme);g.save();g.translate(20,42);g.scale(.118,.118);police('b',f3);g.fillText('Entrée',0,0);g.restore();
  g.strokeStyle=f3;g.lineWidth=7;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(116,72);g.lineTo(116,100);g.lineTo(74,100);g.moveTo(87,87);g.lineTo(74,100);g.lineTo(87,113);g.stroke();g.restore()}

/* ---------- « Pendant ce temps, vous… » ---------- */
const VERBES=[['relancez.',11,15],['recopiez.',15,19],['chiffrez.',19,23],['triez.',23,30]];
const cadreT=()=>P?{x:-A+58,yh:-B+178,yv:-B+352,sh:58,sv:Math.min(196,(2*A-110)/larg('n','recopiez.'))}:{x:-A+96,yh:-B+122,yv:-B+306,sh:60,sv:206};
const heure=m=>`${Math.floor(m/60)%24} h ${String(Math.floor(m%60)).padStart(2,'0')}`;
function chiffresFixes(s,x,y,sz,c){let a=x;for(const q of s){const n=/\d/.test(q),l=(n?.62:larg('n',q))*sz;ecris(q,n?a+(l-larg('n',q)*sz)/2:a,y,sz,'n',c);a+=l}return a-x}
function titre(t,c,sous){if(o.bulle)return;const q=cadreT(),s='Pendant ce temps, vous';
  if(t>10.68)dans(()=>g.rect(q.x-20,q.yh-q.sh,2*A,q.sh*1.36),()=>lettres(s,q.x,q.yh,q.sh,'i',c,0,i=>({y:(1-exo(S(t,10.7+i*.011,11.1+i*.011)))*q.sh*1.3})));
  dans(()=>g.rect(q.x-20,q.yv-q.sv*.86,2*A,q.sv*1.13),()=>{
    if(t>8.5&&t<11.1){const k=exo(S(t,8.55,8.9))-in2(S(t,10.93,11.07));const m=t>10.44?1367.5:480+angle(t)/6;chiffresFixes(heure(m),q.x,q.yv+(1-exo(S(t,8.55,8.9)))*q.sv*1.15-in2(S(t,10.93,11.07))*q.sv*1.15,q.sv,c)}
    for(const[v,a,b]of VERBES){if(t<a-.08||t>b+.1)continue;const e=in2(S(t,b-.07,b+.07));lettres(v,q.x,q.yv,q.sv,'n',c,0,i=>({y:(1-back(S(t,a-.05+i*.016,a+.3+i*.016),1.4))*q.sv*1.15-e*q.sv*1.15}))}});
  if(sous)ecris(sous,q.x+4,q.yv+(P?74:70),P?40:38,'b',c)}

/* ---------- la marque et ses quatre temps, en haut de l'écran ---------- */
const TEMPS4=['On écoute','On forme','On configure','On reste'];
function etapes(T,n,t0,mode,seul){if(o.bulle)return;const nuit=mode==='nuit',c=mode==='jour'?ENCRE:CREME,cb=mode==='bleu'?CREME:BLEU,ct=mode==='bleu'?BLEU:CREME;
  const sl=P?46:54,q=P?30:35,ge=P?20:42,gl=P?26:62,ls=TEMPS4.map(l=>larg('b',l)*q),tot=largLogo(sl)+gl+ls.reduce((a,b)=>a+b,0)+3*ge,y=-B+(P?124:78)-(seul?(1-exo(S(T,t0-.05,t0+.4)))*150:0);let x=-tot/2;
  if(nuit){const hh=P?330:230,d=g.createLinearGradient(0,-B-9,0,-B+hh);d.addColorStop(0,'rgba(5,9,20,.80)');d.addColorStop(.45,'rgba(5,9,20,.46)');d.addColorStop(1,'rgba(5,9,20,0)');g.fillStyle=d;g.fillRect(-A-9,-B-9,2*A+18,hh+9)}
  petitLogo(x,y,sl,mode==='jour'?BLEU:CREME);x+=largLogo(sl)+gl;const xs=[];ls.forEach(l=>{xs.push(x);x+=l+ge});const k=seul?1:io(S(T,t0,t0+.36)),a=Math.max(0,n-1),pd=P?11:14,X0=M(xs[a],xs[n],k)-pd,X1=M(xs[a]+ls[a],xs[n]+ls[n],k)+pd,hb=q*1.62,yb=y-.33*q;
  g.save();g.globalAlpha=nuit?.86:.62;TEMPS4.forEach((l,i)=>ecris(l,xs[i],y,q,'b',c));g.restore();
  g.fillStyle=cb;g.beginPath();g.roundRect(X0,yb-hb/2,X1-X0,hb,7);g.fill();dans(()=>g.roundRect(X0,yb-hb/2,X1-X0,hb,7),()=>TEMPS4.forEach((l,i)=>ecris(l,xs[i],y,q,'b',ct)))}
// sur une photo claire, un voile crème en haut pour que la barre se lise
function voileJour(){const hh=P?300:190,d=g.createLinearGradient(0,-B-9,0,-B+hh);d.addColorStop(0,'rgba(250,246,234,.90)');d.addColorStop(P?.56:.5,'rgba(250,246,234,.62)');d.addColorStop(1,'rgba(250,246,234,0)');g.fillStyle=d;g.fillRect(-A-9,-B-9,2*A+18,hh+9)}
// un titre de chapitre : le curseur passe, les mots restent sélectionnés. En large, un seul bandeau ; en haut, deux étages
function chapitre(T,t0,t1,s,sous,sz=P?128:104,yp=0){const L=sous?(Array.isArray(sous)?sous:[sous]):[],e=in2(S(T,t1-.26,t1));if(T<t0||e>=1)return;const k=exo(S(T,t0,t0+.42)),k2=exo(S(T,t0+.26,t0+.68)),h=sz*1.15;
  if(P){const yc=yp||-B+300,w=larg('n',s)*sz+sz*.36,x0=-w/2,xa=x0+w*e,xb=x0+w*k;dans(()=>g.rect(xa,yc-h/2,Math.max(0,xb-xa),h),()=>{g.fillStyle=BLEU;g.fillRect(x0,yc-h/2,w,h);ecris(s,0,yc+.325*sz,sz,'n',CREME,.5)});if(k<1||T<t0+.5||blink(T))barre(xb+h*RC*.4-1,yc,h*RC*.8,h,CREME);
    const s2=46;L.forEach((l,i)=>{const w2=larg('b',l)*s2+48,h2=s2*1.58,q=exo(S(T,t0+.26+i*.12,t0+.66+i*.12)),y2=yc+h/2+12+h2/2+i*(h2+6);dans(()=>g.rect(-w2/2+w2*e,y2-h2/2,Math.max(0,w2*(q-e)),h2),()=>{g.fillStyle=CREME;g.fillRect(-w2/2,y2-h2/2,w2,h2);ecris(l,0,y2+.345*s2,s2,'b',ENCRE,.5)})});return}
  const yc=B-112,s2=L.length>1?37:42,w1=larg('n',s)*sz+58,w2=L.length?Math.max(...L.map(l=>larg('b',l)))*s2+66:0,tot=w1+w2,x0=-tot/2,xm=x0+w1,xa=x0+tot*e,x1=x0+w1*k,x2=xm+w2*k2,xf=k2>0&&w2?x2:x1;
  g.save();g.shadowColor='rgba(4,8,18,.35)';g.shadowBlur=26*U;g.shadowOffsetY=8*U;g.fillStyle=BLEU;if(xf>xa)g.fillRect(xa,yc-h/2,xf-xa,h);g.restore();
  dans(()=>g.rect(xa,yc-h/2,Math.max(0,Math.min(x1,xf)-xa),h),()=>{g.fillStyle=BLEU;g.fillRect(x0,yc-h/2,w1+1,h);ecris(s,x0+29,yc+.325*sz,sz,'n',CREME)});
  if(w2&&k2>0)dans(()=>g.rect(Math.max(xa,xm),yc-h/2,Math.max(0,x2-Math.max(xa,xm)),h),()=>{g.fillStyle=CREME;g.fillRect(xm,yc-h/2,w2,h);L.forEach((l,i)=>ecris(l,xm+33,yc+.345*s2+(i-(L.length-1)/2)*s2*1.2,s2,'b',ENCRE))});
  if(e<=0&&(k2<1||blink(T)))barre(xf+5,yc,10,h,BLEU)}
// une bulle qu'on dit à voix haute : une pointe vers la bouche, et non les ronds d'une pensée
function pointe(x,y,w,h,s,k,tete,c){let dx=tete[0]-x,dy=tete[1]-y;const n=Math.hypot(dx,dy)||1;dx/=n;dy/=n;const q=Math.min(Math.abs(dx)>.01?w*s/2/Math.abs(dx):1e9,Math.abs(dy)>.01?h*s/2/Math.abs(dy):1e9)*.84,bx=x+dx*q*k,by=y+dy*q*k,lo=Math.min(56*s,Math.max(18*s,n-q-14))*k,b=21*s*k;g.fillStyle=c;g.beginPath();g.moveTo(bx-dy*b,by+dx*b);g.lineTo(bx+dx*lo,by+dy*lo);g.lineTo(bx+dy*b,by-dx*b);g.closePath();g.fill()}
function dite(x,y,s,texte,k,rot,tete){if(k<=0)return;const bl=texte.endsWith('*');bulle(x,y,s,texte,k,rot,null);if(tete)pointe(x,y,larg('b',bl?texte.slice(0,-1):texte)*42+68,88,s,Math.min(1.05,k),tete,bl?BLEU:CREME)}
// un visage rond, comme dans une messagerie
function visage(x,y,r,nom,k,anneau=BLEU){const im=o.visages?.[nom]||env.visages?.[nom];if(k<=0)return;g.save();g.translate(x,y);g.scale(k,k);rond(3,10,r+7,'rgba(11,13,18,.16)');rond(0,0,r+7,anneau);if(im)dans(()=>g.arc(0,0,r,0,2*PI),()=>g.drawImage(im,-r,-r,2*r,2*r));else rond(0,0,r,CREME);g.restore()}

/* ---------- 0. l'abribus : un patron, ses pensées, et l'affiche qui s'allume ---------- */
const PROMESSE='Un abonnement coûte. Une équipe formée rapporte.',PROMESSE3=['Un abonnement coûte.','Une équipe formée','rapporte.'],METIER=['Formation à l’IA','et accompagnement dans la durée'],METIER3=['Formation à l’IA','et accompagnement','dans la durée'],METIER0=['Formation et','accompagnement à l’IA','pour les entreprises'];
// ce que dit l'affiche, et quand ; entre deux, c'est lui qui parle
export const PAROLES=[[DIT[0],['Et si','l’IA s’en','occupait ?'],.038],[DIT[2]+.05,['Vous','permet-il','d’optimiser ?'],.026,[230,205,190]],[DIT[4]+.05,['Nous vous','proposons','un réel','accompagnement.'],.034,[158,158,158,200],1]],REPONSES=[[DIT[1]+.18,DIT[2],'J’ai déjà un abonnement.'],[DIT[3]+.18,DIT[4],'Euh… non.']];
const largLogo=sz=>(larg('l','axem')+.055+.4*1.07)*sz;
export function petitLogo(x,y,sz,c,al=0){x-=largLogo(sz)*al;ecris('axem',x,y,sz,'l',c);const si=.4*sz,xi=x+larg('l','axem')*sz+.055*sz+.08*si;g.fillStyle=c;g.fillRect(xi+.05*si,y-1.05*si-.72*si,.154*si,.72*si);ecris('A',xi+.254*si,y-1.05*si,si,'b',c)}
const lampe=T=>{let v=0;for(const[a,b]of[[0,1],[.066,0],[.133,1],[.2,0],[.3,1]])if(T>=CLAC+a)v=b;return v};
const entierDans=(p,d,haut=0)=>{const c=(p[0]+p[2])/2,w=(p[2]-p[0])*d;return Math.min(S(1-c-w,-.005,.03),S(c-w,-.005,.03),haut?S(p[1]+haut*(p[3]-p[1]),0,.02):1)};
function afficheDebut(T,q,p){const entier=entierDans(p,lampe(T)?.42:.24,.085);
  if(!lampe(T)){if(entier<=0)return;g.save();g.globalAlpha=.8*entier;petitLogo(0,-640*q,190*q,'#5b6c88',.5);g.restore();return}
  let d=PAROLES[0];for(const e of PAROLES)if(T>=e[0]-.3)d=e;const L=d[1],sz=Math.min(L.length<3?330:250,(d===PAROLES[2]?985:900)/Math.max(...L.map(l=>larg('n',l))))*q,il=sz*.99,y0=-il*(L.length-1)/2+.08*sz+(L.length<3?.22*sz:0),hb=.92*sz,wb=hb*RC;fond(CREME);
  if((T>=DIT[1]&&T<DIT[2])||(T>=DIT[3]&&T<DIT[4]))return;                // pendant qu'il répond, l'affiche n'est qu'une lumière
  g.save();g.globalAlpha=T<9?entier:1;petitLogo(0,-640*q,190*q,BLEU,.5);METIER0.forEach((l,i)=>ecris(l,0,(596+i*92)*q,82*q,'b',ENCRE,.5));g.restore();
  const Z=L.map((l,k)=>Math.min(d[3]?d[3][k]:1e9,(d[4]&&k===L.length-1?925:930)/larg('n',l))*q),bloc=!!d[3];let ym=0;const M_=bloc?Z.map((z,k)=>{ym+=k?(Z[k-1]+z)*(d[4]?.56:.53):0;return ym}):0;
  let n=0,xc=0,yc=0;const N=L.join(' ').length,avant=T<d[0],zz=k=>bloc?Z[k]:sz,mi=k=>bloc?M_[k]-ym/2+.02*sz:y0+k*il-.32*sz;let hc=hb;if(!avant)xc=-larg('n',L[0])*zz(0)/2-wb;yc=avant?0:mi(0);
  const te=d[0]+N*d[2],sel=d[4]?exo(S(T,te+.10,te+.52)):0;
  if(!avant)L.forEach((l,k)=>{const s_=zz(k),xs=mes('n',l),x0=-xs[l.length]*s_/2,m=mi(k),y=m+.32*s_;let w=0,vu=false;for(let j=0;j<l.length;j++){const u=S(T,d[0]+(n+j)*d[2],d[0]+.16+(n+j)*d[2]);if(u<=0)break;vu=true;w+=(xs[j+1]-xs[j])*exo(u)}n+=l.length+1;if(!vu)return;hc=.92*s_;xc=x0+w*s_+.05*s_+hc*RC/2;yc=m;dans(()=>g.rect(x0-s_,m-s_,w*s_+s_+.04*s_,2*s_),()=>ecris(l,x0,y,s_,'n',ENCRE));
    if(sel>0&&k===L.length-1){const pd=.15*s_,wt=xs[l.length]*s_+2*pd,h=1.22*s_,X=x0-pd;dans(()=>g.rect(X,m-h/2+.03*s_,wt*sel,h),()=>{g.fillStyle=BLEU;g.fillRect(X,m-h/2+.03*s_,wt,h);ecris(l,x0,y,s_,'n',CREME)});xc=X+wt*Math.max(sel,(w*s_+pd)/wt)+.06*s_+hc*RC/2}});
  const frappe=!avant&&T<te+.2;place={x:xc,y:yc,h:hc};if(T<SORT&&(frappe||(sel>0&&sel<1)||T<CLAC+.6||blink(h_)))barre(xc,yc,hc*RC,hc,BLEU)}
let place={x:0,y:0,h:200};                                   // où se trouve le curseur sur l'affiche
// l'affiche dans l'image : p = son rectangle à l'écran, de 0 à 1
const surAffiche=(p,f)=>{const x0=(p[0]*2-1)*A,y0=(p[1]*2-1)*B,x1=(p[2]*2-1)*A,y1=(p[3]*2-1)*B,k=(x1-x0)/1080;g.save();g.translate((x0+x1)/2,(y0+y1)/2);g.scale(k,(y1-y0)/1800);g.beginPath();g.roundRect(-540,-900,1080,1800,62);g.clip();const sv=[A,B,P];A=540;B=900;f(k);[A,B,P]=sv;g.restore()};
function averse(T,f=1){const n=P?170:260;g.save();g.lineCap='round';g.strokeStyle='#cfe0ff';for(let c=0;c<3;c++){g.globalAlpha=[.10,.15,.20][c]*f;g.lineWidth=[1.3,1.9,3][c];g.beginPath();for(let i=c;i<n;i+=3){const v=[1500,2100,3000][c]*(1+.3*H(i)),l=v*.026,x=(H(i*1.7+c)*2.2-1.1)*A,y=frac(H(i*3.3)+h_*v/(2*B+200))*(2*B+200)-B-100;g.moveTo(x,y);g.lineTo(x-l*.045,y+l)}g.stroke()}g.restore()}
// ses pensées : l'heure à laquelle chacune arrive, puis le texte ; * = bleu ; # = une petite scène animée
const IDEES=[[.4,'Relancer Martin. Encore.'],[1.0,'Le devis pour demain'],[1.7,'La TVA avant le 24*'],[2.25,'#Relancer',3],[2.7,'Recopier les factures'],[3.05,'L’Urssaf*'],[3.35,'#Recopier',4],[3.65,'Rappeler la banque'],[3.85,'Les notes de frais'],[4.0,'#Chiffrer',5],[4.15,'Et la paie ?*'],[4.28,'Le planning de lundi'],[4.40,'Les impayés'],[4.52,'Où est ce fichier ?'],[4.62,'La mutuelle*'],[4.72,'Relance n° 14'],[4.81,'Le compte rendu'],[4.9,'L’assurance'],[4.98,'Signer le bail'],[5.06,'J’ai oublié quoi ?*']];
// où elles se posent, pour chaque plan, autour de sa tête ; ensuite on les écarte jusqu'à ce que tout tienne dans le cadre
const PLANS=[0,1.6,3.6,POP];
const POSE_L=[[[-130,-205],[-360,-60]],
 [[-460,-250],[-500,-95],[430,-250],[520,60],[-470,335],[430,335],[-520,120]],
 [[-470,-300],[-590,-190],[330,-330],[430,20],[-500,-80],[300,-215],[-470,110],[560,-215],[-250,-400],[490,290],[-250,-190],[330,-430],[-610,-400],[640,-90],[-600,290],[190,-120],[-330,360],[230,330],[-300,230],[60,400]]];
const POSE_P=[[[-10,-250],[-90,-400]],
 [[-110,-590],[90,-478],[-120,-366],[-190,350],[-60,640],[-235,-245],[195,330]],
 [[-150,-290],[130,-390],[-150,-490],[-190,-110],[190,-500],[250,-290],[200,110],[-130,-600],[150,-620],[-190,300],[260,-150],[-110,-710],[210,-730],[160,430],[-240,60],[200,560],[-170,600],[150,680],[-200,720],[60,-820]]];
const dispo=new Map();
const gabarit=(d,s)=>d[1][0]==='#'?[400*s,310*s]:[(larg('b',d[1].replace('*',''))*42+68)*s,88*s];
function dispose(plan,tx,ty){const cle=plan+'|'+P;let v=dispo.get(cle);if(v)return v;const tab=(P?POSE_P:POSE_L)[plan],ec=(P?[.98,1.04,.92]:[1.05,1.16,1.0])[plan],bord=P?26:34;
  v=IDEES.slice(0,tab.length).map((d,i)=>{const sc=ec*(d[1][0]==='#'?[1,P?.80:.98,.86][plan]:1),[w,h]=gabarit(d,sc);return{x:tx+tab[i][0],y:ty+tab[i][1],w,h,s:sc,p:1/(1+i*.35)}});
  const tete={x:tx,y:ty+(plan?18:6),w:[120,300,190][plan],h:[120,330,200][plan]},ec2=[0,1,.86][plan],ic=lieuMail(plan,tx,ty);
  const borne=b=>{b.x=cl(b.x,-A+b.w/2+bord,A-b.w/2-bord);b.y=cl(b.y,-B+b.h/2+bord,B-b.h/2-bord)};v.forEach(borne);
  for(let q=0;q<400;q++){for(let i=0;i<v.length;i++){const a=v[i];for(let j=0;j<i;j++){const b=v[j],dx=a.x-b.x,dy=a.y-b.y,ox=(a.w+b.w)/2+16-Math.abs(dx),oy=(a.h+b.h)/2+14-Math.abs(dy);if(ox<=0||oy<=0)continue;const pa=b.p/(a.p+b.p),f=.5;if(ox<oy*1.6){const k=ox*f*(dx<0?-1:1);a.x+=k*pa;b.x-=k*(1-pa)}else{const k=oy*f*(dy<0?-1:1);a.y+=k*pa;b.y-=k*(1-pa)}}
      {const dx=a.x-tete.x,dy=a.y-tete.y,ox=(a.w+tete.w)/2-Math.abs(dx),oy=(a.h+tete.h)/2-Math.abs(dy);if(ox>0&&oy>0){if(ox<oy)a.x+=ox*.5*(dx<0?-1:1);else a.y+=oy*.5*(dy<0?-1:1)}}if(ec2){const dx=a.x-ic[0],dy=a.y-ic[1],c=262*ec2,ox=(a.w+c)/2+10-Math.abs(dx),oy=(a.h+c)/2+10-Math.abs(dy);if(ox>0&&oy>0){if(ox<oy*1.4)a.x+=ox*.6*(dx<0?-1:1);else a.y+=oy*.6*(dy<0?-1:1)}}borne(a)}}
  dispo.set(cle,v);return v}
function lieuMail(plan,tx,ty){const e=[.62,1,.86][plan],i=125*e,b=P?[[60,-150],[215,-262],[140,-250]][plan]:[[120,-150],[70,-300],[40,-250]][plan];return[cl(tx+b[0]*(plan?1:.8),-A+i+40,A-i-60),Math.max(-B+i+(P?90:58),ty+b[1])]}
function vignette(n,t,w,h){const c=env.toile(Math.round(w),Math.round(h)),sv=[g,o,h_,A,B,P,U,OX,OY],[z,cx,cy]={3:[.78,0,430],4:[.92,0,0],5:[.95,0,250]}[n];g=c.getContext('2d');o={bulle:1};h_=t;A=450;B=800;P=true;const u=w/900*z;g.setTransform(u,0,0,u,w/2-cx*u,h/2-cy*u);({3:s3,4:s4,5:s5})[n](t);[g,o,h_,A,B,P,U,OX,OY]=sv;return c}
const TV0={3:[2.25,11.4,.62],4:[3.35,15.6,.8],5:[4.0,20.2,.7]};
function bulle(x,y,s,texte,k,rot=0,tete=null){const bl=texte.endsWith('*'),tx=bl?texte.slice(0,-1):texte,sz=42,w=larg('b',tx)*sz+68,h=88,c=bl?BLEU:CREME;
  if(tete){for(const[q,r]of[[.30,15],[.55,10],[.78,6.5]]){const ex=x+M(0,tete[0]-x,.25),ey=y+h*s*.42;rond(M(ex,tete[0],q),M(ey,tete[1],q),r*s*Math.min(1,k),c)}}
  g.save();g.translate(x,y);g.scale(s*k,s*k);g.rotate(rot);boite(3,12,w,h,h/2,'rgba(4,8,18,.38)');boite(0,0,w,h,h/2,c);ecris(tx,0,.345*sz,sz,'b',bl?CREME:ENCRE,.5);g.restore()}
function bulleScene(x,y,s,nom,n,t,k,rot){const w=372,h=236,m=14,bas=60;g.save();g.translate(x,y);g.scale(s*k,s*k);g.rotate(rot);boite(4,14,w+2*m,h+m+bas,44,'rgba(4,8,18,.38)');boite(0,0,w+2*m,h+m+bas,44,CREME);const im=vignette(n,t,w*1.6,h*1.6),y0=-(h+m+bas)/2+m;dans(()=>g.roundRect(-w/2,y0,w,h,32),()=>g.drawImage(im,-w/2,y0,w,h));ecris(nom,0,y0+h+44,38,'b',ENCRE,.5);g.restore()}
const NBM0=[1,2,3,7,12,29,48,96];
function pensees(T,p){const plan=T<PLANS[1]?0:T<PLANS[2]?1:2,tx=(p[4]*2-1)*A,ty=(p[5]*2-1)*B,tab=dispose(plan,tx,ty),t6=T+21;
  // le ballon des mails non lus
  const gf=S(t6,25.2,26.5),nb=nonLus(t6),nt=milliers(nb),Rm=Math.hypot(A,B)*1.3,ech=[.62,1,.86][plan],[cx,cy]=lieuMail(plan,tx,ty);
  let bosse=0;for(const a of ARR){const q=t6-a;if(q>=0&&q<.4)bosse=Math.max(bosse,Math.exp(-15*q))}
  const kc=io(S(t6,25.25,26.45)),r0=(nb<10?47:nb<100?56:nb<1000?70:84)*ech,r=gf>0?Math.exp(M(Math.log(70*ech),Math.log(Rm),gf**1.45)):r0*(1+.22*bosse),ta=250*ech,bx=M(cx+ta*.46,0,kc),by=M(cy-ta*.46,0,kc),ta0=back(S(t6,23,23.3),2.2);
  const dansV=[];IDEES.forEach((d,i)=>{const po=tab[i];if(T<d[0]||!po)return;const k=back(S(T,d[0],d[0]+.26),2.3),tr=1+2.2*S(T,4.2,5.9);let x=po.x+3.5*Math.sin(T*1.7+i)*tr,y=po.y+3.5*Math.cos(T*1.3+i*2)*tr;if(gf>0){const dx=x-bx,dy=y-by,di=Math.hypot(dx,dy)||1,mi=r+150;if(di<mi){const f=(mi-di)*S(r,110,330),x2=x+dx/di*f,y2=y+dy/di*f,li=S(r,300,470),bo=P?20:28;x=M(cl(x2,-A+po.w/2+bo,A-po.w/2-bo),x2,li);y=M(cl(y2,-B+po.h/2+bo,B-po.h/2-bo),y2,li)}}const rot=(H(i*4.7)-.5)*.07+Math.sin(T*9+i)*.012*tr;dansV.push([d,x,y,po.s,k,rot,i])});
  for(const[d,x,y,s,k,rot,i]of dansV){const f=1;if(d[1][0]==='#'){const q=TV0[d[2]];bulleScene(x,y,s*f,d[1].slice(1),d[2],q[1]+(T-q[0])*(q[2]+.35),k,rot)}else bulle(x,y,s*f,d[1],k,rot,i<2&&plan<2?[tx,ty-(plan?84:44)]:null)}
  ARR.forEach((a,i)=>{const d=i<8?.46:.4,u=S(t6,a-d,a);if(u<=0||u>=1)return;const an=H(i*5.3)*2*PI,R=Math.max(A,B)*1.15,k=in2(u);enveloppe(M(Math.cos(an)*R,cx,k),M(Math.sin(an)*R,cy,k),M(128,60,u)*ech,(H(i*2.2)-.5)*5*(1-u),CREME,BLEU)});
  const sec=12*S(t6,25.3,27)**2,sx=(H(Math.floor(t6*30)*1.3)-.5)*2*sec,sy=(H(Math.floor(t6*30)*2.7+5)-.5)*2*sec;
  if(ta0>0){g.save();g.translate(cx+sx,cy+sy);const s=ta0*(1+.1*bosse);g.scale(s,s);g.rotate(bosse*.05*(Math.floor(t6*8)%2?1:-1));boite(4,14,ta,ta,60*ech,'rgba(4,8,18,.38)');boite(0,0,ta,ta,60*ech,BLEU);enveloppe(0,6*ech,ta*.62,0,CREME,BLEU);g.restore()}
  const kb=back(S(t6,23.06,23.32),2.6);if(kb>0){rond(bx+sx,by+sy,r*kb,CREME);const F6=taille6(),sz=Math.min(F6*(1+.07*S(t6,26.4,27)),r*(nb<10?1.25:nb<100?1.02:nb<1000?.86:.74))*kb,l=larg('n',nt)*sz;ecris(nt,bx+sx*1.6-l/2,by+sy*1.6+.33*sz,sz,'n',ENCRE)}
  const vu=S(r,taille6()*.95,taille6()*1.2);if(vu>0){const sz=P?64:58;g.save();g.globalAlpha=vu;ecris('mails non lus',bx+sx*1.6,by+sy*1.6+taille6()*.62,sz,'b',ENCRE,.5);g.restore()}
  if(t6>26.48){const k=in3(S(t6,26.5,27));barre(0,M(-B-200,0,k),300*RC,300,BLEU)}}
// il éclate, puis le curseur file dans l'affiche et l'allume
function eclat(T,p){const q=T-POP;if(q<1.4){const F6=taille6()*1.07,xs=mes('n','4 312');for(let i=0;i<5;i++){if(i===1)continue;const l=(xs[i+1]-xs[i])*F6,x=(xs[i]-xs[5]/2)*F6+l/2;g.save();g.translate(x+(x*3.1+(H(i+4)-.5)*500)*q,-(900+H(i*3)*500)*q+5600*q*q);g.rotate((H(i*9+1)-.5)*13*q);g.scale(F6/200,F6/200);police('n',CREME);g.fillText('4 312'[i],-(xs[i+1]-xs[i])*100,66);g.restore()}
    for(let i=0;i<64;i++){const a=H(i*1.7)*2*PI,v=(500+H(i*3.1)*1900)*(P?.8:1),k=(1-Math.exp(-4.2*q))/4.2,s=1-S(q,.35+H(i)*.45,.9+H(i)*.45);if(s>0)trait(Math.cos(a)*v*k*1.5,Math.sin(a)*v*k*1.5+560*q*q,(34+H(i*5)*46)*s,9,a*180/PI+q*400*(H(i*8)-.5),i%3?CREME:BLEU2)}
    if(q<.4){g.save();g.globalAlpha=(1-q/.4)*.9;g.strokeStyle=CREME;g.lineWidth=46*(1-S(q,0,.42))**2;if(g.lineWidth>.4){g.beginPath();g.arc(0,0,60+exo(S(q,0,.5))*760,0,2*PI);g.stroke()}g.restore()}}
  if(T<CLAC+.02){const w=Math.exp(-9*q)*Math.cos(30*q),u=in2(S(T,POP+.2,CLAC)),px=((p[0]+p[2])-1)*A,py=((p[1]+p[3])-1)*B,x=M(0,px,u),y=M(0,py,u)-Math.sin(u*PI)*150,h=M(300,(p[3]-p[1])*B*.26,u),d=g.createRadialGradient(x,y,4,x,y,h*1.1);d.addColorStop(0,'rgba(74,102,255,.55)');d.addColorStop(1,'rgba(35,73,255,0)');g.fillStyle=d;g.fillRect(x-h*1.2,y-h*1.2,h*2.4,h*2.4);barre(x,y,h*RC*(1+.9*w),h*(1-.42*w),BLEU2,u*PI*2)}}
function debut(T){const im=o.rue?.(T),p=o.pose?.(T)||[.42,.12,.58,.88,.36,.44,1];if(im)g.drawImage(im,-A,-B,2*A,2*B);else fond('#0b1220');
  if((T>=DIT[1]&&T<DIT[2])||(T>=DIT[3]&&T<DIT[4])){const x=(p[4]*2-1)*A,y=(p[5]*2-1)*B,d=g.createRadialGradient(x,y+60,P?330:300,x,y+60,P?1000:880);d.addColorStop(0,'rgba(5,9,20,0)');d.addColorStop(1,'rgba(5,9,20,.82)');g.fillStyle=d;g.fillRect(-A-9,-B-9,2*A+18,2*B+18)}   // en gros plan, le décor s'efface
  surAffiche(p,()=>afficheDebut(T,1,p));if(lampe(T)){const f=.10*(1-S(T,CLAC+.3,CLAC+.9));if(f>0){g.save();g.globalAlpha=f;fond('#fff4d8');g.restore()}}
  averse(T,1);
  if(T<POP)pensees(T,p);else if(T<POP+1.5)eclat(T,p);
  const tx=(p[4]*2-1)*A,ty=(p[5]*2-1)*B,k=back(S(T,7.0,7.24),2.4)*(1-S(T,7.8,7.95));if(k>0){const s=P?1.5:1.35,x=tx-(P?70:120),y=Math.max(-B+90,ty-(P?230:200));for(const[q,r]of[[.45,13],[.75,8]])rond(M(x,tx-10,q),M(y+44,ty-80,q),r*k,CREME);g.save();g.translate(x,y);g.scale(s*k,s*k);boite(3,10,104,96,48,'rgba(4,8,18,.38)');boite(0,0,104,96,48,CREME);ecris('?',0,25,76,'n',BLEU,.5);g.restore()}
  for(const[a,b,r]of REPONSES)if(T>=a&&T<b)dite(P?0:tx-44,Math.max(-B+(P?250:92),ty-(P?380:300)),Math.min(P?1.42:1.5,(P?800:960)/(larg('b',r)*42+68)),r,back(S(T,a,a+.26),2.2),-.012+Math.sin(T*2)*.006,[tx+(P?10:20),ty-(P?120:90)]);
  // le curseur saute hors de l'affiche et vient vers nous
  if(T>=SORT){const u=S(T,SORT,ECOUTE),x0=(p[0]*2-1)*A,x1=(p[2]*2-1)*A,ke=(x1-x0)/1080,cx=(x0+x1)/2+place.x*ke,cy=(p[1]+p[3]-1)*B+place.y*ke,h0=place.h*ke,a=S(u,0,.22),v=S(u,.2,1),sq=Math.sin(a*PI)*.28,h=h0*(1-sq)*Math.exp(in2(v)*Math.log(2.35*B/h0)),w=h0*RC*(1+sq*1.6)*Math.exp(in3(v)*Math.log((2.3*A)/(h0*RC))),e=io(v);
    barre(M(cx,0,e),M(cy+h0*sq*.5,0,e)-Math.sin(v*PI)*(P?190:150),w,h,BLEU,-Math.sin(v*PI)*.5)}}

/* ---------- 1. on écoute : quelqu'un vient s'asseoir à côté de lui ---------- */
const GAIN=[1,.74,.52,.30],CORVEES=['Les relances','Les factures','Les devis','Les mails'],TB4=[19,19.5,20,20.5],TV4=[21,21.125,21.25,21.375];
const photo=T=>{const im=o.photo?.(T);if(im){const ia=(im.videoWidth||im.width)/(im.videoHeight||im.height),hv=Math.max(2*B,2*A/ia);g.imageSmoothingQuality='high';g.drawImage(im,-hv*ia/2,-hv/2,hv*ia,hv)}else fond('#152036');const q=o.lieu?.(T);return i=>q?[(q[2*i]*2-1)*A,(q[2*i+1]*2-1)*B]:[0,0]};
// le bleu se referme, et il en reste quelqu'un
function arrivee(T,t0,x,y0,y1,l){const k=io(S(T,t0,t0+.36)),f=1-S(T,t0+.32,t0+.56);if(f<=0)return;g.save();g.globalAlpha=f;const w=M(2*A+60,l,k),h=M(2*B+60,y1-y0,k);g.fillStyle=BLEU;g.beginPath();g.roundRect(M(0,x,k)-w/2,M(0,(y0+y1)/2,k)-h/2,w,h,M(0,l*.42,S(k,.6,1)));g.fill();g.restore();const r=S(T,t0+.34,t0+.8);if(r>0&&r<1){g.save();g.globalAlpha=(1-r)*.8;g.strokeStyle=BLEU2;g.lineWidth=30*(1-r)**1.6;g.beginPath();g.ellipse(x,(y0+y1)/2,l*.5+exo(r)*330,(y1-y0)*.42+exo(r)*200,0,0,2*PI);g.stroke();g.restore()}}
function ecoute(T){const L=photo(T),pa=L(0),gu=L(1),ca=L(2);                              // patron, guide, carnet
  // sa page : ce qui lui prend du temps
  const kf=back(S(T,20.62,20.98),1.3),k1=Math.min(1,kf),wf=P?620:500,hf=P?500:402,xf=P?0:-46,yf=P?205:206,pas=P?96:77,sr=P?70:58,rang=i=>yf-hf/2+(P?150:126)+i*pas;
  if(T>ECOUTE+.3)etapes(T,0,ECOUTE+.45,'nuit',1);
  if(kf>0){g.save();g.translate(M(ca[0],xf,k1),M(ca[1],yf,k1));g.scale(kf,kf);g.rotate((1-k1)*-.5-.012);g.translate(-xf,-yf);boite(xf+5,yf+18,wf,hf,26,'rgba(4,8,18,.42)');boite(xf,yf,wf,hf,26,CREME);
    const te='Classé par gain attendu',ste=(wf-72)/larg('b',te);ecris(te,xf-wf/2+36,yf-hf/2+(P?72:58),ste,'b',ENCRE);
    const ks=exo(S(T,22,22.4));if(ks>0){g.fillStyle=BLEU;g.fillRect(xf-wf/2+18,rang(0)-sr*.94,(wf-36)*ks,sr*1.28)}
    CORVEES.forEach((l,i)=>{const a=S(T,TV4[i]+.30,TV4[i]+.36);if(a<=0)return;const on=i===0&&ks>.3,gm=P?150:112,gh=P?22:18,gk=exo(S(T,TV4[i]+.36,TV4[i]+.8));g.fillStyle='rgba(11,13,18,.10)';if(!on){g.beginPath();g.roundRect(xf+wf/2-36-gm,rang(i)-.30*sr-gh/2,gm,gh,gh/2);g.fill()}g.fillStyle=on?CREME:BLEU;g.beginPath();g.roundRect(xf+wf/2-36-gm,rang(i)-.30*sr-gh/2,Math.max(gh,gm*GAIN[i]*gk),gh,gh/2);g.fill();const p2=1+.16*Math.exp(-9*(T-TV4[i]-.33))*(T>TV4[i]+.33);g.save();g.globalAlpha=a;ecris(l,xf-wf/2+36,rang(i),sr*p2,'n',on?CREME:ENCRE);g.restore();if(i<3&&!(i===0&&ks>0)){g.fillStyle='rgba(11,13,18,.14)';g.fillRect(xf-wf/2+36,rang(i)+sr*.36,wf-72,2.5)}});g.restore()}
  // il les dit, elles se posent
  CORVEES.forEach((l,i)=>{const t0=TB4[i],tv=TV4[i];if(T<t0||T>=tv+.34)return;const v=io(S(T,tv,tv+.34)),k=back(S(T,t0,t0+.26),2.3),s0=P?1.18:1.1,w=(larg('b',l)*42+68)*s0,x0=P?[-172,166,-196,120][i]:Math.max(-A+w/2+[40,74,40,66][i],pa[0]-420),y0=P?-B+[214,296,378,452][i]:-B+[198,308,418,528][i],x1=xf-wf/2+36+larg('n',l)*sr/2,y1=rang(i)-sr*.33;
    dite(M(x0,x1,v)+3*Math.sin(T*2+i),M(y0,y1,v)-Math.sin(v*PI)*(P?40:90)+3*Math.cos(T*1.7+i),M(s0,s0*.72,v),l,k,(H(i*4.7)-.5)*.05*(1-v),v===0&&T<(TB4[i+1]??TV4[0])+.12?[pa[0]+(P?20:-30),pa[1]+(P?60:110)]:null)});
  const kg=back(S(T,22.3,22.56),2.2)*(1-S(T,FORME-.12,FORME));if(kg>0){if(P)bulle2(Math.min(gu[0]-20,A-300),gu[1]-150,1.12,['On commence par','le plus rentable.'],kg,.012,[gu[0]-10,gu[1]+50]);else bulle2(Math.min(gu[0]+340,A-170),gu[1]+118,1.04,['On commence','par le plus','rentable.'],kg,.014,[gu[0]+66,gu[1]+228])}
  chapitre(T,ECOUTE+.55,20.55,'On écoute.','Le premier échange est offert.',P?122:104,P?B-352:0);
  if(T<ECOUTE+.85)arrivee(T,ECOUTE,gu[0]+(P?10:20),gu[1]-10,B+40,P?330:420)}
// une bulle sur deux lignes, bleue : c'est lui, le guide, qui parle
function bulle2(x,y,s,L,k,rot,tete){const sz=42,w=Math.max(...L.map(l=>larg('b',l)))*sz+76,h=52*L.length+48;x=cl(x,-A+w*s/2+30,A-w*s/2-30);
  g.save();g.translate(x,y);g.scale(s*k,s*k);g.rotate(rot);boite(3,12,w,h,46,'rgba(4,8,18,.38)');boite(0,0,w,h,46,BLEU);L.forEach((l,i)=>ecris(l,-w/2+38,-h/2+62+i*52,sz,'b',CREME));g.restore();pointe(x,y,w,h,s,Math.min(1.05,k),tete,BLEU)}

/* ---------- 2. on forme : l'équipe, sur ses vrais dossiers ---------- */
function balai(T,t0,c){const k=io(S(T,t0-.38,t0));if(k<=0)return;const x=M(-A-90,A+90,k);dans(()=>g.rect(-A-9,-B-9,x+A+9,2*B+18),()=>fond(c));barre(x,0,64,2*B+20,BLEU)}
function formation(T){photo(T);voileJour();chapitre(T,FORME+.12,LECON-.2,'On forme.','Vos équipes, sur vos vrais dossiers.',P?122:104,P?-B+274:0);balai(T,LECON,CREME);etapes(T,1,FORME+.05,'jour')}

/* ---------- 3. la leçon : un mot change tout ---------- */
const OUPS=['C’est fait !','Envoyées à tous vos clients.'];
const teinte=k=>`rgb(${Math.round(M(35,11,k))},${Math.round(M(73,13,k))},${Math.round(M(255,18,k))})`;
// la phrase juste, coupée où il faut ; celle du visiteur se coupe toute seule
const LIGNES=()=>P?['Prépare','les relances.','Je valide.']:['Prépare les relances.','Je valide.'];
const composee=s=>s===CONSIGNE?{li:LIGNES(),sz:Math.min(P?146:150,(2*A-(P?100:220))/Math.max(...LIGNES().map(l=>larg('n',l))))}:couper(s,'n',2*A-(P?100:220),P?118:150,P?5:3);
const curseur=(x,y,w,h,pose)=>{if(!pose||blink(h_))barre(x,y,w,h,BLEU)};
function lecon(T){fond(CREME);const q=composee(CONSIGNE),sz=q.sz,il=sz*1.02,nL=q.li.length,yc=P?-90:-52,hb=.92*sz,wb=hb*RC,Y=k=>yc+(k-(nL-1)/2)*il,bl=y=>y+.32*sz;
  if(o.tapes||o.consigne){const sv=h_;h_-=DEC;const k=consigne(T-DEC,ENCRE,BLEU);h_=sv;curseur(k.xc,k.yl,k.wb,k.hb,k.fini)}
  else{const reste_=P?['les relances.']:[' les relances.'],faux=P?['Fais','les relances.']:['Fais les relances.'],t1=27.3,dt=.045,nF=faux.join(' ').length,lF=larg('n','Fais')*sz,lP=larg('n','Prépare')*sz,coupe=T>=32.34,sel=exo(S(T,32,32.2)),nP=Math.max(0,Math.min(7,Math.floor((T-32.36)/.062)+1)),sec=T>28.5&&T<28.75?Math.sin((T-28.5)*60)*8*(1-S(T,28.5,28.75)):0,teint=teinte(S(T,33.7,34.2));let xc=0,yl=Y(0),i=0,fini=true;
    g.save();g.translate(sec,0);
    faux.forEach((l,k)=>{const xs=mes('n',l),x0=-xs[l.length]*sz/2,y=Y(k);let w=0,v=false;for(let j=0;j<l.length;j++){const u=S(T,t1+(i+j)*dt,t1+(i+j)*dt+.16);if(u<=0)break;v=true;if(u<1)fini=false;w+=(xs[j+1]-xs[j])*exo(u)}i+=l.length+1;
      if(k===0&&coupe){const kP=io(S(T,32.3,32.8)),lM=M(lF,lP,kP),lS=P?0:xs[l.length]*sz-lF,xR=-(lM+lS)/2+lM,mot='Prépare'.slice(0,nP);ecris(mot,xR-lP,bl(y),sz,'n',teint);if(!P)ecris('les relances.',xR+larg('n',' ')*sz*.98,bl(y),sz,'n',ENCRE);xc=xR-lP+larg('n',mot)*sz+.055*sz+wb/2;yl=y;fini=T>32.36+7*.062+.12;return}
      if(!v&&k)return;dans(()=>g.rect(x0-60,y-sz,w*sz+63,2*sz),()=>ecris(l,x0,bl(y),sz,'n',ENCRE));if(!coupe){xc=x0+w*sz+.055*sz+wb/2;yl=y}
      if(k===0&&sel>0){const X0=x0-.03*sz,L=(lF+.06*sz)*sel;g.fillStyle=BLEU;g.fillRect(X0,y-hb/2,L,hb);dans(()=>g.rect(X0,y-hb/2,L,hb),()=>ecris(l,x0,bl(y),sz,'n',CREME))}});
    if(T>=33){const l='Je valide.',xs=mes('n',l),x0=-xs[l.length]*sz/2,y=Y(nL-1);let w=0;fini=T>33.05+l.length*.062+.14;for(let j=0;j<l.length;j++)w+=(xs[j+1]-xs[j])*exo(S(T,33.05+j*.062,33.05+j*.062+.16));dans(()=>g.rect(x0-60,y-sz,w*sz+63,2*sz),()=>ecris(l,x0,bl(y),sz,'n',teint));xc=x0+w*sz+.055*sz+wb/2;yl=y}
    g.restore();if(sel<=0||coupe)curseur(xc+sec,yl,wb,hb,fini)}
  // ce qui arrive quand on est tout seul devant
  const ya=P?66:36,sb=P?1.14:1.24,k1=back(S(T,28.75,29.02),1.8)*(1-in3(S(T,31.02,31.2)));
  if(k1>0){const ou=exo(S(T,29.2,29.45)),l1=larg('b',OUPS[0])*42,wT=M(l1,larg('b',OUPS[1])*42,ou)+84,hT=M(92,152,ou),ra=P?0:80,X=P?0:ra+8,yb=ya+(hT-92)*sb/2,xa=X-wT*sb/2-ra-16;      // la machine répond : bulle blanche, sans visage
    if(ra){g.save();g.translate(xa,yb);g.scale(k1,k1);rond(3,10,ra,'rgba(11,13,18,.14)');rond(0,0,ra,'#ffffff');g.strokeStyle='rgba(11,13,18,.22)';g.lineWidth=4;g.beginPath();g.arc(0,0,ra-2,0,2*PI);g.stroke();ecris('IA',0,24,68,'b',ENCRE,.5);g.restore()}
    g.save();g.translate(X,yb);g.scale(sb*k1,sb*k1);boite(4,12,wT,hT,46,'rgba(11,13,18,.14)');boite(0,0,wT,hT,46,'#ffffff');g.strokeStyle='rgba(11,13,18,.22)';g.lineWidth=3.4;g.beginPath();g.roundRect(-wT/2,-hT/2,wT,hT,46);g.stroke();dans(()=>g.rect(-wT/2,-hT/2,wT,hT),()=>{ecris(OUPS[0],-wT/2+42,-hT/2+60,42,'b',ENCRE);lettres(OUPS[1],-wT/2+42,-hT/2+118,42,'b',ENCRE,0,i=>({y:(1-exo(S(T,29.25+i*.012,29.5+i*.012)))*60}))});if(P){rond(-wT/2+10,-hT/2+6,36,ENCRE);ecris('IA',-wT/2+10,-hT/2+17,32,'b',CREME,.5)}g.restore()}
  const k2=back(S(T,30.25,30.5),2.6)*(1-in3(S(T,31.02,31.2)));if(k2>0){const y2=ya+(P?250:232),tr=T<30.9?(H(Math.floor(T*30))-.5)*9*(1-S(T,30.25,30.9)):0,s2=66,w=larg('b','Tous ?!')*s2+92,x=P?84:86;visage(x-w/2-92+tr,y2,P?80:80,'patron',k2,ENCRE);g.save();g.translate(x+tr,y2);g.scale(k2,k2);g.rotate(-.02);boite(4,12,w,124,62,'rgba(11,13,18,.16)');boite(0,0,w,124,62,ENCRE);ecris('Tous ?!',0,.345*s2,s2,'b',CREME,.5);g.restore()}
  // puis quelqu'un vous montre
  const k3=back(S(T,31.25,31.5),2)*(1-in3(S(T,33.72,33.9)));if(k3>0){const y3=P?262:196,a='On change un mot.',b='Et c’est vous qui validez.',s3=P?47:56,u=io(S(T,32.92,33.12)),w=M(larg('b',a),larg('b',b),u)*s3+(P?80:96),ra=P?70:80,tot=w+2*ra+16,x=tot/2-w/2;visage(-tot/2+ra,y3,ra,'guide',k3,BLEU);g.save();g.translate(x,y3);g.scale(k3,k3);boite(4,12,w,116,58,'rgba(35,73,255,.20)');boite(0,0,w,116,58,BLEU);dans(()=>g.rect(-w/2,-58,w,116),()=>{ecris(a,0,.345*s3-u*116,s3,'b',CREME,.5);ecris(b,0,.345*s3+(1-u)*116,s3,'b',CREME,.5)});g.restore()}
  const a='On vous apprend quoi lui dire.',sa=P?62:66,yk=Y(0)-il*.5-(P?66:38);if(T>33.7)dans(()=>g.rect(-A,yk-sa,2*A,sa*1.36),()=>lettres(a,0,yk,sa,'i',ENCRE,.5,i=>({y:(1-exo(S(T,33.72+i*.011,34.1+i*.011)))*sa*1.3})));
  etapes(T,1,FORME,'jour');touche(T,27.75,28.5,false);touche(T,34.1,ENTREE1,false)}

const TB='Elle attend.',taille1=()=>Math.min(236,(2*A-150)/(larg('n',TB)+.15));
/* ---------- 2. l'aiguille ---------- */
const CX=()=>P?0:Math.min(410,A-390),CY=()=>P?90:40,RH=338;
function angle(t){if(t<7.6)return 0;if(t<7.78)return-15*io(S(t,7.6,7.78));if(t<8.05)return M(-15,270,in2(S(t,7.78,8.05)));let a=270+5052*(1-(1-S(t,8.05,10.45))**1.8);if(t>10.45)a+=10*Math.exp(-9*(t-10.45))*Math.sin(42*(t-10.45));return a}
function s2(t){const F=taille1(),xs=mes('n',TB),w=xs[TB.length]*F,hb=.92*F,wb=hb*RC,gap=.055*F,tot=w+gap+wb,x0=-tot/2,xb=tot/2-wb/2,an=angle(t),Ls=tot*1.05,kz=io(S(t,8.03,8.62));
  const px=M(xb,CX(),kz),py=M(hb/2,CY(),kz),z=M(1,285/Ls,kz),L=M(hb,Ls,io(S(t,7.74,8.02)))*z,ep=M(wb,26,kz),Rm=Math.hypot(A+Math.abs(px),B+Math.abs(py))+60,mn=480+an/6;
  const monde=(f,c,ch)=>{fond(f);
    if(t<9.3)for(let i=0;i<TB.length;i++){if(TB[i]===' ')continue;const xl=x0+(xs[i]+xs[i+1])/2*F,d=xb-xl,q=Math.max(0,t-8.04-.01*H(i)),X=xl-xb+((H(i+3)-.5)*1500-d*.5)*q,Y=-.01*F-hb/2+.0*F-(1700+d*1.3)*q+3100*q*q;g.save();g.translate(px+X*z,py+Y*z);g.rotate((H(i+9)-.5)*16*q);const k=z*F/200;g.scale(k,k);police('n',c);g.fillText(TB[i],-(xs[i+1]-xs[i])*100,66);g.restore()}
    for(let k=0;k<12;k++){const a=k*30*PI/180,q=back(S(t,8.4+k*.035,8.68+k*.035),2.4),gr=k%3===0;if(q>0)trait(px+Math.sin(a)*RH,py-Math.cos(a)*RH,(gr?62:42)*q,gr?22:14,k*30-90,c)}
    const kh=back(S(t,8.5,8.8)),ah=(mn/2)%360;if(kh>0)trait(px+Math.sin(ah*PI/180)*75*kh,py-Math.cos(ah*PI/180)*75*kh,190*kh,34,ah-90,c);
    const v=Math.min(110,Math.abs(an-angle(t-1/40)));if(v>8&&kz>.3)for(let i=0;i<10;i++){g.save();g.globalAlpha=.26*(1-i/10);g.fillStyle=ch;g.translate(px,py);g.rotate((an-90-v*(i+1)/10)*PI/180);g.beginPath();g.moveTo(0,0);g.arc(0,0,L,0,v/10*PI/180);g.fill();g.restore()}
    const r=an*PI/180,q=30*kz;trait(px+Math.sin(r)*(L-q)/2,py-Math.cos(r)*(L-q)/2,L+q,ep,an-90,ch);if(kz>.2)rond(px,py,24*kz,c);
    titre(t,c)};
  const r1=io(S(t,9.12,9.55))*Rm,r2=io(S(t,9.72,10.15))*Rm;
  if(r2<Rm){if(r1<Rm)monde(CREME,ENCRE,BLEU);if(r1>0)dans(()=>g.arc(px,py,r1,0,2*PI),()=>monde(BLEU,CREME,CREME))}
  if(r2>0)dans(()=>g.arc(px,py,r2,0,2*PI),()=>monde(ENCRE,CREME,BLEU2))}

/* ---------- 3. relancez : l'horloge tombe en pile ---------- */
const PAS=34,NB=58,sol3=()=>P?B-150:B-92,ZT=.2,HT=NB*PAS*ZT;
const base3=()=>({x:P?70:CX()+30,y:P?430:255});
function s3(t){const px=CX(),py=CY(),sol=sol3(),lp=P?480:430;
  const src=k=>{if(k<12){const a=((k+1)%12)*30,gr=(k+1)%3===0;return{x:px+Math.sin(a*PI/180)*RH,y:py-Math.cos(a*PI/180)*RH,l:gr?62:42,e:gr?22:14,r:a-90,c:CREME}}
    const m=k===12?323.5:282,l=k===12?190:315,d=k===12?75:127;return{x:px+Math.sin(m*PI/180)*d,y:py-Math.cos(m*PI/180)*d,l,e:k===12?34:26,r:m-90,c:k===12?CREME:BLEU2}};
  const dst=k=>({x:px+(H(k*3.1)-.5)*38,y:sol-k*PAS-13,l:lp,e:25,r:(H(k*7.7)-.5)*3.4});
  const tk=k=>k<14?11+k*.125:13.4+(k-14)*.019,du=k=>k<14?.33:.15;let n=0;for(let k=0;k<NB;k++)if(t>=tk(k)+du(k))n=k+1;
  // la caméra suit le sommet, puis recule : la pile n'est plus qu'un trait
  const mont=io(S(t,13.45,14.3)),haut=sol-NB*PAS,e=io(S(t,14.18,14.56)),z=Math.exp(M(0,Math.log(ZT),e)),bs=base3(),yTop=M(-60,bs.y-HT,e),oy=M(0,-60-haut,mont),Yc=y=>e>0?yTop+(y-haut)*z:y+oy,Xc=x=>M(px,bs.x,e)+(x-px)*z;
  const chute=S(t,14.56,15),phi=(-5*Math.sin(S(t,14.5,14.7)*PI)+90*in2(chute))*PI/180;
  const comp=k=>{let s=0;for(let i=0;i<Math.min(n,14);i++){const q=t-tk(i)-du(i);if(q<.5)s+=9*Math.exp(-13*q)*Math.cos(34*q)}return s*(k+1)/Math.max(1,Math.min(n,14))};
  const amp=150*S(t,13.5,14.4)*(1-S(t,14.45,14.6)),roulis=k=>amp*(k/NB)**1.8*Math.sin((t-13.5)*6.4);
  const pile=()=>{g.save();g.translate(bs.x-lp*ZT/2,bs.y);if(t>14.5)g.rotate(-phi);g.translate(-(bs.x-lp*ZT/2),-bs.y);
    for(let k=0;k<NB;k++){const d=dst(k);let q;
      if(k<14){const s=src(k),u=S(t,tk(k),tk(k)+du(k)),ui=io(u);let r0=s.r;while(r0-d.r>90)r0-=180;while(r0-d.r<-90)r0+=180;r0+=k%2?180:-180;
        q=u<=0?{...s}:{x:M(s.x,d.x,out(u)),y:M(s.y,d.y,in2(u))-Math.sin(u*PI)*70,l:M(s.l,d.l,ui),e:M(s.e,d.e,ui),r:u>=1?d.r:M(r0,d.r,ui),c:s.c};if(u<=0)q.r=s.r;if(u>=1)q.y+=comp(k)}
      else{const u=S(t,tk(k),tk(k)+du(k));if(u<=0)continue;q={...d,y:d.y-820*(1-in2(u)),c:CREME}}
      q.x+=roulis(k);const y=Yc(q.y);if(y<-B-90||y>B+90)continue;trait(Xc(q.x),y,q.l*z,q.e*z,q.r,q.c)}
    g.restore()};
  fond(ENCRE);titre(t,CREME,n?`Relance n° ${n}`:'');
  if(phi>0){const O={x:bs.x-lp*ZT/2,y:bs.y};dans(()=>{g.moveTo(O.x,O.y);g.arc(O.x,O.y,3200,-PI/2,-PI/2-phi,true);g.closePath()},()=>{fond(BLEU);titre(t,CREME)})}
  pile()}

/* ---------- 4. recopiez : une partie que personne ne gagne ---------- */
const COUPS=[15.5,16,16.5,17,17.25,17.5,17.75,18,18.125,18.25,18.375,18.5,18.625,18.75,19.05];
const nbB=n=>[1,2,2,4,4,8,8,16,16,32,32,64,64,64][Math.max(0,Math.min(13,n))];
function s4(t){const Xp=A-(P?30:46),e0=27,O={x:base3().x-(P?480:430)*ZT/2,y:base3().y},serre=in3(S(t,18.55,19)),xp=M(Xp,e0/2,serre);
  const etale=c=>c<2?0:Math.min(P?560:B-46,[0,120,210,320,400,B-46,B-46][Math.log2(c)]*(P?1.3:1)),Y=(n,j)=>{const c=n<1?1:nbB(n-1);return c<2?[0,-70,60][n%3]:(((j*5+n*3)%c+.5)/c*2-1)*etale(c)};
  let n=-1;while(n<13&&t>=COUPS[n+1])n++;
  const choc=c=>{let s=0;for(let i=0;i<=Math.min(n,13);i++)if(i%2===c){const q=t-COUPS[i];if(q<.4)s+=16*Math.exp(-15*q)}return s};
  // hauteur des raquettes : elles s'étirent pour suivre
  let hp=115;for(let i=0;i<=13;i++){const c=nbB(i),v=Math.max(115,etale(c)+44);hp=M(hp,v,back(S(t,COUPS[i],COUPS[i]+.24),1.5))}hp=M(hp,B+20,io(S(t,18.4,18.7)));
  const suit=c=>{if(n<0)return 0;let a=0;for(let i=c;i<=13;i+=2){const y=nbB(i-1)<2||i<1?Y(i,0):0;a=M(a,y,io(S(t,(COUPS[i-2]??15.3),COUPS[i]-.03)))}return a};
  const jeu=()=>{const xl=-xp-choc(0),xr=xp+choc(1);
    if(n>=0){const c=nbB(n),k=(t-COUPS[n])/(COUPS[n+1]-COUPS[n]),d=n%2?1:-1,lg=Math.log2(c),ta=[70,64,56,44,31,24,20][lg],la=[158,146,128,98,68,50,40][lg];for(let j=0;j<c;j++){const y=M(Y(n,j%nbB(Math.max(0,n-1))),Y(n+1,j),k),w=Math.min(la,xp*1.9),bx=Math.max(0,xp-e0/2-w/2),e=cl(k+(c>2?(H(j*7.3+n)-.5)*Math.min(1.1,c/9)*4*k*(1-k)*.62:0)),x=M(d*bx,-d*bx,e);boite(x,y,w,ta,Math.min(9,ta*.16),ENCRE);if(w===la&&c<32){ecris('1\u00a0\u00a0240',x,y+ta*.225,ta*.62,'b',CREME,.5)}}}
    const ki=back(S(t,15,15.36),1.3),lt=HT/2;for(const s of[-1,1]){if(ki<1){const x=O.x-lt/2-(s<0?lt:0);trait(M(x,s*Xp,ki),M(O.y-(P?480:430)*ZT/2,0,ki)-Math.sin(ki*PI)*120,M(lt,230,ki),M((P?480:430)*ZT,e0,ki),M(0,90*s,ki),CREME)}else{const ys=suit(s<0?0:1);barre(s<0?xl:xr,ys,e0,hp*2,CREME)}}};
  fond(ENCRE);if(t<15.25){titre(t,CREME)}
  dans(()=>{const r=t<15.25?exo(S(t,14.98,15.24))*3000:4000;if(serre>0)g.rect(-xp,-B-9,2*xp,2*B+18);else g.arc(O.x,O.y,r,0,2*PI)},()=>{fond(BLEU);{const kf=S(t,15.15,15.5);g.save();g.globalAlpha=.3*kf;for(let y=-B+24;y<B;y+=66)barre(0,y+20,8,38*kf,CREME);g.restore()}titre(t,CREME);
    if(n>=0){const sz=P?92:104,y=B-(P?120:52),al=c=>{let v=.28;for(let i=0;i<=n;i++)if(i%2===c)v=Math.max(v,1-S(t,COUPS[i]+.12,COUPS[i]+.42)*.72);return v},pop=c=>{let s=1;for(let i=0;i<=n;i++)if(i%2===c){const q=t-COUPS[i];if(q<.4)s+=.16*Math.exp(-12*q)}return s};
      g.save();g.globalAlpha=al(0);ecris('copier',-A+(P?66:96),y,sz*pop(0),'i',CREME);g.globalAlpha=al(1)*(n>0);ecris('coller',A-(P?66:96),y,sz*pop(1),'i',CREME,1);g.restore()}});
  if(serre>0)titre(t,CREME);jeu()}

/* ---------- 5. chiffrez : la bougie du dimanche soir ---------- */
function s5(t){const yt=P?430:300,xo=P?265:330,mort=S(t,22.42,22.58),lum=1-mort,fl=1+.05*Math.sin(t*31)+.05*Math.sin(t*19.3+1)+.03*Math.sin(t*53),q=S(t,19.7,22.4)**1.2,k0=exo(S(t,19,19.4)),hc=M(M(2*B+40,300,k0),42,q),wc=M(54,40,k0),yb=M(B+20,yt,k0),yF=yb-hc,feu=back(S(t,19.5,19.75),2.2)*lum;
  fond(ENCRE);
  if(feu>0){const r=(P?760:820)*fl*M(1,.62,q),d=g.createRadialGradient(0,yF-34,8,0,yF-34,r);const a=.34*feu;d.addColorStop(0,`rgba(250,246,234,${a})`);d.addColorStop(.35,`rgba(190,200,255,${a*.42})`);d.addColorStop(1,'rgba(70,102,255,0)');g.fillStyle=d;g.fillRect(-A-9,-B-9,2*A+18,2*B+18)}
  g.save();g.globalAlpha=.12+.88*lum;titre(t,CREME,`Dimanche, ${heure(1180+250*q)}`);g.restore();
  g.save();g.globalAlpha=M(1,.1,mort)*(1-S(t,22.75,23));
  const lt=Math.min(A-50,640)*exo(S(t,19.12,19.6));barre(0,yt+5,2*lt,10,CREME);
  // la calculatrice
  const kc=back(S(t,19.3,19.62),1.6);if(kc>0){g.save();g.translate(-xo,yt);g.scale(kc,kc);g.rotate(-.05);boite(0,-138,206,268,20,BLEU);boite(0,-226,168,62,8,CREME);const lst=['1\u00a0240','+ 386','1\u00a0626','× 1,2','1\u00a0951,20','− 5 %','1\u00a0853,64','1\u00a0240'],i=Math.max(0,Math.floor((t-19.6)/.25));ecris(lst[i%lst.length],78,-210,42,'b',ENCRE,1);for(let a=0;a<4;a++)for(let b=0;b<4;b++){const on=Math.floor(H(i*3.7+1)*16)===a*4+b&&frac((t-19.6)/.25)<.5;boite(-63+b*42,-164+a*41,on?35:31,on?35:29,6,on?CREME:'#6f86ff')}g.restore()}
  // l'assiette qui refroidit
  const ka=back(S(t,19.45,19.78),1.6);if(ka>0){g.save();g.translate(xo,yt);g.scale(ka,ka);boite(0,-10,262,18,9,CREME);g.fillStyle=CREME;g.beginPath();g.moveTo(-100,-26);g.bezierCurveTo(-100,-140,100,-140,100,-26);g.closePath();g.fill();rond(0,-122,13,CREME);g.fillStyle='rgba(35,73,255,.22)';g.beginPath();g.moveTo(20,-26);g.bezierCurveTo(64,-60,56,-106,28,-111);g.bezierCurveTo(96,-104,100,-60,100,-26);g.closePath();g.fill();
    const va=1-S(t,20.2,21.5);if(va>0){g.strokeStyle=CREME;g.lineWidth=7;g.lineCap='round';for(let i=-1;i<2;i++){g.globalAlpha=va*.8*lum;g.beginPath();for(let y=0;y<=70;y+=7){const x=i*42+Math.sin(y*.07-t*5+i)*9;y?g.lineTo(x,-158-y):g.moveTo(x,-158-y)}g.stroke()}}g.restore()}
  g.restore();
  // la bougie : c'est lui
  g.save();g.globalAlpha=1-S(t,22.7,23)*.98;g.fillStyle=CREME;const pu=q*76;g.beginPath();g.ellipse(0,yb+1,wc/2+pu,4+q*11,0,PI,2*PI);g.fill();barre(0,yb-hc/2,wc,hc,k0<1?CREME:CREME);
  if(k0>=1){const c1=Math.min(hc-6,14+q*110),c2=Math.min(hc-10,14+q*62),cv=S(t,19.9,20.5);if(cv>0){boite(-wc/2,yF+c1/2+3,15*cv,c1,7*cv,CREME);boite(wc/2,yF+c2/2+7,15*cv,c2,7*cv,CREME)}barre(0,yF-9,5,22,feu>0?ENCRE:CREME)}g.restore();
  if(feu>0){g.save();g.translate(Math.sin(t*9)*2,yF-14);g.scale(feu*(1+.04*Math.sin(t*37)),feu*fl);const p=(s,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,8);g.bezierCurveTo(-34*s,4,-30*s,-44*s,Math.sin(t*13)*5,-104*s);g.bezierCurveTo(30*s,-44*s,34*s,4,0,8);g.fill()};p(1,CREME);p(.52,BLEU2);g.restore()}
  if(mort>0){const v=S(t,22.5,23.15);g.save();g.strokeStyle=CREME;g.globalAlpha=.55*(1-v);g.lineWidth=5;g.lineCap='round';g.beginPath();for(let y=0;y<260*exo(S(t,22.45,22.95));y+=8){const x=Math.sin(y*.035-t*6)*y*.09;y?g.lineTo(x,yF-20-y):g.moveTo(x,yF-20-y)}g.stroke();g.restore()}}

/* ---------- 6. triez : le ballon de notifications ---------- */
const ARR=[23,23.5,24,24.25,24.5,24.75,24.875,25];for(let x=25.09;x<26.4;x+=.055)ARR.push(x);
const NBM=[1,2,3,7,12,29,48,96];
const nonLus=t=>{let n=0;for(let i=0;i<8;i++)if(t>=ARR[i])n=NBM[i];if(t>25)n=Math.round(96*Math.exp(Math.log(4312/96)*S(t,25.02,26.3)));return n};
const milliers=n=>String(n).replace(/\B(?=(\d{3})+$)/g,' ');
const taille6=()=>Math.min(P?330:560,(2*A-90)/larg('n','4 312'));
function enveloppe(x,y,w,r,c,c2){g.save();g.translate(x,y);g.rotate(r);const h=w*.68;boite(0,0,w,h,w*.07,c);g.strokeStyle=c2;g.lineWidth=w*.075;g.lineJoin=g.lineCap='round';g.beginPath();g.moveTo(-w*.4,-h*.33);g.lineTo(0,h*.08);g.lineTo(w*.4,-h*.33);g.stroke();g.restore()}
function s6(t){const cx=0,cy=P?130:118,ta=P?290:262,ta0=back(S(t,23,23.3),2.2);let bosse=0;for(const a of ARR){const q=t-a;if(q>=0&&q<.4)bosse=Math.max(bosse,Math.exp(-15*q))}
  const gf=S(t,25.2,26.5),n=nonLus(t),nt=milliers(n),kc=io(S(t,25.25,26.45)),Rm=Math.hypot(A,B)*1.3,r0=n<10?47:n<100?56:n<1000?70:84,r=gf>0?Math.exp(M(Math.log(70),Math.log(Rm),gf**1.45)):r0*(1+.22*bosse),sec=12*S(t,25.3,27)**2,sx=(H(Math.floor(t*30)*1.3)-.5)*2*sec,sy=(H(Math.floor(t*30)*2.7+5)-.5)*2*sec;
  fond(ENCRE);const fl=S(t,23,23.25);g.save();g.globalAlpha=1;titre(t,CREME,n?`${nt} non-lu${n>1?'s':''}`:'');g.restore();
  ARR.forEach((a,i)=>{const d=i<8?.46:.4,u=S(t,a-d,a);if(u<=0||u>=1)return;const an=H(i*5.3)*2*PI,R=Math.max(A,B)*1.15,k=in2(u);enveloppe(M(Math.cos(an)*R,cx,k),M(Math.sin(an)*R,cy,k),M(128,60,u),(H(i*2.2)-.5)*5*(1-u),CREME,BLEU)});
  if(ta0>0){g.save();g.translate(cx+sx,cy+sy);const s=ta0*(1+.1*bosse);g.scale(s,s);g.rotate(bosse*.05*(Math.floor(t*8)%2?1:-1));boite(0,0,ta,ta,62,BLEU);enveloppe(0,6,ta*.62,0,CREME,BLEU);g.restore()}
  const bx=M(cx+ta*.46,0,kc),by=M(cy-ta*.46,0,kc),kb=back(S(t,23.06,23.32),2.6);
  if(kb>0){rond(bx+sx,by+sy,r*kb,CREME);const F6=taille6(),sz=Math.min(F6*(1+.07*S(t,26.4,27)),r*(n<10?1.25:n<100?1.02:n<1000?.86:.74))*kb,l=larg('n',nt)*sz;ecris(nt,bx+sx*1.6-l/2,by+sy*1.6+.33*sz,sz,'n',ENCRE)}
  if(t>26.48){const k=in3(S(t,26.5,27));barre(0,M(-B-200,0,k),300*RC,300,BLEU)}}

/* ---------- 7. plus un bruit : à vous ---------- */
const TC='Il attend toujours.',taille7=()=>Math.min(200,(2*A-(P?90:150))/(larg('n',TC)+.12));
const phrase=()=>(o.consigne||CONSIGNE);
function consigne(t,c,cb,sec){const s=phrase(),q=composee(s),il=q.sz*1.02,nL=q.li.length,X0=q.li.map(l=>-larg('n',l)*q.sz/2),yc=P?-90:-52,hb=.92*q.sz,wb=hb*RC;let i=0,n=o.tapes?o.tapes.length:s.length;
  const tt=k=>o.tapes?o.tapes[k]-DEC:30.95+k*.043;let xc=X0[0],yl=yc-(nL-1)*il/2,fini=true;
  if(o.fantome&&!n){g.save();g.globalAlpha=.24;q.li.forEach((l,k)=>ecris(l,X0[k],yc+(k-(nL-1)/2)*il+.32*q.sz,q.sz,'n',c));g.restore();xc=X0[0]-wb*.9;fini=true}
  q.li.forEach((l,k)=>{const xs=mes('n',l),x0=X0[k],y=yc+(k-(nL-1)/2)*il;let w=0,vu=false;for(let j=0;j<l.length;j++){const u=S(h_,tt(i+j),tt(i+j)+.15);if(i+j>=n||u<=0)break;vu=true;if(u<1)fini=false;w+=(xs[j+1]-xs[j])*exo(u)}
    if(vu){if(!sec)dans(()=>g.rect(x0-60,y-q.sz,w*q.sz+63,2*q.sz),()=>ecris(l,x0,y+.32*q.sz,q.sz,'n',c));xc=x0+w*q.sz+.055*q.sz+wb/2;yl=y}i+=l.length+1});
  return{q,X0,yc,il,xc,yl,hb,wb,fini}}

/* ---------- 8. la consigne part ---------- */
function s8(t){const q=placeTouche(2*A,2*B),Rm=Math.hypot(A,B+q.y)+80,r=exo(S(t,33.03,33.38))*Rm;
  const avant=(f,c,cb)=>{fond(f);const k=consigne(t,c,cb,true);k.q.li.forEach((l,n)=>{const y=k.yc+(n-(k.q.li.length-1)/2)*k.il+.32*k.q.sz,xs=mes('n',l);lettres(l,k.X0[n],y,k.q.sz,'n',c,0,j=>{const lx=k.X0[n]+xs[j]*k.q.sz,ly=y-.33*k.q.sz,de=.05+.16*Math.hypot(lx,ly)/Math.hypot(A,B),u=in3(S(t,33.04+de*.6,33.22+de*.6));return u>=1?null:{x:-lx*u,y:-ly*u,s:1-u*.95,r:u*2.4}})});
    const u=io(S(t,33.05,33.3)),e=S(t,33.27,33.39);barre(M(k.xc,0,u),M(k.yl,0,u),M(k.wb,30,u)*(1-e*.4),M(k.hb,330,u)*(1-e*.9),cb,u*2*PI);};
  if(t<33.4){avant(CREME,ENCRE,BLEU);touche(t,30.42,33,false);if(r>0)dans(()=>g.arc(q.x,q.y,r,0,2*PI),()=>avant(BLEU,CREME,CREME))}else fond(BLEU);
}
function naissance(t){if(t>38.44){const c=couper(TR,'n',2*A-(P?110:200),P?150:178,P?3:2),k=back(S(t,38.46,38.6),1.6),y=(P?-110:-66)-(c.li.length-1)*c.sz/2;barre(-larg('n',c.li[0])*c.sz/2*io(S(t,38.46,38.62)),y*io(S(t,38.44,38.6)),.92*c.sz*RC,.92*c.sz*k,CREME)}}

/* ---------- 8 bis. le bureau se vide : elle fait le travail, pile par pile ---------- */
export const TPILE=[20.5,21.5,22.5,23.5];
const AFAIRE=['Relances à faire','Factures à saisir','Devis à chiffrer','Mails à trier'],FAIT=['Relances prêtes','Factures saisies','Devis chiffrés','Mails triés'];
const lEt=(k,f)=>f>.5?larg('b',FAIT[k])*44+126:larg('b',AFAIRE[k])*44+72;
function etiquette(x,y,s,k,f){const fait=f>.5,w=M(lEt(k,0),lEt(k,1),f),h=88;g.save();g.translate(x,y);g.scale(s,s);boite(3,13,w,h,h/2,'rgba(4,8,18,.45)');g.scale(1,Math.max(.05,Math.abs(Math.cos(f*PI))));boite(0,0,w,h,h/2,fait?BLEU:CREME);
  if(fait){const x0=-w/2+44;g.strokeStyle=CREME;g.lineWidth=10;g.lineJoin='miter';g.beginPath();g.moveTo(x0-13,-1);g.lineTo(x0+1,14);g.lineTo(x0+26,-17);g.stroke();ecris(FAIT[k],x0+46,.345*44,44,'b',CREME)}else ecris(AFAIRE[k],0,.345*44,44,'b',ENCRE,.5);g.restore()}
function bureau(T){const im=o.bureau?.(T),q=o.repere?.(T);fond(BLEU);let X=i=>(i-1)%2?0:[-560,0,-330,0,300,0,560,0,0][i-1]||0,Y=()=>60;
  if(im&&q){const ia=(im.videoWidth||im.width)/(im.videoHeight||im.height),hv=Math.max(2*B,2*A/ia);g.imageSmoothingQuality='high';g.drawImage(im,-hv*ia/2,-hv/2,hv*ia,hv);X=i=>(q[i]-.5)*hv*ia;Y=i=>(q[i]-.5)*hv}
  const ex=im?X(9):0,ey=im?Y(10):0,ra=io(S(T,24.42,24.95)),so=in3(S(T,25.02,25.4)),sL=P?.88:Math.min(.86,(2*A-150-66)/[0,1,2,3].reduce((a,k)=>a+lEt(k,1),0)),tot=[0,1,2,3].reduce((a,k)=>a+lEt(k,1)*sL,0)+66;let xl=-tot/2;
  const haut=k=>[X(1+2*k),Y(2+2*k)];
  // le curseur sort de l'écran, touche chaque pile, puis y rentre
  const pas=[[20.02,ex,ey]];TPILE.forEach((t0,k)=>{const[a,b]=haut(k),y=Math.max(-B+(P?290:190),b+24);pas.push([t0,a,y],[t0+.56,a+(P?14:26),y+(P?22:14)])});pas.push([24.5,ex,ey]);
  let c=null;for(let i=0;i<pas.length-1;i++){const[a,x0,y0]=pas[i],[b,x1,y1]=pas[i+1];if(T>=a&&T<b){const u=(T-a)/(b-a),court=i%2===1,e=court?u:io(u);c=[M(x0,x1,e),M(y0,y1,e)-(court?0:Math.sin(e*PI)*(P?150:120)),court?Math.sin(u*PI*4)*.10*(1-u):e*2*PI*(x1<x0?-1:1),i===0?exo(S(T,20.02,20.3)):i===pas.length-2?1-in3(S(u,.55,1)):1]}}
  TPILE.forEach((t0,k)=>{const d=T-t0;if(d>0&&d<.5){const[a,b]=haut(k),y=Math.max(-B+(P?290:190),b+24)+70;g.save();g.globalAlpha=(1-d/.5)*.95;g.strokeStyle=BLEU2;g.lineWidth=34*(1-d/.5)**1.5;g.beginPath();g.ellipse(a,y,60+exo(d/.5)*330,(60+exo(d/.5)*330)*.42,0,0,2*PI);g.stroke();g.restore()}});
  if(c&&c[3]>0){const[x,y,ro,k]=c,h=(P?190:176)*k,d=g.createRadialGradient(x,y,4,x,y,h*1.15);d.addColorStop(0,'rgba(74,102,255,.62)');d.addColorStop(1,'rgba(35,73,255,0)');g.fillStyle=d;g.fillRect(x-h*1.3,y-h*1.3,h*2.6,h*2.6);barre(x,y,h*RC+12*k,h+12*k,CREME,ro);barre(x,y,h*RC,h,BLEU,ro)}
  for(let k=0;k<4;k++){const w1=lEt(k,1)*sL,xf=P?(k%2?1:-1)*214:xl+w1/2,yf=P?-B+266+(k>>1)*104:-B+196;xl+=w1+22;const ap=back(S(T,19.58+k*.1,19.86+k*.1),2.1);if(ap<=0||so>=1)continue;const f=io(S(T,TPILE[k]+.30,TPILE[k]+.52)),pu=1+.13*Math.sin(PI*S(T,TPILE[k]+.34,TPILE[k]+.66)),s0=P?.86:.90;let[x,y]=haut(k);y-=78*s0;const w=M(lEt(k,0),lEt(k,1),f)*s0;x=cl(x,-A+w/2+22,A-w/2-22);y=cl(y+4*Math.sin(T*2+k),-B+(P?225:165),B-62);etiquette(M(x,xf,ra),M(y,yf,ra)-so*260,M(s0,sL,ra)*ap*pu,k,f)}}

/* ---------- 9. rien ne part sans vous ---------- */
const TR='Rien ne part sans votre validation.';
function s9(t){fond(BLEU);const c=couper(TR,'n',2*A-(P?110:200),P?150:178,P?3:2),il=c.sz*1.0,nL=c.li.length,yc=P?-110:-66,hb=.92*c.sz,wb=hb*RC,t0=38.62,dt=.030,part=S(t,41,41.3);let i=0,xc=-larg('n',c.li[0])*c.sz/2,yl=yc-(nL-1)*il/2;
  c.li.forEach((l,k)=>{const xs=mes('n',l),x0=-larg('n',l)*c.sz/2,y=yc+(k-(nL-1)/2)*il;let w=0,vu=false;for(let j=0;j<l.length;j++){const u=S(t,t0+(i+j)*dt,t0+(i+j)*dt+.16);if(u<=0)break;vu=true;w+=(xs[j+1]-xs[j])*exo(u)}
    if(vu&&part<1){if(part>0)lettres(l,x0,y+.32*c.sz,c.sz,'n',CREME,0,j=>{const lx=x0+xs[j]*c.sz,u=in2(part);return{x:lx*u*2.2+(H(j+k*20)-.5)*300*u,y:(y-40)*u*3-u*260,r:(H(j*3+k)-.5)*5*u,a:1-u}});else dans(()=>g.rect(x0-60,y-c.sz,w*c.sz+63,2*c.sz),()=>ecris(l,x0,y+.32*c.sz,c.sz,'n',CREME))}
    if(vu){xc=x0+w*c.sz+.055*c.sz+wb/2;yl=y}i+=l.length+1});
  touche(t,39.3,iENTREE2,true);
  // le curseur se plie en coche
  const V=back(S(t,41.02,41.3),1.5)*(1-io(S(t,41.6,41.92))),F=tailleC(),Lg=P?580:560,Ep=84,C={x:-96,y:P?150:190},an=40*PI/180,lx=C.x+Math.sin(an)*Lg/2,ly=C.y-Math.cos(an)*Lg/2,fin=t>41.5;
  const p0=fin?{x:0,y:0,w:.92*F*RC,h:.92*F}:{x:xc,y:yl,w:wb,h:hb},vis=t>=41||t<t0+TR.length*dt+.2||blink(h_),X=M(p0.x,lx,V),Y=M(p0.y,ly,V),hh=M(p0.h,Lg,V)/2,aa=an*V,bx=X-Math.sin(aa)*hh,by=Y+Math.cos(aa)*hh,pc=back(S(t,41.14,41.34),1.8)*(1-S(t,41.56,41.68)),L2=225*pc;
  if(vis){g.strokeStyle=CREME;g.lineWidth=M(p0.w,Ep,V);g.lineJoin='miter';g.lineCap='butt';g.beginPath();if(L2>1){g.moveTo(bx-L2*Math.sin(48*PI/180),by-L2*Math.cos(48*PI/180));g.lineTo(bx,by)}else g.moveTo(bx,by);g.lineTo(X+Math.sin(aa)*hh,Y-Math.cos(aa)*hh);g.stroke()}
  if(t>41.02&&t<41.6){g.strokeStyle=CREME;g.lineWidth=40*(1-S(t,41.04,41.5))**2;if(g.lineWidth>.4){g.beginPath();g.arc(0,0,180+exo(S(t,41.04,41.6))*900,0,2*PI);g.stroke()}}}

/* ---------- 10. le temps gagné : la semaine se vide de ses corvées, puis se remplit autrement ---------- */
const TV='Le temps gagné ?',tailleC=()=>Math.min(232,(2*A-140)/(larg('n',TV)+.15)),LAV='#A9B6FF';
const JOURS=['Lun','Mar','Mer','Jeu','Ven'],PROD=['Clients','Projets','Ventes','Idées'],NP=[1,2,2,3,4];
const FAIRE=[[['Mails',.20],['Relances',.30],['Saisie',.24]],[['Factures',.34],['Mails',.18],['Relances',.22]],[['Devis',.28],['Saisie',.26],['Mails',.20]],[['Relances',.26],['Factures',.30],['Mails',.18]],[['Saisie',.22],['Devis',.32],['Relances',.20]]];
const SAVOIR=[['Poser une','consigne'],['Vérifier','la source'],['Créer ses','modèles'],['Créer un','assistant'],['Former un','collègue']];
export const SEM={monte:47.45,vide:48.42,pose:[50,50.5,51,51.5,52],prod:52.5,marche:[53,53.5,54,54.5,55],part:55.98,fin:56.5};
// une heure libre : une horloge qui tourne
function horloge(x,y,r,k,T){if(k<=0)return;const a=T*7;g.save();g.translate(x,y);g.scale(k,k);g.strokeStyle=CREME;g.lineWidth=r*.18;g.lineCap='round';g.beginPath();g.arc(0,0,r,0,2*PI);g.moveTo(0,0);g.lineTo(Math.sin(a)*r*.60,-Math.cos(a)*r*.60);g.moveTo(0,0);g.lineTo(Math.sin(a/6)*r*.40,-Math.cos(a/6)*r*.40);g.stroke();g.restore()}
const cochee=(x,y,s,c)=>{g.save();g.strokeStyle=c;g.lineWidth=s*.24;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(x-s*.5,y+s*.02);g.lineTo(x-s*.12,y+s*.40);g.lineTo(x+s*.55,y-s*.42);g.stroke();g.restore()};
// un titre dont le mot-clé reste sélectionné, dans la couleur des blocs dont il parle ; il = écart entre deux étages, 0 pour une ligne
function titreCle(T,t0,tf,pre,mot,cf,ct,sz,x,y,il,cur){const e=in2(S(T,tf-.18,tf));if(T<t0||e>=1)return;const dt=.03,q=mes('n',pre),lp=q[pre.length]*sz,pad=.17*sz,wb=larg('n',mot)*sz+2*pad,hb=1.14*sz,tm=t0+pre.length*dt,k=exo(S(T,tm,tm+.42)),tot=lp+.26*sz+wb,xp=x??(il?-lp/2:-tot/2),xm=il?(x??-wb/2):xp+lp+.26*sz,ym=y+il;
  let w=0;for(let j=0;j<pre.length;j++)w+=(q[j+1]-q[j])*exo(S(T,t0+j*dt,t0+j*dt+.16));
  g.save();g.globalAlpha=1-e;g.translate(0,-e*90);dans(()=>g.rect(xp-20,y-sz,w*sz+24,2*sz),()=>ecris(pre,xp,y+.32*sz,sz,'n',CREME));
  if(k>0)dans(()=>g.rect(xm,ym-hb/2,wb*k,hb),()=>{g.fillStyle=cf;g.fillRect(xm,ym-hb/2,wb,hb);ecris(mot,xm+pad,ym+.325*sz,sz,'n',ct)});
  if(cur&&(k<1||blink(T)))barre(k>0?xm+wb*k+hb*RC*.55:xp+w*sz+.09*sz,k>0?ym:y,hb*RC*.8,k>0?hb:.92*sz,CREME);g.restore()}
function semaine(T){fond(BLEU);
  const cw=P?160:240,ga=P?12:20,H0=P?820:470,yb=P?570:352,tz=P?28:32,hs=P?.30:.34,h1=P?.046:.066,gp=7,pf=P?[.14,.21,.32,.45,.60]:[.16,.28,.44,.66,.94],X=i=>(i-2)*(cw+ga),fuite=in3(S(T,SEM.part,SEM.part+.44)),yT=P?-480:-272,
    haut=(i,po=1)=>yb-(M(.16,pf[i],po)+h1+hs)*H0-2*gp;                      // le sommet de la colonne i
  // la question, puis la réponse
  if(T<49.26){const F=tailleC(),Ft=P?F:104,k=io(S(T,47.32,47.82)),W0=larg('n',TV)*F,x0=-(W0+.055*F+.92*F*RC)/2,sel=exo(S(T,48.98,49.16));g.save();g.translate(0,yT*k);g.scale(M(1,Ft/F,k),M(1,Ft/F,k));ligne(TV,T,46.52,.042,F,CREME,CREME);
    if(sel>0){const L=(W0+.10*F)*sel;g.fillStyle=CREME;g.fillRect(x0-.05*F,-.46*F,L,.96*F);dans(()=>g.rect(x0-.05*F,-.46*F,L,.96*F),()=>ecris(TV,x0,.32*F,F,'n',BLEU))}g.restore()}
  else if(T<SEM.prod)titreCle(T,49.26,SEM.prod+.02,'Réinvesti en','compétences',CREME,BLEU,P?112:100,null,P?-580:yT,P?122:0,true);
  else titreCle(T,SEM.prod+.02,SEM.part+.24,'Et en','productivité',LAV,ENCRE,P?112:94,P?null:-A+92,P?-580:-314,P?122:106,T<53.3);
  for(let i=0;i<5;i++){const r=exo(S(T,SEM.monte+i*.06,SEM.monte+.5+i*.06));if(r<=0)continue;const x=X(i),c=io(S(T,SEM.vide+i*.13,SEM.vide+.28+i*.13)),tp=SEM.pose[i],tl=SEM.marche[i],po=back(S(T,tl-.32,tl+.05),1.5),ec=T>=tp?Math.exp(-9*(T-tp))*Math.cos(25*(T-tp)):0,ret=S(T,SEM.prod,SEM.prod+.3);
    g.save();g.translate(0,(1-r)*(B+H0)+fuite*(H0*1.7+260)*(1+.12*i));
    if(ret<1){g.save();g.globalAlpha=1-ret;boite(x,yb-H0/2,cw,H0,20,'rgba(11,13,18,.15)');g.restore()}
    let y=yb;const bloc=(h,cf,ct,li,sz,al=1)=>{if(h<3)return;g.save();g.globalAlpha*=al;boite(x,y-h/2,cw,h,Math.min(14,h/2),cf);const n=li.length,il=sz*1.16;if(h>n*il+6)li.forEach((l,j)=>ecris(l,x,y-h/2+(j-(n-1)/2)*il+.345*sz,sz,'b',ct,.5));g.restore();y-=h};
    // le vrai travail, qui grandit à la fin
    const hp=M(.16,pf[i],po)*H0,n=po>.35?NP[i]:1,hu=(hp-gp*(n-1))/n;for(let j=0;j<n;j++){bloc(hu,LAV,ENCRE,[PROD[j]],tz);if(j<n-1)y-=gp}y-=gp;
    // les corvées : elles se tassent en une seule ligne, qui tourne toute seule
    if(c<1)for(const[l,p]of FAIRE[i]){bloc((p*H0-gp)*(1-c),'rgba(11,13,18,.46)','rgba(250,246,234,.94)',[l],tz,1-S(c,.75,1));y-=gp*(1-c)}
    if(c>.3){const h=h1*H0*S(c,.3,1),q=back(S(T,SEM.vide+.2+i*.13,SEM.vide+.42+i*.13),2.4),yc=y-h/2;boite(x,yc,cw,h,Math.min(14,h/2),'rgba(11,13,18,.46)');if(q>0){const l='tourne seul',s=22,lw=P?0:larg('b',l)*s+12,z=P?24:20;g.save();g.translate(x-lw/2,yc);g.scale(q,q);cochee(0,0,z,CREME);g.restore();if(lw&&c>=1)ecris(l,x-lw/2+z*.5+12,yc+.34*s,s,'b',CREME)}y-=h+gp}
    // la place libérée
    const li=S(T,SEM.vide+.24+i*.13,SEM.vide+.44+i*.13)*(1-S(T,tp-.05,tp+.02));if(li>0){const y1=yb-H0,h=y-y1,ym=(y+y1)/2;g.save();g.globalAlpha=li;g.strokeStyle='rgba(250,246,234,.62)';g.lineWidth=3.4;g.setLineDash([13,11]);g.lineDashOffset=-T*26;g.beginPath();g.roundRect(x-cw/2+3,y1+3,cw-6,h-6,14);g.stroke();g.restore();horloge(x,ym,P?34:40,back(S(T,SEM.vide+.28+i*.13,SEM.vide+.55+i*.13),2.2)*(1-S(T,tp-.05,tp+.02)),T+i*.7)}
    // ce qu'on apprend tombe dedans
    const u=S(T,tp-.30,tp);if(u>0){const h=hs*H0,yy=M(-B-h-200,y,in2(u)),sz=P?31:39;g.save();g.translate(x,yy);g.scale(1+.09*ec,1-.13*ec);if(u<1||T<tp+.4)boite(6,-h/2+14,cw,h,16,'rgba(4,8,18,.18)');boite(0,-h/2,cw,h,16,CREME);SAVOIR[i].forEach((l,j)=>ecris(l,0,-h/2+(j-.5)*sz*1.14+.345*sz,sz,'n',BLEU,.5));g.restore();
      const o1=S(T,tp,tp+.34);if(o1>0&&o1<1){g.save();g.globalAlpha=(1-o1)*.9;for(let j=0;j<8;j++){const s=j<4?-1:1,a=(j%4)*.32-.5;trait(x+s*(cw/2+10+exo(o1)*54),y+a*60,30*(1-o1),6,s*a*50,CREME)}g.restore()}}
    g.restore();
    // les jours deviennent des semaines
    const f=S(T,SEM.prod+i*.05,SEM.prod+.3+i*.05),l=f<.5?JOURS[i]:P?`S${i+1}`:`Semaine ${i+1}`;g.save();g.globalAlpha=S(T,SEM.monte+.26+i*.06,SEM.monte+.5+i*.06)*(1-S(fuite,0,.3))*.92;g.translate(x,yb+(P?50:44));g.scale(1,Math.abs(Math.cos(f*PI)));ecris(l,0,10,P?32:30,'b',CREME,.5);g.restore()}
  // le curseur monte les marches
  const hc=P?92:88,wc=hc*.15,pt=i=>[X(i),haut(i)-hc/2-7],dep=[-A-90,haut(0)-190];if(T>SEM.prod+.12){let x,yy,a=0,sq=0;const m=SEM.marche;let i=-1;while(i<4&&T>=m[i+1])i++;
    const arc=(j,u)=>{const p=j<0?dep:pt(j),q=pt(j+1);return[M(p[0],q[0],u),M(p[1],q[1],u)-Math.sin(u*PI)*(P?66:66)]};
    // la trace de ses bonds
    g.save();g.globalAlpha=1-S(T,SEM.part,SEM.part+.2);for(let j=0;j<4;j++)for(let k=1;k<10;k++){const u=k/10,tj=M(m[j]+.08,m[j+1],u);if(T>tj){const[xx,y2]=arc(j,u);rond(xx,y2+hc/2-4,(P?5:5.5)*back(S(T,tj,tj+.2),2),CREME)}}g.restore();
    if(i<4){const t0=i<0?SEM.prod+.12:m[i]+.08,u=S(T,t0,m[i+1]);[x,yy]=arc(i,u);a=Math.sin(u*PI)*.5}else[x,yy]=pt(4);
    if(i>=0){const q=T-m[i];sq=Math.exp(-11*q)*Math.cos(24*q)*.28}
    const F=tailleE(),z=io(S(T,SEM.part,SEM.fin-.04));x=M(x,0,z);yy=M(yy,0,z)-Math.sin(z*PI)*70;const h=M(hc*(1-sq),.92*F,z),w=M(wc*(1+sq*1.4),.92*F*RC,z);barre(x,yy+(h<hc?(hc-h)/2*(1-z):0),w,h,CREME,a);
    const o2=S(T,m[4],m[4]+.6);if(o2>0&&o2<1){const[xx,y2]=pt(4);g.save();g.strokeStyle=CREME;g.lineWidth=34*(1-o2)**2;if(g.lineWidth>.4){g.beginPath();g.arc(xx,y2,40+exo(o2)*560,0,2*PI);g.stroke()}for(let k=0;k<14;k++){const b=k/14*2*PI,d=70+exo(o2)*(150+H(k)*120);trait(xx+Math.cos(b)*d,y2+Math.sin(b)*d,46*(1-o2),8,b*180/PI,k%2?LAV:CREME)}g.restore()}}}

/* ---------- 11. et ça change quoi pour elles ---------- */
const TH='Vos équipes ?',tailleE=()=>Math.min(200,(2*A-120)/(larg('n',TH)+.15)),TI=()=>P?[['Plus',0],['compétentes,',0],['plus',1],['productives.',1]]:[['Plus compétentes,',0],['plus productives.',1]];
function equipes(T){fond(BLEU);const F=tailleE();if(T<57.34){ligne(TH,T,56.54,.034,F,CREME,CREME);return}if(T<57.54){gomme(TH,57.34+(T-57.34)*2.1,57.34,F,CREME,CREME,BLEU);return}
  const L=TI(),sz=Math.min(P?128:172,(2*A-(P?96:150))/Math.max(...L.map(l=>larg('n',l[0])+.12))),il=sz*1.02,dt=.025,t0=57.56,hb=.92*sz,wb=hb*RC,e=io(S(T,59.26,59.48)),nL=L.length;let n=0,xc=0,yl=0;
  L.forEach(([l,c],k)=>{const xs=mes('n',l),x0=-xs[l.length]*sz/2,y=(k-(nL-1)/2)*il;let w=0,vu=false;for(let j=0;j<l.length;j++){const u=S(T,t0+(n+j)*dt,t0+(n+j)*dt+.16);if(u<=0)break;vu=true;w+=(xs[j+1]-xs[j])*exo(u)}n+=l.length+1;if(!vu)return;xc=x0+w*sz+.055*sz+wb/2;yl=y;dans(()=>g.rect(M(x0-60,0,e),y-sz,M(w*sz+63,0,e),2*sz),()=>ecris(l,x0,y+.32*sz,sz,'n',c?LAV:CREME))});
  if(T<t0+n*dt+.2||blink(T)||e>0)barre(M(xc,0,e),M(yl,0,e),wb,hb,CREME)}

/* ---------- 11 bis. et dans six mois ? le doute, la réponse, puis un an de rendez-vous avec la même personne ---------- */
const TN=()=>P?['Et dans','six mois ?']:['Et dans six mois ?'],TO=()=>P?['On est','toujours là.']:['On est toujours là.'],SUITE=[['Jour',1,15,['On fait le bilan','avec vous.']],['Mois',1,2,['Un logiciel change ?','On corrige.']],['Mois',3,6,['Un besoin évolue ?','On adapte.']]];
const tailleL=(L,mx)=>Math.min(mx,(2*A-(P?96:150))/Math.max(...L.map(l=>larg('n',l)+.15)));
// des lignes tapées l'une après l'autre ; tb(i) dit de combien chaque lettre s'affaisse
function tapees(T,L,t0,dt,sz,c,cb,yc=0,tb=null){const il=sz*1.02,hb=.92*sz,wb=hb*RC,nL=L.length;let n=0,xc=0,yl=yc-(nL-1)/2*il,vu=false;
  L.forEach((l,k)=>{const xs=mes('n',l),x0=-(xs[l.length]*sz+.055*sz+wb)/2,y=yc+(k-(nL-1)/2)*il;let w=0,la=false;
    for(let j=0;j<l.length;j++){const u=S(T,t0+(n+j)*dt,t0+(n+j)*dt+.16);if(u<=0)break;la=true;w+=(xs[j+1]-xs[j])*exo(u);
      if(tb&&l[j]!==' '){const q=tb(n+j);g.save();g.globalAlpha*=exo(u);g.translate(x0+(xs[j]+xs[j+1])/2*sz,y+q*sz*(.16+.34*H(n+j+4)));g.rotate((H(n+j+9)-.5)*.62*q);ecris(l[j],0,.32*sz,sz,'n',c,.5);g.restore()}}
    n+=l.length+1;if(!la)return;vu=true;xc=x0+w*sz+.055*sz+wb/2;yl=y;if(!tb)dans(()=>g.rect(x0-sz,y-2*sz,w*sz+sz+.03*sz,4*sz),()=>ecris(l,x0,y+.32*sz,sz,'n',c))});
  if(cb&&(!vu||T<t0+n*dt+.2||blink(T)))barre(xc,yl,wb,hb,cb);return[xc,yl,wb,hb]}
// le mur : douze cases, un mois par case
const caseM=i=>{const c=P?3:4,r=P?4:3,w=P?264:292,h=P?236:164.25,x=P?14:16,y=P?216:114;return[(i%c-(c-1)/2)*(w+x),y+((i/c|0)-(r-1)/2)*(h+x),w,h]};
const POSEM=[.75,1,1.25,1.5,1.75,2].map(x=>MUR+x),SEUL=MUR+2,TS=()=>P?['Un seul interlocuteur,','sur la durée.']:['Un seul interlocuteur, sur la durée.'];
function image(im,x,y,w,h,z=1){if(!im)return;g.imageSmoothingQuality='high';g.drawImage(im,x-w*z/2,y-h*z/2,w*z,h*z)}
function encoche(x,y,w,h,n,k){if(k<=0)return;const s=P?30:25,l=`Mois ${n}`,lw=(larg('b',l)*s+26)*k,lh=s*1.62;dans(()=>g.rect(x-w/2-1,y+h/2-lh,lw,lh+1),()=>{g.fillStyle=BLEU;g.beginPath();g.roundRect(x-w/2-20,y+h/2-lh,lw+20,lh+20,9);g.fill();ecris(l,x-w/2+9,y+h/2-lh*.24,s,'b',CREME)})}
function case_(i,x,y,w,h,k,iso,T,t0){const im=o.mur?.(i),z=1.07-.07*out(S(T,t0,t0+2.2));if(k<=0)return;const W=w*k,Hh=h*k;
  dans(()=>g.roundRect(x-W/2,y-Hh/2,W,Hh,10*k),()=>{if(im){image(im[0],x,y,W,Hh,z);if(iso>0){g.globalAlpha=iso;image(im[1],x,y,W,Hh,z);g.globalAlpha=1}}else{g.fillStyle=CREME;g.fillRect(x-W/2,y-Hh/2,W,Hh)}});encoche(x,y,W,Hh,i+1,S(k,.8,1))}
function mur(T){const q=io(S(T,MUR,MUR+.62)),fin=S(T,LOGO-.62,LOGO-.06),[x5,y5,w5,h5]=caseM(5);fond(BLEU);etapes(T,3,RESTE,'bleu');
  // les mois à venir : des places réservées
  for(let i=6;i<12;i++){const[x,y,w,h]=caseM(i),a=S(T,MUR+.30+.04*(i-6),MUR+.62+.04*(i-6))*(1-S(T,POSEM[i-6],POSEM[i-6]+.14));if(a>0){g.save();g.globalAlpha=.55*a;g.strokeStyle=CREME;g.lineWidth=2.6;g.setLineDash([11,9]);g.beginPath();g.roundRect(x-w/2+2,y-h/2+2,w-4,h-4,10);g.stroke();g.restore()}}
  for(let i=0;i<12;i++){if(i===5)continue;const[x,y,w,h]=caseM(i),t0=i<5?MUR+.20+.055*(4-i):POSEM[i-6]-.06,k=back(S(T,t0,t0+(i<5?.34:.26)),i<5?1.2:2)*(1-in3(S(fin,.05*(11-i)*.6,.05*(11-i)*.6+.55))),c=i%(P?3:4);case_(i,x,y,w,h,k,io(S(T,SEUL+.03*c,SEUL+.30+.03*c)),T,t0)}
  // la photo en cours rétrécit et prend sa place, au sixième mois
  {const e=1-in3(S(fin,.16,.71)),w=M(2*A+4,w5,q)*e,h=M(2*B+4,h5,q)*e,x=M(0,x5,q),y=M(0,y5,q),im=o.photo?.(T),R=o.six||[0,0,1,1],iso=io(S(T,SEUL+.03,SEUL+.33));if(e>0){
    dans(()=>g.roundRect(x-w/2,y-h/2,w,h,10*q),()=>{if(q<1&&im){const iw=im.width||im.videoWidth,ih=im.height||im.videoHeight,X=M(0,R[0],q),Y=M(0,R[1],q),Wd=M(1,R[2],q),Hd=M(1,R[3],q);g.imageSmoothingQuality='high';g.drawImage(im,X*iw,Y*ih,Wd*iw,Hd*ih,x-w/2,y-h/2,w,h)}
      const m=o.mur?.(5);if(m){const a=S(q,.80,1);if(a>0){g.globalAlpha=a;image(m[0],x,y,w,h);if(iso>0){g.globalAlpha=iso;image(m[1],x,y,w,h)}g.globalAlpha=1}}else if(!im){g.fillStyle=CREME;g.fillRect(x-w/2,y-h/2,w,h)}
      if(q<.9){const L=1-S(q,0,.3);if(L>0){g.globalAlpha=L;voileJour();g.globalAlpha=1}etapes(T,3,RESTE,'jour')}});
    encoche(x,y,w,h,6,S(T,MUR+.50,MUR+.72)*(1-S(fin,.1,.3)))}}
  // le compteur des mois, puis la promesse
  const yt=P?-462:-226,L=TS(),sz=P?Math.min(92,(2*A-86)/(larg('n',L[0])+.15)):Math.min(84,1216/(larg('n',L[0])+.15));
  if(T<SEUL+.02){const a=S(T,MUR+.42,MUR+.66);if(a>0){const n=6+POSEM.filter(t=>T>=t-.02).length,s=`Mois ${n}.`,F=P?146:100,w=larg('n','Mois 12.')*F+.4*F,h=1.12*F;dans(()=>g.rect(-w/2,yt-h/2,w*exo(a),h),()=>{g.fillStyle=CREME;g.fillRect(-w/2,yt-h/2,w,h);ecris(s,0,yt+.325*F,F,'n',BLEU,.5)})}}
  else{let c;const x1=fin>0?M(A,-A-9,exo(S(fin,0,.8))):A+9;dans(()=>g.rect(-A-9,-B-9,x1+A+9,2*B+18),()=>{c=tapees(T,L,SEUL+.04,.032,sz,CREME,fin>0?null:CREME,yt)});
    if(fin>0){const F0=P?Math.min(262,(2*A-120)/2.72):330,e=io(fin),hb=.94*F0;
      barre(M(c[0],.03*F0,e),M(c[1],(P?-118:-92)-.19*F0,e)-Math.sin(e*PI)*(P?0:40),M(c[2],hb*RC,e),M(c[3],hb,e),CREME)}}}
function reste(T){const t=T-RESTE;
  if(T<PHOTOS){
    if(T<REP+.5){fond(BLEU);const n=out(S(T,RESTE,RESTE+.30));if(n>0){g.globalAlpha=n;fond(ENCRE);g.globalAlpha=1}signe(CREME);const L=TN(),F=tailleL(L,P?196:200);
      tapees(T,L,RESTE+.10,.034,F,CREME,T<REP-.10?CREME:null,0,T>RESTE+.92?i=>in2(S(T,RESTE+.95+H(i)*.35,RESTE+1.75+H(i)*.35)):null)}
    // la réponse : une pression sur Entrée, et le bleu revient
    const r=S(T,REP-.10,REP+.42);if(r>0){if(T<REP+.5)rond(0,0,exo(r)*Math.hypot(A,B)*1.06,BLEU);else fond(BLEU);const L=TO(),F=tailleL(L,P?196:200);if(T>=REP)tapees(T,L,REP+.06,.034,F,CREME,CREME);else barre(0,0,.92*F*RC*(1+S(T,REP-.10,REP)),.92*F*(1-.3*S(T,REP-.10,REP)),CREME);etapes(T,3,REP+.12,'bleu',T<REP+.6?1:0)}
    return}
  if(T>=MUR){mur(T);return}
  const L=photo(T);voileJour();const gu=L(1),i=T<MOIS[1]?0:T<MOIS[2]?1:2,t0=MOIS[i],d=SUITE[i],fin=i===2?MUR:MOIS[i+1];etapes(T,3,RESTE,'jour');
  const s=`${d[0]} ${Math.round(M(d[1],d[2],out(S(T,t0,t0+.45))))}.`;
  chapitre(T,t0+(i?-.18:.46),fin+(i<2?9:-.04),s,d[3]);
  if(i===0&&T<PHOTOS+.85)arrivee(T,PHOTOS,gu[0],gu[1]-10,B+40,P?330:420)}

const Z1=()=>Math.min(76,1490/larg('i',PROMESSE));   // la signature sur une seule ligne
/* ---------- 12. sa place ---------- */
export function logo(t,poster){const F=P?Math.min(262,(2*A-120)/2.72):330,xs=mes('l','axem'),wa=xs[4]*F,si=.4*F,xI=wa+.055*F+.08*si,tot=xI+.99*si,yb=.13*F,y0=(P?-118:-92)-(poster?(P?190:290)*io(S(t,58.35,60.8)):0),hb=.94*F,wb=hb*RC;
  let w=0;for(let i=0;i<4;i++)w+=(xs[i+1]-xs[i])*exo(S(t,54+i*.125,54.2+i*.125));w*=F;const plein=io(S(t,54.7,55.3)),cur=w>0?w+.03*F+wb:wb,X=-M(cur,tot,plein)/2;
  if(w>0)dans(()=>g.rect(X-F,-B*3,w+F+(t>54.7?200:0),B*6),()=>ecris('axem',X,y0+yb,F,'l',CREME));
  // le saut
  const u=S(t,54.84,55.1),an=Math.sin(S(t,54.7,54.86)*PI),yI=y0+yb-1.05*si-.36*si,xi=X+xI+.127*si,x1=X+w+.03*F+wb/2,yc=y0-.19*F+.0*F,la=t>55.1?Math.exp(-11*(t-55.1))*Math.cos(30*(t-55.1)):0;
  const bx=M(x1,xi,out(u)),by=M(yc,yI,io(u))-Math.sin(u*PI)*.42*F,bh=M(hb*(1-.3*an),.72*si,io(u))*(1-.34*la),bw=M(wb*(1+.5*an),.154*si,io(u))*(1+.5*la),off=(hb-bh)*.5*(u<=0?an:0);
  barre(bx,by+off+(la*.1*si),bw,bh,CREME,u>0&&u<1?u*PI:0);
  const ka=back(S(t,55.35,55.6),2.6);if(ka>0){g.save();g.translate(X+xI+.254*si+.36*si,y0+yb-1.05*si-.36*si);g.scale(ka,ka);ecris('A',-.368*si,.36*si,si,'b',CREME);g.restore()}
  if(poster&&!P){const k=io(S(t,58.95,60.35)),ky=io(S(t,58.6,59.35)),L3=PROMESSE3,z0=Z1(),z=M(z0,116,k),y1=y0+yb+M(.5*F,172,k),tot=larg('i',PROMESSE)*z0;let pre='';L3.forEach((l,i)=>{ecris(l,M(-tot/2+larg('i',pre)*z0,-larg('i',l)*z/2,k),y1+i*z*ky*1.02,z,'i',CREME);pre+=l+' '});
    const f=S(ky,0,.5),h=S(k,.55,1),ym=y0+yb+.5*F+106;g.save();const al=g.globalAlpha;if(f<1){g.globalAlpha=al*(1-f);METIER.forEach((l,i)=>ecris(l,0,ym+i*61,50,'b',CREME,.5))}if(h>0){g.globalAlpha=al*h;METIER3.forEach((l,i)=>ecris(l,0,y1+2*z*1.02+126+i*79,65,'b',CREME,.5))}g.restore()}
  else{const c=P?{li:PROMESSE3,sz:Math.min(92,790/Math.max(...PROMESSE3.map(l=>larg('i',l))))}:couper(PROMESSE,'i',(P?900:1600)-110,P?90:76,P?2:1);c.li.forEach((l,j)=>{const y=y0+yb+(P?.62:.5)*F+j*c.sz*1.02;dans(()=>g.rect(-A,y-c.sz*.9,2*A,c.sz*1.25),()=>lettres(l,0,y,c.sz,'i',CREME,.5,i=>({y:(1-exo(S(t,55.95+(i+j*14)*.017,56.4+(i+j*14)*.017)))*c.sz*1.25})))});
  const ym=y0+yb+(P?.62:.5)*F+(c.li.length-1)*c.sz*1.02+(P?116:106),sm=P?52:50;(P?METIER3:METIER).forEach((l,k)=>{const y=ym+k*sm*1.22;dans(()=>g.rect(-A,y-sm*.95,2*A,sm*1.3),()=>ecris(l,0,y+(1-exo(S(t,56.75+k*.1,57.2+k*.1)))*sm*1.3,sm,'b',CREME,.5))});}
  // la seule chose à faire
  if(poster){const e=S(t,59.4,60.2);if(e>0){g.save();g.globalAlpha*=e;const u=P?.86:1,w=(larg('b','Premier échange offert')*58+110)*u,y=B-(P?330:372)*u;boite(0,y,w,132*u,66*u,CREME);ecris('Premier échange offert',0,y+20*u,58*u,'b',BLEU,.5);ecris('axem-ia.fr',0,B-(P?150:158)*u,96*u,'b',CREME,.5);g.restore()}}}
const s12=t=>{fond(BLEU);logo(t)};

/* ---------- 13. le même abribus, le même homme ---------- */
// une notification de téléphone : la facture de Martin, celle du début, est payée
function virement(x,y,s,k,T){if(k<=0)return;const w=560,h=138,v=T<BLAGUE+.62?Math.sin((T-BLAGUE)*62)*.014*(1-S(T,BLAGUE+.2,BLAGUE+.62)):0;g.save();g.translate(x,y);g.scale(s*k,s*k);g.rotate(v);boite(4,16,w,h,36,'rgba(4,8,18,.42)');boite(0,0,w,h,36,CREME);boite(-w/2+69,0,90,90,24,BLEU);ecris('€',-w/2+69,22,64,'b',CREME,.5);ecris('Virement reçu',-w/2+136,-9,44,'b',ENCRE);ecris('Martin a réglé sa facture.',-w/2+136,40,33,'b','#4a4e5c');g.restore()}
function fin(T,t){const im=o.rue?.(T),p=o.pose?.(T)||[.42,.12,.58,.88,.36,.3,1];if(im)g.drawImage(im,-A,-B,2*A,2*B);else fond('#101a3a');
  // au départ, l'écran est dans l'affiche : même logo, même taille ; puis il grandit avec le recul
  const pl=P,z=P?M(1.0925,1.2,io(S(t,59.4,61.6))):M(.665,1.0,io(S(t,59.4,61.6)));surAffiche(p,()=>{fond(BLEU);const sv=[A,B,P];g.globalAlpha=T<RECULE+.5?1:entierDans(p,z*(pl?356:449)/1080);g.scale(z,z);A=540/z;B=900/z;P=pl;logo(t-1,true);[A,B,P]=sv});
  const w0=560,k=back(S(T,BLAGUE,BLAGUE+.3),1.8)*(1-S(T,CENTRE-.05,CENTRE+.2));if(k>0){const tx=(p[4]*2-1)*A,ty=(p[5]*2-1)*B,s=P?1.22:.86,x=P?0:cl(tx,-A+w0*s/2+24,A);virement(x,ty-(P?220:136)-(1-S(T,BLAGUE,BLAGUE+.3))*30,s,k,T)}}
// la marque reste là pendant qu'elle explique
const signe=c=>{if(!o.bulle)petitLogo(0,-B+(P?128:74),P?70:54,c,.5)};

/* ---------- le conducteur ---------- */
export function film(ctx,W,Hh,t,opt={}){g=ctx;o=opt;h_=opt.h??t;const u=opt.u||Math.min(W,Hh)/900;A=W/u/2;B=Hh/u/2;P=opt.P??(Hh>W*1.05);U=u;OX=W/2;OY=Hh/2;g.save();g.setTransform(u,0,0,u,W/2,Hh/2);
  if(t<ECOUTE)debut(t);else if(t<FORME)ecoute(t);else if(t<LECON)formation(t);else if(t<ENTREE1)lecon(t);else if(t>=RESTE&&t<LOGO)reste(t);
  else if(t>=BUREAU&&t<BUREAUFIN){bureau(t-DB);if(t<BUREAUFIN-1)etapes(t,2,BUREAU+.3,'nuit');chapitre(t,BUREAU+.34,BUREAU+2.1,'On configure.','Le répétitif tourne seul.')}
  else{const T=t,dc=T>=LOGO?D3:T>=BUREAUFIN?D2:DEC;t-=dc;h_-=dc;
    if(dc===DEC)s8(t);else if(dc===D2){if(t<38.6){fond(BLEU);naissance(t)}else if(t<42)s9(t);else if(T<SEM.fin)semaine(T);else equipes(T);if(t<42)etapes(T,2,BUREAU,'bleu');else signe(CREME)}
    else if(t<iRECULE)s12(t-1);else fin(T,t)}
  g.restore()}

// le logo seul, pour le broder sur un pull
export function dessineLogo(ctx,W,Hh,c){g=ctx;g.save();g.setTransform(1,0,0,1,0,0);const sz=W/(larg('l','axem')+.055+.4*1.07)*.96;petitLogo(W/2,Hh*.80,sz,c,.5);g.restore()}
