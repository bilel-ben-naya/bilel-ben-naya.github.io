# mouvements de caméra : python3 plaques.py l|p debut|fin [images…]   (sans liste : tout, dans plaques_l/ ou plaques_p/)
import subprocess, sys, json, os, numpy as np
nom,quoi=sys.argv[1:3]; W,H=(1920,1080) if nom=='l' else (1080,1920); asp=W/H; TH=.5095; TV=TH*1348/2400; dv=TV*.95; zp=float(open('raw/zp.txt').read())
cl=lambda x:min(1,max(0,x)); S=lambda t,a,b:cl((t-a)/(b-a)); M=lambda a,b,k:a+(b-a)*k
io=lambda k:4*k**3 if k<.5 else 1-(2-2*k)**3/2
smo=lambda k:k*k*k*(k*(6*k-15)+10)
T=json.load(open('temps.json')); POP,CLAC,VERS,PLONGE,FINRUE,RECULE,FIN=[T[k] for k in('POP','CLAC','VERS','PLONGE','FINRUE','RECULE','FIN')]
def cadre(t):                                    # centre x, centre y, hauteur du cadre, en pixels de la photo 1920x1080, au niveau de l'affiche
    G=T['PLANS']
    if quoi=='debut':
        if nom=='l': A0,A1,B0,B1,C0,C1,C,D,E=(960,520,1026),(955,518,1000),(650,492,484),(648,490,462),(700,446,776),(690,444,742),(822,468,664),(963,464,574),(963,464,172.6)
        else: A0,A1,B0,B1,C0,C1,C,D,E=(660,520,1026),(655,515,1000),(640,470,610),(640,468,586),(642,430,872),(642,428,836),(648,430,836),(963,464,612),(963,464,505)
        if t<G[1]: p=[M(a,b,S(t,0,G[1])) for a,b in zip(A0,A1)]
        elif t<G[2]: p=[M(a,b,S(t,G[1],G[2])) for a,b in zip(B0,B1)]
        else:
            p=[M(a,b,S(t,G[2],POP+.25)) for a,b in zip(C0,C1)]; k2=io(S(t,POP+.25,CLAC+.95)); k3=io(S(t,VERS,VERS+1.15)); k4=io(S(t,PLONGE,FINRUE)); p=[M(M(a,c,k2),d,k3) for a,c,d in zip(p,C,D)]
            p[2]*=1-.02*S(t,VERS+1.1,PLONGE)
            if t>=T['DIT'][0]:                    # le dialogue : lui, l'affiche, lui, l'affiche
                d=T['DIT']; R=[(d[0],d[1],(722,446,392),(717,445,372)),(d[1],d[2],(950,464,566),(953,464,554)),(d[2],d[3],(704,440,344),(700,439,326)),(d[3],d[4],(955,464,566),(961,464,538))] if nom=='l' else [(d[0],d[1],(668,476,590),(666,474,562)),(d[1],d[2],(963,464,612),(963,464,599)),(d[2],d[3],(664,458,505),(662,456,480)),(d[3],d[4],(963,464,612),(963,464,588))]
                for x0,x1,P0,P1 in R:
                    if x0<=t<x1+.001: p=[M(i,j,S(t,x0,x1)) for i,j in zip(P0,P1)]
        return p
    if nom=='l': A,B,C=(963,464,172.6),(944,432,796),(963,464,590)
    else: A,B,C=(963,464,505),(612,440,900),(963,464,646)
    k1=io(S(t,RECULE,RECULE+2.7)); k2=io(S(t,T['CENTRE'],T['CENTRE']+1.4)); p=[M(A[0],B[0],k1),M(A[1],B[1],k1),A[2]*(B[2]/A[2])**k1]; p[2]*=1-.015*S(t,RECULE+2.7,T['CENTRE']); p=[M(a,b,k2) for a,b in zip(p,C)]; p[2]*=1-.012*S(t,T['CENTRE']+1.3,FIN); return p
def cam(c): px,py,h=c; return ((px/1920)-.5)*2*TH*zp,(.5-py/1080)*2*TV*zp,zp*(1-h/1026)
def ecran(px,py,c,z=zp):                         # un point de la photo (à la profondeur z) sur l'écran, de 0 à 1
    cx,cy,cz=cam(c); X=((px/1920)-.5)*2*TH*z; Y=(.5-py/1080)*2*TV*z; return .5+(X-cx)/(z-cz)/dv/asp/2,.5-(Y-cy)/(z-cz)/dv/2
FL=[(0,1),(.066,0),(.133,1),(.2,0),(.3,1)]                                                     # l'affiche hésite puis s'allume
def lampe(t):
    v=0
    for a,b in FL:
        if t>=CLAC+a: v=b
    return v
