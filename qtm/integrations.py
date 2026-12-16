"""Rebuild the bundled static sites from pinned upstream commits. Not needed for normal use."""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
PUBLIC, WEB, FILES = ROOT/'addons', ROOT/'web', ROOT/'integration_files'
REPOS = {
    "learnpack": ("theolodocoder/learnpack", "bd627415a7eba49486eeaaba0f7bc565a8ca11e2"),
    "ccna": ("Onesayi/ccna-simulator", "f1bb32b50aff55925af42689b8ef7e0f84316c1b"),
    "one-file": ("lokthok/one-file-quiz", "abe2f54bf5368d53744d2338b6d76ecb73c7153e"),
    "quizdown": ("bonartm/quizdown-js", "3c831c461dcf11c0f97adfa568ac761094e0ccc9"),
    "thson": ("ThSonDev/quiz-app", "39afbfa9602bf0b32ee5aace52b2fc0cd74a46eb"),
}
PY = [sys.executable, '-X', 'utf8']
NPM = shutil.which('npm.cmd') or shutil.which('npm') or 'npm'


def run(folder,*args):
    subprocess.run(list(map(str,args)),cwd=folder,check=True,timeout=540)


def get_repo(cache,key):
    repo,commit=REPOS[key]
    path=cache/'upstream'/key
    if not (path/'.git').exists():
        path.mkdir(exist_ok=True,parents=True)
        run(path,'git','init','-q')
        run(path,'git','fetch','--quiet','--depth','1',f'https://github.com/{repo}.git',commit)
        run(path,'git','checkout','-q','--detach','FETCH_HEAD')
    actual=subprocess.check_output(['git','rev-parse','HEAD'],cwd=path,text=True).strip()
    if actual!=commit:raise ValueError(f'{path} is not at the pinned revision')
    return path


def sync(src,dest):
    if src.is_dir():
        shutil.copytree(src,dest,dirs_exist_ok=True)
    else:
        dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(src,dest)


def text(file):
    return file.read_text(encoding='utf-8')


def write(file,s):
    file.parent.mkdir(exist_ok=True,parents=True)
    file.write_text(s,encoding='utf-8')


def download(file,url,digest):
    if not file.exists():
        with urlopen(url,timeout=45) as response:
            blob=response.read()
        if hashlib.sha256(blob).hexdigest()!=digest:raise ValueError(f"Unexpected checksum for {file.name}")
        file.parent.mkdir(exist_ok=True,parents=True)
        file.write_bytes(blob)
    if hashlib.sha256(file.read_bytes()).hexdigest()!=digest:raise ValueError(f"Invalid cache at {file}")


def runtime(cache):
    path=cache/'runtime'
    for name in ('package.json','package-lock.json'):
        sync(FILES/name,path/name)
    if not (path/'node_modules/pyodide/pyodide.js').exists():
        run(path,NPM,'ci','--ignore-scripts','--no-audit','--no-fund')
    return path/'node_modules'


def notices(packages):
    blocks=[]
    for package in packages:
        for file in package.glob('LICENSE*'):
            if file.is_file():
                blocks.append('\n'.join([package.name,'='*48,text(file)]))
    return '\n\n'.join(blocks)


def ccna(cache,src,out):
    if not (src/'node_modules/.bin').is_dir():
        run(src,NPM,'ci','--ignore-scripts','--no-fund','--no-audit')
    run(src,NPM,'run','build')
    sync(src/'apps/web/dist',out)
    packages=json.loads(text(src/'package-lock.json'))['packages']
    libs=[src/k for k,v in packages.items() if k.startswith('node_modules/') and not v.get('dev')]
    write(out/'THIRD-PARTY.txt',notices(libs))


def one_file(cache,src,out):
    sys.path.insert(0,str(src))
    import one_file_quiz as engine
    vi=json.loads(text(FILES/'vi.json'))
    assert set(vi)==set(engine.UI_STRINGS['en'])
    engine.UI_STRINGS['vi']=vi
    data,questions,errors=engine.read_json(WEB/'one-file.json')
    if errors:raise ValueError(errors)
    data['lang']='vi'
    config=engine.build_config(data,questions)
    for q in questions:
        q['label']=q['topic']+' '+q['label'].rsplit(' ',3)[-3]+' / '+q['label'].split()[-1]
    for t in config['topics']:
        t['label']=t['key']
    html=engine.build_html(config)
    html=re.sub(r'<link\s[^>]*fonts\.googleapis\.com[^>]*>', '', html)
    html=html.replace('</head>', '<link rel="icon" href="data:,"><style>body{font-family:"Segoe UI",system-ui,sans-serif}</style></head>')
    html='<!--\n'+text(src/'LICENSE')+'\n-->\n'+html
    write(out/'index.html',html)
    write(WEB/'co3151-one-file.html',html)


