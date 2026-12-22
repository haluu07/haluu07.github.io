"""Build one self-contained, offline HTML document using only Python's standard library."""
from pathlib import Path
import sys,json,base64,re

def encode(file):
    path=Path(file)
    mime={'.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2'}[path.suffix]
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')

def read(file):
    return Path(file).read_text(encoding='utf-8').strip()

page=read('index.html')
css=re.sub(r'url\((fonts/[^)]+)\)',lambda m:'url('+encode(m[1])+')',read('style.css'))
page=page.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
page=page.replace('<link rel="stylesheet" href="flight.css">','<style>'+read('flight.css')+'</style>')
for path in ['art/logo.svg','media/ha.jpg','media/horizon.webp']:
    page=page.replace('"'+path+'"','"'+encode(path)+'"')
names=['agri','video','office','proteus']
posters={f'{name}.jpg':encode(f'media/{name}.jpg') for name in names}
for script in ['flight','city','orbit','app','motion']:
    code=read(script+'.js')
    if script=='app':
        code='window.calendar='+read('live/activity.json')+';\nwindow.films='+json.dumps(posters)+';\n'+code
    page=page.replace('<script src="'+script+'.js"></script>','<script>\n'+code+'\n</script>')
credits='\n'.join(read(path) for path in sorted(Path('fonts').glob('*-LICENSE.txt')))
# The browser can paint and run the complete interface while it receives the
# heavier movies. A project opened early gets its source as soon as it arrives.
clips='\n'.join(
    '<script>receiveClip("'+name+'","'+encode('media/'+name+'.mp4')+'")</script>'
    for name in names
)
page=page.replace('</body>',clips+'\n<script type="text/plain" id="font-licenses">'+credits+'</script></body>')
assert '<script src=' not in page and 'url(fonts/' not in page
out=Path(sys.argv[1] if len(sys.argv)>1 else '_site/index.html')
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(page,encoding='utf-8')
print(out, out.stat().st_size, 'bytes')
