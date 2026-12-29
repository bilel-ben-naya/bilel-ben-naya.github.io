"""Bande-son de « Appuyez sur Entrée » : tout est composé et synthétisé ici, note par note.
Instruments échantillonnés : FluidR3 GM (Frank Wen), CC BY 3.0. Le reste : numpy."""
import numpy as np, subprocess, os, sys
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR=48000; FIN=88.0; N=int(FIN*SR); rng=np.random.default_rng(7)
DK=0.0                                                           # décalage entre l'heure écrite dans la partition et celle du film
NOMS=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']
def midi(s):
    s=s.replace('F#','Gb').replace('C#','Db').replace('G#','Ab').replace('D#','Eb').replace('A#','Bb'); return NOMS.index(s[:-1])+12*(int(s[-1])+1)
cache={}
def ech(inst,m):
    k=(inst,m)
    if k in cache: return cache[k]
    nom=f"{NOMS[m%12]}{m//12-1}"; f=f'ech/{inst}/{nom}.npy'
    if not os.path.exists(f):
        os.makedirs(f'ech/{inst}',exist_ok=True); u=f'https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FluidR3_GM/{inst}-mp3/{nom}.mp3'
        d=subprocess.run(['curl','-sS','-m','40','--retry','3',u],capture_output=True).stdout
        r=subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-f','f32le','-ac','2','-ar',str(SR),'pipe:1'],input=d,capture_output=True).stdout
        a=np.frombuffer(r,'<f4').reshape(-1,2).copy(); s=np.argmax(np.abs(a).max(1)>.004); a=a[max(0,s-40):]; np.save(f,a)
    cache[k]=np.load(f)*4.2; return cache[k]
class Bus:
    def __init__(s): s.a=np.zeros((N+SR*4,2),'float32')
    def met(s,x,t,v=1.,pan=0.):
        if x.ndim==1: x=np.stack([x,x],1)
        i=int(round((t+DK)*SR)); 
        if i<0: x=x[-i:]; i=0
        g=np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])*1.414*v; n=min(len(x),len(s.a)-i); s.a[i:i+n]+=(x[:n]*g).astype('float32')
sfx,bat,mus,basse,halls,att,plu=[Bus() for _ in range(7)]      # effets, batterie, musique, basse, envoi réverb, attente, pluie
def env(n,a,d): e=np.exp(-np.arange(n)/SR/d); k=max(1,int(a*SR)); e[:k]*=np.linspace(0,1,k); return e
def filtre(x,typ,f,o=2): return sosfilt(butter(o,np.array(f)/(SR/2),typ,output='sos'),x,axis=0)
def br(d): return rng.standard_normal(int(d*SR)).astype('float32')
def glisse(f0,f1,d,k=None):                                      # phase d'un son dont la hauteur glisse
    t=np.arange(int(d*SR))/SR; f=f1+(f0-f1)*np.exp(-t/(k or d/4)); return np.sin(2*np.pi*np.cumsum(f)/SR)
def note(inst,n,t,d=.5,v=.5,pan=0,rev=.25,bus=mus,rel=.12,att_=0):
    x=ech(inst,midi(n) if isinstance(n,str) else n); L=min(len(x),int((d+rel)*SR)); x=x[:L].copy(); r=int(rel*SR); x[-r:]*=np.linspace(1,0,min(r,L))[:,None]
    if att_: k=min(L,int(att_*SR)); x[:k]*=np.linspace(0,1,k)[:,None]**1.5
    bus.met(x,t,v,pan); halls.met(x,t,v*rev,pan*.5)
# ---------- le bruit des choses ----------
def _tic():
    n=int(.09*SR); t=np.arange(n)/SR; return (.62*np.sin(2*np.pi*1180*t)*np.exp(-t/.011)+.36*np.sin(2*np.pi*2390*t)*np.exp(-t/.007)+.6*np.sin(2*np.pi*232*t)*np.exp(-t/.02)+.10*rng.standard_normal(n)*np.exp(-t/.0025)).astype('float32')
TIC=_tic()
def tic(t,v=.42,bus=sfx,rev=.35): bus.met(TIC,t,v); halls.met(TIC,t,v*rev)
def frappe(t,v=.34,bus=sfx,grave=1.):
    d=.07; n=int(d*SR); x=filtre(br(d),'bandpass',[1500+rng.random()*900,4300+rng.random()*2200])*env(n,.0004,.0065+rng.random()*.003)*2.1; tt=np.arange(n)/SR; x+=np.sin(2*np.pi*(175+rng.random()*70)*grave*tt)*np.exp(-tt/.014)*.55
    b=filtre(br(d),'bandpass',[2500,6000])*env(n,.0004,.004)*.5; x[int(.03*SR):]+=b[:n-int(.03*SR)]*.5; bus.met(x,t,v*(.8+.4*rng.random()),(rng.random()-.5)*.5); halls.met(x,t,v*.10)
def tape(t0,texte,dt,v=.34,bus=sfx):
    for i,c in enumerate(texte):
        if c!=' ': frappe(t0+i*dt,v,bus)
        else: frappe(t0+i*dt,v*.8,bus,.7)
def souffle(t,d,f0,f1,v=.4,pan0=0,pan1=0,pic=.6,q=.6,bus=sfx,rev=.3):
    n=int(d*SR); x=br(d); k=16; out=np.zeros(n,'float32'); seg=n//k+1                      # balayage par morceaux fondus
    w=np.hanning(seg*2)
    for i in range(k+1):
        c=f0*(f1/f0)**(i/k); lo,hi=max(30,c*(1-q*.55)),min(SR*.46,c*(1+q)); a=max(0,(i-1)*seg); b=min(n,(i+1)*seg)
        if b<=a: continue
        y=filtre(x[a:b],'bandpass',[lo,hi]); w0=w[(a-(i-1)*seg):(a-(i-1)*seg)+b-a]; out[a:b]+=y*w0
    p=np.arange(n)/n; e=np.where(p<pic,(p/pic)**2.2,((1-p)/(1-pic))**1.6); out*=e; pan=np.linspace(pan0,pan1,n); st=np.stack([out*np.cos((pan+1)*np.pi/4),out*np.sin((pan+1)*np.pi/4)],1)*1.9; bus.met(st,t,v); halls.met(st,t,v*rev)
def boum(t,v=.9,f0=130,f1=36,d=.9,rev=.35,cl=.5,bus=sfx):
    n=int(d*SR); x=glisse(f0,f1,d,.05)*env(n,.001,d/3.2); b=filtre(br(d),'lowpass',420)*env(n,.001,.07)*2.6*cl; c=filtre(br(d),'highpass',1800)*env(n,.0005,.012)*.35*cl; bus.met((x+b+c).astype('float32'),t,v); halls.met((x*.4+b+c).astype('float32'),t,v*rev)
def papier(t,v=.5,pan=0):
    d=.13; n=int(d*SR); x=filtre(br(d),'bandpass',[900,7000])*env(n,.0008,.018+rng.random()*.012)*1.5+glisse(210,95,d,.02)*env(n,.001,.03)*.8; sfx.met(x,t,v*(.85+.3*rng.random()),pan); halls.met(x,t,v*.2)