def respire(t):
    b=np.sin(2*np.pi*t/3.6); 
    if quoi=='fin': return -.0022*b
    if t<CLAC: return -.0024*b+.006*S(t,3,POP)**2-.004*S(t,POP,POP+.4)                        # il s'enfonce sous le poids
    return -.0016*b+.012*(1-S(t,CLAC+.3,CLAC+.75))**3*(t<CLAC+.8)                             # il se redresse
def balance(t):                                  # il se balance, de plus en plus vite
    if quoi=='fin': return .0006*np.sin(t*1.1)
    if t<CLAC: a=M(.0011,.0030,S(t,1.5,POP)); return a*np.sin(2*np.pi*(t/2.4+.10*max(0,t-3)**1.6))*(1-S(t,POP,CLAC))
    return .0005*np.sin(t*1.3)
KT=1 if quoi=='debut' else 2; HT=np.load(f"raw/{'lumiere' if KT==1 else 'soir'}.tete.npy")
def tete_(t):                                    # quelle expression, entre quelles poses calculées
    if HT is None: return '0 0 0 0'
    q=t if KT==1 else t-RECULE; j=int(np.searchsorted(HT,q)); 
    if j<=0: return f'{KT} 0 0 0'
    if j>=len(HT): return f'{KT} {len(HT)-1} {len(HT)-1} 0'
    return f'{KT} {j-1} {j} {(q-HT[j-1])/(HT[j]-HT[j-1]):.4f}'
def flou(t):
    if quoi=='debut': return M(0 if t<T['PLANS'][1] else .85,1,io(S(t,VERS,VERS+1.1)))
    return M(1,.55,io(S(t,RECULE+.3,RECULE+2.7)))
ts=[float(x) for x in sys.argv[3:]]; coupes=[round(x*30) for x in T['PLANS'][1:]]
n0,n1=(round(T['DIT'][0]*30),round(T['DIT'][-1]*30)) if quoi=='debut' else (round(RECULE*30),round(FIN*30)); im=[round(t*30) for t in ts] if ts else range(n0,n1)
lig=[]; pose={}
for n in im:
    t=n/30+1e-6; c0,c1=cadre(t),cadre(t+1/60); v=max(abs(ecran(500,300,c0)[0]-ecran(500,300,c1)[0])*W,abs(ecran(1300,800,c0)[1]-ecran(1300,800,c1)[1])*H); s=1 if v<1.5 else int(min(8,max(2,round(v/3)))); l=[]
    for i in range(s):
        u=t+(i+.5)/s/60; c=cam(cadre(u)); on=lampe(t); k=2 if quoi=='fin' else int(on); lu=1+(.012*np.sin(t*41)+.012*np.sin(t*67) if k==0 else 0); l.append(f'{k} {c[0]:.6f} {c[1]:.6f} {c[2]:.6f} {respire(u):.6f} {flou(u):.4f} {lu:.4f} {balance(u):.6f}')
    lig.append(f'{s} {zp} {tete_(t+.25/30)}\n'+'\n'.join(l)); m=cadre(t+.25/30); a=ecran(807,204,m); b=ecran(1119,724,m); tete=ecran(*((640,455) if quoi=='debut' and not lampe(t) else (650,425) if quoi=='debut' else (606,240)),m,zp*.98); pose[n]=[round(x,5) for x in(*a,*b,*tete,lampe(t) if quoi=='debut' else 1)]
d=f'plaques_{nom}' if not ts else '/tmp/essai_plaques'; os.makedirs(d,exist_ok=True)
sortie=['-f','image2','-start_number',str(n0),f'{d}/%04d.jpg'] if not ts else ['-f','image2',f'{d}/{nom}_{quoi}_%02d.jpg']
p1=subprocess.Popen(['./plan',str(W),str(H)],stdin=subprocess.PIPE,stdout=subprocess.PIPE); p2=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-q:v','2','-pix_fmt','yuvj444p',*sortie],stdin=p1.stdout)
p1.stdin.write(('\n'.join(lig)+'\n').encode()); p1.stdin.close(); p1.wait(); p2.wait()
if not ts:
    f=f'{d}/{quoi}.json'; vieux=json.load(open(f)) if quoi=='debut' and os.path.exists(f) else {}; vieux={k:v for k,v in vieux.items() if int(k)<n0} if quoi=='debut' else {}; json.dump({**vieux,**{str(k):v for k,v in pose.items()}},open(f,'w'))
print(nom,quoi,len(lig),'images,',sum(int(x.split()[0]) for x in lig),'passes')
