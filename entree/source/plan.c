// L'abribus en relief : chaque pixel lance un rayon dans le décor déplié, puis on pose le personnage devant.
// gcc -O3 -march=native -ffast-math -fopenmp plan.c -lm -o plan
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
enum{TW=2400,TH_=1348,DW=924,DH=518,BW=1200,BH=674};
static const float th=.5095f,tv=.5095f*1348.f/2400.f; typedef unsigned char u8;
static u8 *tex[3],*fl1[3],*fl2[3],*ho[3],*te[3];static long nt[3];static const float BX[3]={0,700,633},BY[3]={0,376,165},BC[3]={1,270,250};enum{TT=512}; static float *Z,zh[3];
static void *lit(const char*f,size_t n){FILE*h=fopen(f,"rb");if(!h){perror(f);exit(1);}void*p=malloc(n);if(fread(p,1,n,h)!=n){fprintf(stderr,"court %s\n",f);exit(1);}fclose(h);return p;}
static inline float bil(float u,float v){float x=u*DW-.5f,y=v*DH-.5f;x=x<0?0:x>DW-1.001f?DW-1.001f:x;y=y<0?0:y>DH-1.001f?DH-1.001f:y;int i=(int)x,j=(int)y;float f=x-i,g=y-j;const float*p=Z+j*DW+i;return (p[0]*(1-f)+p[1]*f)*(1-g)+(p[DW]*(1-f)+p[DW+1]*f)*g;}
static inline float mir(float x,float m){if(x<0)x=-x;if(x>m)x=2*m-x;return x<0?0:x>m?m:x;}
static inline void col(const u8*a,int w,int h,int c,float u,float v,float*o){float x=mir(u*w-.5f,w-1.001f),y=mir(v*h-.5f,h-1.001f);int i=(int)x,j=(int)y;float f=x-i,g=y-j,a0=(1-f)*(1-g),a1=f*(1-g),a2=(1-f)*g,a3=f*g;const u8*p=a+((size_t)j*w+i)*c,*q=p+w*c;for(int e=0;e<c;e++)o[e]=p[e]*a0+p[e+c]*a1+q[e]*a2+q[e+c]*a3;}
static inline float s_(float a,float b,float v){float k=(v-a)/(b-a);k=k<0?0:k>1?1:k;return k*k*(3-2*k);}
int main(int n,char**v){int W=atoi(v[1]),H=atoi(v[2]);const char*nom[3]={"nuit","lumiere","soir"};char b[99];Z=lit("raw/decor.z",(size_t)DW*DH*4);
  for(int i=0;i<3;i++){sprintf(b,"raw/%s.rgb",nom[i]);tex[i]=lit(b,(size_t)TW*TH_*3);sprintf(b,"raw/%s.homme",nom[i]);ho[i]=lit(b,(size_t)TW*TH_*4);sprintf(b,"raw/%s1.rgb",nom[i]);fl1[i]=lit(b,(size_t)BW*BH*3);sprintf(b,"raw/%s2.rgb",nom[i]);fl2[i]=lit(b,(size_t)BW*BH*3);sprintf(b,"raw/%s.zh",nom[i]);FILE*h=fopen(b,"r");if(!h||fscanf(h,"%f",&zh[i])!=1)return 1;fclose(h);}
  for(int i=1;i<3;i++){sprintf(b,"raw/%s.tete",nom[i]);FILE*h=fopen(b,"rb");if(!h)continue;fseek(h,0,SEEK_END);nt[i]=ftell(h)/(TT*TT*4);rewind(h);te[i]=malloc(nt[i]*TT*TT*4);if(fread(te[i],TT*TT*4,nt[i],h)!=(size_t)nt[i])return 1;fclose(h);}
  u8*tp=malloc(TT*TT*4);
  const int w4=W/4+2,h4=H/4+2;float*acc=malloc((size_t)W*H*12),*zq=malloc((size_t)w4*h4*4);u8*out=malloc((size_t)W*H*3);float dv=tv*.95f,asp=(float)W/H,zp;int S;unsigned im=0;
  #define UV(zc,u,vv) float iz_=1/(zc),d_=(zc)-cz,u=.5f+(cx+rx*d_)*iz_/(2*th),vv=.5f-(cy+ry*d_)*iz_/(2*tv)
  int I0,I1,KT;float IW;while(scanf("%d %f %d %d %d %f",&S,&zp,&KT,&I0,&I1,&IW)==6){if(KT&&te[KT]){int w=(int)(IW*256);if(I0>=nt[KT])I0=nt[KT]-1;if(I1>=nt[KT])I1=nt[KT]-1;const u8*a=te[KT]+(size_t)I0*TT*TT*4,*q=te[KT]+(size_t)I1*TT*TT*4;for(int i=0;i<TT*TT*4;i++)tp[i]=a[i]+(((q[i]-a[i])*w)>>8);}memset(acc,0,(size_t)W*H*12);
    for(int s=0;s<S;s++){int k;float cx,cy,cz,ar,fo,lu,sw;if(scanf("%d %f %f %f %f %f %f %f",&k,&cx,&cy,&cz,&ar,&fo,&lu,&sw)!=8)return 1;float zmin=fmaxf(cz+.05f,zp*.70f),zmax=zp*1.90f;
      #pragma omp parallel for schedule(dynamic,4)
      for(int y=0;y<h4;y++){float ry=(1-(y*4.f)/H*2)*dv;for(int x=0;x<w4;x++){float rx=((x*4.f)/W*2-1)*asp*dv,z0=zmin,f0=-1,z=zmax;const int N=40;for(int i=0;i<=N;i++){float zc=1/(1/zmin+(1/zmax-1/zmin)*i/N);UV(zc,u,vv);float f=zc-bil(u,vv);if(f>=0){float a=z0,c=zc;if(!i){z=zc;break;}for(int r=0;r<9;r++){float m=.5f*(a+c);UV(m,u2,v2);if(m-bil(u2,v2)>=0)c=m;else a=m;}z=c;break;}z0=zc;f0=f;}zq[y*w4+x]=z;}}
      #pragma omp parallel for schedule(dynamic,8)
      for(int y=0;y<H;y++){float ry=(1-(y+.5f)/H*2)*dv;int j=y>>2;float g=(y+.5f)/4-j;for(int x=0;x<W;x++){float rx=((x+.5f)/W*2-1)*asp*dv;int i=x>>2;float f=(x+.5f)/4-i;const float*q=zq+j*w4+i;float a=q[0],b1=q[1],c1=q[w4],d1=q[w4+1],mn=fminf(fminf(a,b1),fminf(c1,d1)),mx=fmaxf(fmaxf(a,b1),fmaxf(c1,d1)),z;
        if(mx<mn*1.012f){z=(a*(1-f)+b1*f)*(1-g)+(c1*(1-f)+d1*f)*g;UV(z,u,vv);z=bil(u,vv);if(z<mn*.98f)z=mn;if(z>mx*1.02f)z=mx;}
        else{float lo=mn*.985f,hi=mx*1.015f,p0=lo;z=hi;for(int r=0;r<=12;r++){float zc=1/(1/lo+(1/hi-1/lo)*r/12);UV(zc,u,vv);if(zc-bil(u,vv)>=0){float A=p0,C=zc;if(r)for(int t=0;t<7;t++){float m=.5f*(A+C);UV(m,u2,v2);if(m-bil(u2,v2)>=0)C=m;else A=m;}z=C;break;}p0=zc;}}
        UV(z,u,vv);float c[3];col(tex[k],TW,TH_,3,u,vv,c);
        if(fo>.002f){float co=(z/zp-1.f)*2.2f-.05f;if(co<0)co=(1.f-z/zp)*2.0f-.12f;co=fo*(co<0?0:co>1?1:co);if(co>.002f){float a1[3],a2[3];col(fl1[k],BW,BH,3,u,vv,a1);if(co<.45f){float t=co/.45f;for(int e=0;e<3;e++)c[e]+=(a1[e]-c[e])*t;}else{col(fl2[k],BW,BH,3,u,vv,a2);float t=(co-.45f)/.55f;for(int e=0;e<3;e++)c[e]=a1[e]+(a2[e]-a1[e])*t;}}}
        {float zm=zh[k];if(zm-cz>.05f){UV(zm,uh,vh);if(uh>.17f&&uh<.42f&&vh>.12f&&vh<.86f){float X=uh*1920,Y=vh*1080,we=k==2?s_(660,320,Y)*s_(470,500,X):s_(695,520,Y)*s_(512,548,X)*(1-s_(752,772,X)),p4[4];uh+=sw*we;vh+=ar*we;col(ho[k],TW,TH_,4,uh,vh,p4);if(k&&k==KT&&te[k]){float a=(uh*TW-BX[k])/BC[k],b=(vh*TH_-BY[k])/BC[k];if(a>0&&a<1&&b>0&&b<1){float w=s_(0,.10f,a)*s_(0,.10f,1-a)*s_(0,.05f,b)*s_(0,.15f,1-b),q4[4];col(tp,TT,TT,4,a,b,q4);for(int e=0;e<4;e++)p4[e]+=(q4[e]-p4[e])*w;}}float al=p4[3]/255;if(al>.003f)for(int e=0;e<3;e++)c[e]+=(p4[e]-c[e])*al;}}}
        float*o=acc+((size_t)y*W+x)*3;for(int e=0;e<3;e++)o[e]+=c[e]*lu;}}}
    im++;
    #pragma omp parallel for
    for(int y=0;y<H;y++){unsigned r=(im*2654435761u)^((unsigned)y*40503u+17u);if(!r)r=1;for(int x=0;x<W;x++){r^=r<<13;r^=r>>17;r^=r<<5;float gr=((r&255)/255.f+((r>>8)&255)/255.f-1.f)*2.4f;float*o=acc+((size_t)y*W+x)*3;u8*q=out+((size_t)y*W+x)*3;for(int e=0;e<3;e++){float f=o[e]/S+gr+.5f;q[e]=f<0?0:f>255?255:(u8)f;}}}
    fwrite(out,1,(size_t)W*H*3,stdout);fflush(stdout);}
  return 0;}