def grosse(t,v=1.):                                              # LA touche Entrée
    d=.35; n=int(d*SR); tt=np.arange(n)/SR; x=filtre(br(d),'bandpass',[700,5200])*env(n,.0004,.013)*2.2+np.sin(2*np.pi*142*tt)*np.exp(-tt/.045)*1.1+np.sin(2*np.pi*388*tt)*np.exp(-tt/.018)*.5
    x2=np.zeros(n); k=int(.075*SR); x2[k:]=(filtre(br(d),'bandpass',[1300,6500])*env(n,.0004,.008))[:n-k]*.9; sfx.met((x+x2).astype('float32'),t,v*.8); halls.met((x+x2).astype('float32'),t,v*.35)
def kick(t,v=.85): n=int(.34*SR); x=glisse(165,47,.34,.028)*env(n,.0008,.11)*1.15+filtre(br(.34),'highpass',2500)*env(n,.0003,.004)*.35; bat.met(x.astype('float32'),t,v); KICKS.append(t+DK)
KICKS=[]
def clap(t,v=.5):
    n=int(.3*SR); x=np.zeros(n,'float32')
    for d in(0,.011,.021,.03): k=int(d*SR); x[k:]+=(filtre(br(.3),'bandpass',[850,3800])*env(n,.0005,.009 if d<.03 else .06))[:n-k]
    bat.met(x*1.5,t,v,.08); halls.met(x*1.5,t,v*.3)
def hat(t,v=.2,d=.028,pan=.25): n=int(.16*SR); x=filtre(br(.16),'highpass',7800)*env(n,.0004,d); bat.met(x*1.2,t,v,pan)
def shaker(t,v=.1): n=int(.1*SR); x=filtre(br(.1),'bandpass',[5000,11000])*env(n,.014,.022); bat.met(x*1.4,t,v,-.3)
def scie(f,d,det=.006,n=5,lp=2600):                              # nappe de dents de scie désaccordées
    t=np.arange(int(d*SR))/SR; o=np.zeros((len(t),2)); 
    for i in range(n):
        r=1+det*(i/(n-1)*2-1); p=(f*r*t+rng.random())%1; s=2*p-1; pa=(i/(n-1)*2-1)*.8; o[:,0]+=s*np.cos((pa+1)*np.pi/4); o[:,1]+=s*np.sin((pa+1)*np.pi/4)
    return filtre(o,'lowpass',lp,2)/n
def hz(n): return 440*2**((midi(n)-69)/12)
def nappe(ns,t,d,v=.2,lp=2400,a=.02,r=.25,rev=.4,bus=mus):
    for n in ns: x=scie(hz(n),d+r,lp=lp); L=len(x); e=np.ones(L); k=int(a*SR); e[:k]=np.linspace(0,1,k); q=int(r*SR); e[-q:]*=np.linspace(1,0,q)**1.5; x=x*e[:,None]; bus.met(x,t,v); halls.met(x,t,v*rev)
def sub(n,t,d,v=.5):
    f=hz(n); T=np.arange(int((d+.03)*SR))/SR; x=np.sin(2*np.pi*f*T)+.42*np.tanh(2.2*np.sin(2*np.pi*f*T+.3))+.22*np.sin(4*np.pi*f*T)+filtre(((f*2*T)%1*2-1),'lowpass',420)*.35; e=np.ones(len(T)); k=int(.004*SR); e[:k]=np.linspace(0,1,k); q=int(.03*SR); e[-q:]*=np.linspace(1,0,q); e*=.55+.45*np.exp(-T/.16); basse.met((x*e).astype('float32'),t,v)
def cymbale(t,v=.4,d=1.8): n=int(d*SR); x=filtre(br(d),'highpass',4200)*env(n,.001,d/4.2)+filtre(br(d),'bandpass',[2500,5200])*env(n,.001,d/7)*.5; bat.met(np.stack([x,np.roll(x,311)],1).astype('float32'),t,v*.6); halls.met(x.astype('float32'),t,v*.2)
def envers(t1,d,v=.4): n=int(d*SR); x=filtre(br(d),'highpass',2600)*np.linspace(0,1,n)**3.2; sfx.met(np.stack([x,np.roll(x,403)],1).astype('float32'),t1-d,v)
def bip(f,t,v=.2,d=.07,pan=0):                                   # le ping-pong de 1972
    T=np.arange(int(d*SR))/SR; x=np.sign(np.sin(2*np.pi*f*T))*.5; x=filtre(x,'lowpass',5200)*np.where(T<d-.008,1,np.clip((d-T)/.008,0,1)); sfx.met(x.astype('float32'),t,v,pan); halls.met(x.astype('float32'),t,v*.35,pan)

# ==================== la partition ====================
AM={'D':(['D4','F#4','A4','D5'],'D2'),'A':(['C#4','E4','A4','E5'],'A1'),'Bm':(['D4','F#4','B4','F#5'],'B1'),'G':(['D4','G4','B4','G5'],'G1'),'As':(['D4','E4','A4','E5'],'A1')}
def coup(t,a,d,v=1.):
    ns,b=AM[a]; nappe(ns,t,d,.115*v,3400,.004,.12,.35)
    for m in ns: note('acoustic_grand_piano',m,t,d+.3,.20*v,.1,.25); note('pizzicato_strings',midi(m)+12 if midi(m)<74 else midi(m),t,.3,.20*v,-.2,.3)
def ligneb(t0,t1,a,v=.46):
    t=t0
    while t<t1-.01: sub(AM[a][1],t,.10 if abs((t*2)%1)<.01 else .2,v*(.55 if abs((t*2)%1)<.01 else 1)); t+=.25
def arp(t0,t1,a,v=.15):
    ns=AM[a][0]; i=0; t=t0
    while t<t1-.01: note('marimba',midi(ns[[0,2,1,3,2,1,3,2][i%8]])+12,t,.2,v*(1 if i%4==0 else .72),[-.5,.5][i%2]*.8,.35); i+=1; t+=.125

def bloup(t,n,v=.30,pan=0):                                      # une bulle qui éclot
    d=.11; m=int(d*SR); T=np.arange(m)/SR; f=330+620*(T/d)**.6; x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-T/.035)*np.clip(T/.002,0,1)+filtre(br(d),'bandpass',[1500,5200])*env(m,.0004,.006)*.7; sfx.met(x.astype('float32'),t,v,pan); halls.met(x.astype('float32'),t,v*.3,pan); note('marimba',n,t+.012,.35,v*.62,pan,.35)
def neon(t0,d,v):                                                # le tube qui grésille
    m=int(d*SR); T=np.arange(m)/SR; x=np.sign(np.sin(2*np.pi*100*T))*.35+np.sin(2*np.pi*200*T)*.4+np.sin(2*np.pi*400*T+1)*.25; x=filtre(x,'bandpass',[180,3200])*(.8+.2*np.sin(2*np.pi*23*T)); x*=np.clip(T/.003,0,1)*np.clip((d-T)/.004,0,1); sfx.met(x.astype('float32'),t0,v,.25); halls.met(x.astype('float32'),t0,v*.25,.2)
