"""Continuous seated body, with fur volume and occlusion between folded legs."""
from bastet import pack, merge, ell, s, span, np

def shorthair():
    chest=ell(0,.419,.253,.393,.455,.472,.09)
    chest=merge(chest,ell(0,.719,.086,.316,.569,.404,-.541),.156)
    chest=merge(chest,ell(0,1.043,-.114,.331,.422,.348,-.53),.152)
    chest=merge(chest,ell(0,1.297,-.165,.274,.304,.287,-.166),.136)
    chest=merge(chest,ell(0,1.496,-.202,.202,.169,.219,-.11),.096)
    # Hind legs resting on either side of the chest.
    rear=ell(.305,.4,.233,.197,.395,.346,-.429)
    rear=merge(rear,span((.332,.138,.484),(.347,.329,.136),.112,.135,1.14),.094)
    rear=merge(rear,ell(.334,.107,.194,.114,.129,.421,.052),.049)
    rear=merge(rear,ell(.321,.108,-.127,.122,.103,.188),.044)
    for i in [-1,0,1]:
        rear=merge(rear,ell(.322+.057*i,.065,-.246+.025*i*i,.046,.068,.086),.016)
    chest=merge(chest,rear,.043)
    # Shoulder, elbow, carpus and the broad pads of a British Shorthair.
    fore=ell(.177,.921,-.201,.153,.279,.212,-.309)
    fore=merge(fore,span((.173,.956,-.239),(.146,.621,-.218),.14,.121,1.147),.061)
    fore=merge(fore,span((.146,.626,-.221),(.146,.243,-.341),.116,.098,1.013),.061)
    fore=merge(fore,span((.146,.281,-.332),(.146,.122,-.367),.094,.103,1.011),.033)
    fore=merge(fore,ell(.146,.102,-.411,.124,.116,.159),.038)
    for i in [-1.5,-.5,.5,1.5]:
        fore=merge(fore,ell(.146+.058*i,.067,-.528+.017*i*i,.046,.079,.102),.013)
    coat=merge(chest,fore,.071)
    return np.maximum(coat,-s.Y)
if __name__=="__main__":
    pack(shorthair(),'lilac',18868)
