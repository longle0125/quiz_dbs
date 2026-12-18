"""Zstudy CO2013. Python 3.11+ with sqlite3, standard library only."""
from __future__ import annotations
import argparse
import json
import os
import re
import threading
import webbrowser
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen, Request
from sql_lab import catalog, process, LabError

ROOT=Path(__file__).resolve().parent
WEB=ROOT/'web'
SOURCES=json.loads((WEB/'sources.json').read_text(encoding='utf-8'))
MIME={'.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
      '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
      '.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8',
      '.woff2':'font/woff2','.svg':'image/svg+xml','.pdf':'application/pdf',
      '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp',
      '.gif':'image/gif','.ico':'image/x-icon','.zip':'application/zip','.map':'application/json',
      '.pfb':'application/octet-stream','.ttf':'font/ttf','.wasm':'application/wasm'}
JOBS=threading.BoundedSemaphore(3)
ID='zstudy-CO2013'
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
        if self.path!='/api/sql':return self.send_error(404)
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
        if path=='/api/status':return self.answer(dict(app=ID,sources=len(SOURCES),learnpack=(WEB/'learnpack'/'packs'/'co2013.json').is_file()))
        if path=='/api/lab':return self.answer(labs())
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

def main():
    parser=argparse.ArgumentParser(description='Zstudy CO2013')
    parser.add_argument('--port',type=int,default=2013)
    parser.add_argument('--open',action='store_true')
    parser.add_argument('--stop',action='store_true')
    args=parser.parse_args()
    url=f'http://127.0.0.1:{args.port}'
    try:
        with urlopen(url+'/api/status',timeout=1) as r:
            active=json.load(r).get('app')==ID
    except Exception:active=False
    if args.stop:
        if active:
            req=Request(url+'/api/stop',data=b'{}',headers={'Origin':url,'Content-Type':'application/json','X-Study-Client':ID})
            with urlopen(req,timeout=3) as r:r.read()
        print('Đã dừng Zstudy.')
        return
    if active:
        if args.open:webbrowser.open(url+'/')
        print('Zstudy đang chạy tại',url)
        return
    try:server=Server(('127.0.0.1',args.port),Handler)
    except OSError:
        raise SystemExit(f'Cổng {args.port} đang bận. Chạy lại với --port 12013.')
    print('Zstudy · Hệ cơ sở dữ liệu CO2013\n'+url+'/\nGiữ cửa sổ này trong khi học. Nhấn Ctrl+C để dừng.',flush=True)
    if args.open:threading.Timer(.4,webbrowser.open,args=(url+'/',)).start()
    with server:
        try:server.serve_forever(poll_interval=.25)
        except KeyboardInterrupt:pass

if __name__=='__main__':main()
