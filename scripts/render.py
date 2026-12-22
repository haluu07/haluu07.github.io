"""Render GitHub profile artwork in animated and motion-free variants."""
import base64
import json
import math
import random
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from xml.etree import ElementTree
from html import escape

root=Path('live')
data=json.loads((root/'activity.json').read_text())
days=data['days']
palette=['#223553','#5584e4','#72ceff','#a38aff','#fabb72']
def save(name,svg):
    ElementTree.fromstring(svg)
    (root/(name+'.svg')).write_text(svg,encoding='utf-8')

def wrap(w,h,body,title):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{w*2}" height="{h*2}" viewBox="0 0 {w} {h}">
<title>{title}</title><defs><linearGradient id="bg" x2="1" y2=".75"><stop stop-color="#070911"/><stop offset=".68" stop-color="#101a33"/><stop offset="1" stop-color="#0a0c19"/></linearGradient></defs>
<rect width="{w}" height="{h}" fill="url(#bg)" rx="16"/>{body}</svg>'''

def embedded(name):
    return 'data:image/jpeg;base64,'+base64.b64encode(Path('media/'+name+'.jpg').read_bytes()).decode('ascii')

def text(x,y,value,size=17,col='#eef4ff',weight=600,extra=''):
    return f'<text x="{x}" y="{y}" font-family="Inter,Arial,sans-serif" font-size="{size}" font-weight="{weight}" fill="{col}" {extra}>{escape(value)}</text>'

def portrait(still,period):
    rng=random.Random(7)
    name=Path('scripts/wordmark.path').read_text()
    hue={'night':'#4246bb','dusk':'#b15a94','day':'#207fca'}[period]
    body=f'''<defs><clipPath id="cut"><circle cx="672" cy="163" r="104"/></clipPath>
