"""CO3151 study server. Python 3.10+, standard library only, loopback only."""
import argparse
import json
import os
import re
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
from urllib.request import urlopen
from practice import grade

ROOT=Path(__file__).resolve().parent
WEB=ROOT/'web'
PDFS={k:ROOT.parent/v["file"] for k,v in json.loads((WEB/'sources.json').read_text(encoding="utf8")).items()}
TYPES={'.css':'text/css','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.html':'text/html','.pdf':'application/pdf','.zip':'application/zip','.woff2':'font/woff2'}
JOBS=threading.BoundedSemaphore(2)
ADDONS={'learnpack':3152,'ccna':3153,'one-file':3154,'quizdown':3155,'thson':3156}

class Server(ThreadingHTTPServer):
    daemon_threads=True
    request_queue_size=48
    allow_reuse_address=(os.name!='nt')


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args): pass

    def handle(self):
        try:super().handle()
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError,TimeoutError):pass

    def setup(self):
        super().setup()
        self.connection.settimeout(12)

    def valid_host(self):
        return self.headers.get('Host','').lower() in (
            f'localhost:{self.server.server_port}',f'127.0.0.1:{self.server.server_port}')

    def headers_safe(self):
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("Cross-Origin-Resource-Policy","same-origin")
        self.send_header("X-Frame-Options","SAMEORIGIN")
        self.send_header("Content-Security-Policy",
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
            "connect-src 'self'; frame-src 'self' https://onesayi.github.io https://theolodocoder.github.io "
            "http://127.0.0.1:3152 http://127.0.0.1:3153 http://127.0.0.1:3154 http://127.0.0.1:3155 http://127.0.0.1:3156; "
            "object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'")

    def json_response(self,obj,status=200):
        data=json.dumps(obj,ensure_ascii=False,allow_nan=False).encode()
        self.send_response(status)
        self.headers_safe()
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        if self.command!='HEAD':self.wfile.write(data)

    def do_POST(self):
        if (not self.valid_host() or self.path!='/api/check' or
            self.headers.get("Origin")!='http://'+self.headers.get('Host','') or
            self.headers.get('Content-Type','').split(';')[0]!='application/json'):
            return self.send_error(403)
        rawlen=self.headers.get('Content-Length','')
        if not re.fullmatch(r'[0-9]{1,5}',rawlen) or int(rawlen)>20000:
            return self.send_error(413)
        if not JOBS.acquire(blocking=False):
            return self.json_response({"error":"Lab đang bận. Vui lòng thử lại."},429)
        try:
            obj=json.loads(self.rfile.read(int(rawlen)))
            result=grade(obj['name'],obj['code'],obj.get('full') is True)
        except SyntaxError as exc:
            return self.json_response(dict(error=f"Dòng {exc.lineno} · {exc.msg}"),400)
        except Exception as exc:
            return self.json_response(dict(error=str(exc)[:250] or "Kiểm tra lại cú pháp."),400)
        finally:JOBS.release()
        return self.json_response(result)

    def do_HEAD(self):self.do_GET()

    def do_GET(self):
        if not self.valid_host():return self.send_error(403)
        path=unquote(urlsplit(self.path).path)
        if path=='/api/status':
            return self.json_response(dict(course='CO3151',pdfs=[k for k,p in PDFS.items() if p.is_file()],
                addons=getattr(self.server,'addons',{}),previews=getattr(self.server,'previews',{})))
        if path.startswith('/pdf/'):
            f=PDFS.get(path[5:])
            if not f or f.resolve().parent!=ROOT.parent.resolve():return self.send_error(404)
        else:
            if path=='/':path='/index.html'
            if not re.fullmatch(r'/(?:slides/)?[a-zA-Z0-9][-._a-zA-Z0-9]+',path):return self.send_error(404)
            f=(WEB/path[1:]).resolve()
            if not f.is_relative_to(WEB.resolve()) or f.suffix not in TYPES:return self.send_error(404)
        if not f.is_file():return self.send_error(404)
        stat=f.stat()
        total=stat.st_size
        tag=f'"{stat.st_mtime_ns}-{total}"'
        if self.headers.get("If-None-Match")==tag and not self.headers.get('Range'):
            self.send_response(304)
            self.send_header('ETag',tag)
            self.end_headers()
            return
        start,end=0,total-1
        spec=self.headers.get('Range')
        if spec:
            match=re.fullmatch(r'bytes=(\d{0,16})-(\d{0,16})',spec)
            if match and any(match.groups()):
                a,b=match.groups()
                if a:
                    start=int(a)
                    if b:end=min(end,int(b))
                else:start=max(0,total-int(b))
            else:start=total
            if start>end:
                self.send_response(416)
                self.send_header('Content-Range',f'bytes */{total}')
                self.end_headers()
                return
        self.send_response(206 if spec else 200)
        self.headers_safe()
        if spec:self.send_header('Content-Range',f'bytes {start}-{end}/{total}')
        self.send_header('Accept-Ranges','bytes')
        self.send_header('ETag',tag)
        self.send_header('Cache-Control','private, max-age=86400' if f.suffix=='.webp' else 'no-cache')
        if f.name=='co3151-one-file.html':
            self.send_header('Content-Disposition','attachment; filename="co3151-one-file.html"')
        self.send_header('Content-Type',TYPES[f.suffix])
        self.send_header('Content-Length',str(end-start+1))
        self.end_headers()
        if self.command=="HEAD":return
        with f.open('rb') as src:
            src.seek(start)
            left=end-start+1
            while left:
                data=src.read(min(left,131072))
                if not data:break
                self.wfile.write(data)
                left-=len(data)


