from pathlib import Path
from base64 import b64encode
font = 'node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2'
css = Path('style.css').read_text().replace(font,'data:font/woff2;base64,'+b64encode(Path(font).read_bytes()).decode())
html=Path('index.html').read_text().replace('<link href="style.css" rel=stylesheet>','<style>'+css+'</style>').replace('<script src="game.js"></script>','<script>'+Path('game.js').read_text()+'</script>')
from html import escape
notices = escape(Path("THIRD_PARTY_NOTICES.txt").read_text())
Path("Busline.html").write_text(html.replace("</body>", f"<pre hidden>{notices}</pre></body>"))