<radialGradient id="sky"><stop stop-color="{hue}"/><stop offset="1" stop-color="{hue}" stop-opacity="0"/></radialGradient>
<linearGradient id="role"><stop stop-color="#7ed7ff"/><stop offset="1" stop-color="#b697ff"/></linearGradient>
<radialGradient id="ball" cx=".38" cy=".28" r=".73"><stop stop-color="white"/><stop offset=".25" stop-color="#87b6ff"/><stop offset=".62" stop-color="#384cc3"/><stop offset=".9" stop-color="#0b1951"/><stop offset="1" stop-color="#8d99ff"/></radialGradient>
<clipPath id="edge"><rect width="900" height="326" rx="16"/></clipPath></defs><g clip-path="url(#edge)">
<circle cx="672" cy="163" r="299" fill="url(#sky)" opacity=".69"/>'''
    for i in range(158):
        x,y=rng.randrange(900),rng.randrange(326)
        if 30<x<448 and 45<y<280:continue
        body+=f'<circle cx="{x}" cy="{y}" r="{rng.choice([.6,.9,1.15])}" fill="#a3c3ff" opacity="{rng.uniform(.2,.85):.2f}"/>'
    for j in range(22):
        body+=f'<path stroke="#8c9bff" stroke-width=".8" opacity=".115" fill="none" d="M-40 {318+j*2} Q235 {265+j} 443 {301+j*2}T962 {190+j*5}"/>'
    body+=f'<circle cx="49" cy="53" r="4" fill="#89d8ff"/>'+text(65,58,'HALUU07',15,'#a4caff',700,'letter-spacing="3"')
    body+=f'<path fill="#f6f8ff" transform="translate(-10 -26) scale(1.31)" d="{name}"/>'
    body+=text(44,202,'Software Developer & AI Engineer',23,'url(#role)',700)
    body+='<rect x="44" y="235" rx="21" width="177" height="42" fill="#eff5ff"/>'
    body+=text(64,262,'View portfolio',16,'#0b1530',700)+'<path d="M182 262l13-13m-13 0h13v13" fill="none" stroke="#0b1530" stroke-width="2"/>'
    body+='<g transform="translate(672 163)">'
    for i,(a,rx,ry) in enumerate([(-32,190,84),(24,174,102),(53,155,116),(-21,205,83),(-27,193,79),(-12,163,125)]):
        motion='' if still else f'<animateTransform attributeName="transform" type="rotate" values="{a};{a+21};{a}" dur="{9+i*1.7}s" repeatCount="indefinite"/>'
        body+=f'<g transform="rotate({a})">{motion}<ellipse rx="{rx}" ry="{ry}" fill="none" stroke="url(#role)" opacity=".55" stroke-width=".9"/>'
        if i in (1,3,5):
            point='' if still else f'<animateMotion dur="{11+i}s" begin="-{i*3}s" repeatCount="indefinite" path="M{rx} 0a{rx} {ry} 0 1 0 -{rx*2} 0a{rx} {ry} 0 1 0 {rx*2} 0"/>'
            pos=f'cx="{rx}"' if still else ''
            body+=f'<circle {pos} r="{8+i%3}" fill="url(#ball)">{point}</circle>'
        body+='</g>'
    body+=f'</g><circle cx="672" cy="163" r="109" fill="#13234e" stroke="url(#role)" stroke-width="3"/><image x="568" y="59" width="208" height="208" clip-path="url(#cut)" xlink:href="{embedded("ha")}"/>'
    for i in range(10):
        body+=f'<path stroke="url(#role)" stroke-width=".86" opacity=".35" fill="none" d="M481 {204+i*3} C478 {326-i*2},850 {233+i*4},863 {97+i*2}"/>'
    body+='</g>'
    save('portrait'+('-still' if still else ''),wrap(900,326,body,'Lưu Thế Hà · Software Developer &amp; AI Engineer'))

def project(key,title,stack):
    body=f'<clipPath id="screen"><rect x="18" y="16" width="374" height="191" rx="10"/></clipPath><image x="18" y="16" width="374" height="191" preserveAspectRatio="xMidYMid slice" clip-path="url(#screen)" xlink:href="{embedded(key)}"/>'
    body+='<circle cx="205" cy="111" r="23" stroke="#eff7ff" fill="#0c1735" fill-opacity=".86"/><path d="M199 102v18l15-9z" fill="white"/>'
    body+=text(19,240,title,22)+text(19,265,stack,14,'#abc2ea',400)
    body+='<path d="M365 239l17-17m-16 0h16v16" fill="none" stroke="#a0c8ff" stroke-width="2"/>'
    save('work-'+key,wrap(410,284,body,title))
def label(x,y,s,size=16,color='#bed3ef',extra=''):
    return f'<text x="{x}" y="{y}" fill="{color}" font-family="monospace" font-weight="bold" font-size="{size}" {extra}>{s}</text>'

def city(still):
    rng=random.Random(54)
    cols=math.ceil(math.sqrt(len(days)))
    cap=max(1, max(n for _,n,_ in days))
    cells=[]
    for index,(date,n,level) in enumerate(days):
        i,j=divmod(index,cols)
        x=644+(j-i)*11.3
        y=93+(j+i)*5.3
        h=round(1+math.sqrt(n/cap)*73,1)
        cells.append((i+j,x,y,h,level))
    art=''.join(f'<circle cx="{rng.randint(421,888)}" cy="{rng.randint(8,272)}" r=".7" fill="#baffff" opacity=".6"/>' for _ in range(103))
    for row,x,y,h,level in sorted(cells):
        left=['#192b49','#2c689f','#1eabac','#7964df','#e87c55'][level]
        right=['#10223d','#204672','#1b747f','#4c459e','#b1445e'][level]
        art+=f'<g transform="translate({x:.1f} {y:.1f})"><path d="M-10 {-h}l10 4.8v{h}l-10 -4.8z" fill="{left}"/><path d="M10 {-h}l-10 4.8v{h}l10 -4.8z" fill="{right}"/><path d="M-10 {-h}l10 -4.8 10 4.8 -10 4.8z" fill="{palette[level]}"/>'
        if level:
            windows=''.join(f'M-8 {v+1-h:.1f}l6 3m4 0 6 -3' for v in range(4,int(h)-2,5))
            if windows:art+=f'<path d="{windows}" fill="none" stroke="#d7ffff" stroke-opacity=".47" stroke-width=".82"/>'
        if h>31:
            flicker='' if still else f'<animate attributeName="opacity" values="1;.25;1" dur="{rng.uniform(1,3):.1f}s" repeatCount="indefinite"/>'
            art+=f'<path d="M0 {-h}v-8" stroke="#c3fdff"/><circle cy="{-h-8}" r="2" fill="#feebaa">{flicker}</circle>'
        art+='</g>'
    art+=label(32,39,'HALUU07  /  GITHUB CITY',17,'#9bc7ff','letter-spacing="2"')
    art+=label(30,96,f"{data['total']:,}",45,'#fff')+label(198,94,'CONTRIBUTIONS',18)
    art+=label(33,127,days[0][0]+'  /  '+days[-1][0],15)
    for i,(key,text) in enumerate([('active','ACTIVE DAYS'),('best','BEST STREAK')]):
        x=33+i*190
        art+=label(x,178,str(data[key]),32,'#79ffdb')+label(x,202,text,15)
    total=data['total']
    art+=label(33,248,'LV. '+str(total//100+1),19,'#ffcf7a')+label(252,248,str(total%100)+' / 100 XP',15)
    art+='<rect x="34" y="262" width="323" height="8" fill="#25395a" rx="4"/>'
    art+=f'<rect x="34" y="262" width="{3.23*(total%100):.1f}" height="8" fill="#9bc7ff" rx="4"/>'
    save('city'+('-still' if still else ''),wrap(900,307,art,'GitHub City · 1 contribution = 1 XP · 100 XP per level'))

if __name__=='__main__':
    hr=datetime.now(timezone(timedelta(hours=7))).hour
    scene='night' if hr<5 or hr>=18 else 'day' if hr<13 else 'dusk'
    print('Theme:',scene,'· public activity through',days[-1][0])
    for still in [False,True]:
        portrait(still,scene)
        city(still)
    project('office','AI Office 3D','React · Three.js · WebSocket')
    project('proteus','Proteus OS','FastAPI · FIWARE · Hasura')
    project('agri','ICTU OpenAgri','Flutter · FastAPI · NGSI-LD')
    project('video','VideoTeaching','Python · VieNeu-TTS · FFmpeg')
