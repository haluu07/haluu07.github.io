"""Build one self-contained, offline HTML document using only Python's standard library."""
from pathlib import Path
import sys,json,base64,re

def encode(file):
    path=Path(file)
    mime={'.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2'}[path.suffix]
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')

def read(file):
    return Path(file).read_text(encoding='utf-8').strip()

page=read('index.html')
css=re.sub(r'url\((fonts/[^)]+)\)',lambda m:'url('+encode(m[1])+')',read('style.css'))
page=page.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
for path in ['art/logo.svg','media/ha.jpg']:
    page=page.replace('"'+path+'"','"'+encode(path)+'"')
media={f'{name}.{ext}':encode(f'media/{name}.{ext}') for name in ['agri','proteus','video','office'] for ext in ['mp4','jpg']}
for script in ['city','orbit','app']:
    code=read(script+'.js')
    if script=='app':
        code='window.calendar='+read('live/activity.json')+';\nwindow.films='+json.dumps(media)+';\n'+code
    page=page.replace('<script src="'+script+'.js"></script>','<script>\n'+code+'\n</script>')
credits='\n'.join(read(path) for path in sorted(Path('fonts').glob('*-LICENSE.txt')))
page=page.replace('</body>','<script type="text/plain" id="font-licenses">'+credits+'</script></body>')
assert '<script src=' not in page and 'url(fonts/' not in page
out=Path(sys.argv[1] if len(sys.argv)>1 else '_site/index.html')
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(page,encoding='utf-8')
print(out, out.stat().st_size, 'bytes')