def declic(t,v): m=int(.12*SR); x=filtre(br(.12),'bandpass',[1200,6500])*env(m,.0003,.006)*2.4+glisse(420,120,.12,.012)*env(m,.0004,.02)*1.2; sfx.met(x.astype('float32'),t,v,.25); halls.met(x.astype('float32'),t,v*.5,.2)
# l'abribus : le temps presse, les pensées arrivent
for i in range(12): tic(i*.5,.26+.02*i)
IDEES=[.4,1.0,1.7,2.25,2.7,3.05,3.35,3.65,3.85,4.0,4.15,4.28,4.40,4.52,4.62,4.72,4.81,4.9,4.98,5.06]
GAM=['D4','F4','A4','E4','G4','Bb4','F4','A4','D5','G4','Bb4','E5','A4','D5','F5','Bb4','E5','G5','A5','Bb5']
for i,t in enumerate(IDEES): bloup(t,GAM[i],.40 if i<8 else .30,[-.45,-.6,.5,.55,-.5,.4,-.6,.55,-.3,.6,-.2,.3,-.6,.6,-.6,.2,-.4,.4,-.4,.1][i])
nappe(['D2','A2'],0,5.4,.055,600,1.2,.4)
ACC={'Dm':['D3','F3','A3','D4'],'Bb':['Bb2','D3','F3','Bb3'],'A':['A2','C#3','E3','A3']}; mot=[0,2,1,2,3,2,1,2]
for i in range(19):
    t=.5+i*.25; a=ACC['Dm' if t<2 else 'Bb' if t<3.5 else 'A']; f=.20+.30*(t/5); note('pizzicato_strings',midi(a[mot[i%8]])+12,t,.35,f,-.25,.3); (i%2==0) and note('pizzicato_strings',midi(a[0]),t,.4,.30+.05*t,0,.2)
    if t>1.5: shaker(t,.05+.012*t)
for t,v in((1.6,.55),(3.6,.70)): boum(t,v,120,42,.7,.35,.5); souffle(t-.22,.26,500,2600,.24,0,0,.9)
for k in range(6): papier(2.36+k*.125,.26,.45)
for k,t in enumerate((3.5,3.75,4.0,4.125,4.25,4.375,4.5)): bip([440,659.3][k%2],t,.07,.05,-.6)
DK=-21.0
# triez : le ballon gonfle
ARR=[23,23.5,24,24.25,24.5,24.75,24.875,25]+list(np.arange(25.09,26.4,.055))
gl=['D5','F5','A5','D5','A5','C6','D6','F6']; pen=['D5','F5','G5','A5','C6','D6','F6','G6','A6']
for i,t in enumerate(ARR): note('glockenspiel' if i>=1 else 'glockenspiel',gl[i] if i<8 else pen[int(rng.integers(0,9))],t,.5 if i<8 else .16,.34 if i<8 else .13+.004*i,(rng.random()-.5)*(.4 if i<8 else 1.4),.35); (i<8) and sfx.met(TIC,t,.25)
for t in np.arange(23.5,25,.5): note('pizzicato_strings','A2',t,.3,.34); note('pizzicato_strings','A3',t+.25,.3,.2)
for t in np.arange(25,26.95,.25): note('pizzicato_strings','A2',t,.2,.34+.12*(t-25)); note('pizzicato_strings','Bb3' if int(t*4)%2 else 'A3',t+.125,.2,.24+.10*(t-25))
for m,a in[('A2',.20),('E3',.15),('A3',.17),('Bb3',.13),('E4',.13)]: note('string_ensemble_1',m,24.2,2.76,a*.95,0,.35,rel=.02,att_=2.5)
n=int(2.0*SR); T=np.arange(n)/SR; p=T/2; x=np.sin(2*np.pi*np.cumsum(220*2**(p*2.2))/SR)*p**2.4*.5+filtre(br(2.0),'highpass',1500)*p**3*.9; sfx.met(x.astype('float32'),24.99,.34); halls.met(x.astype('float32'),24.99,.08)
n=int(.62*SR); T=np.arange(n)/SR; f=420+260*T/.62+90*np.sin(2*np.pi*17*T)+60*np.sin(2*np.pi*29*T); x=filtre(((np.cumsum(f)/SR)%1*2-1),'bandpass',[700,3600])*np.hanning(n)**.5; sfx.met(x.astype('float32'),26.37,.13)      # le caoutchouc couine
souffle(26.55,.44,3200,900,.20,0,0,.95)
FUITE=27.0; d=.5; n=int(d*SR); x=br(d)*env(n,.0002,.010)*1.5+filtre(br(d),'bandpass',[500,3000])*env(n,.0004,.035)*1.6+glisse(900,120,d,.012)*env(n,.0002,.03)*1.2; sfx.met(x.astype('float32'),27.0,.95); halls.met(x.astype('float32'),27.0,.20)
DK=0.0
# un battement de silence, puis l'affiche
souffle(6.12,.40,400,3400,.46,-.2,.35,.9)
for t0,d in((6.5,.066),(6.633,.067),(6.8,.35)): declic(t0,.62); neon(t0,d,.16)
neon(7.15,1.5,.035); boum(6.8,.85,120,38,1.2,.5,.5); envers(6.8,.28,.30)
for m,v in[('D3',.34),('A3',.32),('D4',.30),('F#4',.30),('A4',.24)]: note('string_ensemble_1',m,6.8,3.25,v*.62,0,.55,rel=.6,att_=.35)
for m in('D4','F#4','A4'): note('choir_aahs',m,6.8,3.1,.13,0,.6,rel=.6,att_=.5)
for i,m in enumerate(('D5','F#5','A5','D6')): note('glockenspiel',m,6.86+i*.09,1.4,.26,-.3+i*.2,.6)
note('acoustic_grand_piano','D2',6.8,3.0,.40,0,.4); bloup(7.0,'A5',.34,-.3); souffle(7.68,1.1,200,1100,.26,-.2,.1,.6)
DK=0.0
def solo(L,inst='acoustic_grand_piano',v=.42,rev=.55,pan=.1):
    for t,m,d in L: note(inst,m,t,d,v,pan,rev)
