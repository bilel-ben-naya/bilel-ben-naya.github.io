# Donner vie au visage : LivePortrait (ONNX, processeur). Une photo, des réglages de pose et d'expression, une image par réglage.
import cv2,numpy as np,onnxruntime as o
from gfp import visage,T
so=o.SessionOptions(); so.log_severity_level=3; so.intra_op_num_threads=2
ses=lambda f:o.InferenceSession(f,so,providers=['CPUExecutionProvider'])
F,MO,ST,SP=ses('appearance_feature_extractor.onnx'),ses('motion_extractor.onnx'),ses('stitching.onnx'),ses('spade20.onnx')
REP={'soir':[(224,238),(276,240),(250,268),(226,292),(276,292)],'lumiere':[(276,236),(316,226),(334,262),(290,302),(322,292)]}   # repères du visage, dans l'essai 512
ESS={'soir':(612,168,300),'lumiere':(668,392,300)}
BOITE={'soir':(633,165,250),'lumiere':(700,376,270)}                                    # x, y, côté dans la photo 2400
def base(n,HR=1024):                                                                    # la région de tête, avec le visage restauré
    x,y,c=BOITE[n]; g=cv2.imread(f'../patron/{n}_g.png'); k=HR/c; A=np.float32([[1/k,0,x+.5/k-.5],[0,1/k,y+.5/k-.5]])
    im=cv2.warpAffine(g,A,(HR,HR),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP).astype('f4')
    ex,ey,ec=ESS[n]; q=(np.float32(REP[n])*ec/512+np.float32([ex,ey]))*.8; _,r,Mx=visage(cv2.imread(f'../patron/{n}.jpg'),q)
    B=np.vstack([A,[0,0,1]]); S=np.diag([.8,.8,1.]); K=(np.vstack([Mx,[0,0,1]])@S@B)[:2].astype('f4')          # toile -> 2400 -> 1920 -> visage
    m=np.zeros((512,512),'f4'); cv2.rectangle(m,(46,46),(466,466),1,-1); m=cv2.GaussianBlur(m,(0,0),22)
    r2=cv2.warpAffine(r,K,(HR,HR),flags=cv2.INTER_AREA|cv2.WARP_INVERSE_MAP).astype('f4'); m2=cv2.warpAffine(m,K,(HR,HR),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)[...,None]
    return (im*(1-m2)+r2*m2).clip(0,255).astype('u1')
deg=lambda p:float((np.exp(p-p.max())/np.exp(p-p.max()).sum()*np.arange(66)).sum()*3-97.5)
def rot(p,y,r):
    p,y,r=np.radians([p,y,r]); c,s=np.cos,np.sin
    X=np.array([[1,0,0],[0,c(p),-s(p)],[0,s(p),c(p)]]); Y=np.array([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]]); Z=np.array([[c(r),-s(r),0],[s(r),c(r),0],[0,0,1]]); return (Z@Y@X).T
class Vie:
    def __init__(s,im):
        a=cv2.resize(im,(256,256),interpolation=cv2.INTER_AREA)[:,:,::-1].transpose(2,0,1)[None].astype('f4')/255; s.f=F.run(None,{'img':a})[0]; p,y,r,t,e,sc,kp=MO.run(None,{'img':a}); s.p,s.y,s.r=deg(p[0]),deg(y[0]),deg(r[0]); s.t=t[0].copy(); s.t[2]=0; s.e=e.reshape(21,3); s.sc=float(sc[0,0]); s.kp=kp.reshape(21,3); s.xs=s.sc*(s.kp@rot(s.p,s.y,s.r)+s.e)+s.t
    def pose(s,pitch=0,yaw=0,roll=0,yeux=0,sourcil=0,sourire=0,bouche=0,px=0,py=0,dx=0,dy=0,stitch=True):
        e=s.e.copy(); a=lambda i,j,v:e.__setitem__((i,j),e[i,j]+v)
        a(20,1,sourire*-.01);a(14,1,sourire*-.02);a(17,1,sourire*.0065);a(17,2,sourire*.003);a(13,1,sourire*-.00275);a(16,1,sourire*-.00275);a(3,1,sourire*-.0035);a(7,1,sourire*-.0035)
        a(19,1,bouche*.001);a(19,2,bouche*.0001);a(17,1,bouche*-.0001)
        a(11,0,px*(.0007 if px>0 else .001));a(15,0,px*(.001 if px>0 else .0007));a(11,1,py*-.001);a(15,1,py*-.001);y=yeux-py/2
        a(11,1,y*-.001);a(13,1,y*.0003);a(15,1,y*-.001);a(16,1,y*.0003);a(1,1,y*-.00025);a(2,1,y*.00025)
        if sourcil>0:a(1,1,sourcil*.001);a(2,1,sourcil*-.001)
        else:a(1,0,sourcil*-.001);a(2,0,sourcil*.001);a(1,1,sourcil*.0003);a(2,1,sourcil*-.0003)
        x=s.sc*(s.kp@rot(s.p+pitch,s.y+yaw,s.r+roll)+e)+s.t+np.array([dx,dy,0])
        if stitch: d=ST.run(None,{'input':np.concatenate([s.xs.ravel(),x.ravel()])[None].astype('f4')})[0][0]; x=x+d[:63].reshape(21,3); x[:,:2]+=d[63:65]
        r=SP.run(None,{'feature_3d':s.f,'kp_driving':x[None].astype('f4'),'kp_source':s.xs[None].astype('f4')})[0][0]; return (r.transpose(1,2,0).clip(0,1)*255+.5).astype('u1')[:,:,::-1]
