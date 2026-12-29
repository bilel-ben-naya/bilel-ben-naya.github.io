// Le bureau du patron, enseveli puis vide. Petit traceur de chemins : Embree pour les rayons, Open Image Denoise pour le grain.
// usage : ./bureau l|p L H ech sortie(-|dossier) t0 t1 pas   (heures du film)   -> images rgb24 sur la sortie, repères sur stderr
#include <embree4/rtcore.h>
#include <OpenImageDenoise/oidn.h>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <algorithm>
#include <sys/mman.h>
#include <fcntl.h>
#include <unistd.h>
#include <sys/stat.h>
#include <omp.h>
#include <immintrin.h>
using namespace std; typedef unsigned char u8; const float PI=3.14159265f;
struct V{float x,y,z;V(float a=0,float b=0,float c=0):x(a),y(b),z(c){}V operator+(V o)const{return{x+o.x,y+o.y,z+o.z};}V operator-(V o)const{return{x-o.x,y-o.y,z-o.z};}V operator*(float k)const{return{x*k,y*k,z*k};}V operator*(V o)const{return{x*o.x,y*o.y,z*o.z};}V&operator+=(V o){x+=o.x;y+=o.y;z+=o.z;return*this;}};
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static inline float len(V a){return sqrtf(dot(a,a));}static inline V nor(V a){return a*(1/max(1e-9f,len(a)));}static inline V mix(V a,V b,float k){return a+(b-a)*k;}static inline float mix(float a,float b,float k){return a+(b-a)*k;}
static inline float cl(float x,float a=0,float b=1){return x<a?a:x>b?b:x;}static inline float S(float t,float a,float b){return cl((t-a)/(b-a));}static inline float sm(float k){return k*k*(3-2*k);}static inline float sm5(float k){return k*k*k*(k*(6*k-15)+10);}
static float H(float n){float x=sinf(n*127.1f+311.7f)*43758.5453f;return x-floorf(x);}static float Hs(float n){return H(n)*2-1;}
struct Q{float w,x,y,z;};static Q ax(V a,float t){a=nor(a);float s=sinf(t/2);return{cosf(t/2),a.x*s,a.y*s,a.z*s};}static Q mul(Q a,Q b){return{a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z,a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w};}
static Q sl(Q a,Q b,float k){float d=a.w*b.w+a.x*b.x+a.y*b.y+a.z*b.z;if(d<0){b={-b.w,-b.x,-b.y,-b.z};}Q r={mix(a.w,b.w,k),mix(a.x,b.x,k),mix(a.y,b.y,k),mix(a.z,b.z,k)};float n=1/sqrtf(r.w*r.w+r.x*r.x+r.y*r.y+r.z*r.z);return{r.w*n,r.x*n,r.y*n,r.z*n};}
struct M3{V a,b,c;V operator*(V v)const{return a*v.x+b*v.y+c*v.z;}};static M3 mat(Q q){float x=q.x,y=q.y,z=q.z,w=q.w;return{{1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)},{2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)},{2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)}};}
// ---------- textures ----------
struct Tex{int w,h;const u8*d;};static vector<Tex> TX;static float LIN[256];
static V tex(int i,float u,float v){const Tex&t=TX[i];float x=cl(u)*t.w-.5f,y=cl(v)*t.h-.5f;x=cl(x,0,t.w-1.01f);y=cl(y,0,t.h-1.01f);int a=x,b=y;float f=x-a,g=y-b;const u8*p=t.d+(b*(size_t)t.w+a)*3,*q=p+t.w*3;float o[3];for(int c=0;c<3;c++)o[c]=(LIN[p[c]]*(1-f)+LIN[p[c+3]]*f)*(1-g)+(LIN[q[c]]*(1-f)+LIN[q[c+3]]*f)*g;return{o[0],o[1],o[2]};}
static const u8*carte(const char*f,size_t*n=0){int h=open(f,O_RDONLY);if(h<0){perror(f);exit(1);}struct stat s;fstat(h,&s);if(n)*n=s.st_size;return(const u8*)mmap(0,s.st_size,PROT_READ,MAP_PRIVATE|MAP_POPULATE,h,0);}
static void charge(const char*f){const u8*d=carte(f);int n=*(int*)d;const int*e=(const int*)(d+4);const u8*b=d+4+n*12;for(int i=0;i<n;i++)TX.push_back({e[i*3],e[i*3+1],b+(unsigned)e[i*3+2]});}
// ---------- maillages ----------
enum{PAPIER,BOIS,CORPS,MUR,VITRE,ECRAN,CERAM,METAL,BULBE,CLAVIER,TRANCHE};
struct Prim{int tex;u8 mat,lisse;float uv[8];V tint;V n[4];};
struct Mesh{vector<V> v;vector<Prim> p;void quad(V a,V b,V c,V d,int mat,V tint={1,1,1},int tx=-1,const float*uv=0,const V*n=0){v.push_back(a);v.push_back(b);v.push_back(c);v.push_back(d);Prim q;q.tex=tx;q.mat=mat;q.tint=tint;q.lisse=n!=0;static const float U[8]={0,0,1,0,1,1,0,1};memcpy(q.uv,uv?uv:U,32);if(n)for(int i=0;i<4;i++)q.n[i]=n[i];p.push_back(q);}
  // boîte : centre, demi-tailles, rotation ; dessus texturé si tx>=0
  void boite(V c,V h,Q q,int mat,V tint,int tx=-1,int mat2=-1,V tint2={1,1,1}){M3 m=::mat(q);auto P=[&](float x,float y,float z){return c+m*V(x*h.x,y*h.y,z*h.z);};if(mat2<0){mat2=mat;tint2=tint;}
    quad(P(-1,1,-1),P(1,1,-1),P(1,1,1),P(-1,1,1),mat,tint,tx);quad(P(-1,1,1),P(1,1,1),P(1,-1,1),P(-1,-1,1),mat2,tint2);quad(P(1,1,1),P(1,1,-1),P(1,-1,-1),P(1,-1,1),mat2,tint2);quad(P(-1,1,-1),P(-1,1,1),P(-1,-1,1),P(-1,-1,-1),mat2,tint2);quad(P(1,1,-1),P(-1,1,-1),P(-1,-1,-1),P(1,-1,-1),mat2,tint2);quad(P(-1,-1,1),P(1,-1,1),P(1,-1,-1),P(-1,-1,-1),mat2,tint2);}
  void tube(V a,V b,float r0,float r1,int n,int mat,V tint,bool dedans=false){V d=nor(b-a),u=nor(fabsf(d.y)<.9f?cross(d,V(0,1,0)):cross(d,V(1,0,0))),w=cross(d,u);float pe=(r0-r1)/max(.01f,len(b-a));for(int i=0;i<n;i++){float t0=2*PI*i/n,t1=2*PI*(i+1)/n;V e0=u*cosf(t0)+w*sinf(t0),e1=u*cosf(t1)+w*sinf(t1),N[4]={nor(e0+d*pe),nor(e1+d*pe),nor(e1+d*pe),nor(e0+d*pe)};if(dedans)for(V&x:N)x=x*-1;quad(a+e0*r0,a+e1*r0,b+e1*r1,b+e0*r1,mat,tint,-1,0,N);}}
  void disque(V c,V n,float r,int seg,int mat,V tint){n=nor(n);V u=nor(fabsf(n.y)<.9f?cross(n,V(0,1,0)):cross(n,V(1,0,0))),w=cross(n,u);for(int i=0;i<seg;i+=2){auto E=[&](int k){float t=2*PI*k/seg;return c+(u*cosf(t)+w*sinf(t))*r;};quad(c,E(i),E(i+1),E(i+2),mat,tint);}}};
