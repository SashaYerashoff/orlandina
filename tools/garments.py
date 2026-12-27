"""Sew two closed, skinned overgarments on the cat's reference pose.

Uses the sculpt field and the same weights as the skin. The cuff offsets and
rounded cut boundaries are baked. No remeshing or clothing physics in play.
"""
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as simplify
import struct
from sculpt import X,Y,Z,A,ROOT,STEP,START,sculpt,joint_weights,proportions,merge,sample

def cover(coat,fields,mode):
    wrap=mode=='wrap'
    neck=(Y-1.024)*.858-(Z+.545)*.514
    # Roll the hems and use shorter sleeves on the hind legs than on the forelegs.
    neck_edge=neck-(.261 if wrap else .238)
    waist=Z-(.586 if wrap else .205)-.21*(Y-.95) + .093*(A/.36)**2
    sleeves=(.386 if wrap else .47)-Y
    if wrap:
        waist=np.maximum(waist,.468-Y-(.086*np.clip(-Z,0,1.)))
    else:
        waist=np.maximum(waist, (.72-Y)*.237+Z-.167)
    opening=np.maximum(np.maximum(neck_edge,waist),sleeves)
    # Pad the upper surface and add a soft raised band at each cut edge.
    depth=(.047 if wrap else .024)+.014*np.cos(75*Z)*np.exp(-((Z+.034)/.18)**2)*.21
    edge_pad=.019*np.exp(-((opening+.041)/.051)**6)
    d=-merge(-coat+depth+edge_pad,-opening,.014)
    # Crop the field at the front of the neck entirely inside the sculpt grid.
    d=np.maximum(d,-Z-.915)
    assert np.min([d[0].min(),d[-1].min(),d[:,0].min(),d[:,-1].min(),d[:,:,0].min(),d[:,:,-1].min()])>0
    p,f,_,_=marching_cubes(d,0,spacing=(STEP,)*3,gradient_direction='descent')
    p,f=simplify.simplify(p+START,f,target_count=14968 if wrap else 12988,agg=5)
    pts=p[f]
    n=np.cross(pts[:,1]-pts[:,0],pts[:,2]-pts[:,0])
    n/=np.maximum(1e-10,np.linalg.norm(n,axis=1,keepdims=True))
    center=pts.mean(axis=1)
    if sample(d,center+n*.006).mean()<sample(d,center-n*.006).mean():
        f=f[:,::-1]
    joints,weights=joint_weights(p,fields,f)
    edge=-sample(opening,p).astype('<f4')
    p=proportions(p)
    out=ROOT/('public/art/'+mode+'.skin')
    with out.open("wb") as file:
        file.write(struct.pack("<4sII",b'ORL1',len(p),len(f)*3))
        for arr,fmt in [(p,'<f4'),(joints,'u1'),(weights,'<f4'),(edge,'<f4'),(f,'<u2')]:
            file.write(np.ascontiguousarray(arr,dtype=fmt).tobytes())
    print(out,len(p),'vertices',len(f),'triangles',out.stat().st_size,'bytes')

if __name__=="__main__":
    d,fields=sculpt()
    for garment in ('jersey','wrap'):
        cover(d,fields,garment)
