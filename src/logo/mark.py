"""Musical Summaries mark: an M that is an open book and a pair of beamed notes."""
INK,SUN,TOM,WHITE='#24103b','#ffc629','#f2411f','#ffffff'
# geometry, mark box about 400 wide; origin moved by the caller
OL,OR,IL,IR=0,300,138,162      # outer edges and the gutter
W=33                           # stem width
def band(t,b,side):            # a page: curved top edge at t, bottom edge at b, below the top line
    top=lambda y:(y+22,y-22,y-6,y+50)
    a=top(t);c=top(b)
    if side=='L': return f'M{OL},{a[0]}C{OL+44},{a[1]} {OL+96},{a[2]} {IL},{a[3]}V{c[3]}C{OL+96},{c[2]} {OL+44},{c[1]} {OL},{c[0]}Z'
    return f'M{OR},{a[0]}C{OR-44},{a[1]} {OR-96},{a[2]} {IR},{a[3]}V{c[3]}C{OR-96},{c[2]} {OR-44},{c[1]} {OR},{c[0]}Z'
def mark(ink=INK,rib=TOM,dx=0,dy=0,s=1,small=False):
    p=''.join(f'<path d="{band(t,b,x)}"/>' for x in 'LR' for t,b in(((0,118),) if small else ((0,92),(104,124))))
    # the stems hang from under the pages so the page line runs clean to the edge
    st=f'<path d="M{OL},140C{OL+11},129 {OL+22},122 {OL+W},117V253H{OL}Z"/><path d="M{OR},140C{OR-11},129 {OR-22},122 {OR-W},117V253H{OR}Z"/>'
    head=lambda x:f'<ellipse cx="{x}" cy="262" rx="51" ry="37" transform="rotate(-22 {x} 262)"/>'
    ribbon=f'<path d="M{IL},50L150,60L{IR},50V236L150,221L{IL},236Z" fill="{rib}"/>'
    return f'<g transform="translate({dx} {dy}) scale({s})"><g fill="{ink}">{p}{st}{head(OL+W-49.3)}{head(OR-49.3)}</g>{ribbon}</g>'
# bounds of the drawing: x from about -66 to 300, y from about -2 to 303
BX,BY,BW,BH=-66,-1,366,304