tape(8.4,'Et si l’IA s’en occupait ?',.038,.34); solo([(9.25,'A4',.4),(9.5,'B4',.4),(9.75,'E5',1.0)]); note('celesta','E5',9.75,1.0,.16,.2,.6)
souffle(9.86,.22,900,3400,.22,.3,-.3,.6); bloup(10.18,'A3',.34,-.3)
solo([(10.25,'D3',.30),(10.5,'C#3',.30),(10.75,'B2',.30),(11.0,'A2',.6)],'bassoon',.62,.35,-.25); note('pizzicato_strings','A2',11.0,.4,.30,0,.3)
souffle(11.36,.22,900,3400,.22,-.3,.3,.6); tape(11.55,'Vous permet-il d’optimiser ?',.026,.32); solo([(12.0,'A4',.35),(12.25,'D5',.9)]); note('celesta','D5',12.25,.9,.18,.2,.6)
souffle(12.86,.22,900,3400,.22,.3,-.3,.6); bloup(13.18,'F3',.34,-.3)
solo([(13.25,'C3',.62),(14.0,'A2',.22)],'bassoon',.66,.35,-.25); note('pizzicato_strings','A2',14.0,.3,.34,0,.3)
souffle(14.36,.22,900,3400,.22,-.3,.3,.6); envers(14.5,.6,.16); tape(14.55,'Nous vous proposons un réel accompagnement.',.034,.32); souffle(16.10,.34,700,2600,.20,-.3,.3,.6); frappe(16.12,.30,sfx,1.3)
MEL=[(14.5,'F#5',.7),(15.25,'E5',.25),(15.5,'D5',.45),(16.0,'A4',.45),(16.5,'B4',.45),(17.0,'D5',.45)]
solo(MEL,v=.40)
for t,m,d in MEL: note('celesta',m,t,d,.12,.25,.6)
for t,a,u in((15.5,'G',16.5),(16.5,'As',17.95)):                      # l'accompagnement
    for k,m in enumerate(AM[a][0][:3]): note('string_ensemble_1',m,t,u-t,.24,.1,.55,att_=.25,rel=.25); note('acoustic_guitar_nylon',midi(m),t+k*.06,1.2,.34,-.3,.4)
    note('contrabass' if False else 'cello',AM[a][1][:-1]+'2',t,u-t,.40,0,.45,att_=.10,rel=.3)
souffle(17.28,.24,1800,600,.20,.1,0,.4); souffle(17.42,.62,180,3000,.62,.1,0,.88,rev=.35); envers(18.0,.8,.24)
# 1. on écoute : quelqu'un s'assoit, la mélodie a une deuxième voix
boum(18.0,.62,120,40,.9,.4,.5); cymbale(18.0,.20,1.6); boum(18.36,.36,150,60,.5,.35,.3); note('glockenspiel','A5',18.36,1.0,.34,.3,.6); note('glockenspiel','D6',18.46,1.4,.36,.3,.6)
def marche(t0,t1,a,v=1.,guit=True):                                 # la petite marche : guitare, violoncelle, balais
    ns=AM[a][0]; t=t0; i=0
    while t<t1-.01:
        if guit: note('acoustic_guitar_nylon',midi(ns[[0,2,1,3][i%4]]),t,.5,.30*v,-.35,.35)
        if i%2==0: note('pizzicato_strings',AM[a][1][:-1]+'2',t,.4,.34*v,0,.3)
        shaker(t+.0,.05*v); i+=1; t+=.25
    note('cello',AM[a][1][:-1]+'2',t0,t1-t0,.22*v,0,.45,att_=.08,rel=.2)
for t,a,u in((18.5,'D',19.5),(19.5,'A',21.0),(21.0,'Bm',22.5),(22.5,'G',24.0)): marche(t,u,a)
for t in np.arange(18.5,24.0,.5): kick(t,.30); hat(t+.25,.09)
for k,(t,m) in enumerate(zip((19,19.5,20,20.5),('D4','F#4','A4','B4'))): bloup(t,m,.44,-.5+.1*k)
solo([(21.0,'F#5',.45),(21.5,'E5',.2),(21.75,'D5',.2),(22.0,'B4',.45),(22.5,'D5',.7),(23.25,'E5',.2),(23.5,'F#5',.4)],v=.36); solo([(21.0,'D5',.9),(22.0,'F#4',.45),(22.5,'B4',.95),(23.5,'D5',.4)],'viola',.20,.5,-.2)
souffle(20.62,.34,500,2200,.22,.3,0,.6); papier(20.72,.40,.2)
for k in range(4): souffle(21.0+k*.125,.32,900,3600,.16,-.5,0,.7); papier(21.33+k*.125,.34,0); note('marimba',('D5','F#5','A5','D6')[k],21.33+k*.125,.3,.30,0,.35)
souffle(22.0,.30,1200,3400,.20,-.3,.3,.6); tic(22.02,.36); bloup(22.3,'A4',.38,.45)
# 2. on forme : l'équipe entre dans la danse
souffle(23.78,.26,800,3000,.26,-.3,.3,.8); cymbale(24.0,.26,1.8); boum(24.0,.50,125,42,.8,.35,.5)
for t,a,u in((24.0,'D',25.5),(25.5,'G',26.5),(26.5,'As',27.0)): marche(t,u,a,1.15); ligneb(t,u,a,.24); arp(t,u,a,.10)
for t in np.arange(24.0,27.0,.5): kick(t,.46); hat(t+.25,.16)
for t in(24.5,25.5,26.5): clap(t,.26)
solo([(24.0,'A5',.45),(24.5,'F#5',.45),(25.0,'D5',.45),(25.5,'G5',.45),(26.0,'B5',.45),(26.5,'A5',.45)],v=.36); solo([(24.0,'F#5',.95),(25.0,'A4',.45),(25.5,'D5',.95),(26.5,'E5',.45)],'viola',.22,.5,-.2)
note('glockenspiel','A5',24.14,1.0,.30,.2,.5); note('glockenspiel','D6',24.24,1.2,.30,.2,.5); souffle(26.60,.46,300,2600,.48,-.7,.7,.72)
# 3. la leçon : tout seul devant la machine
tape(27.3,'Fais les relances.',.045,.34); souffle(27.72,.3,200,900,.20,0,0,.7); frappe(28.02,.5,sfx,.6)
for t in(27.0,27.5,28.0): note('pizzicato_strings','D3',t,.3,.30,-.1,.3); note('pizzicato_strings','A3',t+.25,.3,.18,.1,.3)
grosse(28.5,.72); note('celesta','E6',28.76,.5,.40,.1,.5); note('celesta','A6',28.90,.9,.44,.1,.5); note('glockenspiel','A6',28.90,.9,.26,.1,.5); bloup(28.76,'A4',.30,0)
souffle(29.18,.24,600,2400,.18,0,0,.6)
for k,m in enumerate(('A5','C#6','E6')): note('celesta',m,29.28+k*.10,.5,.24,.1,.5)
# « Tous ?! »
for m,v in(('D2',.62),('Ab2',.55),('D3',.50),('F3',.44),('B3',.40)): note('trombone' if m in('D2','Ab2','D3') else 'string_ensemble_1',m,30.25,.62,v*.62,0,.45,rel=.10); 
boum(30.25,.85,110,34,1.0,.5,.8); note('timpani','D2',30.25,.8,.5,0,.4); bloup(30.25,'D3',.40,-.2)
for i in range(14): note('string_ensemble_1',('F4','Gb4')[i%2],30.32+i*.05,.05,.10,.1,.4,rel=.03)
# quelqu'un vous montre
souffle(30.98,.30,700,2600,.20,.3,-.3,.6); bloup(31.25,'A4',.40,-.2); note('glockenspiel','D6',31.27,1.0,.30,-.2,.5)
for t,a,u in((31.25,'Bm',32.25),(32.25,'G',33.25),(33.25,'As',34.25)): marche(t,u,a,.95)
for t in(31.5,32.0,32.5,33.0,33.5,34.0): kick(t,.32); hat(t+.25,.12)
souffle(31.98,.24,900,3600,.22,-.3,.1,.5); tic(32.02,.34); tape(32.36,'Prépare',.062,.38); bloup(32.92,'B4',.24,0); tape(33.05,'Je valide.',.062,.38)
solo([(32.25,'B4',.45),(32.75,'D5',.45),(33.25,'E5',.45),(33.75,'F#5',1.0)],v=.36); solo([(32.25,'G4',.95),(33.25,'C#5',.95)],'viola',.20,.5,-.2)
note('glockenspiel','F#5',33.75,1.4,.34,.1,.6); note('glockenspiel','A5',33.86,1.6,.36,.1,.6); souffle(34.06,.3,200,900,.20,0,0,.7); frappe(34.38,.5,sfx,.6)
for m,v in[('D3',.30),('A3',.28),('D4',.26),('F#4',.26)]: note('string_ensemble_1',m,34.25,1.20,v*.60,0,.5,rel=.10,att_=.30)
for t in(34.5,34.75,35.0,35.25): note('pizzicato_strings','A2',t,.25,.30+.05*(t-34.5),0,.3); shaker(t,.07)
DK=2.5
# Entrée
grosse(33.0,1.); boum(33.0,.72,110,34,1.0,.4,.3); souffle(33.03,.42,300,1500,.40,0,0,.3)
DK=17.0
# le bureau enseveli : on recule, tout est là, ça pèse
souffle(18.82,.92,260,2400,.50,0,0,.30); boum(18.9,.55,120,34,1.1,.4,.5); boum(19.68,.80,95,31,1.5,.5,.6)
for k in range(12): papier(18.95+k*.062+rng.random()*.02,.34-.012*k,(rng.random()-.5)*1.6)
for m,v in[('D2',.42),('A2',.34),('D3',.30),('F3',.30),('A3',.22)]: note('string_ensemble_1',m,19.66,.86,v*.62,0,.5,rel=.10,att_=.10)
note('acoustic_grand_piano','D1',19.68,1.2,.42,0,.5); note('acoustic_grand_piano','D2',19.68,1.2,.34,0,.5)
for k,n_ in enumerate(('D4','F4','A4','D5')): bloup(19.60+k*.1,n_,.40,[-.6,-.35,.35,.6][k])
for t in(20.0,20.25): tic(t,.42)
envers(20.5,.42,.50); souffle(20.04,.44,900,3400,.24,0,-.5,.8)
# elle passe, pile par pile
TP=[20.5,21.5,22.5,23.5]; PAN=[-.7,-.42,.42,.7]
for k,(t0,a) in enumerate(zip(TP,('D','A','Bm','G'))):
    coup(t0,a,.62,1.05); coup(t0+.75,a,.18,.7); ligneb(t0,t0+1,a); arp(t0,t0+1,a,.13); boum(t0,.62 if k else 1.0,150,35,1.0,.4,.9); clap(t0+.5,.5)
    souffle(t0+.02,1.02,420,3000,.46,PAN[k],PAN[k]*.15,.62,q=.8,rev=.25)                                       # l'aspiration
    for i in range(24): papier(t0+.03+.72*(i/24)**.9+rng.random()*.025,.40*(1-.5*i/24),PAN[k]*(1-i/26)+(rng.random()-.5)*.4)
    for i in range(6): declic(t0+.62+i*.055,.10+.02*i)
    n1,n2=[('F#5','A5'),('A5','C#6'),('B5','D6'),('D6','G6')][k]; note('glockenspiel',n1,t0+.40,.8,.42,PAN[k]*.6,.5); note('glockenspiel',n2,t0+.50,1.2,.52,PAN[k]*.6,.6); note('celesta',n2,t0+.50,1.0,.26,PAN[k]*.6,.5)
    if k<3: souffle(t0+.58,.42,1200,3800,.18,PAN[k],PAN[k+1],.75)
