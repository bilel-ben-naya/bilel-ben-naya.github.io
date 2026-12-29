# images : FLUX.2 klein 4B (Apache 2.0) sur le processeur, en trois temps pour tenir en mémoire
# python fais.py lot.json [nom…]     lot = [{nom,prompt,refs?,w,h,graine?,pas?}]
import sys,json,os,hashlib,time,gc,numpy as np,torch,openvino as ov
from PIL import Image
from optimum.intel.openvino import OVFlux2KleinPipeline
E=os.environ.get('ETAPE','1'); TR=os.environ.get('TR','m/transformer')
lot=json.load(open(sys.argv[1])); 
if len(sys.argv)>2: lot=[j for j in lot if j['nom'] in sys.argv[2:]]
for d in('sorties','emb','lat'): os.makedirs(d,exist_ok=True)
cle=lambda p:'emb/'+hashlib.md5(p.encode()).hexdigest()+'.pt'
def suite(e): os.environ['ETAPE']=e; sys.stdout.flush(); os.execv(sys.executable,[sys.executable]+sys.argv)
def mem(): d=dict(l.split(':') for l in open('/proc/self/status') if ':' in l); return ' '.join(k[3:]+'='+d[k].split()[0][:-3]+'M' for k in('RssAnon','RssFile'))
if E=='1' and not [j for j in lot if not os.path.exists(cle(j['prompt']))]: E='2'
P=OVFlux2KleinPipeline.from_pretrained('m',compile=False,ov_config={'PERFORMANCE_HINT':'LATENCY'})
if E=='1':
    P.transformer=None; gc.collect(); P.text_encoder.compile()
    for j in lot:
        p=j['prompt']
        if os.path.exists(cle(p)): continue
        t=time.time(); e=P.encode_prompt(prompt=p); torch.save(e[0].float() if isinstance(e,tuple) else e.float(),cle(p)); print('phrase',round(time.time()-t,1),flush=True)
    suite('2')
if E=='2':
    P.text_encoder.model=None; P.transformer.model=None; gc.collect(); c=ov.Core(); m=c.read_model(TR+'/openvino_model.xml'); P.transformer.request=c.compile_model(m,'CPU',{'PERFORMANCE_HINT':'LATENCY'}); del m
    for j in lot:
        t=time.time(); refs=[Image.open(r).convert('RGB') for r in j.get('refs',[])]; k={'image':refs} if refs else {}
        la=P(prompt_embeds=torch.load(cle(j['prompt'])),height=j['h'],width=j['w'],num_inference_steps=j.get('pas',4),guidance_scale=1.0,generator=torch.Generator().manual_seed(j.get('graine',1)),output_type='latent',**k).images
        torch.save(la,f"lat/{j['nom']}.pt"); print(j['nom'],tuple(la.shape),round(time.time()-t,1),'s',mem(),flush=True)
    suite('3')
if E=='3':
    P.text_encoder.model=None; P.transformer.model=None; gc.collect(); from diffusers.image_processor import VaeImageProcessor
    for j in lot:
        t=time.time(); la=torch.load(f"lat/{j['nom']}.pt"); d=P.vae.decode(la,return_dict=False)[0]; im=P.image_processor.postprocess(d,output_type='pil')[0]; im.save(f"sorties/{j['nom']}.png"); print('image',j['nom'],im.size,round(time.time()-t,1),flush=True)
    print('FIN',flush=True)