// ---------- les papiers ----------
struct Item{int tx;float w,h,e;V p;Q q;V tint;int passe;float rel,dur;float g[8];bool ecran;};
static vector<Item> IT;static bool P;static float DX;
static const float TP[4]={20.5f,21.5f,22.5f,23.5f};
static const float TILT=16*PI/180;static const V CHARN(0,1.5f,-9.f);static V SN(0,sinf(TILT),cosf(TILT)),SU(0,cosf(TILT),-sinf(TILT)),SC=CHARN+SU*11.6f+SN*.45f;static const float EW=33.4f,EH=20.9f;
struct Pile{float x,z;float haut;};static Pile PL[4];static V MUG,LAMPE;
static void ajoute(int tx,float w,float h,float e,V p,Q q,int passe,float seed,bool ec=false){Item i;i.tx=tx;i.w=w;i.h=h;i.e=e;i.p=p;i.q=q;float t=.80f+.20f*H(seed*3.3f);i.tint=V(t,t*(.985f+.015f*H(seed)),t*(.95f+.05f*H(seed*7)));i.passe=passe;i.rel=0;i.dur=.62f+.16f*H(seed*5.1f);for(int k=0;k<8;k++)i.g[k]=Hs(seed*1.7f+k*13.1f);i.ecran=ec;IT.push_back(i);}
static void piles(){
  auto pile=[&](int k,float x,float z,int n,float ep,auto choix,float fou){float y=0,dx=0,dz=0;PL[k].x=x;PL[k].z=z;for(int i=0;i<n;i++){float s=k*1000+i*1.0f+3,f=(float)i/n;int c=choix(i,s);bool ch=c>=22&&c<=24;float e=ch?.55f+.7f*H(s*9):ep*(.6f+.9f*H(s*2.1f));dx+=Hs(s*1.3f)*.42f-dx*.03f;dz+=Hs(s*2.7f)*.38f-dz*.03f;float w=21,h=29.7f;if(ch){w=22.6f;h=31.2f;}if(c>=17&&c<=19){w=22;h=11;}float a=Hs(s*4.9f)*(.035f+.10f*powf(H(s*6.1f),6)*3)+(i>n-6?Hs(s*8.7f)*fou:0);ajoute(c,w,h,e,V(x+dx+Hs(s*5.5f)*.35f,y+e/2,z+dz+Hs(s*6.5f)*.35f),ax(V(0,1,0),a),k,s);y+=e;}PL[k].haut=y;};
  auto rel=[&](int i,float s){float r=H(s*11);return r<.07f?22+(int)(H(s*3)*3):r<.80f?6+(int)(H(s*5)*4):14+(int)(H(s*5)*3);};
  auto fac=[&](int i,float s){float r=H(s*11);return r<.085f?22+(int)(H(s*3)*3):r<.85f?(int)(H(s*5)*6):14+(int)(H(s*5)*3);};
  auto dev=[&](int i,float s){float r=H(s*11);return r<.08f?22+(int)(H(s*3)*3):r<.84f?10+(int)(H(s*5)*4):14+(int)(H(s*5)*3);};
  if(!P){pile(0,-62,12,72,.24f,rel,.35f);pile(1,-37,-19,165,.25f,fac,.25f);pile(2,38,-17,112,.25f,dev,.3f);}
  else{pile(0,-32,27,58,.24f,rel,.3f);pile(1,-33,-13,165,.25f,fac,.22f);pile(2,33,-13,112,.25f,dev,.26f);}
  // le courrier : un tas d'enveloppes
  {float x=P?32:64,z=P?28:13;PL[3].x=x;PL[3].z=z;float hs[7]={0};float mx=0;for(int i=0;i<104;i++){float s=5000+i;int c=i%7;static const float ox[7]={0,-13,12,-5,8,-16,17},oz[7]={0,5,-4,-9,9,-6,5};if(P&&(c==5||c==6))c=c-5;float e=.24f+.22f*H(s);float dx=ox[c]*(P?.7f:1)+Hs(s*2)*2.6f,dz=oz[c]+Hs(s*3)*2.2f;float y=hs[c]+(c?0:0);ajoute(17+(int)(H(s*7)*3),22,11,e,V(x+dx,y+e/2+.10f*c,z+dz),mul(ax(V(0,1,0),Hs(s*4)*(c?.9f:.35f)),ax(V(1,0,.4f),Hs(s*6)*.03f)),3,s);hs[c]+=e*(c?1.05f:1.25f);mx=max(mx,hs[c]);}PL[3].haut=mx;}
  // feuilles éparses : partout, jusque sur le clavier
  int n=P?46:74;float y0=.05f;for(int i=0;i<n;i++){float s=7000+i*1.37f;float x,z;int ess=0;bool ok;do{x=Hs(s+ess*.71f)*(DX-7);z=-26+H(s*2.3f+ess*.37f)*66;ess++;ok=!(fabsf(x)<29&&z<27&&z>-30)&&hypotf(x-MUG.x,z-MUG.z)>17&&hypotf(x-LAMPE.x,z-LAMPE.z)>20;for(int k=0;k<4&&ok;k++)if(fabsf(x-PL[k].x)<(k==3?24:16)&&fabsf(z-PL[k].z)<(k==3?17:20))ok=false;}while(!ok&&ess<60);if(!ok)continue;int k=x<0?(z>0?0:1):(z>0?3:2);float r=H(s*9);int c=k==0?6+(int)(H(s*5)*4):k==1?(r<.3f?20+(int)(H(s)*2):(int)(H(s*5)*6)):k==2?10+(int)(H(s*5)*4):(r<.5f?17+(int)(H(s*5)*3):14+(int)(H(s*5)*3));float w=21,h=29.7f;if(c>=17&&c<=19){w=22;h=11;}if(c==20||c==21){w=8;h=20;}ajoute(c,w,h,.05f,V(x,y0,z),ax(V(0,1,0),Hs(s*4.4f)*1.1f),k,s);y0+=.045f;}
  for(int i=0;i<4;i++){float s=7600+i;ajoute((int[]){0,6,12,3}[i],21,29.7f,.05f,V(Hs(s)*4+(i-1.5f)*3,1.72f+.05f*i,7+Hs(s*3)*2.5f+i*1.2f),ax(V(0,1,0),Hs(s*5)*.35f),(int[]){1,0,2,1}[i],s);}
  // devant, le long du bord
  for(int i=0;i<(P?5:9);i++){float s=7700+i,x=-(DX-14)+(2*DX-28)*(i+.5f)/(P?5:9)+Hs(s)*4;if(hypotf(x-MUG.x,33-MUG.z)<17)continue;int k=x<-DX*.4f?0:x<0?1:x<DX*.4f?2:3;ajoute((int[]){7,2,11,15}[k],21,29.7f,.05f,V(x,.9f+.05f*i,30+Hs(s*3)*5),mul(ax(V(0,1,0),Hs(s*5)*.6f),ax(V(1,0,0),.0f)),k,s);}
  if(P)for(int i=0;i<13;i++){float s=7900+i;int k=i%4;ajoute((int[]){8,3,12,15}[k],21,29.7f,.05f,V(Hs(s)*52,-73.6f+.06f*i,58+H(s*3)*46),ax(V(0,1,0),Hs(s*5)*1.3f),k,s);}   // il y en a jusque par terre
  // pense-bêtes collés à l'écran
  {const float bx[6]={-1,-1,1,1,-.45f,.5f},by[6]={.55f,-.25f,.62f,-.15f,1.02f,1.0f};Q qe=ax(V(1,0,0),PI/2-TILT);for(int i=0;i<6;i++){float s=7800+i;V p=SC+V(1,0,0)*(bx[i]*(EW/2+(i<4?1.6f:0)))+SU*(by[i]*EH/2+(i>=4?1.2f:0))+SN*(.35f+.04f*i);ajoute(25+i%4,7.4f,7.4f,.03f,p,mul(ax(SN,Hs(s)*.16f),qe),(int[]){0,1,2,3,1,2}[i],s,true);}}
  // l'ordre de départ : le dessus d'abord
  for(int k=0;k<4;k++){vector<int> o;for(size_t i=0;i<IT.size();i++)if(IT[i].passe==k)o.push_back(i);auto cle=[&](int i){const Item&a=IT[i];bool ep=a.p.y<2.2f&&a.e<.06f;return ep?PL[k].haut*H(i*3.1f):a.p.y;};sort(o.begin(),o.end(),[&](int a,int b){return cle(a)>cle(b);});for(size_t j=0;j<o.size();j++){float f=(float)j/o.size();IT[o[j]].rel=TP[k]+.02f+.62f*powf(f,.85f);}}}
