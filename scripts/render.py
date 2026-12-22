"""Render the public profile's scheduled artwork and motion-free alternatives."""
import base64
import json
import math
import random
import re
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from xml.etree import ElementTree

root=Path('live')
data=json.loads((root/'activity.json').read_text())
days=data['days']
palette=['#223956','#3b8fc1','#37dec4','#9690ff','#ffba6d']
rng=random.Random(73)
def save(name,svg):
    ElementTree.fromstring(svg)
    (root/(name+'.svg')).write_text(svg,encoding='utf-8')

def wrap(w,h,body,title):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{w*2}" height="{h*2}" viewBox="0 0 {w} {h}">
<title>{title}</title><defs><linearGradient id="bg" x2="1" y2=".75"><stop stop-color="#061228"/><stop offset=".68" stop-color="#142751"/><stop offset="1" stop-color="#091633"/></linearGradient></defs>
<rect width="{w}" height="{h}" fill="url(#bg)" rx="15"/>{body}</svg>'''

def hero(mode):
    source=Path('scripts/hero.template').read_text(encoding='utf8')
    file='night' if mode=='night' else 'day'
    img=base64.b64encode(Path(f'scripts/{file}.jpg').read_bytes()).decode()
    bg=f'<image y="-53" width="720" height="405" xlink:href="data:image/jpeg;base64,{img}"/>'
    if mode!='night':
        source=source.replace('class="wind','style="display:none" class="wind').replace('class="comet"','display="none" class="comet"')
        bg+='<rect width="720" height="250" fill="#041431" opacity=".12"/>'
    if mode=='dusk':
        bg+='<linearGradient id="amber" x2=".9" y2=".4"><stop stop-color="#3b0e53" stop-opacity=".72"/><stop offset=".71" stop-color="#ee5467" stop-opacity=".46"/><stop offset="1" stop-color="#ff932e" stop-opacity=".27"/></linearGradient><rect width="720" height="250" fill="url(#amber)"/>'
    text=source.replace('BACKGROUND',bg)
    badge=f'''<g transform="translate(44 198)">
<rect rx="5" width="167" height="26" fill="#79ffdb"/>
<text x="13" y="17.5" font-family="monospace" font-size="12" font-weight="bold" letter-spacing="1" fill="#051e33">OPEN HALUU OS</text>
<path d="M139 13h14m-5-5 5 5-5 5" fill="none" stroke="#051e33" stroke-width="2"/></g>
<g transform="translate(373 67)"><rect width="30" height="17" rx="5" fill="#e8fffa"/><path d="M24 14v8l-8-8" fill="#e8fffa"/>
<path d="M10 5h4v2h2V5h4v6h-3v2h-4v-2h-3z" class="pulse" fill="#f76b72"/></g>'''
    text=text.replace('</svg>',badge+'</svg>')
    save('hero',text)
    save('hero-still',text[:text.index('@media (prefers-reduced-motion:')]+text[text.index('</style>'):])

def dragon(still):
    # Each stop on the flight path is a non-empty public calendar cell.
    cells=[]
    routes=[]
    for week in range(math.ceil(len(days)/7)):
        rows=list(enumerate(days[week*7:week*7+7]))
        if week%2:rows.reverse()
        for day,(date,n,level) in rows:
            x,y=34+16*week,30+16*day
            cells.append((x,y,level))
            if n:routes.append((x,y))
    points=[(-4,75)]+routes+[(934,75)]
    distances=[0]
    for a,b in zip(points,points[1:]):
        distances.append(distances[-1]+math.dist(a,b))
    duration=27
    sub=Path('art/dragon.svg').read_text().split('>',1)[1].split('</svg>')[0]
    art=f'<defs><g id="face">{sub}</g><path id="route" d="M'+ ' '.join(f'{x} {y}' for x,y in points)+'"/></defs>'
    j=0
    for x,y,level in cells:
        art+=f'<rect x="{x-6}" y="{y-6}" width="12" height="12" rx="2" fill="{palette[0]}"/>'
        if level:
            j+=1
            t=distances[j]/distances[-1]
            anim='' if still else f'<animate attributeName="opacity" begin="-5s" values="1;1;0;0;1;1" dur="{duration}s" keyTimes="0;{t-.001:.5f};{t:.5f};{min(.995,t+.18):.5f};{min(.998,t+.215):.5f};1" repeatCount="indefinite"/>'
            art+=f'<rect x="{x-6}" y="{y-6}" width="12" height="12" rx="2" fill="{palette[level]}">{anim}</rect>'
    for i in range(11,-1,-1):
        if i:
            r=7-i*.36
            part=f'<path d="M-4 -3 0 -11 5 -3" fill="#ffb955"/><rect x="{-r}" y="{-r}" width="{2*r}" height="{2*r}" rx="2" fill="#1ba996"/><path d="M{-r} {-r}h{2*r}v{r}h{-2*r}z" fill="#9dffcf"/>'
        else:
            part='<use xlink:href="#face" transform="translate(-23 -18) scale(1.7)"/>'
        if still:
            art+=f'<g transform="translate({647-i*10} {76+9*math.sin(i/2):.1f})">{part}</g>'
        else:
            art+=f'<g>{part}<animateMotion dur="{duration}s" begin="{-5+i*.076:.3f}s" repeatCount="indefinite" calcMode="paced"><mpath xlink:href="#route"/></animateMotion></g>'
    save('dragon'+('-still' if still else ''),wrap(900,156,art,'HALUU07 · GitHub activity · '+days[0][0]+' / '+days[-1][0]))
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
    art+=label(32,39,'HALUU07  /  GITHUB CITY',17,'#7bffe0','letter-spacing="2"')
    art+=label(30,96,f"{data['total']:,}",45,'#fff')+label(198,94,'CONTRIBUTIONS',18)
    art+=label(33,127,days[0][0]+'  /  '+days[-1][0],15)
    for i,(key,text) in enumerate([('active','ACTIVE DAYS'),('best','BEST STREAK')]):
        x=33+i*190
        art+=label(x,178,str(data[key]),32,'#79ffdb')+label(x,202,text,15)
    total=data['total']
    art+=label(33,248,'LV. '+str(total//100+1),19,'#ffcf7a')+label(252,248,str(total%100)+' / 100 XP',15)
    art+='<rect x="34" y="262" width="323" height="8" fill="#25395a" rx="4"/>'
    art+=f'<rect x="34" y="262" width="{3.23*(total%100):.1f}" height="8" fill="#7bffe0" rx="4"/>'
    save('city'+('-still' if still else ''),wrap(900,307,art,'GitHub City · 1 contribution = 1 XP · 100 XP per level'))

if __name__=='__main__':
    hr=datetime.now(timezone(timedelta(hours=7))).hour
    scene='night' if hr<5 or hr>=18 else 'day' if hr<13 else 'dusk'
    print('World:',scene,'· public activity through',days[-1][0])
    hero(sys.argv[1] if len(sys.argv)>1 else scene)
    for still in [False,True]:
        dragon(still)
        city(still)