def quizdown(cache,src,out):
    sync(src/'public/build/quizdown.js',out/'quizdown.js')


def thson(cache,src,out):
    if 'MIT License' not in text(src/'README.md'):raise ValueError('Unverified Quiz App license')
    sync(FILES/'quiz-app-lock.json',src/'package-lock.json')
    if not (src/'node_modules/.bin').is_dir():
        run(src,NPM,'ci','--ignore-scripts','--no-fund','--no-audit')
    # Build from a staging directory so the checked-out app remains unmodified.
    stage=src/'co3151-build'
    for f in ['src','public','index.html','package.json','tailwind.config.js','postcss.config.js','vite.config.js']:
        sync(src/f,stage/f)
    sample=stage/'src/utils/sampleQuiz.js'
    name='CO3151 · Quản trị mạng'
    write(sample,"import { hashQuiz } from './storage.js';\nexport const SAMPLE_QUIZ_NAME = '"+name+"';\nexport const sampleQuizData = "+text(WEB/'quiz-app.json')+";\nexport const sampleQuizEntry = "+text(sample).split('export const sampleQuizEntry = ')[-1])
    app=stage/'src/App.jsx'
    write(app,"import { sampleQuizData, sampleQuizEntry } from './utils/sampleQuiz.js';\n"+
        text(app).replace('setOriginalQuizData] = useState(null)','setOriginalQuizData] = useState(sampleQuizData)')
           .replace('setUploadedFileInfo] = useState(null)','setUploadedFileInfo] = useState(sampleQuizEntry)')
           .replace('setPendingShareSettings] = useState(null)','setPendingShareSettings] = useState({shuffleQuestions:true,shuffleOptions:true,quizSize:60,quizSizeMode:"count"})'))
    view=stage/'src/components/pages/JSONUploadPage.jsx'
    write(view,text(view).replace('Load a sample quiz',name).replace('Load the built-in sample quiz to try the app',name))
    run(stage,NPM,'run','build')
    sync(stage/'dist',out)
    packages=json.loads(text(src/'package-lock.json'))['packages']
    write(out/'THIRD-PARTY.txt', notices([src/k for k,v in packages.items() if k.startswith('node_modules/') and not v.get('dev')]))
    write(out/'LICENSE.txt',text(FILES/'LICENSE-Quiz-App.txt'))