cymbale(20.5,.62,2.2); cymbale(22.5,.30,1.4)
for t in np.arange(20.5,24.5,.5): kick(t); hat(t+.25,.26)
for t in np.arange(20.5,24.45,.125): hat(t,.055,.012,-.3)
# plus rien sur le bureau
boum(24.5,.85,125,36,1.4,.5,.6); cymbale(24.5,.46,2.6); note('acoustic_grand_piano','D2',24.5,1.6,.44,0,.5)
for m,v in[('D3',.34),('A3',.32),('D4',.32),('F#4',.32),('A4',.28),('D5',.22)]: note('string_ensemble_1',m,24.5,1.35,v*.56,0,.55,rel=.35,att_=.04); 
for m in('D4','F#4','A4'): note('choir_aahs',m,24.5,1.25,.16,0,.6,rel=.4,att_=.08); note('acoustic_grand_piano',m,24.5,1.3,.26,.1,.5)
for i,m in enumerate(('D5','F#5','A5','D6')): note('glockenspiel',m,24.62+i*.10,1.4,.36,-.3+i*.2,.6)
sub('D2',24.5,.8,.34); souffle(25.02,.98,240,2600,.46,0,0,.82); envers(26.0,.5,.30)
DK=4.5
# rien ne part sans votre validation
tape(38.62,'Rien ne part sans votre validation.',.030,.30); nappe(['G2','D3','A3','B3'],38.55,1.55,.075,900,.2,.9,.5)
for t in(39.,39.5,40.): kick(t,.34)
souffle(39.28,.3,200,900,.18,0,0,.7); frappe(39.6,.5,sfx,.6); tic(39,.30); tic(40,.36)
# validé
grosse(41.0,1.); boum(41.0,.9,150,36,1.1,.4,.7); cymbale(41.02,.5,1.9); note('glockenspiel','A5',41.05,1.2,.50,-.1,.5); note('glockenspiel','D6',41.17,1.6,.62,.1,.6); note('celesta','D6',41.17,1.2,.3,.1,.5)
for t,a,u in[(41.,'D',42.),(42.,'Bm',43.),(43.,'G',43.75),(43.75,'As',44.25)]: coup(t,a,(u-t)*.72,.85); ligneb(t,u,a); arp(t,u,a,.12)
for t in np.arange(41.,44.2,.5): kick(t,.8); hat(t+.25,.24)
for t in(41.5,42.5,43.5): clap(t,.46)
DK=0.0
# le temps gagné ? la semaine monte, puis ses corvées se tassent, jour après jour
tape(46.52,'Le temps gagné ?',.042,.26); souffle(47.30,.44,500,2600,.24,0,0,.7)
for k,m in enumerate(('D4','F#4','A4','D5','F#5')): t=47.50+k*.06; note('marimba',m,t,.35,.34,-.5+.25*k,.35); souffle(t-.04,.26,260,1200,.13,-.5+.25*k,-.5+.25*k,.6); boum(t+.18,.15,120,60,.25,.10,.25)
for k,m in enumerate(('A5','F#5','D5','B4','A4')):
    t=48.42+k*.13; souffle(t,.26,2600,500,.22,-.5+.25*k,-.5+.25*k,.45); declic(t+.24,.24); note('marimba',m,t+.24,.3,.30,-.5+.25*k,.3); note('glockenspiel',midi(m)+12,t+.24,.8,.20,-.5+.25*k,.5)
