"""Build from DBCLS BodyParts3D 4.0 only. See README for exact source files."""
from pathlib import Path
import collections, hashlib, json, re, struct, subprocess, sys, tempfile, zipfile
import numpy as np

source, pack = Path(sys.argv[1]), Path(sys.argv[2])
out = Path('public/models')
(out/'bp-overview').mkdir(parents=True,exist_ok=True)
sha = lambda b: hashlib.sha256(b).hexdigest()
archive = source/'isa_BP3D_4.0_obj_99.zip'
inputs = {path.name:sha(path.read_bytes()) for path in [archive, source/'isa_element_parts.txt',source/'partof_element_parts.txt']}
if inputs != json.loads(Path('scripts/source-hashes.json').read_text()):
    raise ValueError('Unreviewed upstream revision')
groups = collections.defaultdict(set)
for kind in ['isa','partof']:
    for row in (source/(kind+'_element_parts.txt')).read_text().splitlines()[1:]:
        concept, name, element = row.split('\t')
        groups[name].add(element)

def classify(e,name):
    number = int(re.match(r'FJ(\d+)',e)[1])
    if name in ("skin","eyebrow"): return 'skin','integumentary','Skin'
    if e in groups['bone organ'] or re.search('costal cartilage|intervertebral disk|manubrium|sternum|xiphoid process',name):
        return 'skeleton','skeletal','Cartilage' if 'disk' in name or 'cartilage' in name else 'Bone'
    if 2417<=number<=2439: return 'organs','cardiovascular','Heart'
    if name.startswith('hepatovenous segment'): return 'organs','digestive','Viscera'
    if e in groups['region of vascular tree organ'] or re.search(r'arter(y|ies)|vein|aorta|vena cava|venous|arterial|pulmonary trunk|palmar arch',name):
        return 'vessels','cardiovascular','Vein' if re.search('vein|vena cava|venous|sinus',name) or e in groups['vein'] else 'Artery'
    if re.search('iliotibial tract|linea alba|retinaculum|tendinous arch',name):return 'muscles','muscular','Fibrous'
    if "stylohyoid ligament" in name or "long plantar ligament" in name:return "skeleton","skeletal","Ligament"
    if name in ['pituitary gland','left adrenal gland','right adrenal gland']: return 'organs','endocrine','Viscera'
    if name=='diaphragm' or e in groups['muscle organ'] or 1383<=number<=1610 or 2542<=number<=2553 or 'tendon' in name:
        return 'muscles','muscular','Tendon' if 'tendon' in name or 'tendinous' in name else 'Muscle'
    if 1730<=number<=1849 or 'nerve' in name or 'ganglion' in name:
        return 'nerves','nervous','Nerve' if 'nerve' in name else 'Neural'
    if 1282<=number<=1382 or name=='external ear':return 'organs','nervous','Eye' if name!='external ear' else 'Cartilage'
    if 2440<=number<=2541 or 2554<=number<=2558 or 2769<=number<=2808:
        return 'organs','respiratory','Cartilage' if 'cartilage' in name else 'Viscera'
    if 'thymus' in name or 'spleen' in name:return 'organs','lymphatic','Lymph'
    if 3132<=number<=3143:return 'organs','reproductive','Viscera'
    if 3144<=number<=3149:return 'organs','urinary','Viscera'
    return 'organs','digestive','Viscera'

def label(name):
    if name.startswith('hepatovenous segment') or name=='caudate lobe of liver':return 'liver'
    return name

def identifier(name):
    name=re.sub(r'^cavity of ((left|right) (ventricle|atrium))$',r'\1',name)
    name=re.sub(r'^(left|right) (.+)$',lambda m:m[2]+' '+m[1][0] if m[2] not in ('atrium','ventricle') else m[0],name)
    return 'b_'+re.sub('[^a-z0-9]+','_',name).strip('_')

catalog, provenance, geometry = {},{},collections.defaultdict(list)
with zipfile.ZipFile(archive) as z:
    for path in sorted(z.namelist()):
        if not path.endswith('.obj'): continue
        raw=z.read(path)
        e=Path(path).stem
        header=raw[:650].decode('latin1')
        def field(key):return re.search('# '+key+' : (.*)',header)[1].strip()
        name=field('English name').lower()
        if not name or 'hair' in name or e=='FJ2772':continue
        name=label(name)
        key=identifier(name)
        layer,system,tissue=classify(e,name)
        display=re.sub(r'^(left|right) (.+)$',lambda m:m[2]+'.'+m[1][0] if m[2] not in ('atrium','ventricle') else m[0],name)
        if key in ['b_left_ventricle','b_left_atrium','b_right_ventricle','b_right_atrium']:display=name[10:]+' (cavity)'
        tag=[display[0].upper()+display[1:],layer,system,tissue,'Head' if e in groups['skull'] and layer=='skeleton' else '']
        if key in catalog and catalog[key]!=tag: raise ValueError((e,key,tag,catalog[key]))
        catalog[key]=tag
        provenance.setdefault(key,[]).append([e,sha(raw),field('Concept ID'),field('Representation ID'),field('English name')])
        parts=raw.split(b'\nvn ',1)
        xyz=np.fromstring(parts[0].split(b'\nv ',1)[1].replace(b'\nv ',b' '),dtype='f',sep=' ').reshape(-1,3)
        normals,faces=parts[1].split(b'\nf ',1)
        norm=np.fromstring(normals.split(b'\ng ')[0].replace(b'\nvn ',b' '),dtype='f',sep=' ').reshape(-1,3)
        inds=np.fromstring(faces.replace(b'\nf ',b' ').replace(b'//',b' '),dtype='i',sep=' ').reshape(-1,2)
        assert len(norm)==len(xyz) and (inds[:,0]==inds[:,1]).all() and len(inds)%3==0 and inds.min()>=1 and inds.max()<=len(xyz),e
        xyz=xyz[:,[0,2,1]]*[.001,.001,-.001]
        norm=norm[:,[0,2,1]]*[1,1,-1]
        geometry[key].append((xyz,norm,inds[:,0]-1))

