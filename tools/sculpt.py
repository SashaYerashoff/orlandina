"""Build the deforming cat skin. Runtime only loads the packed, weighted mesh."""
from pathlib import Path
import json, struct
import fast_simplification as simplify
import numpy as np
from scipy import sparse
from scipy.ndimage import map_coordinates
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parents[1]
REST = json.loads((ROOT / "tools/canonical.json").read_text())
STEP = .009
START = np.array([-.45,-.081,-1.053])
END = np.array([.45,1.665,.90])
coords = [np.arange(a,b+STEP/2,STEP,dtype=np.float32) for a,b in zip(START,END)]
X,Y,Z = np.meshgrid(*coords,indexing="ij",sparse=True)
A = np.abs(X)
def merge(a,b,s):
    if a is None:
        return b
    return np.minimum(a,b)-.25/s*np.maximum(s-np.abs(a-b),0.)**2

def ell(cx,cy,cz,rx,ry,rz,tilt=0):
    y,z=Y-cy,Z-cz
    if tilt:
        s,c=np.sin(tilt),np.cos(tilt)
        y,z=c*y+s*z,c*z-s*y
    return (np.sqrt(((A-cx)/rx)**2+(y/ry)**2+(z/rz)**2)-1)*min(rx,ry,rz)

def span(a,b,r0,r1,depth=1.):
    x,y,z=a
    dx,dy,dz=np.subtract(b,a)
    t=np.clip(((Y-y)*dy+(Z-z)*dz)/(dy*dy+dz*dz),0,1)
    return np.sqrt((A-x-dx*t)**2+(Y-y-dy*t)**2+((Z-z-dz*t)/depth)**2)-(r0+(r1-r0)*t)

def torso():
    d=ell(0,.91,-.348,.217,.254,.369,-.146)
    d=merge(d,ell(0,.927,-.026,.171,.189,.430),.067)
    d=merge(d,ell(0,.99,.282,.184,.187,.341),.075)
    d=merge(d,ell(0,.959,.462,.208,.241,.268),.05)
    d=merge(d,ell(0,1.085,-.57,.161,.358,.154,-.61),.086)
    d=merge(d,ell(0,1.264,-.69,.161,.274,.162,-.49),.054)
    # Shoulder blades standing proud of the rib cage, small sternum.
    d=merge(d,ell(.114,1.018,-.36,.113,.163,.104,.52),.04)
    d=merge(d,ell(0,.889,-.52,.176,.189,.159,-.076),.045)
    d=merge(d,ell(0,1.017,.668,.079,.081,.099,.46),.037)
    return d

def leg(front):
    pivots=REST["fore" if front else "hind"]
    a,b,c,e=pivots
    if front:
        d=ell(.178,.848,-.456,.104,.237,.137,-.36)
        d=merge(d,span(a,b,.096,.067,1.14),.037)
        d=merge(d,ell(.186,.575,-.353,.068,.117,.077),.025)
        d=merge(d,span(b,c,.068,.046,1.051),.027)
        d=merge(d,ell(.185,.454,-.393,.069,.138,.068,.383),.018)
        d=merge(d,span(c,e,.049,.058,1.08),.019)
    else:
        d=ell(.147,.893,.445,.138,.261,.195,.32)
        d=merge(d,span(a,b,.11,.086,1.16),.045)
        d=merge(d,ell(.18,.71,.312,.097,.161,.124,.454),.032)
        d=merge(d,span(b,c,.079,.049,1.06),.035)
        d=merge(d,ell(.18,.559,.401,.081,.169,.076,-.835),.034)
        d=merge(d,span(c,e,.047,.053),.028)
        d=merge(d,ell(.182,.303,.599,.049,.068,.058),.016)
    # Tarsal pad and four articulate, individually rounded toes.
    x,y,z=e
    d=merge(d,ell(x,.065,z-.031,.09,.066,.091,.19),.021)
    for i in range(4):
        outer = i in (0,3)
        toe=ell(x+(i-1.5)*.047,.046,z-(.078 if outer else .099),.032,.047 if outer else .052,.056)
        d=merge(d,toe,.014)
    return d