static void papiers(Mesh&m,float T,float Tm){const Q q1=ax(V(1,0,0),PI/2-TILT);const V up=SU;
  for(size_t i=0;i<IT.size();i++){const Item&a=IT[i];float um=(Tm-a.rel)/a.dur;if(um>=1)continue;bool vol=um>0;float u=vol?cl((T-a.rel)/a.dur):0;V p=a.p;Q q=a.q;float k=1,b=0;
    if(vol){float e=u*u*(1.7f-.7f*u);V P0=a.p,P1=P0+V(a.g[0]*16-(P0.x*.10f),26+a.g[1]*11+14*(P0.y<8),10+a.g[2]*14),P2=SC+SN*(30+a.g[3]*9)+V(a.g[4]*17,a.g[5]*9+3,0),P3=SC+V(a.g[4]*8,0,0)+up*(a.g[5]*4.5f)+SN*.4f;float v=1-e;p=P0*(v*v*v)+P1*(3*v*v*e)+P2*(3*v*e*e)+P3*(e*e*e);
      q=sl(a.q,q1,sm(S(u,.12f,.86f)));float s=sinf(PI*u);q=mul(q,ax(V(a.g[6],a.g[2]*.5f,a.g[7]),s*(1.0f+1.3f*fabsf(a.g[1]))));k=mix(1.f,.22f,powf(S(u,.45f,1),1.6f));b=s*(.7f+.6f*a.g[3])*(a.g[7]>0?1:-1);}
    M3 r=mat(q);auto L=[&](float x,float y,float z){return p+r*V(x*k,y*k,z*k);};float w=a.w/2,h=a.h/2;
    if(!vol){float e=a.e/2;m.quad(L(-w,e,-h),L(w,e,-h),L(w,e,h),L(-w,e,h),PAPIER,a.tint,a.tx);if(a.e>.09f){V t=a.tint*(.70f+.30f*(a.g[0]*.5f+.5f));bool ch=a.tx>=22&&a.tx<=24;if(ch){V c=tex(a.tx,.5f,.9f);t=c;}int mt=ch?PAPIER:TRANCHE;m.quad(L(-w,e,h),L(w,e,h),L(w,-e,h),L(-w,-e,h),mt,t);m.quad(L(w,e,h),L(w,e,-h),L(w,-e,-h),L(w,-e,h),mt,t);m.quad(L(-w,e,-h),L(-w,e,h),L(-w,-e,h),L(-w,-e,-h),mt,t);}}
    else{const int n=6;float y=0,z=0;V g[7][2];float Y[7],Z[7],my=0,mz=0;for(int j=0;j<=n;j++){Y[j]=y;Z[j]=z;my+=y/7;mz+=z/7;float f=b*((j+.5f)/n-.5f)*2;y+=sinf(f)*a.h/n;z+=cosf(f)*a.h/n;}for(int j=0;j<=n;j++){g[j][0]=L(-w,Y[j]-my,Z[j]-mz);g[j][1]=L(w,Y[j]-my,Z[j]-mz);}for(int j=0;j<n;j++){float uv[8]={0,(float)j/n,1,(float)j/n,1,(j+1.f)/n,0,(j+1.f)/n};m.quad(g[j][0],g[j][1],g[j+1][1],g[j+1][0],PAPIER,a.tint,a.tx,uv);}}}}