def build(keys,dest,factor):
    nodes=[]; meshes=[]; access=[]; views=[]; binary=bytearray()
    def attr(arr,index=False):
        views.append(dict(buffer=0,byteOffset=len(binary),byteLength=arr.nbytes))
        binary.extend(arr.tobytes())
        access.append(dict(bufferView=len(views)-1,componentType=5125 if index else 5126,count=len(arr),
                           type='SCALAR' if index else 'VEC3',**({} if index else {'min':arr.min(0).tolist(),'max':arr.max(0).tolist()})))
        return len(access)-1
    for key in keys:
        xyz,norm,indices=zip(*geometry[key])
        offset=np.cumsum([0]+list(map(len,xyz))[:-1])
        v=np.concatenate(xyz).astype('<f4')
        ix=np.concatenate([i+o for i,o in zip(indices,offset)]).astype('<u4')
        nodes.append(dict(name=key,mesh=len(meshes)))
        meshes.append(dict(primitives=[dict(attributes=dict(POSITION=attr(v),NORMAL=attr(np.concatenate(norm).astype('<f4'))),indices=attr(ix,True))]))
    doc=dict(asset=dict(version='2.0',copyright='BodyParts3D (c) The Database Center for Life Science, CC BY 4.0; adapted by BIOVERSE'),
             scene=0,scenes=[dict(nodes=list(range(len(keys))))],nodes=nodes,meshes=meshes,accessors=access,bufferViews=views,buffers=[dict(byteLength=len(binary))])
    buf=json.dumps(doc,separators=(',',':')).encode()
    buf+=b' '*(-len(buf)%4)
    with tempfile.TemporaryDirectory() as folder:
        tmp=Path(folder)/'source.glb'
        with tmp.open('wb') as f:
            f.write(struct.pack('<4sIII4s',b'glTF',2,28+len(buf)+len(binary),len(buf),b'JSON'))
            f.write(buf);f.write(struct.pack('<I4s',len(binary),b'BIN\0'));f.write(binary)
        subprocess.run(['node',str(pack),'-i',str(tmp),'-o',str(dest),'-kn','-cc','-vp','16','-si',str(factor),'-se','0.009','-slb'],check=True)
    packed=dest.read_bytes()
    d=json.loads(packed[20:20+int.from_bytes(packed[12:16],'little')])
    names={n.get('name') for n in d['nodes']} - {None}
    assert names==set(keys),(names^set(keys))
    stats=dict(structures=len(keys),bytes=len(packed),triangles=sum(d['accessors'][p['indices']]['count']//3 for m in d['meshes'] for p in m['primitives']))
    print(dest,stats,flush=True)
    return stats

Path('src/data/bodyCatalog.json').write_text(json.dumps(catalog,separators=(',',':')))
Path('public/body-sources.json').write_text(json.dumps(provenance,indent=1),encoding='utf8',newline='\n')
print(collections.Counter(x[2] for x in catalog.values()),flush=True)
bounds=np.stack([a for parts in geometry.values() for v,_,_ in parts for a in (v.min(0),v.max(0))])
stats={}
for layer in sorted({t[1] for t in catalog.values()}):
    stats[layer]=build([k for k,t in catalog.items() if t[1]==layer],out/'bp-overview'/(layer+'.glb'),.17)
Path('src/data/bodyOverview.json').write_text(json.dumps(dict(min=bounds.min(0).tolist(),max=bounds.max(0).tolist(),layers=stats),indent=2))
build(list(catalog),out/'bp-male.glb',.48)
build([k for k,t in catalog.items() if re.search('vertebra|^b_(atlas|axis|sacrum|coccyx)$',k)],out/'bp-spine.glb',1)
build(['b_stomach','b_duodenum','b_pancreas','b_esophagus'],out/'bp-stomach.glb',1)
build([k for k,t in catalog.items() if t[3]=='Neural' and 'canal_of_spinal' not in k and 'ciliary' not in k],out/'bp-brain.glb',1)

