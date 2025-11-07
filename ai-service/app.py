import json
from http.server import BaseHTTPRequestHandler, HTTPServer
import os
import requests
import math

BACKEND_URL = os.environ.get('BACKEND_URL', 'http://localhost:4000')
PORT = int(os.environ.get('PORT', 5000))


def detect_fall(accel):
    x = accel.get('x', 0)
    y = accel.get('y', 0)
    z = accel.get('z', 0)
    mag = math.sqrt(x*x + y*y + z*z)
    return mag > 18


class Handler(BaseHTTPRequestHandler):
    def _set_headers(self, code=200):
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()

    def do_POST(self):
        if self.path != '/analyze':
            self._set_headers(404)
            self.wfile.write(json.dumps({'error': 'not found'}).encode())
            return
        length = int(self.headers.get('Content-Length', 0))
        raw = self.rfile.read(length).decode('utf-8')
        try:
            data = json.loads(raw) if raw else {}
        except Exception:
            self._set_headers(400)
            self.wfile.write(json.dumps({'error': 'invalid json'}).encode())
            return

        hr = data.get('heartRate')
        spo2 = data.get('SpO2')
        accel = data.get('accel', {})

        flags = []
        if hr is not None and hr > 120:
            flags.append('high_heart_rate')
        if spo2 is not None and spo2 < 90:
            flags.append('low_spo2')
        if accel and detect_fall(accel):
            flags.append('fall_detected')

        alert = len(flags) > 0
        resp = {'alert': alert, 'type': ','.join(flags), 'flags': flags}

        if alert:
            try:
                requests.post(f"{BACKEND_URL}/api/alert", json={
                    'alertType': resp['type'] or 'anomaly',
                    'userId': data.get('userId'),
                    'location': {'lat': data.get('latitude'), 'lng': data.get('longitude')},
                }, timeout=3)
            except Exception as e:
                print('Error notifying backend', e)

        self._set_headers(200)
        self.wfile.write(json.dumps(resp).encode('utf-8'))


if __name__ == '__main__':
    print(f"Starting AI analyzer on port {PORT}, backend={BACKEND_URL}")
    server = HTTPServer(('0.0.0.0', PORT), Handler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    server.server_close()
