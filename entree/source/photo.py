# Une photo devient un plan : relief, caméra, visages vivants, logo brodé. python3 photo.py l|p scène… [t t t]  (avec des instants : essai)
import sys,os,json,subprocess,cv2,numpy as np,time
sys.path.insert(0,'.'); from scenes import SC
nom=sys.argv[1]; qui=[a for a in sys.argv[2:] if a in SC]; ts=[float(a) for a in sys.argv[2:] if a not in SC]; W,H=(1920,1080) if nom=='l' else (1080,1920); K=2
cl=lambda x:min(1,max(0,x)); S=lambda t,a,b:cl((t-a)/(b-a)); smo=lambda k:k*k*(3-2*k)
def relief(im,f):
    if os.path.exists(f): return np.load(f)
    import onnxruntime as o; s=o.InferenceSession('../depth/m.onnx',providers=['CPUExecutionProvider']); h,w=im.shape[:2]; k=14; w2=round((924 if w>h else 518)/k)*k; h2=round(w2*h/w/k)*k
    a=cv2.resize(im[:,:,::-1],(w2,h2),interpolation=cv2.INTER_AREA).astype('f4')/255; a=(a-[.485,.456,.406])/[.229,.224,.225]; d=s.run(None,{'pixel_values':a.transpose(2,0,1)[None].astype('f4')})[0][0]; d=(d-d.min())/(d.max()-d.min()); np.save(f,d.astype('f4')); return d
