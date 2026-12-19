"""Zstudy. Python 3.11+ with sqlite3, standard library only."""
from __future__ import annotations
import argparse
import hashlib
import time
import json
import os
import re
import threading
import webbrowser
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, ProxyHandler, Request
from sql_lab import catalog, process, LabError
from catalog import SUBJECT_MAP, CATALOG, COURSES, FORMS, CONCEPTS

ROOT=Path(__file__).resolve().parent
WEB=ROOT/'web'
SOURCES=json.loads((WEB/'sources.json').read_text(encoding='utf-8'))
MIME={'.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
      '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
      '.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8',
      '.woff2':'font/woff2','.svg':'image/svg+xml','.pdf':'application/pdf',
      '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp',
      '.gif':'image/gif','.ico':'image/x-icon','.zip':'application/zip','.map':'application/json',
      '.pfb':'application/octet-stream','.ttf':'font/ttf','.wasm':'application/wasm',
      '.whl':'application/octet-stream'}
JOBS=threading.BoundedSemaphore(3)
ID='zstudy-CO2013'  # Keep the original launcher handshake across updates.

def build_id():
    # A different checkout can serve the same port. Changes to the files loaded
    # at startup also require reloading the server's in-memory course catalog.
    digest=hashlib.sha256(str(ROOT).encode('utf8'))
    files=sorted(ROOT.glob('*.py'))+[WEB/'sources.json',WEB/'course.json']
    files.extend(sorted(ROOT.glob('content/sql-*.txt')))
    files.extend(sorted(ROOT.glob('subjects/*/*.json')))
    files.extend(sorted(ROOT.glob('subjects/*/concepts.txt')))
    files.extend(sorted(WEB.glob('learnpack/packs/*.json')))
    for file in files:
        digest.update(file.relative_to(ROOT).as_posix().encode('utf8'))
        digest.update(file.read_bytes())
    return digest.hexdigest()[:20]

BUILD=build_id()

@lru_cache(maxsize=1)
def labs():
    return catalog()

class Server(ThreadingHTTPServer):
    daemon_threads=True
    request_queue_size=48
    allow_reuse_address=os.name!='nt'

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def setup(self):
        super().setup()
        self.connection.settimeout(15)
    def handle(self):
        try:super().handle()
        except (ConnectionResetError,BrokenPipeError,TimeoutError,ConnectionAbortedError):pass

    def valid(self):
        return self.headers.get('Host','').lower() in (
            '127.0.0.1:'+str(self.server.server_port),'localhost:'+str(self.server.server_port))
    def safe(self):
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Frame-Options','SAMEORIGIN')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('Content-Security-Policy',
            "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'wasm-unsafe-eval'; "
            "worker-src 'self' blob:; img-src 'self' data: blob:; font-src 'self' blob: data:; "
            "connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'")

    def answer(self,body,status=200):
        data=json.dumps(body,ensure_ascii=False,allow_nan=False).encode('utf8')
        self.send_response(status)
        self.safe()
        self.send_header('Content-Type',MIME['.json'])
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        if self.command!='HEAD':self.wfile.write(data)

    def do_POST(self):
        if (not self.valid() or self.headers.get('Origin')!='http://'+self.headers.get('Host','')
            or self.headers.get('Content-Type','').split(';')[0]!='application/json'):
            return self.send_error(403)
        if self.path=='/api/stop' and self.headers.get('X-Study-Client')==ID:
            self.answer({'ok':True})
            return threading.Thread(target=self.server.shutdown,daemon=True).start()
        if self.path!='/api/sql':
            match=re.fullmatch(r'/api/subjects/([a-z0-9-]+)/sql',self.path)
            if not match or 'sqlLab' not in SUBJECT_MAP.get(match[1],{}).get('features',[]):return self.send_error(404)
        length=self.headers.get('Content-Length','')
        if not re.fullmatch('[0-9]{1,5}',length) or int(length)>40000:return self.send_error(413)
        if not JOBS.acquire(blocking=False):return self.answer({'error':'Phòng SQL đang bận. Hãy thử lại.'},429)
        try:
            payload=json.loads(self.rfile.read(int(length)))
            if not isinstance(payload,dict) or not isinstance(payload.get('id'),str):raise ValueError
            return self.answer(process(payload))
        except LabError as exc:return self.answer({'error':str(exc)},400)
        except (ValueError,TypeError,KeyError,RecursionError):return self.answer({'error':'Yêu cầu SQL không hợp lệ.'},400)
        finally:JOBS.release()

    def do_HEAD(self):self.do_GET()
    def do_GET(self):
        if not self.valid():return self.send_error(403)
        path=urlsplit(self.path).path
        if path=='/api/status':return self.answer(dict(app=ID,build=BUILD,subjects=len(SUBJECT_MAP),sources=len(SOURCES),learnpack=(WEB/'learnpack'/'packs'/'co2013.json').is_file()))
        if path=='/api/lab':return self.answer(labs())
        if path=='/api/subjects':return self.answer(CATALOG)
        match=re.fullmatch(r'/api/subjects/([a-z0-9-]+)(?:/(course|exams|lab|sources|concepts))?',path)
        if match:
            key,kind=match.groups()
            subject=SUBJECT_MAP.get(key)
            if not subject:return self.send_error(404)
            if kind is None:return self.answer(subject)
            if kind=='course':return self.answer(COURSES[key])
            if kind=='exams':return self.answer(FORMS[key])
            if kind=='concepts':return self.answer(CONCEPTS[key])
            if kind=='lab' and 'sqlLab' in subject['features']:return self.answer(labs())
            if kind=='sources' and 'library' in subject['features']:return self.answer(SOURCES)
            return self.send_error(404)
        subject_path=re.fullmatch(r'/s/([a-z0-9-]+)/?',path)
        if subject_path:
            if subject_path[1] not in SUBJECT_MAP:return self.send_error(404)
            path='/index.html'
        if path=='/':path='/index.html'
        if path=='/learnpack':
            self.send_response(308)
            self.safe()
            self.send_header('Location','/learnpack/')
            self.send_header('Content-Length','0')
            self.end_headers()
            return
        if path=='/learnpack/':path='/learnpack/index.html'
        if path.startswith(('/pdf/','/text/')):
            key=path.rsplit('/',1)[-1]
            if key not in SOURCES or path.count('/')!=2:return self.send_error(404)
            file=ROOT/'library'/(key+'.pdf') if path.startswith('/pdf/') else ROOT/'library'/'text'/(key+'.json')
            if not file.resolve().is_relative_to((ROOT/'library').resolve()):return self.send_error(404)
        else:
            if not re.fullmatch(r'/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)+',path):
                return self.send_error(404)
            file=(WEB/path[1:]).resolve()
            if not file.is_relative_to(WEB.resolve()) or file.suffix not in MIME:return self.send_error(404)
        if not file.is_file():return self.send_error(404)
        stat=file.stat()
        total=stat.st_size
        tag=f'"{total}-{stat.st_mtime_ns}"'
        rg=self.headers.get('Range')
        if self.headers.get('If-None-Match')==tag and not rg:
            self.send_response(304)
            self.send_header('ETag',tag)
            self.end_headers()
            return
        start,end=0,total-1
        if rg:
            m=re.fullmatch(r'bytes=(\d{0,12})-(\d{0,12})',rg)
            if not m or not any(m.groups()):return self.send_error(416)
            if m[1]:
                start=int(m[1])
                if m[2]:end=min(int(m[2]),end)
            else:start=max(0,total-int(m[2]))
            if start>end or start>=total:return self.send_error(416)
        self.send_response(206 if rg else 200)
        if rg:self.send_header('Content-Range',f'bytes {start}-{end}/{total}')
        self.safe()
        self.send_header('Content-Type',MIME[file.suffix])
        self.send_header('Content-Length',str(end-start+1))
        self.send_header('ETag',tag)
        self.send_header('Cache-Control','private, max-age=0, must-revalidate')
        self.send_header('Accept-Ranges','bytes')
        self.end_headers()
        if self.command=='HEAD':return
        with file.open('rb') as stream:
            stream.seek(start)
            remaining=end-start+1
            while remaining>0:
                chunk=stream.read(min(remaining,128*1024))
                if not chunk:break
                self.wfile.write(chunk)
                remaining-=len(chunk)

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None

