import math,re
S=23; OX=405; OY=122; C=math.cos(math.radians(30))
def P(x,y,z=0): return (OX+(x-y)*C*S, OY+(x+y)*0.5*S - z*S)
L=[("business","Business Office",(10.7,5.5,3.4),-24),("buildings","Buildings",(3.6,3.8,2.3),-34),("technology","Technology",(17.6,2.9,2.8),-36),("risk","Risk",(21.5,1.5,7.2),-12),
("grounds","Grounds",(19.3,9.2,0),-8),("lounge","BA Lounge",(3.95,8.3,1.9),-18),("security","Security",(1.2,11.2,1.6),-34),("law","Law &amp; Board",(10.6,16.4,4.6),-16),("transport","Transportation",(19.0,16.4,2.0),-16)]
def pill(key,cx,cy,t):
    k=len(t.replace('&amp;','&')); w=k*9.9+44; h=32
    return ('<a href="building.html?b=%s" class="pin" data-b="%s" aria-label="%s">'
            '<rect class="pin-bg" x="%.1f" y="%.1f" width="%.1f" height="%d" rx="16"/>'
            '<text class="pin-tx" x="%.1f" y="%.1f" font-size="16" font-weight="700">%s</text>'
            '<g class="pin-n" style="display:none"><circle cx="%.1f" cy="%.1f" r="11"/><text x="%.1f" y="%.1f" font-size="13" font-weight="700" text-anchor="middle"></text></g></a>'
            )%(key,key,t.replace('&amp;','and'),cx-w/2,cy-h/2,w,h,cx-w/2+14,cy+5.5,t,cx+w/2-17,cy,cx+w/2-17,cy+4.5)
def labels():
    o=[]
    for key,t,p,dy in L:
        x,y=P(*p)
        if key=="security": x-=20
        o.append(pill(key,x,y+dy,t))
    o.append(pill("insurance",100,124,"Insurance"))
    return "".join(o)
def make(svg,cls):
    svg=re.sub(r'<g><rect[^>]*rx="13"[^>]*/>.*?</g>','',svg,flags=re.S)
    svg=svg.replace('viewBox="0 0 900 640" width="900" height="640"','viewBox="36 30 860 600" class="campus %s"'%cls)
    svg=re.sub(r'aria-label="[^"]*"','aria-label="Illustrated school campus. Tap a building name to open it."',svg,count=1)
    return svg.replace('</svg>',labels()+'</svg>')
base='/tmp/claude-0/s/154528912588/scratchpad/campus/'
light=open(base+'campus_light_final.svg').read(); dark=open(base+'campus_dark_final.svg').read().replace('CARDBG','#0e1726')
out='/tmp/claude-0/s/154528912588/scratchpad/app/assets/'
open(out+'campus-light.svg','w').write(make(light,'campus-light'))
open(out+'campus-dark.svg','w').write(make(dark,'campus-dark'))
print(open(out+'campus-light.svg').read()[:250])