def net(im): return cv2.addWeighted(im,1.45,cv2.GaussianBlur(im,(0,0),1.5*K/2*1.2),-.45,0)
def prepare(c):
    im=cv2.imread(f"../flux/sorties/{c['im']}.png"); h,w=im.shape[:2]; d=relief(im,f"{c['im']}_d.npy"); G=net(cv2.resize(im,(w*K,h*K),interpolation=cv2.INTER_LANCZOS4)).astype('f4')
    if c.get('logo'):                                                                       # le logo suit les plis : on module sa teinte par la lumière du tissu
        L=c['logo']; L=L if isinstance(L,list) else [L]; lo=cv2.imread('logo.png',cv2.IMREAD_UNCHANGED).astype('f4')
        for x,y,l,rot,sx in L:
            hh,ww=lo.shape[:2]; k=l*K/ww; a=np.radians(rot); M=np.float32([[k*np.cos(a)*sx,-k*np.sin(a),0],[k*np.sin(a)*sx,k*np.cos(a),0]]); M[:,2]=np.array([x*K,y*K])-M[:,:2]@np.array([ww/2,hh/2]); q=cv2.warpAffine(cv2.GaussianBlur(lo,(0,0),max(.1,.45/k*.5)),M,(w*K,h*K),flags=cv2.INTER_AREA); al=q[...,3:]/255; al=cv2.GaussianBlur(al,(0,0),.7)[...,None]
            y0,y1,x0,x1=[int(v*K) for v in(y-l*.35,y+l*.35,x-l*.6,x+l*.6)]; z=cv2.GaussianBlur(G,(0,0),2.2*K); lum=z.max(2); ref=np.median(lum[y0:y1,x0:x1]); mod=np.clip(lum/ref,.55,1.35)[...,None]; cr=np.array([214,232,238],'f4')*min(1,.50+ref/330); G=G*(1-al*.95)+cr*mod*al*.95
    D=cv2.resize(d,(w*K//2,h*K//2),interpolation=cv2.INTER_LINEAR); D=cv2.GaussianBlur(cv2.dilate(D,np.ones((9,9))),(0,0),7); return G.clip(0,255),D,w,h
def camera(c,t):
    q=c['cam']
    if t<=q[0][0]: return q[0][1:]
    for a,b in zip(q,q[1:]):
        if t<=b[0]: k=S(t,a[0],b[0]); k=smo(k) if a.__len__()<5 and b is not q[-1] else k; return tuple(a[i]+(b[i]-a[i])*k for i in(1,2,3))
    return q[-1][1:]
def rendu(sc,ts):
    c=SC[sc][nom]; G,D,w,h=prepare(c); T0,T1=SC[sc]['t0'],SC[sc]['t1']; vis={}
    for n,(x,y,l) in c.get('tetes',{}).items():
        f=f"../vivant/v_{sc}_{nom}_{n}.npz"
        if os.path.exists(f): z=np.load(f); vis[n]=(z['t'],z['r'],x,y,l)
    m=np.zeros((512,512),'f4'); cv2.ellipse(m,(256,250),(196,206),0,0,360,1,-1); m=cv2.GaussianBlur(m,(0,0),26)[...,None]
    yy,xx=np.mgrid[0:H,0:W].astype('f4'); gr=np.random.default_rng(1)
    for t in ts:
        A=G
        if vis:
            A=G.copy()
            for ta,r,x,y,l in vis.values():
                j=int(np.searchsorted(ta,t)); a,b=max(0,j-1),min(len(ta)-1,j); k=0 if a==b else cl((t-ta[a])/(ta[b]-ta[a])); p=r[a].astype('f4')*(1-k)+r[b].astype('f4')*k; n=int(round(l*K)); X,Y=int(round((x-l/2)*K)),int(round((y-l/2)*K)); p=cv2.resize(p[:,:,::-1],(n,n),interpolation=cv2.INTER_CUBIC); mm=cv2.resize(m,(n,n))[...,None]; x0,y0,x1,y1=max(0,X),max(0,Y),min(w*K,X+n),min(h*K,Y+n); p=p[y0-Y:y1-Y,x0-X:x1-X]; mm=mm[y0-Y:y1-Y,x0-X:x1-X]; A[y0:y1,x0:x1]=A[y0:y1,x0:x1]*(1-mm)+p*mm
        cx,cy,l=camera(c,t); k=l/W; px=float(c.get('par',6)*np.sin((t-T0)*.62-.9)); py=float(c.get('par',6)*.25*np.sin((t-T0)*.9))
        u=cx+(xx+.5-W/2)*k; v=cy+(yy+.5-H/2)*k; u0,v0=u.copy(),v.copy()
        for _ in range(3): d=cv2.remap(D,(u*K/2-.5),(v*K/2-.5),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)-c.get('pivot',.62); u=u0+px*d; v=v0+py*d
        o=cv2.remap(A,u*K-.5,v*K-.5,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
        f=c.get('lum'); o=o*(f(t) if f else 1); o+=gr.normal(0,1.7,(H,W,1)).astype('f4')
        def ec(x,y):
            d=float(D[int(min(max(y*K/2,0),D.shape[0]-1)),int(min(max(x*K/2,0),D.shape[1]-1))])-c.get('pivot',.62); return [round(((x-px*d-cx)/k)/W+.5,5),round(((y-py*d-cy)/k)/H+.5,5)]
        yield t,o.clip(0,255).astype('u1'),[v for r in c['rep'] for v in ec(*r)]
if __name__=='__main__':
    if ts and os.environ.get('GARDE'):
        os.makedirs(nom,exist_ok=True); f=f'{nom}/lieux.json'; J=json.load(open(f)) if os.path.exists(f) else {}
        for s in qui:
            for t,o,r in rendu(s,[round(x*30)/30+1e-6 for x in ts if SC[s]['t0']<=x<SC[s]['t1']]): n=round(t*30); cv2.imwrite(f'{nom}/{n:04d}.jpg',o,[1,90]); J[str(n)]=r
        json.dump(J,open(f,'w')); sys.exit()
    if ts:
        out=[]
        for s in qui:
            q=[x for x in ts if SC[s]['t0']<=x<=SC[s]['t1']]
            for t,o,r in rendu(s,q):
                for i in range(0,len(r),2): cv2.circle(o,(int(r[i]*W),int(r[i+1]*H)),9,(255,0,255),3)
                out.append(cv2.resize(o,(W//2,H//2),interpolation=cv2.INTER_AREA))
        cv2.imwrite(f'/tmp/ph_{nom}.jpg',np.hstack(out),[1,88]); sys.exit()
    os.makedirs(nom,exist_ok=True); f=f'{nom}/lieux.json'
    for s in qui:
        n0,n1=round(SC[s]['t0']*30),round(SC[s]['t1']*30); t1=time.time(); L={}
        for t,o,r in rendu(s,[n/30+1e-6 for n in range(n0,n1)]): n=round(t*30); cv2.imwrite(f'{nom}/{n:04d}.jpg',o,[1,94,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); L[str(n)]=r
        J=json.load(open(f)) if os.path.exists(f) else {}; J.update(L); json.dump(J,open(f,'w')); print(nom,s,n1-n0,'images',round(time.time()-t1),'s',flush=True)
