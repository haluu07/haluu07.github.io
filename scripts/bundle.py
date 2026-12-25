"""Build a self-contained HTML portfolio or a Pages site with on-demand videos."""
from pathlib import Path
import hashlib, argparse, base64, json, re, shutil

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('out', type=Path, nargs='?', default=Path('_site/index.html'))
parser.add_argument('--pages', action='store_true', help='Serve MP4s on demand and include an offline download')
args=parser.parse_args()

def encode(file):
    path=Path(file)
    mime={'.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.mp4':'video/mp4','.woff2':'font/woff2'}[path.suffix]
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')

def read(file):
    return Path(file).read_text(encoding='utf-8').strip()

page=read('index.html')
out=args.out
out.parent.mkdir(parents=True,exist_ok=True)
def asset(path):
    if not args.pages:
        return encode(path)
    if path=='art/logo.svg':
        return encode(path)
    dst=out.parent/path
    dst.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(path,dst)
    return path

# Keep the initial document light. Web assets use their native formats and
# caches. Offline readers receive the very same engine and media inline.
css=re.sub(r'url\(((?:fonts|media)/[^)]+)\)',lambda m:'url("'+asset(m[1])+'")',read('style.css'))
page=page.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
page=page.replace('<link rel="stylesheet" href="flight.css">','<style>'+read('flight.css')+'</style>')
for path in ['art/logo.svg','media/ha.jpg']:
    page=page.replace('"'+path+'"','"'+asset(path)+'"')
names=['proteus','agri','office','video']
parts=['vendor/three','water','ocean']
engine='\n;\n'.join(read(script+'.js') for script in parts)
assert '</script' not in engine.lower()
if args.pages:
    source='ocean-'+hashlib.sha256(engine.encode()).hexdigest()[:12]+'.js'
    (out.parent/source).write_bytes(engine.encode())
    # Start the single engine request before the font and image requests.
    # The worker waits for the canvas. A failed launch is handled by orbit.js.
    starter="""<script id="dive-engine" data-src="%s">
    {
      const tag=document.currentScript
      if(window.Worker&&HTMLCanvasElement.prototype.transferControlToOffscreen){
        try{
          tag.thread=new Worker(tag.dataset.src)
          tag.thread.onerror=()=>{tag.thread.terminate();tag.thread=null}
        }catch{}
      }
    }
    </script>""" % source
    page=page.replace('<link rel="icon"',starter+'\n<link rel="icon"')
    descriptor=''
else:
    descriptor='<script type="text/plain" id="dive-engine">'+engine+'</script>'
for name in parts:
    page=page.replace(f'<script src="{name}.js"></script>',descriptor if name=='ocean' else '')
films={f'{name}.jpg':asset(f'media/{name}.jpg') for name in names}
if args.pages:
    films.update({f'{name}.mp4':f'media/{name}.mp4' for name in names})
for script in ['flight','city','orbit','app','motion','cinema']:
    code=read(script+'.js')
    if script=='motion' and not args.pages:
        code=code.replace('media/dive.mp3',encode('media/dive.mp3'))
    if script=='app':
        code='window.calendar='+read('live/activity.json')+';\nwindow.films='+json.dumps(films)+';\n'+code
    page=page.replace('<script src="'+script+'.js"></script>','<script>\n'+code+'\n</script>')
credits='\n'.join(read(path) for path in sorted(Path('fonts').glob('*-LICENSE.txt')))
credits+='\n'+read('vendor/three-LICENSE.txt')
# The browser can paint and run the complete interface while it receives the
# heavier movies. A project opened early gets its source as soon as it arrives.
clips='' if args.pages else '\n'.join(
    '<script>receiveClip("'+name+'","'+encode('media/'+name+'.mp4')+'")</script>'
    for name in names
)
page=page.replace('</body>',clips+'\n<script type="text/plain" id="font-licenses">'+credits+'</script></body>')
assert '<script src=' not in page and 'url(fonts/' not in page and 'url(media/' not in page
if args.pages:
    page=page.replace('<script type="text/plain" id="font-licenses">'+credits+'</script>', '<link rel="license" href="licenses.txt">')
    (out.parent/'licenses.txt').write_bytes(credits.encode())
    folder=out.parent/'media'
    folder.mkdir(exist_ok=True)
    shutil.copyfile('media/dive.mp3',folder/'dive.mp3')
    for name in names:
        shutil.copyfile(f'media/{name}.mp4', folder/f'{name}.mp4')
    page=page.replace('<!-- offline -->','<a href="Luu-The-Ha.html" data-en="Download HTML ↓" download>Tải bản HTML ↓</a>')
out.write_text(page,encoding='utf-8')
print(out, out.stat().st_size, 'bytes')
