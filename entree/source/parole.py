# des mots aux mouvements de bouche, et les réglages LivePortrait complets (ouverture, étirement, arrondi)
import numpy as np
from lp import *
from vite import tete
cl=lambda x:min(1,max(0,x)); S=lambda t,a,b:(lambda k:k*k*(3-2*k))(cl((t-a)/(b-a)))
def clin(t,L): return max([0]+[max(0,1-abs(t-c)/.085) for c in L])**.8
FORMES={'a':(38,2,0),'e':(17,7,0),'i':(8,11,0),'o':(22,0,9),'ou':(9,0,14),'eu':(18,0,8),'on':(16,0,9),'an':(30,0,3),'j':(7,0,8),'d':(8,3,0),'t':(6,4,0),'s':(3,8,0),'l':(12,4,0),'r':(12,1,1),'f':(3,2,3),'m':(-4,0,2),'p':(-4,0,2),'v':(3,2,3),'k':(14,2,0),'-':(0,0,0)}
def phrase_(t0,_,sons):                          # -> [(instant, ouverture, étirement, arrondi)…]
    o=[(t0-.05,0,0,0)]; t=t0
    for d,s in sons: o.append((t+d*.5,*FORMES[s])); t+=d
    return o+[(t+.07,0,0,0)]
def bouche(t,cles):
    c=sorted(cles); 
    if t<=c[0][0] or t>=c[-1][0]: return 0,0,0
    for p,q in zip(c,c[1:]):
        if p[0]<=t<q[0]: k=S(t,p[0],q[0]); return tuple(p[i]+(q[i]-p[i])*k for i in(1,2,3))
    return 0,0,0
def pose(s,pitch=0,yaw=0,roll=0,yeux=0,sourcil=0,sourire=0,aaa=0,eee=0,woo=0,px=0,py=0,stitch=True):
    e=s.e.copy(); a=lambda i,j,v:e.__setitem__((i,j),e[i,j]+v)
    a(20,1,sourire*-.01);a(14,1,sourire*-.02);a(17,1,sourire*.0065);a(17,2,sourire*.003);a(13,1,sourire*-.00275);a(16,1,sourire*-.00275);a(3,1,sourire*-.0035);a(7,1,sourire*-.0035)
    a(19,1,aaa*.001);a(19,2,aaa*.0001);a(17,1,aaa*-.0001);a(20,2,eee*-.001);a(20,1,eee*-.001);a(14,1,eee*-.001);a(14,1,woo*.001);a(3,1,woo*-.0005);a(7,1,woo*-.0005);a(17,2,woo*-.0005)
    a(11,0,px*(.0007 if px>0 else .001));a(15,0,px*(.001 if px>0 else .0007));a(11,1,py*-.001);a(15,1,py*-.001);y=yeux-py/2
    a(11,1,y*-.001);a(13,1,y*.0003);a(15,1,y*-.001);a(16,1,y*.0003);a(1,1,y*-.00025);a(2,1,y*.00025)
    if sourcil>0:a(1,1,sourcil*.001);a(2,1,sourcil*-.001)
    else:a(1,0,sourcil*-.001);a(2,0,sourcil*.001);a(1,1,sourcil*.0003);a(2,1,sourcil*-.0003)
    x=s.sc*(s.kp@rot(s.p+pitch,s.y+yaw,s.r+roll)+e)+s.t
    if stitch: d=ST.run(None,{'input':np.concatenate([s.xs.ravel(),x.ravel()])[None].astype('f4')})[0][0]; x=x+d[:63].reshape(21,3); x[:,:2]+=d[63:65]
    r=tete(s.f,x[None].astype('f4'),s.xs[None].astype('f4'))[0]; return (r.transpose(1,2,0).clip(0,1)*255+.5).astype('u1')[:,:,::-1]