// ---------- le décor ----------
static V LC,LN;static const float LR=6.2f;static int TBOIS,TCLAV,TVUE0,TVUE1;static const float WX=128,WY0=16,WY1=132,WZ=-74;
static void decor(Mesh&m){Q id={1,0,0,0};V bois(1,1,1),nav(.030f,.045f,.085f),gris(.42f,.44f,.48f),encre(.020f,.023f,.032f),creme(.86f,.80f,.68f);
  {V c(0,-1.9f,-1),h(DX,1.9f,43);m.boite(c,h,id,BOIS,bois,TBOIS,BOIS,V(.17f,.095f,.058f));}                                  // le plateau
  for(int s=-1;s<=1;s+=2)m.boite(V(s*(DX-6),-39,-2),V(2,35,36),id,MUR,V(.05f,.045f,.045f));
  m.quad(V(-400,-74,-80),V(400,-74,-80),V(400,-74,300),V(-400,-74,300),MUR,V(.115f,.082f,.066f));                        // le sol
  m.quad(V(-400,WY0,WZ),V(400,WY0,WZ),V(400,-74,WZ),V(-400,-74,WZ),MUR,nav);m.quad(V(-400,300,WZ),V(400,300,WZ),V(400,WY1,WZ),V(-400,WY1,WZ),MUR,nav);
  m.quad(V(-400,WY1,WZ),V(-WX,WY1,WZ),V(-WX,WY0,WZ),V(-400,WY0,WZ),MUR,nav);m.quad(V(WX,WY1,WZ),V(400,WY1,WZ),V(400,WY0,WZ),V(WX,WY0,WZ),MUR,nav);
  m.quad(V(-WX,WY1,WZ-6),V(WX,WY1,WZ-6),V(WX,WY0,WZ-6),V(-WX,WY0,WZ-6),VITRE);                                            // la fenêtre
  for(int i=-1;i<=1;i+=2)m.boite(V(i*WX/3,(WY0+WY1)/2,WZ-2),V(1.5f,(WY1-WY0)/2,2.4f),id,MUR,encre);m.boite(V(0,WY0-1,WZ+3),V(WX+4,1.4f,7),id,MUR,V(.10f,.11f,.14f));
  m.boite(V(0,.75f,3.f),V(17,.75f,12),id,CLAVIER,V(1,1,1),TCLAV,CORPS,gris);                                              // l'ordinateur
  {Q q=ax(V(1,0,0),PI/2-TILT);V c=SC-SN*.45f;m.boite(c,V(17.4f,.38f,11.5f),q,CORPS,encre);V u(1,0,0);V o=SC;float a=EW/2,b=EH/2;m.quad(o-u*a+SU*b,o+u*a+SU*b,o+u*a-SU*b,o-u*a-SU*b,ECRAN);}
  {V b=LAMPE;m.tube(b,b+V(0,1.6f,0),8.5f,8.0f,40,METAL,encre);m.disque(b+V(0,1.6f,0),V(0,1,0),8.0f,40,METAL,encre);V e=b+V(P?2:3,37,-1),f=LC-LN*8.5f;m.tube(b+V(0,1.6f,0),e,.62f,.62f,14,METAL,encre);m.tube(e,f,.62f,.62f,14,METAL,encre);m.tube(e-V(0,0,1.3f),e+V(0,0,1.3f),1.3f,1.3f,16,METAL,encre);
    m.tube(LC-LN*10.5f,LC-LN*8.f,2.2f,3.4f,30,METAL,encre);m.tube(LC-LN*8.f,LC+LN*1.2f,3.4f,9.4f,44,METAL,encre);m.tube(LC-LN*7.8f,LC+LN*1.2f,3.1f,9.1f,44,METAL,V(.75f,.70f,.60f),true);m.disque(LC-LN*2.2f,LN,4.2f,32,BULBE,V(1,1,1));}
  {V c=MUG;const float r=4.1f,h=9.2f;m.tube(c+V(0,.02f,0),c+V(0,h,0),r-.25f,r,44,CERAM,creme);m.tube(c+V(0,1,0),c+V(0,h,0),r-.55f,r-.35f,44,CERAM,creme,true);m.disque(c+V(0,h-1.5f,0),V(0,1,0),r-.40f,44,CERAM,V(.035f,.016f,.008f));for(int i=0;i<44;i++){float a=2*PI*i/44,b=2*PI*(i+1)/44;auto E=[&](float t,float R){return c+V(cosf(t)*R,h,sinf(t)*R);};m.quad(E(a,r-.35f),E(b,r-.35f),E(b,r),E(a,r),CERAM,creme);}
    for(int i=0;i<12;i++){auto A=[&](int k){float t=-PI/2+PI*k/12;return c+V(-(r-.1f)-cosf(t)*3.0f,h*.52f+sinf(t)*2.9f,0);};m.tube(A(i),A(i+1),.52f,.52f,10,CERAM,creme);}}
  {V c(P?-46:-84,.95f,P?33:-27);if(!P)m.boite(c,V(7.5f,.95f,10.5f),ax(V(0,1,0),.2f),CERAM,V(.022f,.075f,.78f),-1,TRANCHE,V(.85f,.83f,.78f));}}
