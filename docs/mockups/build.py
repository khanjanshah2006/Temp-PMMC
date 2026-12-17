"""Puts the logo and pictures inside a mockup, so the page is one file that opens anywhere.
Usage: python build.py styles"""
import base64, re, sys, pathlib
here = pathlib.Path(__file__).parent
logo = re.search(r'data:image/png;base64,[^"]+', (here / "calendar.html").read_text("utf8")).group(0)
name = sys.argv[1]
page = (here / f"{name}.src.html").read_text("utf8").replace("LOGO_URI", logo)
for f in (here / "art").glob("*.jpg"):
    page = page.replace("'%s']" % f.stem, "'data:image/jpeg;base64,%s']" % base64.b64encode(f.read_bytes()).decode())
(here / f"{name}.html").write_text(page.replace("url(ART_${a})", "url(${a})"), "utf8")