def learnpack(cache,src,out):
    deps=runtime(cache)
    packs=cache/'packs'
    sync(WEB/'course.json',packs/'co3151/course.json')
    run(src,*PY,'server.py','validate',packs/'co3151')
    # Only CO3151 is shipped. Use upstream's own bundle, validator and web builder.
    with tempfile.TemporaryDirectory(prefix='co3151-') as temp:
        dest=Path(temp)/'site'
        run(src,*PY,'-c','from engine.webbuild import build_web; import sys; from pathlib import Path; print(build_web(Path(sys.argv[1]),Path(sys.argv[2])))',dest,packs)
        sync(dest,out)
    run(src,*PY,'server.py','bundle',packs/'co3151',WEB/'co3151.learnpack.json')
    vendor=out/'vendor'
    head=text(out/'index.html')
    head=re.sub(r'<link\s[^>]*(?:rel="preconnect"|fonts\.googleapis\.com)[^>]*>', '',head)
    files={
        'codemirror/5.65.16/codemirror.min.css':'codemirror/lib/codemirror.css',
        'codemirror/5.65.16/codemirror.min.js':'codemirror/lib/codemirror.js',
        'codemirror/5.65.16/mode/python/python.min.js':'codemirror/mode/python/python.js',
        'codemirror/5.65.16/mode/javascript/javascript.min.js':'codemirror/mode/javascript/javascript.js',
        'codemirror/5.65.16/addon/edit/matchbrackets.min.js':'codemirror/addon/edit/matchbrackets.js',
        'marked/12.0.2/marked.min.js':'marked/marked.min.js',
        'dompurify/3.1.6/purify.min.js':'dompurify/dist/purify.min.js',
        'highlight.js/11.9.0/highlight.min.js':'@highlightjs/cdn-assets/highlight.min.js',
        'highlight.js/11.9.0/styles/github.min.css':'@highlightjs/cdn-assets/styles/github.min.css',
        'highlight.js/11.9.0/styles/github-dark.min.css':'@highlightjs/cdn-assets/styles/github-dark.min.css',
        'jszip/3.10.1/jszip.min.js':'jszip/dist/jszip.min.js',
    }
    base='https://cdnjs.cloudflare.com/ajax/libs/'
    local=text(out/'local.js')
    for upstream,source in files.items():
        target='vendor/'+Path(source).name
        sync(deps/source,out/target)
        head=head.replace(base+upstream,target)
        local=local.replace(base+upstream,target)
    write(out/'local.js',local)
    assert base not in head
    write(out/'index.html',head)
    # localhost is already offline. Avoid a stale service worker across course rebuilds.
    write(out/'app.js',re.sub(r'  if \("serviceWorker" in navigator\) window\.addEventListener\("load".*','',text(out/'app.js')))
    worker=text(out/'py-worker.js')
    worker=worker.replace('https://cdn.jsdelivr.net/pyodide/v0.28.3/full/pyodide.js','./python/pyodide.js')
    worker=worker.replace('await loadPyodide();','await loadPyodide({indexURL: new URL("./python/", self.location.href).href});')
    write(out/'py-worker.js',worker)
    pd=deps/'pyodide'
    for file in ('pyodide.js','pyodide.asm.wasm','pyodide.asm.js','pyodide-lock.json','python_stdlib.zip'):
        sync(pd/file,out/'python'/file)
    lock=json.loads(text(pd/'pyodide-lock.json'))['packages']
    for name in ('micropip','packaging','sqlite3'):
        wheel=lock[name]
        filename=wheel['file_name']
        obj=cache/'components'/filename
        download(obj,'https://cdn.jsdelivr.net/pyodide/v0.28.3/full/'+filename,wheel['sha256'])
        sync(obj,out/'python'/filename)
    for key,path,sha in (
        ('PYTHON','python/cpython/v3.13.2/LICENSE','78b12c3a81360b357002334f0e70ea0e92eebf7a9b358805c03c48484945f3bb'),
        ('PYODIDE','pyodide/pyodide/0.28.3/LICENSE','1f256ecad192880510e84ad60474eab7589218784b9a50bc7ceee34c2b91f1d5')):
        f=cache/'components'/('LICENSE-'+key)
        download(f,'https://raw.githubusercontent.com/'+path,sha)
        sync(f,out/'python'/f.name)
    write(vendor/'THIRD-PARTY.txt',notices([deps/k for k in ('dompurify','marked','@highlightjs/cdn-assets','jszip','codemirror','@fontsource-variable/inter')]))
    fonts=deps/'@fontsource-variable/inter'
    css=text(fonts/'index.css')
    css=css[css.index('/* inter-vietnamese'):].replace('./files/','./')
    for name in re.findall(r'\./(inter-[\w-]+\.woff2)',css):
        sync(fonts/'files'/name,WEB/name)
        sync(fonts/'files'/name,out/name)
    write(WEB/'font.css',css)
    write(out/'style.css',css+'\n'+text(out/'style.css').replace('"IBM Plex Sans"','"Inter Variable"').replace('"Bricolage Grotesque"','"Inter Variable"'))
    sync(fonts/'LICENSE',ROOT/'LICENSE-Inter.txt')
    for file in ['codemirror.css','codemirror.js','python.js','matchbrackets.js']:
        sync(vendor/file,WEB/file)
    sync(deps/'codemirror/LICENSE',ROOT/'LICENSE-CodeMirror.txt')
    for file in ('bridge.html','bridge.js'):
        if (FILES/file).exists():sync(FILES/file,out/file)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--cache',default=ROOT.parent/'.tools',type=Path)
    p.add_argument('--only',choices=REPOS)
    args=p.parse_args()
    cache=args.cache.resolve()
    if cache==WEB.resolve() or cache.is_relative_to(WEB.resolve()):raise ValueError('Use a private cache directory')
    failures=[]
    for key in ([args.only] if args.only else REPOS):
        print('Building',key,flush=True)
        try:
            src=get_repo(cache,key)
            out=ROOT/'quizdown' if key=='quizdown' else PUBLIC/key
            globals()[key.replace('-','_')](cache,src,out)
            if (src/'LICENSE').exists():sync(src/'LICENSE',out/'LICENSE.txt')
            if not (out/'index.html').exists():raise FileNotFoundError(out/'index.html')
            print('OK',key,flush=True)
        except Exception as exc:
            print('FAILED',key,exc,flush=True)
            failures.append(key)
    if failures:raise SystemExit('Rebuild failed for: '+', '.join(failures))
    print('Ready. Restart the local CO3151 server if it is already running.')


if __name__=='__main__':main()
