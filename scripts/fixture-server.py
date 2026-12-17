"""Serve test assets on the runner and receive text from the timer test only."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os,sys
root=Path(sys.argv[1])
os.chdir(root/'site')
class Fixtures(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path not in ['/clock-1440','/clock-390'] or self.headers.get('Origin')!='http://127.0.0.1:8251':
            return self.send_error(403)
        n=int(self.headers.get('Content-Length','0'))
        if not 0<n<16384:
            return self.send_error(400)
        pending=root/'pending'
        pending.write_bytes(self.rfile.read(n))
        pending.replace(root/self.path[1:])
        self.send_response(204)
        self.end_headers()
ThreadingHTTPServer(('127.0.0.1',8251),Fixtures).serve_forever()