def sculpt():
    body=torso()
    fore=leg(True)
    hind=leg(False)
    d=merge(merge(body,fore,.059),hind,.044)
    # Local, gently tapering folds in the transition from neck to shoulders.
    u=(Y-1.015)*.85-(Z+.52)*.527
    v=(Y-1.015)*.527+(Z+.52)*.85
    # The loose skin ripples independently on either side of the spine.
    for i,level in enumerate((-.053,.012,.077,.131,.193,.254)):
        at=u-level-.049*np.sin(v*9+1.6+i*.4)-.014*np.cos(A*18+i*.9)
        wave=.0096*np.exp(-(at/.012)**2)-.0047*np.exp(-((at-.019)/.022)**2)
        d+=wave*np.exp(-(v/.22)**6)*np.exp(-((Z+.636)/.302)**6)
    at=Z+.283+.371*(Y-.882)-.791*(Y-.896)**2
    axilla=np.exp(-((Y-.923)/.216)**4)*np.exp(-((A-.161)/.142)**4)
    for i in range(5):
        distance=at-i*.061+.011*np.cos(i*1.17+12*Y)+(.056-i*.018)*(Y-.81)
        ripple=.0064*np.exp(-(distance/.014)**2)-.0044*np.exp(-((distance-.021)/.021)**2)
        envelope=np.exp(-((Y-.984+i*.028)/(.206-i*.013))**2)
        d+=ripple*axilla*envelope
    d+=.00432*np.cos(113*Z+29*Y+2*np.sin(10*Z))*np.exp(-((Z-.257)/.105)**2-((Y-.973)/.221)**2)
    # Furrows at the carpus and the back of the elbows taper into the limb.
    for y,z,width in ((.196,-.47,.049),(.607,-.311,.092),(.313,.61,.063)):
        d+=.0027*np.cos(124*Y+19*Z+4*A)*np.exp(-((Y-y)/width)**4-((Z-z)/.106)**4)
    return d,(body,fore,hind)

def sample(field,positions):
    return map_coordinates(field, ((positions-START)/STEP).T, order=1, mode='nearest')

def axis_weights(axis,keyframes):
    bands=np.array([np.interp(axis,keyframes,row) for row in np.eye(len(keyframes))])
    return bands.T

def joint_weights(p,fields,f,cutoff=.555):
    # The nearest sculpted region matters at underarms. Resolve it on the surface
    # before diffusion, so that one leg passing close to another cannot pull it.
    x,y,z=p.T
    mask=np.array([sample(d,p) for d in fields]).T
    mask=np.exp(-np.clip((mask-mask.min(1)[:,None])/.014,0,16))
    mask/=mask.sum(axis=1,keepdims=True)
    mask[y<cutoff,0]=0
    weights=np.zeros((len(p),21))
    neck=np.clip(((y-1.02)*.85-(z+.52)*.52)/.13,0,1)*np.clip((-z-.285)/.205,0,1)
    top=np.clip((y-1.186)/.135,0,1)
    weights[:,:3]=axis_weights(-z,[-.365,-.041,.318])*(1-neck[:,None])
    weights[:,3]=neck*(1-top)
    weights[:,4]=neck*top
    weights[:,:5]*=mask[:,0:1]
    for leg_no,region in enumerate(['fore','hind']):
        joint=np.array(REST[region])
        # Blend tightly around elbow/knee, wrist/hock and toe joint.
        offset=5+leg_no*8
        _,b,c,e=joint
        w=np.zeros((len(p),4))
        for i,(center,width) in enumerate([(b,.062 if not leg_no else .068),(c,.032),(e,.032)]):
            strength=np.clip(.5+(center[1]-y)/width,0,1)
            if i==2:
                strength=np.maximum(strength,np.clip((center[2]-z-.009)/.05,0,1)*np.clip((.158-y)/.036,0,1))
            w[:,i+1]=strength
        w[:,0]=1
        w[:,:-1]-=w[:,1:]
        w*=mask[:,leg_no+1:leg_no+2]
        weights[:,offset:offset+4]=w*(x>0)[:,None]
        weights[:,offset+4:offset+8]=w*(x<=0)[:,None]
    edge=f[:,[0,1,1,2,2,0]].reshape(-1,2)
    mat=sparse.csr_matrix((np.ones(len(edge)),(edge[:,0],edge[:,1])),shape=(len(p),len(p)))
    mat=mat+sparse.eye(len(p))*6
    mat=sparse.diags(1/np.asarray(mat.sum(1)).ravel())@mat
    for _ in range(9):
        weights=mat@weights
    joint=np.argsort(weights)[:,-4:][:,::-1]
    blend=np.take_along_axis(weights,joint,axis=1)
    blend=np.maximum(0,blend-.001)
    assert np.all(blend.sum(1)>.0001)
    blend/=blend.sum(1,keepdims=True)
    return joint.astype('u1'),blend.astype('<f4')