def status(client,url):
    try:
        with client.open(url+'/api/status',timeout=1) as response:
            info=json.loads(response.read(8192))
            if isinstance(info,dict) and info.get('app')==ID:
                return info
    except (OSError,ValueError):
        pass
    return None

def stop_instance(client,url):
    request=Request(url+'/api/stop',data=b'{}',headers={
        'Origin':url,'Content-Type':'application/json','X-Study-Client':ID})
    with client.open(request,timeout=3) as response:
        if json.loads(response.read(8192)).get('ok') is not True:
            raise OSError('Máy chủ không xác nhận việc dừng.')

def open_browser(url):
    try:
        if webbrowser.open(url+'/'):
            return
    except (OSError,webbrowser.Error):
        pass
    print('Hãy mở địa chỉ này trong trình duyệt',url+'/',flush=True)

def main():
    parser=argparse.ArgumentParser(description='Zstudy · Học và luyện thi')
    parser.add_argument('--port',type=int,default=2013)
    parser.add_argument('--open',action='store_true')
    parser.add_argument('--stop',action='store_true')
    args=parser.parse_args()
    if not 1<=args.port<=65535:parser.error('Cổng phải nằm trong khoảng 1–65535.')
    url=f'http://127.0.0.1:{args.port}'
    client=build_opener(ProxyHandler({}),NoRedirect())
    active=status(client,url)
    if active and not args.stop and active.get('build')==BUILD:
        print('Zstudy đang chạy tại',url+'/')
        if args.open:open_browser(url)
        return
    if active:
        if not args.stop:print('Đang cập nhật máy chủ Zstudy tại',url,flush=True)
        try:stop_instance(client,url)
        except (OSError,ValueError) as error:
            raise SystemExit(f'Không dừng được bản Zstudy cũ. Hãy đóng cửa sổ máy chủ cũ rồi mở lại Start-Zstudy.cmd. ({error})')
    if args.stop:
        print('Đã dừng Zstudy.' if active else 'Zstudy không chạy trên cổng đã chọn.')
        return
    # The old server acknowledges before it has finished closing its listener.
    deadline=time.monotonic()+(4 if active else 0)
    while True:
        try:
            server=Server(('127.0.0.1',args.port),Handler)
            break
        except OSError:
            if time.monotonic()>=deadline:
                raise SystemExit(f'Cổng {args.port} đang bận. Hãy đóng ứng dụng đang dùng cổng này rồi mở lại Zstudy.')
            time.sleep(.1)
    print('Zstudy · Học và luyện thi\n'+url+'/\nGiữ cửa sổ này trong khi học. Nhấn Ctrl+C để dừng.',flush=True)
    if args.open:threading.Timer(.2,open_browser,args=(url,)).start()
    with server:
        try:server.serve_forever(poll_interval=.25)
        except KeyboardInterrupt:pass

if __name__=='__main__':main()
