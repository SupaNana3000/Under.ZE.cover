import json,re,os,collections
d=os.path.dirname(os.path.abspath(__file__))
NOMS={'animaux':'Animaux','nourriture':'Nourriture','maison':'Maison','metiers':'Métiers','sports':'Sports','jeux-video':'Jeux vidéo','musique':'Musique','films':'Films et dessins animés','lieux':'Lieux','anneaux':'Seigneur des Anneaux','pokemon':'Pokémon','zelda':'Zelda','minecraft':'Minecraft','hunter':'Hunter x Hunter','sheldon':'Young Sheldon','modern-family':'Modern Family','noel':'Films de Noël','coquin':'Coquin'}
paires=[];vus=set();n=collections.Counter()
for f in ('mots1.txt','mots2.txt','mots3.txt','mots4.txt'):
    for l in open(os.path.join(d,f),encoding='utf-8'):
        l=l.strip()
        if l.startswith('##'): _,t,p=l.split(); continue
        for x in filter(None,l.split(';')):
            a,_,b=x.partition('/')
            if x=='Metallica/AC/DC': a,b='Metallica','AC/DC'
            assert a and b and ('/' not in b or b=='AC/DC'),x
            k=(t,frozenset((a.lower(),b.lower())))
            if k in vus or a.lower()==b.lower(): print('doublon',t,x); continue
            vus.add(k); n[t,p]+=1
            paires.append({'mots':[a,b],'theme':t,'public':p})
groupe=lambda t:'coquin' if t=='coquin' else 'fans' if t in list(NOMS)[9:17] else 'general'
fam=[]
for l in open(os.path.join(d,'familles.txt'),encoding='utf-8'):
    l=l.strip()
    if l.startswith('##'): _,t,p=l.split(); continue
    if not l or l[0]=='#': continue
    m=l.split(','); assert len(m)>=6 and len(set(x.lower() for x in m))==len(m) and t in NOMS,l
    fam.append({'mots':m,'theme':t,'public':p})
o='{\n"themes": [\n'+',\n'.join(json.dumps({'id':t,'nom':m,'groupe':groupe(t)},ensure_ascii=False) for t,m in NOMS.items())+'\n],\n"paires": [\n'+',\n'.join(json.dumps(p,ensure_ascii=False) for p in paires)+'\n],\n"familles": [\n'+',\n'.join(json.dumps(f,ensure_ascii=False) for f in fam)+'\n]\n}\n'
json.loads(o)
open(os.path.join(d,'../public/mots.json'),'w',encoding='utf-8').write(o)
for k,v in n.items(): print(*k,v)
print('total',len(paires),'familles',len(fam))