class StaticAddon(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

    def end_headers(self):
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Cache-Control','no-cache')
        if urlsplit(self.path).path.endswith('/py-worker.js'):
            self.send_header("Content-Security-Policy",
                "default-src 'none'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'; connect-src 'self'")
        super().end_headers()

    def send_head(self):
        if not Handler.valid_host(self):return self.send_error(403)
        root=Path(self.directory).resolve()
        f=Path(self.translate_path(self.path)).resolve()
        if not f.is_relative_to(root):return self.send_error(403)
        if root.name=='quizdown' and f.name=='quizdown.json':
            f=WEB/'quizdown.json'
            self.send_response(200)
            self.send_header('Content-Type','application/json')
            self.send_header('Content-Length',str(f.stat().st_size))
            self.end_headers()
            return f.open('rb')
        return super().send_head()

    def list_directory(self,path):return self.send_error(404)

    def guess_type(self,path):
        if path.endswith(('.js','.mjs')):return 'text/javascript'
        if path.endswith('.wasm'):return 'application/wasm'
        return super().guess_type(path)


def start_addons():
    from functools import partial
    active,previews={},{}
    for name,port in ADDONS.items():
        folder=ROOT/name if name=='quizdown' else ROOT/'addons'/name
        if not (folder/'index.html').is_file():continue
        try:
            srv=Server(('127.0.0.1',port),partial(StaticAddon,directory=str(folder)))
        except OSError:continue
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{port}/'
        if name=='quizdown':
            previews[name]=url
            if (folder/'quizdown.js').is_file():active[name]=url+'?engine=local'
        else:active[name]=url
    return active,previews


def windows_stop_event(port, server=None):
    """Stop only this local NetStudy instance via a Windows event, never an HTTP route."""
    import ctypes
    import hashlib
    from ctypes import wintypes as w
    kernel=ctypes.WinDLL("kernel32",use_last_error=True)
    kernel.CreateEventW.argtypes=(w.LPVOID,w.BOOL,w.BOOL,w.LPCWSTR)
    kernel.CreateEventW.restype=w.HANDLE
    kernel.OpenEventW.argtypes=(w.DWORD,w.BOOL,w.LPCWSTR)
    kernel.OpenEventW.restype=w.HANDLE
    kernel.SetEvent.argtypes=(w.HANDLE,)
    kernel.WaitForSingleObject.argtypes=(w.HANDLE,w.DWORD)
    kernel.WaitForSingleObject.restype=w.DWORD
    kernel.CloseHandle.argtypes=(w.HANDLE,)
    key=hashlib.sha256(str(ROOT).casefold().encode('utf-8')).hexdigest()[:18]
    name=fr'Local\NetStudy-CO3151-{key}-{port}'
    if server is None:
        handle=kernel.OpenEventW(0x0002,False,name)  # EVENT_MODIFY_STATE
        if not handle:
            print("NetStudy is already stopped.")
            return
        try:
            if not kernel.SetEvent(handle):raise ctypes.WinError(ctypes.get_last_error())
            print("Stopping NetStudy...")
        finally:kernel.CloseHandle(handle)
    else:
        handle=kernel.CreateEventW(None,False,False,name)
        if not handle:
            print("Stop the server with Ctrl+C in this terminal.")
            return
        def wait_for_stop():
            try:
                if kernel.WaitForSingleObject(handle,0xffffffff)==0:server.shutdown()
            finally:kernel.CloseHandle(handle)
        threading.Thread(target=wait_for_stop,daemon=True).start()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=3151)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--open',action='store_true')
    mode.add_argument('--stop',action='store_true',help='Stop the local Windows server from this folder')
    args=parser.parse_args()
    if args.stop:
        if os.name!='nt':raise SystemExit('Use Ctrl+C to stop this server.')
        windows_stop_event(args.port)
        return
    url=f'http://127.0.0.1:{args.port}/'
    try:srv=Server(('127.0.0.1',args.port),Handler)
    except OSError:
        try:
            with urlopen(url+'api/status',timeout=2) as check:
                if json.load(check).get('course')!='CO3151':raise ValueError()
        except Exception:
            raise SystemExit(f"Port {args.port} busy. Try python server.py --port 8315 --open")
        if args.open:webbrowser.open(url)
        print("Already running:",url)
        return
    if os.name=='nt':windows_stop_event(srv.server_port,srv)
    srv.addons,srv.previews=start_addons()
    print(f"CO3151 > {url}    [Ctrl+C to stop]",flush=True)
    if args.open:threading.Timer(.3,lambda:webbrowser.open(url)).start()
    try:srv.serve_forever()
    except KeyboardInterrupt:pass
    finally:srv.server_close()

if __name__=='__main__':main()
