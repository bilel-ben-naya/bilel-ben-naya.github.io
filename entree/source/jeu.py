# ce que jouent les visages, seconde par seconde (heures du film)
import numpy as np
from parole import S,clin,phrase_,bouche
ar=np.arange
def sac(t): return .7*np.sin(t*1.9),.8*np.sin(t*1.35+1)
# --- on écoute ---
P1=phrase_(19.0,'',[(.05,'l'),(.05,'e'),(.05,'r'),(.05,'e'),(.05,'l'),(.13,'an'),(.08,'s')]); P2=phrase_(19.5,'',[(.05,'l'),(.05,'e'),(.05,'f'),(.10,'a'),(.05,'k'),(.05,'t'),(.10,'ou')]); P3=phrase_(20.0,'',[(.05,'l'),(.05,'e'),(.05,'d'),(.08,'e'),(.05,'v'),(.12,'i')]); P4=phrase_(20.5,'',[(.05,'l'),(.05,'e'),(.05,'m'),(.14,'e'),(.08,'l')])
def ec_patron(t):
    p,y=sac(t); a,e,w=bouche(t,P1+P2+P3+P4); cal=S(t,21.0,21.4); r=S(t,22.5,23.1); hoche=sum(3.2*np.exp(-((t-c)/.09)**2) for c in(19.12,19.62,20.12,20.62))
    return dict(pitch=p+hoche+4*cal*(1-S(t,22.2,22.5)),yaw=y,roll=.6*np.sin(t*1.1),aaa=a-15,eee=e*.8,woo=w,yeux=-19*clin(t,[18.7,20.42,22.35]),sourcil=4*S(t,18.9,19.1)*(1-cal)+4*S(t,22.35,22.6)*(1-S(t,23.2,23.6)),sourire=.55*r-.05,py=-4*cal*(1-S(t,22.2,22.5)))
P5=phrase_(22.34,'',[(.09,'on'),(.05,'k'),(.08,'o'),(.05,'m'),(.12,'an'),(.05,'s'),(.05,'p'),(.10,'a'),(.05,'r'),(.05,'l'),(.14,'a')])
def ec_guide(t):
    p,y=sac(t+3); a,e,w=bouche(t,P5); ec=S(t,19.05,19.35)*(1-S(t,21.95,22.25)); oui=3.5*np.sin((t-18.72)*14)*np.exp(-((t-18.8)/.16)**2); up=S(t,20.35,20.5)*(1-S(t,20.75,20.95))
    return dict(pitch=p+9*ec*(1-.75*up)+oui+2.5*np.exp(-((t-22.62)/.1)**2),yaw=y+2.5*ec,roll=1.2*np.sin(t*.9)-1.5*ec,aaa=a,eee=e*.8,woo=w,yeux=-19*clin(t,[18.55,19.2,22.05,23.55])-3*ec*(1-up),py=-7*ec*(1-up),sourcil=3*up+4*S(t,22.25,22.4)*(1-S(t,23.1,23.4)),sourire=-.25*ec+.25*S(t,23.1,23.4))
# --- on forme ---
P6=phrase_(24.15,'',[(.10,'e'),(.08,'l'),(.12,'a'),(.10,'-'),(.10,'on'),(.06,'l'),(.09,'i'),(.05,'d'),(.12,'i'),(.12,'-'),(.06,'s'),(.12,'a'),(.25,'-'),(.10,'ou'),(.05,'v'),(.10,'e'),(.08,'r'),(.14,'e'),(.08,'-'),(.10,'e'),(.05,'v'),(.10,'ou'),(.05,'v'),(.10,'a'),(.05,'l'),(.10,'i'),(.05,'d'),(.12,'e')])
def fo_guide(t):
    p,y=sac(t+1); a,e,w=bouche(t,P6); r=S(t,25.0,25.2)*(1-S(t,25.5,25.7))
    return dict(pitch=p+2*np.sin(t*4.1),yaw=y+6*r,roll=1.4*np.sin(t*1.7),aaa=a*.8,eee=e*.7,woo=w,yeux=-19*clin(t,[24.75,26.2]),sourcil=3*r,sourire=-.15+.25*S(t,26.3,26.7))
def fo_femme(t):
    p,y=sac(t+5); rire=S(t,24.9,25.2)*(1-S(t,26.2,26.8))
    return dict(pitch=p-1.5*rire*np.sin((t-25)*16)*.6-2*rire,yaw=y-5*(1-S(t,24.6,24.95)),roll=1.8*np.sin(t*1.5),aaa=6*rire*np.sin((t-25)*16)-8*(1-rire),yeux=-19*clin(t,[24.55,25.75])-3*rire,sourcil=3*rire,sourire=-.35*(1-rire)+.1*rire)
# --- on reste ---
def re(t0,ph,cl):
    def f(t):
        u=t-t0; p,y=sac(u+ph); oui=3*np.sin((u-.75)*13)*np.exp(-((u-.85)/.2)**2); return dict(pitch=p+oui+1.5*S(u,1.2,1.6),yaw=y+4*S(u,.2,.5)*(1-S(u,1.3,1.7)),roll=1.3*np.sin(u*1.6+ph),yeux=-19*clin(u,cl),sourcil=3*S(u,.3,.5)*(1-S(u,1.1,1.4)),sourire=-.2+.4*S(u,.5,.9),aaa=0)
    return f
def rp(t0,ph,cl):
    P=phrase_(t0+.12,'',[(.08,'e'),(.05,'l'),(.10,'a'),(.06,'s'),(.10,'e'),(.05,'r'),(.12,'-'),(.10,'ou'),(.06,'i'),(.12,'a'),(.05,'v'),(.10,'an'),(.05,'t'),(.12,'e'),(.10,'-'),(.08,'e'),(.05,'v'),(.12,'a')])
    def f(t):
        u=t-t0; p,y=sac(u*1.2+ph); a,e,w=bouche(t,P); return dict(pitch=p+1.6*np.sin(u*7),yaw=y+2*np.sin(u*2.2),roll=1.5*np.sin(u*1.9+ph),aaa=a*.7-5,eee=e*.7,woo=w,yeux=-19*clin(u,cl),sourcil=3*np.sin(u*3+ph)**2,sourire=-.1+.3*S(u,1.2,1.7))
    return f
fr=lambda a,b,d:list(ar(a,b,d)); bl=lambda L:[c+d/30 for c in L for d in(-2,0,2)]
JEU={('ecoute','patron'):(ec_patron,[18,18.35,18.6]+fr(18.9,20.95,1/12)+fr(21.0,24.1,.3)+bl([18.7,22.35])),
 ('ecoute','guide'):(ec_guide,[18,18.3]+fr(18.55,19.4,.12)+fr(19.4,22.0,.32)+fr(21.95,22.3,.1)+fr(22.3,23.35,1/12)+fr(23.4,24.1,.25)+bl([18.55,19.2,23.55])),
 ('forme','guide'):(fo_guide,fr(24,27.05,1/10)),('forme','femme'):(fo_femme,fr(24,27.05,1/9)),
 **{(n,'guide'):(re(t0,ph,cl),fr(t0,t0+d+.05,1/7)+bl([t0+c for c in cl])) for n,t0,ph,cl,d in(('j15',62,1,[.6,1.6],2),('j30',64,3,[.45,1.5],2),('mois',66,5,[.7,2.1],3))},
 **{(n,'autre'):(rp(t0,ph,cl),fr(t0,t0+d+.05,1/9)) for n,t0,ph,cl,d in(('j15',62,2,[.35,1.35],2),('j30',64,4,[.8,1.7],2),('mois',66,6,[.5,1.8],3))}}