souffle(48.96,.22,900,3800,.18,-.3,.3,.4)
DK=4.5
souffle(44.18,.62,220,3000,.62,0,0,.85); 
for i in range(5): clap(44.25+i*.1,.16+.06*i)
envers(44.76,.6,.42)
# la traversée
boum(44.76,.85,140,35,1.1,.5,.8); cymbale(44.76,.6,2.)
CH=[(44.76,'D',45.5),(45.5,'D',46.5),(46.5,'A',47.5),(47.5,'Bm',48.5),(48.5,'G',49.5),(49.5,'As',50.5)]
for t,a,u in CH:
    ligneb(t if t>45 else 45.,u,a); arp(t if t>45 else 45.,u,a,.13); ns=AM[a][0]
    if t>=45.5:
        coup(t,a,.5,.95); note('timpani',AM[a][1],t,.8,.20,0,.4)
        for m in ns: note('string_ensemble_1',m,t,u-t,.13,.15,.45,att_=.05,rel=.2)
for t in np.arange(45.,50.5,.5): kick(t); hat(t+.25,.26)
for t in np.arange(46.,50.5,1.): clap(t,.5)
for t in np.arange(45.,50.4,.125): hat(t,.05,.012,-.3)
for t,m,d in[(45.5,'F#5',.7),(46.25,'G5',.2),(46.5,'E5',.7),(47.25,'C#5',.2),(47.5,'D5',.45),(48.,'F#5',.45),(48.5,'G5',.45),(49.,'B5',.45),(49.5,'A5',.95)]: note('string_ensemble_1',m,t,d,.34,-.1,.5,att_=.02); note('glockenspiel',m,t,d,.24,.2,.5)
envers(50.5,.8,.36)
boum(50.5,.8,130,35,1.3,.5,.7); cymbale(50.5,.55,2.4)
for m,v in[('D2',.4),('A2',.34),('D3',.34),('F#3',.3),('A3',.3),('D4',.3),('F#4',.28),('A4',.26),('D5',.24)]: note('string_ensemble_1',m,50.5,1.55,v*.5,0,.5,rel=.35); 
for m in['D4','F#4','A4','D5']: note('choir_aahs',m,50.5,1.5,.20,0,.6,rel=.4,att_=.12)
sub('D2',50.5,1.4,.42)
for i in range(12): note('glockenspiel',['D5','F#5','A5','D6','F#6','A6'][i%6],50.75+i*.105,.5,.10+.012*i,(-1)**i*.6,.6)
souffle(51.35,.7,900,7000,.24,0,0,.93)
DK=0.0
# réinvesti en compétences : cinq blocs tombent, un par demi-temps
tape(49.28,'Réinvesti en',.03,.28); souffle(49.62,.34,700,2600,.20,-.2,.4,.6)
for k,(m,n_) in enumerate((('A4','A5'),('D5','D6'),('C#5','C#6'),('E5','E6'),('D5','D6'))):
    t=50+k*.5; q=-.5+.25*k; souffle(t-.30,.30,2400,420,.24,q,q,.9); boum(t,.44,130,46,.55,.35,.35); frappe(t,.34,sfx,1.4); note('marimba',m,t,.5,.56,q,.4); note('glockenspiel',n_,t+.02,1.1,.40,q,.55); papier(t+.03,.16,q)
# et en productivité : le curseur monte, une marche par demi-temps
souffle(52.32,.20,900,3800,.20,.3,-.3,.4); tape(52.52,'Et en',.03,.28); souffle(52.68,.34,700,2600,.20,-.5,0,.6); souffle(52.60,.40,400,2400,.28,-.9,-.5,.7)
for k,(m,n_) in enumerate((('B4','B5'),('D5','D6'),('E5','E6'),('G5','G6'),('A5','A6'))):
    t=53+k*.5; q=-.5+.25*k; boum(t,.30+.05*k,150,58,.45,.3,.35); note('marimba',m,t,.5,.60,q,.4); note('glockenspiel',n_,t,1.4,.40+.04*k,q,.6); note('celesta',n_,t,1.0,.22,q,.6); declic(t,.16)
    if k<4: souffle(t+.08,.42,420+90*k,2600+300*k,.26,q,q+.25,.72)
    for i in range(5): frappe(t-.28+i*.055,.10,sfx,1.2)                         # la marche se construit
souffle(55.98,.46,2600,180,.42,.4,0,.35); boum(56.44,.40,110,40,.8,.4,.4)
# vos équipes ? plus compétentes, plus productives.
tape(56.55,'Vos équipes ?',.034,.32); souffle(57.32,.20,900,3800,.24,.3,-.3,.4); tape(57.56,'Plus compétentes, plus productives.',.025,.30); souffle(59.24,.24,900,3800,.24,.3,-.3,.4)
DK=4.5
for m,v in[('D2',.42),('A2',.36),('E3',.34),('F#3',.40),('A3',.34),('D4',.36)]: note('acoustic_grand_piano',m,54.0,2.4,v,0,.6)
# et dans six mois ? le doute : la musique s'arrête, il ne reste que la pendule
DK=0.0
souffle(59.50,.50,1900,150,.34,0,0,.25); boum(59.55,.50,86,30,1.5,.5,.5); tape(59.62,'Et dans six mois ?',.034,.34)
for m,v in[('D2',.30),('A2',.22),('D3',.18),('F3',.20)]: note('string_ensemble_1',m,59.7,1.4,v*.62,0,.6,att_=.35,rel=.15)
for k,t in enumerate((60.0,60.25,60.5,60.75,61.0)): declic(t,.30 if k%2 else .42); note('marimba','E4' if k%2 else 'A4',t,.2,.26,.15*(-1)**k,.6)
solo([(60.45,'F3',.24),(60.70,'E3',.24),(60.95,'Eb3',.26)],'bassoon',.50,.35,-.2)
# la réponse : la touche Entrée, et la musique revient
grosse(61.20,.72); boum(61.24,.80,140,36,1.0,.4,.6); cymbale(61.26,.30,1.9); tape(61.36,'On est toujours là.',.034,.34)
for m,v in[('D2',.42),('A2',.36),('D3',.34),('F#3',.34),('A3',.32),('D4',.32)]: note('acoustic_grand_piano',m,61.25,1.7,v*.95,0,.5); note('string_ensemble_1',midi(m)+(12 if m[-1]=='2' else 0),61.25,1.6,v*.36,0,.5,att_=.18,rel=.2)
note('glockenspiel','A5',61.30,1.4,.42,-.1,.5); note('glockenspiel','D6',61.42,1.8,.50,.1,.6); note('celesta','D6',62.0,1.0,.24,.2,.6)
arp(62.0,63.0,'A',.10); kick(62.0,.42); kick(62.5,.42); hat(62.25,.14); hat(62.75,.16)
souffle(62.56,.46,240,2600,.40,0,0,.86); envers(63.0,.5,.20)
ACC=[(63.0,'D'),(64.0,'A'),(65.0,'Bm'),(66.0,'G'),(67.0,'G'),(68.0,'As'),(69.0,'Bm'),(70.0,'G'),(71.0,'D'),(72.0,'A'),(73.0,'G'),(74.0,'As')]
for t0,a in ACC: marche(t0,t0+1,a,1.1); ligneb(t0,t0+1,a,.26); arp(t0,t0+1,a,.10 if t0<71 else .12)
for t0,m1,m2 in((63.0,'A5','D6'),(65.0,'B5','D6'),(67.0,'D6','E6')):
    boum(t0,.60,125,40,.9,.4,.5); cymbale(t0,.26,1.8); note('glockenspiel',m1,t0+.02,1.2,.36,.1,.5); note('glockenspiel',m2,t0+.14,1.6,.36,.2,.6)
    for i in range(12): frappe(t0+.02+i*.036,.12+.01*i,sfx,1.5)                         # les jours défilent
