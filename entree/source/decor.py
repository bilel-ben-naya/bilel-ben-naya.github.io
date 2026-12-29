# bois, clavier, et la ville par la fenêtre, la nuit puis au crépuscule
import numpy as np,cv2,struct,sys
rng=np.random.default_rng(4)
def fbm(h,w,sy,sx,o=5,g=.55):
    r=np.zeros((h,w),'f4');a=1;t=0
    for i in range(o):
        n=rng.standard_normal((max(2,int(sy*2**i))+3,max(2,int(sx*2**i))+3)).astype('f4'); r+=a*cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC); t+=a*a; a*=g
    return r/np.sqrt(t)
def bois(W=2400,Hh=1150):
    y,x=np.mgrid[0:Hh,0:W].astype('f4'); v=y/Hh; u=x/W; pl=np.floor(v*5+.0); im=np.zeros((Hh,W,3),'f4')
    a=fbm(Hh,W,7,1.6,4); b=fbm(Hh,W,60,3,4,.6); c=fbm(Hh,W,260,7,3,.7); d=fbm(Hh,W,3,.8,2)
    ph=np.array([0,1.7,.6,2.9,4.1,5])[pl.astype(int).clip(0,5)]; r=np.sin(2*np.pi*(v*9+ph+1.05*a+.18*b)); r=np.abs(r)**.6*np.sign(r); l=.50+.085*r+.10*b+.085*c+.07*d+np.array([.03,-.05,.02,.06,-.03,0])[pl.astype(int).clip(0,5)]
    k=np.clip(l,0,1)[...,None]; s=np.array([62,40,27.]);m=np.array([108,74,50.]);h=np.array([150,108,76.]); im=np.where(k<.5,s+(m-s)*k*2,m+(h-m)*(k*2-1)); j=np.abs(v*5-np.round(v*5)); im*=(1-.55*np.exp(-(j/.004)**2))[...,None]; po=np.clip(c-1.35,0,1)[...,None]; im*=1-.35*po
    return im.clip(0,255).astype('u1')
def disque(r):
    n=int(np.ceil(r)); y,x=np.mgrid[-n:n+1,-n:n+1]; d=np.hypot(x,y); k=np.clip(r+.5-d,0,1)*(1+.5*np.clip((d-r*.7)/(r*.3),0,1)); return (k/k.sum()).astype('f4')
def ville(nuit,W=1280,Hh=580):
    r=np.random.default_rng(11); v=np.linspace(0,1,Hh)[:,None]
    if nuit: h=np.array([[.004,.008,.022],[.010,.020,.050],[.030,.040,.080]])
    else: h=np.array([[.10,.12,.34],[.62,.30,.42],[1.75,.78,.36]])
    im=np.zeros((Hh,W,3),'f4'); 
    for c in range(3): im[...,c]=np.interp(v[:,0],[.25,.48,.68],h[:,c])[:,None]
    if not nuit: im*= (1+.14*fbm(Hh,W,5,3,4))[...,None].clip(.5,1.6)
    for couche in range(3):
        x=-20
        while x<W:
            w=int(r.integers(50,130)*(1+.3*couche)); top=int(Hh*(.545+.085*couche+.13*r.random())); col=(np.array([.006,.010,.022]) if nuit else np.array([.085,.062,.130])*(1.35-.45*couche)); im[top:,max(0,x):max(0,x+w)]=col
            for yy in range(top+9,Hh,15):
                for xx in range(x+7,x+w-8,13):
                    if r.random()<(.085 if nuit else .06) and 0<=xx<W-6: t=r.random(); im[yy:yy+7,xx:xx+6]=np.array([1.5,.80,.30] if t<.72 else [.75,.85,1.2] if t<.92 else [.2,.45,1.6])*(.5+1.6*r.random()**2)*(1. if nuit else .75)
            x+=w+int(r.integers(-8,16))
    im=cv2.GaussianBlur(im,(0,0),1.2); pt=[]
    for i in range(20): pt.append((r.integers(0,W),int(Hh*(.80+.04*r.random())),[3.2,1.35,.35],3.2))
    for i in range(34):
        g=r.random()<.55; pt.append((r.integers(0,W),int(Hh*(.87+.11*r.random())),[3.0,.16,.08] if g else [2.6,2.3,1.9],3.0))
    for px,py,c,s in pt: cv2.circle(im,(int(px),int(py)),int(s),tuple(float(q)*(1.0 if nuit else .7)*(.5+r.random()) for q in c),-1,cv2.LINE_AA)
    im=cv2.filter2D(im,-1,disque(11 if nuit else 9),borderType=cv2.BORDER_REFLECT)
    if nuit:                                                                              # la pluie sur la vitre
        for i in range(520):
            x,y=int(r.integers(6,W-6)),int(r.integers(6,Hh-10)); q=int(r.integers(2,5)); sub=im[max(0,y-22),x]*1.25+.012; cv2.ellipse(im,(x,y),(q,int(q*1.35)),0,0,360,tuple(float(z) for z in sub),-1,cv2.LINE_AA); cv2.circle(im,(x-1,y-q//2-1),1,tuple(float(z)*2.2+.05 for z in sub),-1,cv2.LINE_AA)
        im=cv2.GaussianBlur(im,(0,0),.8)
    return ((im/(1.75 if nuit else 1.25)).clip(0,1)**(1/2.2)*255).astype('u1')
def clavier(W=1020,Hh=720):
    im=np.full((Hh,W,3),(150,153,160),'u1'); cv2.rectangle(im,(70,60),(W-70,430),(26,28,34),-1)
    for l in range(6):
        n=[14,14,14,13,12,9][l]; y0=68+l*60; x=78; tot=W-156
        for k in range(n):
            w=tot/n if l<5 else [70,70,70,80,300,80,70,70,54][k]*tot/864
            cv2.rectangle(im,(int(x)+2,y0+2),(int(x+w)-4,y0+52),(44,47,56),-1); cv2.rectangle(im,(int(x)+2,y0+2),(int(x+w)-4,y0+6),(64,68,80),-1); cv2.putText(im,'azertyuiopqsdfghjklmwxcvbn1234567890'[(l*13+k)%36],(int(x+w/2)-7,y0+33),cv2.FONT_HERSHEY_SIMPLEX,.55,(190,194,205),1,cv2.LINE_AA) if l<5 else 0; x+=w
    cv2.rectangle(im,(330,460),(W-330,Hh-34),(136,139,147),-1); cv2.rectangle(im,(330,460),(W-330,Hh-34),(116,119,128),2); return im
L=[bois(),clavier(),ville(True),ville(False)]
e=struct.pack('<i',len(L));o=0
for a in L: e+=struct.pack('<iiI',a.shape[1],a.shape[0],o);o+=a.size
open('decor.bin','wb').write(e+b''.join(a.tobytes() for a in L))
cv2.imwrite('/tmp/decor.jpg',np.vstack([np.hstack([cv2.resize(L[0],(900,430)),cv2.resize(L[1],(610,430))]),np.hstack([cv2.resize(L[2],(755,342)),cv2.resize(L[3],(755,342))])])[:,:,::-1],[1,88])
