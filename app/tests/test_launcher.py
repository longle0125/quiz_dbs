"""Reproduce a second Start against an old process, using an isolated loopback port."""
from contextlib import contextmanager
import json
from pathlib import Path
import subprocess
import sys
import threading
import time
import unittest
from urllib.request import build_opener, ProxyHandler

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from server import Server, Handler, BUILD, ID, status, stop_instance


@contextmanager
def running(handler):
    server = Server(('127.0.0.1', 0), handler)
    def serve():
        with server:
            server.serve_forever(poll_interval=.05)
    worker = threading.Thread(target=serve, daemon=True)
    worker.start()
    try:
        yield server.server_port
    finally:
        server.shutdown()
        worker.join(timeout=2)


class Legacy(Handler):
    def do_GET(self):
        if self.path == '/api/status':
            return self.answer({'app': ID, 'sources': 76})
        self.send_error(404)


class Unrelated(Handler):
    stopped = False
    def do_GET(self):
        self.answer({'app':'unrelated'})
    def do_POST(self):
        Unrelated.stopped = True
        self.send_error(405)


def command(port):
    return [sys.executable, '-X', 'utf8', '-B', str(ROOT/'server.py'), '--port', str(port)]


class Launcher(unittest.TestCase):
    def test_matching_server_is_reused(self):
        with running(Handler) as port:
            run = subprocess.run(command(port), capture_output=True, timeout=8)
            self.assertEqual(run.returncode, 0, run.stderr)
            self.assertIn(f'127.0.0.1:{port}/'.encode(), run.stdout)

    def test_other_service_is_not_stopped(self):
        with running(Unrelated) as port:
            run = subprocess.run(command(port), capture_output=True, timeout=8)
            self.assertNotEqual(run.returncode, 0)
            self.assertFalse(Unrelated.stopped)

    def test_previous_version_is_replaced(self):
        client = build_opener(ProxyHandler({}))
        with running(Legacy) as port:
            url = f'http://127.0.0.1:{port}'
            self.assertNotIn('build', status(client, url))
            process = subprocess.Popen(command(port), stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
            try:
                until = time.monotonic() + 10
                while time.monotonic() < until:
                    if (status(client, url) or {}).get('build') == BUILD:
                        break
                    if process.poll() is not None:
                        self.fail(process.stdout.read().decode('utf8','replace'))
                    time.sleep(.08)
                else:
                    self.fail('Launcher did not replace stale server')
                with client.open(url+'/api/subjects',timeout=3) as response:
                    self.assertIn('co2013', [entry['id'] for entry in json.load(response)['subjects']])
                stop_instance(client,url)
                self.assertEqual(process.wait(timeout=4),0)
            finally:
                if process.poll() is None:
                    process.terminate()
                process.communicate(timeout=4)
