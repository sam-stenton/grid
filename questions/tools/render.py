"""The Grid · render a topic (or one section) from the preview page to PNG images, to look at the questions as they
will appear, diagrams included.   python3 questions/tools/render.py differentiation 12.10 /tmp/shots [light]
Prints the PNG paths (long sections are split into several images)."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
topic, section, out = sys.argv[1], sys.argv[2] if sys.argv[2] != "all" else "", sys.argv[3]
theme = "light" if len(sys.argv) > 4 and sys.argv[4] == "light" else "dark"
repo = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.makedirs(out, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=repo))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/questions/preview.html?topic={topic}&section={section}&theme={theme}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(viewport={"width": 1100, "height": 900})
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(url); pg.wait_for_timeout(1200)
    H_ = pg.evaluate("document.documentElement.scrollHeight")
    step, k, paths = 2400, 0, []
    while k * step < H_:
        path = os.path.join(out, f"{topic}-{section or 'all'}-{k + 1}.png")
        pg.screenshot(path=path, clip={"x": 0, "y": k * step, "width": 1100, "height": min(step, H_ - k * step)}, full_page=True)
        paths.append(path); k += 1
    b.close()
srv.shutdown()
print("\n".join(paths))