def proportions(points):
    # Apply the same nonuniform sculpt cage to the reference joints and the
    # final skin. Keep toe pads on the floor, leave the paws full-sized.
    xyz=np.array(points, dtype='float64')
    x,y,z=xyz.reshape(-1,3).T
    sat=lambda t: np.clip(t,0.,1.)
    def curve(t):
        k=sat(t)
        return k*k*(3-2*k)
    neck=curve((y-1.012)/.362)*curve((-z-.322)/.364)
    y+=.199*sat((y-.13)/.72)+.147*neck
    z*=1+.09*sat((np.abs(z)-.02)/.32)
    z+=.057*curve((z+.1)/.479)
    x*=.976
    return xyz

def pack(d,fields, name="orlandina", triangles=48400):
    assert np.min([d[0].min(),d[-1].min(),d[:,0].min(),d[:,-1].min(),d[:,:,0].min(),d[:,:,-1].min()])>0
    p,f,_,_=marching_cubes(d,0,spacing=(STEP,)*3,gradient_direction='descent')
    p,f=simplify.simplify(p+START,f,target_count=triangles,agg=5)
    normal=np.zeros_like(p)
    a,b,c=p[f].transpose(1,0,2)
    for i in range(3):
        np.add.at(normal,f[:,i],np.cross(b-a,c-a))
    normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-10)
    if sample(d,p+normal*.01).mean()<0:
        normal=-normal
        f=f[:,::-1]
    ao=np.ones(len(p))
    for distance in (.028,.065,.12):
        ao-=np.clip(1.-sample(d,p+normal*distance)/distance,0,1)*.116
    joints,weights=joint_weights(p,fields,f,.396 if name=="maz" else .555)
    if name == "orlandina":
        from skin_detail import finish, rest_targets
        body,fore,hind=fields
        plain=merge(merge(body,fore,.059),hind,.044)
        p,ao=finish(p,f,plain,ao,sample)
    p=proportions(p)
    joints_rest={name:proportions(values).round(7).tolist() for name,values in REST.items()}
    text=",\n ".join([json.dumps(k)+": "+json.dumps(v) for k,v in joints_rest.items()])
    if name=="orlandina":
        (ROOT/"src/cat/bind.json").write_text("{\n "+text+"\n}\n")
    assert len(p)<65536
    extra = rest_targets(p.astype('<f4'), f, joints, weights) if name == 'orlandina' else b''
    out=ROOT/'public/art'/f'{name}.skin'
    with out.open("wb") as file:
        file.write(struct.pack("<4sII",b'ORL1',len(p),len(f)*3))
        for arr,fmt in [(p,'<f4'),(joints,'u1'),(weights,'<f4'),(ao,'<f4'),(f,'<u2')]:
            file.write(np.ascontiguousarray(arr,dtype=fmt).tobytes())
        file.write(extra)
    print(out,len(p),'vertices',len(f),'triangles',out.stat().st_size,'bytes')

if __name__=='__main__':
    pack(*sculpt())
