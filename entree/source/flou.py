# La dernière image : le fond passe hors foyer, l'homme et l'affiche restent nets. python3 flou.py l|p [essai]
import cv2,numpy as np,sys,json,os,time
n=sys.argv[1]; essai=len(sys.argv)>2; D=f'plaques_{n}'; O=f'plaques_{n}_nettes'
P={int(k):v for k,v in json.load(open(f'{D}/fin.json')).items()}; der=max(P); deb=1554                 # l'approche commence là
src=O if os.path.isdir(O) else D
if not essai and not os.path.isdir(O): os.makedirs(O); [__import__('shutil').copy(f'{D}/{i:04d}.jpg',f'{O}/{i:04d}.jpg') for i in range(deb,der+1)]
src=O if os.path.isdir(O) else D
S=lambda t,a,b:min(1,max(0,(t-a)/(b-a)))
def disque(im,r):                                   # un flou d'objectif : un disque, dans une lumière linéaire
    d=int(r)*2+1; k=np.zeros((d,d),'f4'); cv2.circle(k,(d//2,d//2),int(r),1,-1); k=cv2.GaussianBlur(k,(0,0),max(.6,r*.12)); return cv2.filter2D(im,-1,k/k.sum(),borderType=cv2.BORDER_REPLICATE)
L=[der] if essai else list(range(deb,der+1)); t0=time.time()
for j,i in enumerate(L):
    im=cv2.imread(f'{src}/{i:04d}.jpg'); H,W=im.shape[:2]; x0,y0,x1,y1=[P[i][k]*(W if k%2==0 else H) for k in range(4)]; s=(x1-x0)/(W*.30146)
    fo=S(i,deb,deb+26); fo=fo*fo*(3-2*fo); 
    if fo<=0: continue
    a=cv2.imread(f'mattes_{n}/{i:04d}.jpg',0).astype('f4')/255; a=np.clip((a-.03)/.94,0,1)
    # le cadre de l'affiche : net, bord franc
    c=np.zeros((H,W),'f4'); b=.107*(x1-x0); cv2.rectangle(c,(int(x0-b),0),(int(x1+b),H),1,-1); c=cv2.GaussianBlur(c,(0,0),1.2)
    net=np.maximum(a,c)[...,None]; f=im.astype('f4')/255; f=f**2.2
    r=(15 if n=='l' else 17)*fo; pl=cv2.dilate(net[...,0],np.ones((5,5)))[...,None]; w=1-pl
    fb=disque(f*w,r); wb=disque(w[...,0],r)[...,None]; B=fb/np.maximum(wb,1e-3); tres=disque(f,r); q=np.clip(wb*6,0,1); B=B*q+tres*(1-q)
    o=(B*(1-net)+f*net).clip(0,1)**(1/2.2)*255; g=np.random.default_rng(i).normal(0,1.6,(H,W,1))*(1-net); o=(o+g).clip(0,255).astype('u1')
    cv2.imwrite('../shots/flou.jpg' if essai else f'{D}/{i:04d}.jpg',o,[1,95])
    if j%20==0: print(i,round(time.time()-t0,1),flush=True)
print('fait',len(L),round(time.time()-t0,1))