for t in np.arange(63.0,74.9,.5): kick(t,.46); hat(t+.25,.16)
for t in np.arange(63.5,74.9,1.): clap(t,.26)
solo([(63.0,'F#5',.7),(63.75,'E5',.2),(64.0,'E5',.45),(64.5,'C#5',.45),(65.0,'D5',.7),(65.75,'E5',.2),(66.0,'G5',.45),(66.5,'F#5',.45),(67.0,'G5',.7),(67.75,'F#5',.2),(68.0,'E5',.45),(68.5,'A5',.45),(69.0,'F#5',.45),(69.5,'D5',.45),(70.0,'G5',.45),(70.5,'B5',.45),(71.0,'A5',.95),(72.0,'E5',.45),(72.5,'A5',.45),(73.0,'B5',.7),(73.75,'A5',.2),(74.0,'G5',.45),(74.5,'E5',.45)],v=.36)
solo([(63.0,'D5',.95),(64.0,'A4',.95),(65.0,'F#4',.95),(66.0,'B4',.95),(67.0,'D5',.95),(68.0,'A4',.95),(69.0,'F#4',.95),(70.0,'B4',.95),(71.0,'F#5',.95),(72.0,'C#5',.95),(73.0,'D5',.95),(74.0,'D5',.95)],'viola',.24,.5,-.2)
# le mur des mois : la photo recule, les mois à venir se posent un à un
souffle(69.0,.62,2800,300,.44,.1,0,.4); boum(69.02,.42,120,42,.8,.4,.4)
for i in range(5): frappe(69.24+i*.055,.16,sfx,1.4)
for k,m in enumerate(('D5','E5','F#5','A5','B5','D6')):
    t=69.75+.25*k; q=(-.4,-.1,.2,.4,-.3,.35)[k]; boum(t,.24+.03*k,150,60,.4,.3,.3); note('glockenspiel',m,t,1.2,.34+.03*k,q,.6); note('marimba',m,t,.5,.46,q,.4); declic(t,.26); frappe(t+.05,.14,sfx,1.3)
# la même personne partout : tout le reste perd ses couleurs
envers(71.0,.55,.24); boum(71.0,.66,130,36,1.1,.4,.6); cymbale(71.0,.36,2.4); souffle(71.02,.60,500,3000,.24,-.3,.3,.6); tape(71.04,'Un seul interlocuteur, sur la durée.',.032,.32)
for m in('D4','F#4','A4','D5'): note('choir_aahs',m,71.0,3.6,.12,0,.6,rel=.35,att_=.25)
note('glockenspiel','F#6',71.05,2.2,.34,.2,.6); note('celesta','A5',71.05,1.8,.26,-.2,.6)
souffle(74.40,.60,300,3000,.46,.2,0,.84); envers(75.0,.6,.26); boum(75.0,.50,120,40,.8,.4,.4)
for i in range(10): frappe(74.42+i*.045,.12,sfx,1.4)
DK=20.0
# axem IA
for i,m in enumerate(['D4','F#4','A4','D5']): t=55+i*.125; frappe(t,.30); note('acoustic_grand_piano',m,t,1.8,.50,-.3+i*.2,.4); note('marimba',m,t,.6,.40,-.3+i*.2,.4)
souffle(55.80,.32,600,3600,.36,-.2,.35,.85); tic(56.1,.5); note('glockenspiel','A5',56.1,1.8,.62,.3,.6); note('celesta','A5',56.1,1.6,.4,.3,.6); boum(56.35,.42,110,45,.8,.4,.2); note('glockenspiel','D6',56.35,2.6,.70,.35,.7); note('celesta','D6',56.35,2.2,.45,.35,.6)
for m,v in[('D2',.44),('A2',.34),('D3',.32),('F#3',.28),('A3',.26),('E4',.22)]: note('string_ensemble_1',m,56.35,3.0,v*.42,0,.5,rel=1.0,att_=.5)
for t,m in[(56.95,'F#4'),(57.2,'A4'),(57.45,'D5'),(57.95,'E5'),(58.45,'F#5')]: note('acoustic_grand_piano',m,t,2.2,.36,.1,.55)
DK=35.0
# le même homme, au même endroit
souffle(44.35,1.9,900,180,.34,0,0,.4,rev=.4)
SOIR=[(44.2,'D',46.),(46.,'Bm',47.),(47.,'G',48.25),(48.25,'As',49.5),(49.5,'D',51.9)]
for t,a,u in SOIR:
    arp(t,min(u,51.),a,.085); note('acoustic_grand_piano',AM[a][1],t,u-t+.4,.34,0,.4)
    for m in AM[a][0]: note('string_ensemble_1',m,t,u-t,.12,.1,.5,att_=.12,rel=.35); note('acoustic_grand_piano',m,t,.9,.15,.1,.4)
for t in np.arange(45.,50.9,.5): hat(t+.25,.10); shaker(t,.05)
# le virement : deux petites vibrations, puis trois notes qui montent
for t in(47.20,47.36):
    d=.10; m=int(d*SR); T=np.arange(m)/SR; x=np.sign(np.sin(2*np.pi*172*T))*.5+np.sin(2*np.pi*344*T)*.4; x=filtre(x,'bandpass',[140,1500])*np.clip(T/.006,0,1)*np.clip((d-T)/.02,0,1); sfx.met(x.astype('float32'),t,.20,-.3)
