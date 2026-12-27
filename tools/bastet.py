"""Build the carved body for the sanctuary. The face is shared with the actor."""
import numpy as np
import struct
import sculpt as s
from sculpt import ell, merge, span, sample, marching_cubes, simplify

s.STEP = .012
s.START = np.array([-.727, -.091, -1.244])
s.END = np.array([.727, 2.182, .972])
s.coords = [np.arange(a, b + s.STEP/2, s.STEP, dtype=np.float32) for a,b in zip(s.START, s.END)]
s.X,s.Y,s.Z = np.meshgrid(*s.coords,indexing="ij",sparse=True)
s.A = np.abs(s.X)

def seat():
    # Long spine flowing out of the wrists, a narrow middle and high neck.
    a=ell(0,.381,-.487,.411,.463,.578,.332)
    a=merge(a,ell(0,.744,-.293,.314,.56,.446,.423),.123)
    a=merge(a,ell(0,1.076,-.023,.319,.531,.448,.576),.196)
    a=merge(a,ell(0,1.248,.143,.357,.347,.386,.402),.145)
    a=merge(a,ell(0,1.624,.212,.225,.459,.229,.251),.209)
    a=merge(a,ell(0,1.859,.252,.206,.187,.212,.206),.113)
    # Folded stifle and long hock laid flat behind the forepaw.
    a=merge(a,ell(.334,.412,-.397,.208,.543,.337,.719),.098)
    a=merge(a,span((.364,.152,-.69),(.373,.441,-.017),.13,.151,1.115),.086)
    a=merge(a,ell(.393,.121,-.298,.122,.151,.407,.012),.062)
    a=merge(a,ell(.378,.081,.069,.123,.119,.243,-.009),.057)
    for i in [-1,0,1]:
        a=merge(a,ell(.379+.068*i,.073,.261-.057*i*i,.048,.077,.105),.013)
    # Deltoid, extensors and the top of the metacarpals.
    limb=ell(.239,1.173,.241,.138,.297,.213,-.221)
    limb=merge(limb,span((.241,1.154,.302),(.214,.773,.296),.138,.107,1.21),.056)
    limb=merge(limb,span((.214,.773,.296),(.182,.252,.451),.109,.079,1.061),.037)
    limb=merge(limb,ell(.209,.661,.355,.101,.251,.107,-.273),.037)
    limb=merge(limb,span((.182,.271,.442),(.178,.128,.449),.081,.109,1.028),.039)
    limb=merge(limb,ell(.175,.116,.522,.142,.136,.213),.026)
    for i in [-1.5,-.5,.5,1.5]:
        limb=merge(limb,ell(.173+.069*i,.081,.689-.018*i*i,.046,.09,.116),.015)
    a=merge(a,limb,.061)
    # Smooth sandstone base and two ridges above each forefoot.
    a+=.0053*np.sin(94*s.Y+.87*np.sin(s.A*24)+1.61*s.Z)*np.exp(-((s.Y-.261)/.068)**2)*np.minimum(1,np.maximum(0,(s.Z-.395)*9.112))
    return np.maximum(a,-s.Y)

def pack(d,name='bastet',count=16440):
    assert min(face.min() for face in [d[0],d[-1],d[:,0],d[:,-1],d[:,:,0],d[:,:,-1]])>0
    p,f,_,_=marching_cubes(d,0,spacing=(s.STEP,)*3,gradient_direction='descent')
    p,f=simplify.simplify(p+s.START,f,target_count=count,agg=5)
    normal=np.zeros_like(p)
    a,b,c=p[f].transpose(1,0,2)
    for i in range(3):
        np.add.at(normal,f[:,i],np.cross(b-a,c-a))
    normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-10)
    if sample(d,p+normal*.01).mean()<0:
        normal=-normal
        f=f[:,::-1]
    ao=np.ones(len(p))
    for distance in (.036,.093,.173):
        ao-=np.clip(1.-sample(d,p+normal*distance)/distance,0,1)*.172
    ao*=.76+.24*np.clip(p[:,1]/.133,0,1)
    out=s.ROOT/('public/art/'+name+'.skin')
    with out.open("wb") as file:
        file.write(struct.pack("<4sII",b'CAT0',len(p),len(f)*3))
        for a,t in [(p,"<f4"),(ao,"<f4"),(f,"<u2")]:
            file.write(np.ascontiguousarray(a,dtype=t).tobytes())
    print(out,len(p),len(f),p.min(axis=0),p.max(axis=0))

if __name__=="__main__":
    pack(seat())
