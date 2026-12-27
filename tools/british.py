"""A stockier body and rounded paws for Maz, sharing the joint vocabulary."""
import sculpt as s
import numpy as np
from sculpt import ell, merge

def coat():
    body=ell(0,.852,-.331,.318,.351,.402,-.189)
    body=merge(body,ell(0,.829,.024,.293,.311,.543),.103)
    body=merge(body,ell(0,.884,.397,.328,.333,.39),.104)
    body=merge(body,ell(0,1.097,-.57,.281,.353,.27,-.63),.092)
    body=merge(body,ell(0,1.234,-.658,.269,.292,.286,-.58),.093)
    swell=np.interp(s.Y,[.004,.053,.141,.49,.59,.78,1.038],[.0001,.015,.039,.043,.051,.056,.055])
    fore=s.leg(True)-swell
    hind=s.leg(False)-swell
    body=body+.0015*np.cos(81*s.Z+49*s.A+22*s.Y)*np.sin(73*s.Y-47*s.A+51*s.Z)
    return merge(merge(body,fore,.075),hind,.081),(body,fore,hind)

if __name__=="__main__":
    s.pack(*coat(),name="maz",triangles=23100)
