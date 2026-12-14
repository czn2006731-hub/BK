"""Local game preview. Keep the browser on the current working tree."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class PreviewHandler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.glb': 'model/gltf-binary'}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def send_head(self):
        # Ignore validators from a previous preview served on the same port.
        del self.headers['If-Modified-Since']
        return super().send_head()


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1] / 'frontend-clean'
    with ThreadingHTTPServer(('127.0.0.1', 8612), partial(PreviewHandler, directory=str(root))) as server:
        print('http://127.0.0.1:8612/', flush=True)
        server.serve_forever()