// ---------- la scène Embree ----------
struct Geo{RTCGeometry g;float*vb,*vb1;unsigned*ib;size_t cap;unsigned id;};static RTCDevice dev;static RTCScene sc;static Geo GD,GS;static Mesh MS,MD,MD1;
static Geo cree(size_t cap,bool bouge=false){Geo o;o.cap=cap;o.vb1=0;o.g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_QUAD);if(bouge){rtcSetGeometryTimeStepCount(o.g,2);o.vb1=(float*)rtcSetNewGeometryBuffer(o.g,RTC_BUFFER_TYPE_VERTEX,1,RTC_FORMAT_FLOAT3,12,cap*4+4);}o.vb=(float*)rtcSetNewGeometryBuffer(o.g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,cap*4+4);o.ib=(unsigned*)rtcSetNewGeometryBuffer(o.g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT4,16,cap);for(size_t i=0;i<cap;i++)for(int k=0;k<4;k++)o.ib[i*4+k]=i*4+k;return o;}
static void pose(float*b,Mesh&m,size_t cap){size_t n=min(cap,m.p.size());memcpy(b,m.v.data(),n*48);for(size_t i=n*4;i<cap*4;i++){b[i*3]=0;b[i*3+1]=-9000;b[i*3+2]=0;}}static void met(Geo&o,Mesh&m,Mesh*m1=0){pose(o.vb,m,o.cap);rtcUpdateGeometryBuffer(o.g,RTC_BUFFER_TYPE_VERTEX,0);if(m1){pose(o.vb1,*m1,o.cap);rtcUpdateGeometryBuffer(o.g,RTC_BUFFER_TYPE_VERTEX,1);}rtcCommitGeometry(o.g);}
// ---------- lumière ----------
static float NUIT;static V AMB,LAMP,VUE,ECL,PLAF;static const u8*ECR;static int EN;static const int EWp=640,EHp=400;static Tex TE;static int TECR;
static V vue(float u,float v){if(!P)v=.04f+v*.70f;return tex(TVUE0,u,v)*(NUIT*2.0f)+tex(TVUE1,u,v)*((1-NUIT)*1.75f);}
static float ACI[1025];static float aces(float x){return cl((x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f));}static float inv(float y){float a=0,b=12;for(int i=0;i<40;i++){float m=(a+b)/2;(aces(m)<y?a:b)=m;}return a;}
static V ecran(float u,float v){V c=tex(TECR,u,v);auto I=[&](float y){float f=cl(y)*1024;int i=min(1023,(int)f);return mix(ACI[i],ACI[i+1],f-i);};return{I(c.x),I(c.y),I(c.z)};}
struct Rng{unsigned s;float operator()(){s^=s<<13;s^=s>>17;s^=s<<5;return(s>>8)*(1.f/16777216);}};
struct Cam{V o,d,u,v;float tx,ty,foc,ap;};
static V R3(V a,float k){return a*k;}
static void base(V n,V&t,V&b){float s=n.z>=0?1:-1,a=-1/(s+n.z),c=n.x*n.y*a;t=V(1+s*n.x*n.x*a,s*c,-s*n.x);b=V(c,s+n.y*n.y*a,-n.y);}
typedef RTCRayHit16 RH;typedef RTCRay16 RR;
struct Hit{V p,n,al;int mat;V em;float gl,ru;bool ok;};
static Hit lis(const RH&r,int i,V o,V d){Hit h;h.em=V();h.gl=0;h.ru=.3f;h.ok=r.hit.geomID[i]!=RTC_INVALID_GEOMETRY_ID;if(!h.ok){h.mat=-1;return h;}const Mesh&m=r.hit.geomID[i]==GD.id?MD:MS;const Prim&p=m.p[r.hit.primID[i]];float u=r.hit.u[i],v=r.hit.v[i];h.p=o+d*r.ray.tfar[i];h.n=nor(V(r.hit.Ng_x[i],r.hit.Ng_y[i],r.hit.Ng_z[i]));if(p.lisse)h.n=nor((p.n[0]*(1-u)+p.n[1]*u)*(1-v)+(p.n[3]*(1-u)+p.n[2]*u)*v);if(dot(h.n,d)>0)h.n=h.n*-1;
  float U=(p.uv[0]*(1-u)+p.uv[2]*u)*(1-v)+(p.uv[6]*(1-u)+p.uv[4]*u)*v,W=(p.uv[1]*(1-u)+p.uv[3]*u)*(1-v)+(p.uv[7]*(1-u)+p.uv[5]*u)*v;h.mat=p.mat;h.al=p.tint;if(p.tex>=0)h.al=h.al*tex(p.tex,U,W);
  switch(p.mat){case PAPIER:h.al=h.al*.88f;h.gl=.03f;h.ru=.6f;break;case TRANCHE:h.al=h.al*.82f;break;case BOIS:h.gl=.05f;h.ru=.20f;break;case CORPS:h.gl=.10f;h.ru=.32f;break;case CLAVIER:h.gl=.05f;h.ru=.35f;break;case CERAM:h.gl=.06f;h.ru=.10f;break;case METAL:h.gl=.09f;h.ru=.22f;break;case VITRE:h.em=vue(U,W);h.al=V();break;case ECRAN:h.em=ecran(U,W);h.al=V();h.gl=.0f;break;case BULBE:h.em=V(9,7.2f,4.8f)*LAMP.x;h.al=V();break;}return h;}
