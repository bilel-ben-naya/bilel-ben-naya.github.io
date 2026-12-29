# Le dialogue avec l'affiche : il répond, il écoute, il sourit. python3 vie2.py [essai]
import sys,time,cv2,numpy as np
from lp import *
from parole import *
essai=len(sys.argv)>1
CL=[11.9,13.02,15.25,16.95]
B1=phrase_(10.24,"j e d e j a e s e y e",[ (.05,'j'),(.09,'e'),(.05,'d'),(.08,'e'),(.05,'j'),(.12,'a'),(.05,'t'),(.10,'e'),(.06,'s'),(.10,'e'),(.05,'i'),(.12,'e')])
B2=phrase_(13.24,'',[(.34,'eu'),(.30,'-'),(.12,'ou'),(.20,'i')])
def lum(t):
    p1=S(t,10.0,10.2)*(1-S(t,11.3,11.5)); p2=S(t,13.0,13.15)*(1-S(t,14.3,14.55)); a,e,w=bouche(t,B1+B2); r=S(t,15.85,16.6); non=np.sin((t-10.3)*8.2)*np.exp(-((t-10.75)/.42)**2)
    return dict(pitch=1.5*p1-1.2*p1*np.sin((t-10.2)*5)+6*p2*(1-S(t,13.75,14.0))+1.5*p2+.7*np.sin(t*2.0)-1.5*r,yaw=9*p1+2.6*non+8*p2*(1-.6*S(t,13.9,14.2))+.8*np.sin(t*1.45+1)-2.5*S(t,14.6,15.6),roll=2.2*p1-2.5*p2,
        yeux=-19*clin(t,CL)-5*p2*(1-S(t,13.7,13.95)),sourcil=7*p1*(1-.5*S(t,10.9,11.2))+7*p2+4*S(t,15.7,16.0)*(1-S(t,16.8,17.3)),aaa=a,eee=e,woo=w,px=-3*p1-4*p2*(1-S(t,13.7,13.95)),py=-7*p2*(1-S(t,13.7,13.95)),sourire=-.22*p1+.42*p2*S(t,13.8,14.1)+.85*r)
T_=[x for x in np.arange(10.2,11.26,1/15)]+[x for x in np.arange(13.13,14.4,1/15)]+[c+d/30 for c in CL for d in(-2,-1,0,1,2)]+[10,10.1,11.35,11.45,11.5,11.75,12.2,12.6,12.95,14.45,14.5,14.8,15.05,15.5,15.85,16.05,16.25,16.45,16.7,17.2,17.6,18]
T_=sorted({round(round(float(x)*30)/30,4) for x in T_})
if essai: T_=[10.1,10.55,10.8,11.1,13.4,13.6,14.0,14.2,15.25,17.6]
print(len(T_),'poses',flush=True); b=base('lumiere'); v=Vie(b)
m=ses('../matte/rvm.onnx'); rec=[np.zeros((1,1,1,1),'f4')]*4
def detoure(im):
    global rec
    a=im[:,:,::-1].transpose(2,0,1)[None].astype('f4')/255
    for _ in range(3 if rec[0].shape[1]==1 else 1): r=m.run(None,{'src':a,'r1i':rec[0],'r2i':rec[1],'r3i':rec[2],'r4i':rec[3],'downsample_ratio':np.array([.75],'f4')}); rec=r[2:]
    return (r[1][0,0].clip(0,1)*255).astype('u1')
R=np.zeros((len(T_),512,512,4),'u1')
for i,t in enumerate(T_):
    c=time.time(); im=pose(v,**lum(t)); R[i,...,:3]=im[:,:,::-1]; R[i,...,3]=detoure(im)
    if i%8==0: print(i,round(t,2),round(time.time()-c,1),flush=True)
if essai: cv2.imwrite('/tmp/vie2.jpg',np.vstack([np.hstack([cv2.resize(r[...,2::-1],(300,300)) for r in R[k:k+5]]) for k in(0,5)]),[1,88])
else: np.savez('vie_dialogue.npz',t=np.array(T_),r=R)
print('fait',flush=True)
