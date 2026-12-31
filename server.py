#!/usr/bin/env python3
"""
Zero-dependency multi-threaded HTTP server for Mensetsu Studio (面接スタジオ).
Binds to 0.0.0.0 by default so the app is reachable across the local network / LXC LAN IP.
"""

import http.server
import os
import signal
import socketserver
import sys

HOST = os.environ.get("HOST", "0.0.0.0")
PORT = int(os.environ.get("PORT", "8080"))
PUBLIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")


class MensetsuHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PUBLIC_DIR, **kwargs)

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".webmanifest": "application/manifest+json; charset=utf-8",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()


class ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    host = sys.argv[2] if len(sys.argv) > 2 else HOST

    with ThreadedTCPServer((host, port), MensetsuHandler) as httpd:
        def _shutdown(signum, _frame):
            raise KeyboardInterrupt()

        signal.signal(signal.SIGTERM, _shutdown)
        print(f"Mensetsu Studio listening on http://{host}:{port}", flush=True)
        print(f"Serving directory: {PUBLIC_DIR}", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.", flush=True)


if __name__ == "__main__":
    main()
