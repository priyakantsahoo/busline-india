"""Package the self-contained game for hosting at any HTTPS subdirectory."""
from pathlib import Path
from hashlib import sha256

source = Path(__file__).resolve().parent
root = source.parent
dest = root / "dist"
dest.mkdir(exist_ok=True)
html = (root / "Busline.html").read_text()
html = html.replace("</head>", """<meta name="theme-color" content="#19243a">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" type="image/png" href="./icon-192.png">
<link rel="apple-touch-icon" href="./icon-180.png">
<style>
#install-app{position:fixed;right:16px;top:16px;z-index:1;background:#19243a;color:white;border-radius:24px;padding:11px 17px;box-shadow:0 2px 6px #19243a26}
#install-app:hover{background:#2d4162}
#home:not(:has(#menu.home)) #install-app{display:none}
#install-app svg{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
@media(display-mode:standalone){#install-app{display:none}}
</style></head>""")
html = html.replace('<div id="menu"></div>', '''<div id="menu"></div>
<button hidden id="install-app"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>Install app</button>''')
html = html.replace("</body>", '''<dialog id="install-help" aria-labelledby="install-title"><form method="dialog"><h2 id="install-title">Install Busline</h2>
<p>In Chrome, open the ⋮ menu. On Android, choose Add to Home screen, then Install. On a computer, choose Cast, save and share, then Install page as app.</p>
<p>If install is unavailable, open this link directly in a regular Chrome window and check whether Busline is already installed.</p>
<div><button>Close</button></div></form></dialog><script>''' + (source/"install.js").read_text() + "</script></body>")
files = {"index.html":html.encode(), ".nojekyll":b""}
for name in ["manifest.webmanifest","icon-192.png","icon-512.png","icon-180.png"]:
    files[name] = (source/name).read_bytes()
version = sha256(b"".join(files.values())).hexdigest()[:16]
files["sw.js"] = (source/"sw.js").read_text().replace("__BUILD__", version).encode()
for name, data in files.items():
    (dest/name).write_bytes(data)
