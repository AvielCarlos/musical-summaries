import cairosvg,os,shutil
from mark import *
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image
F=TTFont(''+__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../fonts/Caprasimo.ttf');G=F.getGlyphSet();C=F.getBestCmap();U=F['head'].unitsPerEm
def text(t,x,y,size,fill):
    k=size/U;o='';x0=x
    for ch in t:
        p=SVGPathPen(G,ntos=lambda v:f'{v:.1f}');G[C[ord(ch)]].draw(TransformPen(p,(k,0,0,-k,x,y)));o+=p.getCommands();x+=G[C[ord(ch)]].width*k
    return f'<path d="{o}" fill="{fill}"/>',x-x0
def svg(w,h,b): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="Musical Summaries">{b}</svg>'
def centred(cx,cy,s,ink,rib,small=False): return mark(ink,rib,round(cx-(BX+BW/2+7)*s,2),round(cy-(BY+BH/2)*s,2),s,small)
def icon(bg,ink,rib,r,s=.98,small=False): return svg(512,512,f'<rect width="512" height="512" rx="{r}" fill="{bg}"/>'+centred(256,256,s,ink,rib,small))
def lock(ink,rib,bg=None):
    a,w1=text('Musical',0,0,150,ink);b,w2=text('Summaries',0,0,150,ink);W=round(366+44+max(w1,w2))+80
    t=text('Musical',450,176,150,ink)[0]+text('Summaries',450,316,150,ink)[0]
    return svg(W,384,(f'<rect width="{W}" height="384" fill="{bg}"/>' if bg else '')+mark(ink,rib,40-BX,42-BY,1)+t)
os.makedirs('out',exist_ok=True)
S={'logo':icon(SUN,INK,TOM,112),'logo-dark':icon(INK,SUN,TOM,112),'profile-picture':icon(SUN,INK,TOM,0,.84),'mark':svg(512,512,centred(256,256,1.2,INK,TOM)),
 'logo-with-name':lock(INK,TOM),'logo-with-name-light':lock(SUN,TOM),'icon':icon(SUN,INK,TOM,96,1.14,True)}
for n,s in S.items():
    open(f'out/{n}.svg','w').write(s);cairosvg.svg2png(bytestring=s.encode(),write_to=f'out/{n}.png',output_width=2400 if 'name' in n else 2000)
