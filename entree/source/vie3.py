# Les visages des photos : python3 vie3.py scène l|p personnage [essai]
import sys,time,cv2,numpy as np
sys.path.insert(0,'../photos')
from lp import *
from parole import *
from scenes import SC
from jeu import JEU
sc,nom,qui=sys.argv[1:4]; essai=len(sys.argv)>4; c=SC[sc][nom]; x,y,l=c['tetes'][qui]; im=cv2.imread(f"../flux/sorties/{c['im']}.png"); h,w=im.shape[:2]
k=1024/l; A=np.float32([[1/k,0,x-l/2+.5/k-.5],[0,1/k,y-l/2+.5/k-.5]]); b=cv2.warpAffine(im,A,(1024,1024),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REFLECT)
b=cv2.addWeighted(b,1.35,cv2.GaussianBlur(b,(0,0),2.2*k/2.8),-.35,0)
v=Vie(b); f,T_=JEU[(sc,qui)]; T_=sorted({round(round(float(a)*30)/30,4) for a in T_ if SC[sc]['t0']-.05<=a<=SC[sc]['t1']+.05})
if essai: T_=[float(a) for a in sys.argv[5:]] or T_[::max(1,len(T_)//10)][:10]
print(sc,nom,qui,len(T_),'poses','angles',round(v.p,1),round(v.y,1),round(v.r,1),flush=True); R=np.zeros((len(T_),512,512,3),'u1'); t0=time.time()
for i,t in enumerate(T_): R[i]=pose(v,**f(t))[:,:,::-1]
print('fait',round(time.time()-t0),'s',flush=True)
if essai:
    q=[cv2.resize(cv2.resize(b,(512,512),interpolation=cv2.INTER_AREA),(280,280))]+[cv2.resize(r[...,::-1],(280,280)) for r in R]; 
    while len(q)%6: q.append(np.zeros_like(q[0]))
    cv2.imwrite(f'/tmp/v_{sc}_{nom}_{qui}.jpg',np.vstack([np.hstack(q[a:a+6]) for a in range(0,len(q),6)]),[1,88])
else: np.savez(f'v_{sc}_{nom}_{qui}.npz',t=np.array(T_),r=R)