// un rayon d'ombre vers une lampe tirée au hasard
struct Omb{V o,d,c;float t;bool on;};
static Omb eclaire(const Hit&h,Rng&r,bool tout){Omb s;s.on=false;float k=r();float pl=.38f,pv=.20f,pe=.14f,pc=.28f;V q,n,L;float A,p;
  if(k<pl){float a=2*PI*r(),R=LR*sqrtf(r());V t,b;base(LN,t,b);q=LC+LN*.6f+t*(cosf(a)*R)+b*(sinf(a)*R);n=LN;A=PI*LR*LR;L=V(1.f,.77f,.50f)*(LAMP.x*50);p=pl;}
  else if(k<pl+pv){float a=r(),b=r();q=V((a*2-1)*WX,WY1+(WY0-WY1)*b,WZ-5.8f);n=V(0,0,1);A=2*WX*(WY1-WY0);L=VUE;p=pv;}
  else if(k>=pl+pv+pe){q=V((r()-.5f)*190,196,96+(r()-.5f)*90);n=nor(V(0,-1,-.45f));A=190*90;L=PLAF;p=pc;}
  else{q=SC+V((r()-.5f)*EW,0,0)+SU*((r()-.5f)*EH)+SN*.1f;n=SN;A=EW*EH;L=ECL;p=pe;}
  V d=q-h.p;float d2=dot(d,d),D=sqrtf(d2);d=d*(1/D);float a=dot(h.n,d),b=-dot(n,d);if(a<=0||b<=0)return s;s.on=true;s.o=h.p+h.n*.02f;s.d=d;s.t=D-.05f;s.c=L*(a*b*A/(d2*PI*p));return s;}
