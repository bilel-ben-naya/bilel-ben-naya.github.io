# Le mur des douze mois : douze cadrages tirés des six photos ; la même personne reste en couleur, le reste passe au papier crème.
import cv2,numpy as np,onnxruntime as ort,sys
m=ort.InferenceSession('../matte/rvm50.onnx',providers=['CPUExecutionProvider'])
BASE={'l':{1:1860,2:1920,3:1980},'p':{1:1860,2:1920,3:1980}}
# la limite entre les deux personnes, en part de largeur, et de haut en bas
COUPE={('l',1):.575,('l',2):.50,('l',3):.56,('p',1):.515,('p',2):.545,('p',3):.505}
mem={}
def plaque(f,k,d):
    c=(f,k,d)
    if c not in mem:
        im=cv2.imread(f'{f}/{BASE[f][k]+d:04d}.jpg'); a=im[:,:,::-1].transpose(2,0,1)[None].astype('f4')/255; rec=[np.zeros((1,1,1,1),'f4')]*4
        for _ in range(3): r=m.run(None,{'src':a,'r1i':rec[0],'r2i':rec[1],'r3i':rec[2],'r4i':rec[3],'downsample_ratio':np.array([.4],'f4')}); rec=r[2:]
        al=r[1][0,0].clip(0,1); h,w=al.shape; x=np.arange(w)/w; al=al*np.clip((x-COUPE[(f,k)]+.012)/.024,0,1)[None]
        mem[c]=(im.astype('f4'),al)
    return mem[c]
# format de la photo, rendez-vous, image, puis cadre (x, y, largeur en parts de la photo) ; la hauteur suit la case
L=[('l',1,4,(0,0,1)),('l',2,6,(0,0,1)),('p',3,8,(0,.435,1)),('p',1,40,(0,.44,1)),
   ('l',2,40,(.50,.14,.50)),('l',3,89,(0,0,1)),('p',2,10,(0,.44,1)),('l',1,50,(.52,.12,.48)),
   ('p',2,30,(.42,.445,.58)),('p',3,60,(.40,.455,.60)),('p',1,8,(.44,.445,.56)),('l',2,20,(.0,.10,.88))]
P=[('p',1,4,(0,.405,1)),('p',2,6,(0,.405,1)),('l',3,46,(.46,.12,None)),
   ('l',1,40,(.30,.03,None)),('p',2,40,(.40,.425,.60)),('p',3,89,(0,.405,1)),
   ('l',2,10,(.40,.03,None)),('p',1,50,(.42,.432,.58)),('p',1,22,(.0,.415,.94)),
   ('p',3,60,(.42,.447,.58)),('l',1,8,(.515,.145,None)),('p',2,20,(.02,.41,.98))]
G=[('l',L,292,164.25),('p',P,264,236)]
E=1.2*1.9
def papier(im):                                    # du gris chaud, clair, peu contrasté
    y=(im@np.array([.114,.587,.299],'f4'))/255; y=.30+.70*np.clip(y,0,1)**.82
    return np.stack([y*234,y*246,y*250],-1)
def vif(im):                                       # le pull tire vers le bleu de la marque
    return im
R={}
for nom,T,w,h in G:
    ap=[];av=[]
    for i,(f,k,d,(x,y,lw)) in enumerate(T):
        im,al=plaque(f,k,d); H,W=al.shape
        if lw is None: lw=.90*H*w/h/W if i in(3,6) else .66*H*w/h/W
        cw=lw*W; ch=cw*h/w; x0=min(x*W,W-cw); y0=min(y*H,H-ch); M=np.array([[w*E/cw,0,-x0*w*E/cw],[0,h*E/ch,-y0*h*E/ch]],'f4'); t=(int(round(w*E)),int(round(h*E)))
        c=cv2.warpAffine(im,M,t,flags=cv2.INTER_AREA if cw>w*E else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); q=cv2.warpAffine(al,M,t,flags=cv2.INTER_LINEAR)
        if cw>w*E*1.3: s=cv2.GaussianBlur(im,(0,0),.45*cw/(w*E)); c=cv2.warpAffine(s,M,t,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        b=papier(c)*(1-q[...,None])+vif(c)*q[...,None]
        cv2.imwrite(f'mur/{nom}_{i}c.jpg',c.clip(0,255),[1,92]); cv2.imwrite(f'mur/{nom}_{i}b.jpg',b.clip(0,255),[1,92]); ap.append(c); av.append(b)
        R[f'{nom}{i}']=[x0/W,y0/H,cw/W,ch/H]
    n=4 if nom=='l' else 3
    pl=lambda Z:np.vstack([np.hstack([cv2.copyMakeBorder(z,6,6,6,6,cv2.BORDER_CONSTANT,value=(255,73,35)) for z in Z[r:r+n]]) for r in range(0,12,n)])
    cv2.imwrite(f'../shots/mur_{nom}.jpg',np.hstack([pl(ap),pl(av)]).clip(0,255),[1,86])
import json; json.dump({'l':R['l5'],'p':R['p5']},open('mur/six.json','w')); print(R['l5'],R['p5'])