for k,m in enumerate(('A5','D6','F#6')): note('glockenspiel',m,47.22+k*.105,1.5,.44+.06*k,-.25+.1*k,.55); note('celesta',m,47.22+k*.105,1.2,.24,-.25+.1*k,.55)
souffle(49.3,1.3,200,1100,.24,-.2,.1,.6)
for t,m in((49.5,'F#5'),(50.,'A5')): note('celesta',m,t,1.2,.24,.1,.6); note('acoustic_grand_piano',m,t,1.2,.26,.1,.5)
note('glockenspiel','A5',50.5,1.6,.60,.2,.6); note('celesta','A5',50.5,1.5,.36,.2,.6); note('glockenspiel','D6',50.75,2.2,.70,.3,.7); note('celesta','D6',50.75,2.0,.44,.3,.6); boum(50.75,.40,110,45,.8,.4,.2)
for m,v in[('D2',.40),('A2',.32),('D3',.30),('F#3',.26),('A3',.24)]: note('string_ensemble_1',m,50.75,1.3,v*.42,0,.5,rel=.6,att_=.15)
# la pluie, à part : en direct elle tourne en boucle
def pluie(d):
    n=int(d*SR); o=[]
    for c in range(2):
        a=filtre(br(d),'bandpass',[500,7200],1)*.34; b=filtre(br(d),'lowpass',260)*.5; g=np.zeros(n,'float32')
        for i in range(int(d*70)):
            k=int(rng.random()*(n-2400)); f=1200+rng.random()*4200; T=np.arange(1400)/SR; g[k:k+1400]+=(np.sin(2*np.pi*f*T)*np.exp(-T/.0032)*.3*rng.random()**3).astype('float32')
        o.append(a*(.85+.15*np.sin(np.arange(n)/SR*1.3+c*2))+b+g)
    return np.stack(o,1).astype('float32')

# ==================== le mixage ====================
if __name__=='__main__':
    def ir(d=2.3):
        n=int(d*SR); x=np.stack([br(d),br(d)],1)*np.exp(-np.arange(n)/SR/(d/6.2))[:,None]; x=filtre(filtre(x,'highpass',220),'lowpass',6200); x[:int(.012*SR)]*=.1; return x/np.sqrt((x**2).sum())
    IR=ir(); pomp=np.ones(len(mus.a),'float32')                      # la musique respire avec la grosse caisse
    for t in KICKS:
        i=int(t*SR); n=int(.30*SR); 
        if t>18: pomp[i:i+n]=np.minimum(pomp[i:i+n],.42+.58*(np.arange(n)/n)**1.1)
    def reverb(x): return np.stack([fftconvolve(x[:,c],IR[:,c])[:len(x)] for c in(0,1)],1)*1.15
    # couper net au « pop » : la salle se tait aussi
    h=reverb(halls.a); q=int(6.0*SR); c=np.ones(len(h)); c[q:]=0; dur=int(.02*SR)
    avant=halls.a.copy(); avant[q:]=0; apres=halls.a.copy(); apres[:q]=0; ha=reverb(avant); ha[q:]*=np.exp(-np.arange(len(ha)-q)/SR/.05)[:,None]; h=ha+reverb(apres)
    for b in(mus,basse): b.a[q:q+int(.4*SR)]*=np.exp(-np.arange(int(.4*SR))/SR/.006)[:,None] if b is mus else 1
    piste=sfx.a*.92+bat.a*.66+mus.a*.92*pomp[:,None]+basse.a*.44*pomp[:,None]+h*.95
    NIV=[(0,0),(7.9,0),(8.2,3.2),(14.4,3.2),(14.8,2.6),(17.4,2.6),(17.9,0),(18.6,1.6),(26.6,1.6),(27.1,3),(30.1,3),(30.24,.5),(30.9,.5),(31.3,3),(35.2,2.4),(35.45,0),(43.4,0),(43.7,3),(45.3,3),(45.45,0),(56.4,0),(56.8,2.5),(62.7,2.5),(63.05,1.2),(74.8,1.2),(75.2,1),(79,1),(80,2),(88,2)]
    niv=10**(np.interp(np.arange(len(piste))/SR,[a for a,_ in NIV],[b for _,b in NIV])/20)[:,None]; piste=piste*niv; att.a*=niv[:len(att.a)]          # les scènes parlées remontent un peu
    np.save('piste.npy',piste.astype('float32')); np.save('att.npy',att.a*.92)
    P=pluie(8.6); L=int(8*SR); f=int(.6*SR); bou=P[:L].copy(); w=np.linspace(0,1,f)[:,None]; bou[:f]=P[:f]*np.sqrt(w)+P[L:L+f]*np.sqrt(1-w); np.save('pluie.npy',bou)
    gp=np.zeros(N+SR*4); T=np.arange(len(gp))/SR; gp+=np.clip(T/.12,0,1)*np.clip((24.0-T)/.5,0,1)**1.3*(1-.35*np.clip((T-3.6)/2.2,0,1)*(T<6))*(1-.45*np.clip((T-17.8)/.4,0,1)); gp+=.62*np.clip((T-35.95)/.5,0,1)*np.clip((39.4-T)/2.0,0,1)
    pl=np.tile(bou,(12,1))[:len(gp)]; som=filtre(pl,'lowpass',500); k=np.clip((T-17.7)/.4,0,1); pl=pl*(1-k)[:,None]+som*k[:,None]; pl=pl*gp[:,None]*.34
    ville=filtre(np.stack([br(FIN+4),br(FIN+4)],1),'bandpass',[70,520])[:len(gp)]*.10*(np.clip((T-79.3)/1.8,0,1)*(T>79))[:,None]; piste=piste+pl+ville
    tout=piste+att.a*.92; tout=tout[:int(87.5*SR)]; tout[-int(.8*SR):]*=np.linspace(1,0,int(.8*SR))[:,None]**1.3
    def master(x,g):
        x=x*g; e=np.abs(x).max(1); w=int(.003*SR); from_=np.lib.stride_tricks.sliding_window_view(np.pad(e,(w,w)),2*w+1).max(1)[:len(e)] if len(e)<SR*95 else e
        r=np.minimum(1,.80/np.maximum(from_,1e-6)); a=np.exp(-1/(SR*.08)); o=np.empty_like(r); y=1.
        for i,v in enumerate(r): y=v if v<y else v+(y-v)*a; o[i]=y
        s=x*o[:,None]; return np.tanh(s*1.02)/np.tanh(1.02)*.91
    import soundfile as sf
    g=float(sys.argv[1]) if len(sys.argv)>1 else 1.0; m=master(tout,g); sf.write('film.wav',m,SR,subtype='PCM_16'); print('crête',np.abs(m).max())
    # morceaux pour la version en direct
    def coupe(a,b,nom,fi=.004,fo=.03):
        x=master(piste[int(a*SR):int(b*SR)],g); x[:int(fi*SR)]*=np.linspace(0,1,int(fi*SR))[:,None]; x[-int(fo*SR):]*=np.linspace(1,0,int(fo*SR))[:,None]; sf.write(nom,x,SR,subtype='PCM_16')
    coupe(0,35.08,'a.wav'); coupe(35.5,45.5,'b.wav',.001,.35); coupe(45.5,87.5,'c.wav',.001,.8)
    z=np.stack([TIC,TIC],1)*.40*1.41*g; sf.write('tic.wav',np.clip(z,-1,1),SR,subtype='PCM_16')
    for k in range(4):
        b=Bus(); n0=len(halls.a); frappe(.0,.34,b); sf.write(f'clic{k}.wav',np.clip(b.a[:int(.09*SR)]*g,-1,1),SR,subtype='PCM_16')