int main(int ac,char**av){P=av[1][0]=='p';int W=atoi(av[2]),Hh=atoi(av[3]),ech=atoi(av[4]);float t0=atof(av[6]),t1=atof(av[7]),pas=atof(av[8]);bool blanc=ac>9;(void)blanc;
  _MM_SET_FLUSH_ZERO_MODE(_MM_FLUSH_ZERO_ON);for(int i=0;i<256;i++)LIN[i]=powf(i/255.f,2.2f);for(int i=0;i<=1024;i++)ACI[i]=inv(i/1024.f*.9995f);
  charge("pages.bin");TBOIS=TX.size();charge("decor.bin");TCLAV=TBOIS+1;TVUE0=TBOIS+2;TVUE1=TBOIS+3;TECR=TX.size();ECR=carte("ecran.bin");TX.push_back({EWp,EHp,ECR});
  DX=P?58:92;MUG=P?V(13,0,34):V(29,0,24);LAMPE=P?V(47,0,-33):V(72,0,-24);LC=P?V(23,45,-15):V(47,43,-9);LN=nor(P?V(-.42f,-1,.30f):V(-.50f,-1,.22f));
  piles();decor(MS);dev=rtcNewDevice("threads=2");sc=rtcNewScene(dev);rtcSetSceneBuildQuality(sc,RTC_BUILD_QUALITY_MEDIUM);GS=cree(MS.p.size());met(GS,MS);GS.id=rtcAttachGeometry(sc,GS.g);GD=cree(IT.size()*6+400,true);
  OIDNDevice od=oidnNewDevice(OIDN_DEVICE_TYPE_CPU);oidnSetDeviceInt(od,"numThreads",2);oidnCommitDevice(od);size_t N=(size_t)W*Hh;OIDNBuffer bc=oidnNewBuffer(od,N*12),ba=oidnNewBuffer(od,N*12),bn=oidnNewBuffer(od,N*12),bo=oidnNewBuffer(od,N*12);float*C=(float*)oidnGetBufferData(bc),*AL=(float*)oidnGetBufferData(ba),*NO=(float*)oidnGetBufferData(bn),*O=(float*)oidnGetBufferData(bo);OIDNFilter f=oidnNewFilter(od,"RT");oidnSetFilterImage(f,"color",bc,OIDN_FORMAT_FLOAT3,W,Hh,0,0,0);oidnSetFilterImage(f,"albedo",ba,OIDN_FORMAT_FLOAT3,W,Hh,0,0,0);oidnSetFilterImage(f,"normal",bn,OIDN_FORMAT_FLOAT3,W,Hh,0,0,0);oidnSetFilterImage(f,"output",bo,OIDN_FORMAT_FLOAT3,W,Hh,0,0,0);oidnSetFilterBool(f,"hdr",true);oidnSetFilterInt(f,"quality",OIDN_QUALITY_FAST);oidnCommitFilter(f);
  vector<u8> img(N*3);float asp=(float)W/Hh;int nim=0;bool att=false;
  auto camera=[&](float T){Cam c;float k=T<22?1-sm5(S(T,18.86f,19.72f)):sm5(S(T,24.98f,25.98f));float dr=S(T,19.0f,25.4f);V po=P?V(mix(-7,7,dr),mix(150,140,dr),mix(158,146,dr)):V(mix(-13,13,dr),mix(97,86,dr),mix(150,139,dr)),ta=P?V(0,33,-8):V(0,13.5f,-9);float fy=(P?51:36.5f)*PI/180;float he=16.2f,fe=36*PI/180;V pe=SC+SN*(he/2/tanf(fe/2)),te=SC;
    V o;{float q=k;V m=po*(1-q)+pe*q;m.y+=sinf(PI*q)*(-4);o=m;}float kt=1-powf(1-k,1.6f);V t=mix(ta,te,kt);float fo=mix(fy,fe,k);V w=nor(t-o),u=nor(cross(w,V(0,1,0))),v=cross(u,w);c.o=o;c.d=w;c.u=u;c.v=v;c.ty=tanf(fo/2);c.tx=c.ty*asp;c.foc=mix(len(V(0,8,2)-o),len(SC-o),k);c.ap=mix(.85f,.10f,k);return c;};
  for(float T0=t0;T0<t1-1e-5f;T0+=pas){double c0=omp_get_wtime(),cb=0;memset(C,0,N*12);memset(AL,0,N*12);memset(NO,0,N*12);int nS=1,per=ech;
    for(int s=0;s<nS;s++){float T=T0+.25f/30;NUIT=1-sm(S(T,20.6f,24.6f));AMB=mix(V(.215f,.185f,.190f)*1.15f,V(.040f,.046f,.066f)*1.45f,NUIT);LAMP=V(mix(.50f,1.f,NUIT),0,0);VUE=mix(V(.95f,.66f,.62f)*1.5f,V(.060f,.066f,.10f)*1.2f,NUIT);PLAF=mix(V(1.f,.90f,.80f)*.62f,V(.88f,.88f,.96f)*1.08f,NUIT);
      int fr=(int)cl((T-18.8f)*30,0,239);TX[TECR].d=ECR+(size_t)fr*EWp*EHp*3;ECL=V(.03f,.12f,1.5f)*1.1f;
      double c1=omp_get_wtime();MD.v.clear();MD.p.clear();MD1.v.clear();MD1.p.clear();papiers(MD,T0,T);papiers(MD1,T0+.5f/30,T);met(GD,MD,&MD1);if(!att){GD.id=rtcAttachGeometry(sc,GD.g);att=true;}rtcCommitScene(sc);cb+=omp_get_wtime()-c1;Cam cA=camera(T0),cB=camera(T0+.5f/30);
      #pragma omp parallel for schedule(dynamic,2)
      for(int by=0;by<(Hh+3)/4;by++)for(int bx=0;bx<(W+3)/4;bx++)for(int e=0;e<per;e++){
        RH r __attribute__((aligned(64)));int va[16] __attribute__((aligned(64)));V o[16],d[16],L[16],w[16];Rng g[16];Hit h[16];int pix[16];RTCIntersectArguments ia;rtcInitIntersectArguments(&ia);float tm[16];
        for(int i=0;i<16;i++){int x=bx*4+(i&3),y=by*4+(i>>2);bool ok=x<W&&y<Hh;va[i]=ok?-1:0;pix[i]=ok?y*W+x:-1;unsigned se=(unsigned)(x*73856093u)^(y*19349663u)^((nim*nS*per+s*per+e+1)*83492791u);se=(se^(se>>15))*2246822519u;se^=se>>13;g[i].s=se?se:1;g[i]();tm[i]=(((e+(x*5+y*3)%per)%per)+g[i]())/per;Cam cm=cA;{float q=tm[i];cm.o=mix(cA.o,cB.o,q);cm.d=mix(cA.d,cB.d,q);cm.u=mix(cA.u,cB.u,q);cm.v=mix(cA.v,cB.v,q);cm.tx=mix(cA.tx,cB.tx,q);cm.ty=mix(cA.ty,cB.ty,q);cm.foc=mix(cA.foc,cB.foc,q);}float jx=(e%2+g[i]())*.5f,jy=((e/2)%2+g[i]())*.5f;float px=((x+jx)/W*2-1)*cm.tx,py=(1-(y+jy)/Hh*2)*cm.ty;V q=cm.d+cm.u*px+cm.v*py;V fp=cm.o+q*cm.foc;float a=2*PI*g[i](),R=cm.ap*sqrtf(g[i]());o[i]=cm.o+cm.u*(cosf(a)*R)+cm.v*(sinf(a)*R);d[i]=nor(fp-o[i]);L[i]=V();w[i]=V(1,1,1);}
        auto tire=[&](){for(int i=0;i<16;i++){r.ray.org_x[i]=o[i].x;r.ray.org_y[i]=o[i].y;r.ray.org_z[i]=o[i].z;r.ray.dir_x[i]=d[i].x;r.ray.dir_y[i]=d[i].y;r.ray.dir_z[i]=d[i].z;r.ray.tnear[i]=.01f;r.ray.tfar[i]=1e9f;r.ray.time[i]=tm[i];r.ray.mask[i]=-1;r.ray.id[i]=0;r.ray.flags[i]=0;r.hit.geomID[i]=RTC_INVALID_GEOMETRY_ID;r.hit.instID[0][i]=RTC_INVALID_GEOMETRY_ID;}rtcIntersect16(va,sc,&r,&ia);for(int i=0;i<16;i++)if(va[i])h[i]=lis(r,i,o[i],d[i]);};
        auto ombres=[&](float kk){Omb om[16];RR q __attribute__((aligned(64)));int vo[16] __attribute__((aligned(64)));bool un=false;for(int i=0;i<16;i++){vo[i]=0;if(!va[i]||!h[i].ok||(h[i].al.x+h[i].al.y+h[i].al.z)<=0)continue;om[i]=eclaire(h[i],g[i],false);if(!om[i].on)continue;vo[i]=-1;un=true;q.org_x[i]=om[i].o.x;q.org_y[i]=om[i].o.y;q.org_z[i]=om[i].o.z;q.dir_x[i]=om[i].d.x;q.dir_y[i]=om[i].d.y;q.dir_z[i]=om[i].d.z;q.tnear[i]=.01f;q.tfar[i]=om[i].t;q.time[i]=tm[i];q.mask[i]=-1;q.id[i]=0;q.flags[i]=0;}if(!un)return;RTCOccludedArguments oa;rtcInitOccludedArguments(&oa);rtcOccluded16(vo,sc,&q,&oa);for(int i=0;i<16;i++)if(vo[i]&&q.tfar[i]>=0){V c=w[i]*h[i].al*om[i].c*kk;float m=max(c.x,max(c.y,c.z));if(m>6)c=c*(6/m);L[i]+=c;}};
        tire();bool spec[16];
        for(int i=0;i<16;i++){if(!va[i])continue;V a=h[i].ok?(h[i].mat==VITRE||h[i].mat==ECRAN||h[i].mat==BULBE?V(1,1,1):h[i].al):V(0,0,0),n=h[i].ok?h[i].n:V();float*A=AL+pix[i]*3,*M=NO+pix[i]*3;A[0]+=min(1.f,a.x);A[1]+=min(1.f,a.y);A[2]+=min(1.f,a.z);M[0]+=n.x;M[1]+=n.y;M[2]+=n.z;if(!h[i].ok){L[i]+=AMB;va[i]=0;}else L[i]+=h[i].em;}
        ombres(.5f);ombres(.5f);
        for(int i=0;i<16;i++){spec[i]=false;if(!va[i])continue;Hit&k=h[i];if(k.mat==VITRE||k.mat==ECRAN||k.mat==BULBE){va[i]=0;continue;}V N=k.n,D;float co=cl(-dot(N,d[i])),F=k.gl>0?k.gl+(1-k.gl)*powf(1-co,5)*(1-k.ru):0,pr=k.gl>0?cl(F*2.2f,.12f,.6f):0;V t,b;
          if(pr>0&&g[i]()<pr){V R=d[i]+N*(2*co);float a=2*PI*g[i](),x=g[i](),al=k.ru*k.ru,c=sqrtf((1-x)/(1+(al*al-1)*x)),se=sqrtf(max(0.f,1-c*c));V m;base(N,t,b);m=t*(cosf(a)*se)+b*(sinf(a)*se)+N*c;float dm=dot(d[i],m);D=nor(d[i]-m*(2*dm));if(dot(D,N)<=0)D=nor(R);w[i]=w[i]*(F/pr);spec[i]=true;}
          else{float a=2*PI*g[i](),x=g[i](),R=sqrtf(x);base(N,t,b);D=nor(t*(cosf(a)*R)+b*(sinf(a)*R)+N*sqrtf(max(0.f,1-x)));w[i]=w[i]*k.al*((1-F)/(1-pr));}o[i]=k.p+N*.02f;d[i]=D;}
        tire();
        for(int i=0;i<16;i++){if(!va[i])continue;if(!h[i].ok){L[i]+=w[i]*AMB*(spec[i]?1.f:1.35f);va[i]=0;}else if(spec[i]||h[i].mat==0){V c=w[i]*h[i].em;float m=max(c.x,max(c.y,c.z));if(m>5)c=c*(5/m);L[i]+=c;}}
        ombres(1.f);for(int i=0;i<16;i++)if(va[i]&&h[i].ok)L[i]+=w[i]*h[i].al*AMB*.55f;
        for(int i=0;i<16;i++)if(pix[i]>=0){float*c=C+pix[i]*3;V l=L[i];if(!(l.x+l.y+l.z<1e6f))l=V();c[0]+=l.x;c[1]+=l.y;c[2]+=l.z;}}}
    float iv=1.f/(nS*per);for(size_t i=0;i<N*3;i++){C[i]*=iv;AL[i]*=iv;NO[i]*=iv;}
    double c2=omp_get_wtime();oidnExecuteFilter(f);double c3=omp_get_wtime();const char*em;if(oidnGetDeviceError(od,&em)!=OIDN_ERROR_NONE)fprintf(stderr,"oidn %s\n",em);
    // halo doux autour de ce qui brille
    int w8=(W+7)/8,h8=(Hh+7)/8;vector<float> B(w8*h8*3,0.f),B2(w8*h8*3);
    #pragma omp parallel for
    for(int y=0;y<h8;y++)for(int x=0;x<w8;x++){float s[3]={0,0,0};int n=0;for(int j=0;j<8;j+=2)for(int i=0;i<8;i+=2){int X=min(W-1,x*8+i),Y=min(Hh-1,y*8+j);const float*p=O+((size_t)Y*W+X)*3;for(int c=0;c<3;c++){float lu=.3f*p[0]+.6f*p[1]+.1f*p[2],q=max(0.f,lu-.62f)/max(lu,1e-3f);s[c]+=min(p[c],8.f)*q;}n++;}for(int c=0;c<3;c++)B[(y*w8+x)*3+c]=s[c]/n;}
    int R=max(3,W/160);for(int it=0;it<3;it++){
      #pragma omp parallel for
      for(int y=0;y<h8;y++)for(int c=0;c<3;c++){float s=0;for(int i=-R;i<=R;i++)s+=B[(y*w8+min(w8-1,max(0,i)))*3+c];for(int x=0;x<w8;x++){B2[(y*w8+x)*3+c]=s/(2*R+1);s+=B[(y*w8+min(w8-1,x+R+1))*3+c]-B[(y*w8+max(0,x-R))*3+c];}}
      #pragma omp parallel for
      for(int x=0;x<w8;x++)for(int c=0;c<3;c++){float s=0;for(int i=-R;i<=R;i++)s+=B2[(min(h8-1,max(0,i))*w8+x)*3+c];for(int y=0;y<h8;y++){B[(y*w8+x)*3+c]=s/(2*R+1);s+=B2[(min(h8-1,y+R+1)*w8+x)*3+c]-B2[(max(0,y-R)*w8+x)*3+c];}}}
    float kb=.30f*(1-S(T0,25.45f,25.9f))*S(T0,18.95f,19.5f),vg=(1-S(T0,25.45f,25.9f))*S(T0,18.95f,19.5f);
    #pragma omp parallel for
    for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){const float*p=O+((size_t)y*W+x)*3;float X=cl(x/8.f-.5f,0,w8-1.01f),Y=cl(y/8.f-.5f,0,h8-1.01f);int i=X,j=Y;float a=X-i,b=Y-j;float nx=(x+.5f)/W*2-1,ny=(y+.5f)/Hh*2-1,v=1-vg*.30f*powf(cl((nx*nx+ny*ny)*.5f),1.5f);unsigned r=(unsigned)(x*1664525u)^(y*22695477u)^(nim*2654435761u);r=(r^(r>>16))*2246822519u;r^=r>>13;r*=3266489917u;r^=r>>16;float gr=((r&255)+((r>>8)&255))/255.f-1;
      for(int c=0;c<3;c++){const float*q=&B[(j*w8+i)*3+c];float g=(q[0]*(1-a)+q[3]*a)*(1-b)+(q[w8*3]*(1-a)+q[w8*3+3]*a)*b;float z=aces(max(0.f,(p[c]+g*kb)*v));z=powf(z,1/2.2f)*255+gr*1.5f*vg+.5f;img[((size_t)y*W+x)*3+c]=z<0?0:z>255?255:(u8)z;}}
    fwrite(img.data(),1,N*3,stdout);fflush(stdout);
    if(getenv("CHRONO"))fprintf(stderr,"# scene %.2f trace %.2f debruite %.2f reste %.2f\n",cb,c2-c0-cb,c3-c2,omp_get_wtime()-c3);
    // repères pour les étiquettes, en fraction de l'image
    {Cam c=camera(T0+.25f/30);auto pr=[&](V p){V d=p-c.o;float z=dot(d,c.d);fprintf(stderr,",%.5f,%.5f",.5f+dot(d,c.u)/z/c.tx/2,.5f-dot(d,c.v)/z/c.ty/2);};fprintf(stderr,"%s[%.4f",nim?",\n":"[",T0);for(int k=0;k<4;k++)pr(V(PL[k].x,PL[k].haut+3,PL[k].z));pr(SC);pr(SC+V(EW/2,0,0)+SU*(EH/2));pr(MUG+V(0,10,0));fprintf(stderr,"]");}
    nim++;}
  fprintf(stderr,"]\n");return 0;}
