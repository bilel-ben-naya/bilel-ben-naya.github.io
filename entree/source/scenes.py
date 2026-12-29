# ce que chaque photo contient : où sont les visages, le logo, les repères, et comment la caméra bouge. Coordonnées en pixels de la photo.
# cam : (instant, centre x, centre y, largeur du cadre) ; repères : patron, guide, carnet (haut du crâne, haut du crâne, carnet)
def ancre(gx,gy,w,t0,t1,fx=.284,fy=-.310,r=9/16,z=.955):          # la personne en bleu reste au même endroit de l'écran, d'une photo à l'autre
    return [(t0,gx-fx*w,gy-fy*w*r,w),(t1,gx-fx*w*z,gy-fy*w*z*r,w*z)]
SC={
 'ecoute':dict(t0=18,t1=24,
  l=dict(im='ec_l1',cam=[(18,700,388,1215),(19.2,672,384,1322),(24,672,384,1286)],rep=[(443,140),(910,122),(842,682)],logo=(912,470,112,1.5,.97),
     tetes=dict(patron=(446,250,372),guide=(906,238,372)),par=9),
  p=dict(im='ec_p2',cam=[(18,378,690,640),(19.2,362,640,706),(24,362,640,690)],rep=[(222,448),(526,438),(524,822)],logo=(538,682,78,1.0,.97),
     tetes=dict(patron=(228,522,250),guide=(522,512,250)),par=5)),
 'forme':dict(t0=24,t1=27,
  l=dict(im='fo_lx',cam=[(24,576,392,1146),(27,574,388,1092)],rep=[(182,275),(550,154),(560,560)],logo=(531,408,86,0,.96),
     tetes=dict(guide=(545,248,288),femme=(748,388,288)),par=6),
  p=dict(im='fo_p',cam=[(24,328,576,646),(27,334,586,612)],rep=[(95,500),(347,340),(350,820)],logo=(311,584,60,-3,.94),
     tetes=dict(guide=(347,438,280),femme=(422,632,262)),par=4)),
 'j15':dict(t0=62,t1=64,
  l=dict(im='j15_l',cam=ancre(862,132,1100,62,64),rep=[(425,183),(862,132),(780,560)],logo=(900,462,104,-1,.95),
     tetes=dict(guide=(856,246,376),autre=(416,270,310)),par=7),
  p=dict(im='j15_p',cam=ancre(520,540,624,62,64,fx=.268,fy=-.031,r=16/9),rep=[(250,543),(520,540),(470,900)],logo=(547,776,70,1,.95),
     tetes=dict(guide=(516,634,262),autre=(244,628,270)),par=4)),
 'j30':dict(t0=64,t1=66,
  l=dict(im='j30_l',cam=ancre(915,137,1034,64,66),rep=[(240,153),(915,137),(740,560)],logo=(931,458,92,3,.86),
     tetes=dict(guide=(905,238,376),autre=(246,242,330)),par=7),
  p=dict(im='j30_p',cam=ancre(485,524,646,64,66,fx=.268,fy=-.031,r=16/9),rep=[(192,524),(485,524),(500,900)],logo=(508,768,70,1,.95),
     tetes=dict(guide=(486,614,272),autre=(193,612,282)),par=4)),
 'mois':dict(t0=66,t1=69,
  l=dict(im='mois_l',cam=ancre(865,168,1040,66,69,z=.94),rep=[(325,172),(865,168),(780,540)],logo=(884,452,98,-1,.96),
     tetes=dict(guide=(860,258,340),autre=(322,252,316)),par=7),
  p=dict(im='mois_p',cam=ancre(470,480,622,66,69,fx=.268,fy=-.031,r=16/9,z=.94),rep=[(190,494),(470,480),(440,850)],logo=(492,748,74,0,.95),
     tetes=dict(guide=(468,574,284),autre=(194,582,288)),par=4)),
}
