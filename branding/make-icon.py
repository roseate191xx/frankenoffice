"""Draws the icon: a page stitched together from two halves, with bolts."""
from PIL import Image, ImageDraw
import pathlib
S = 4096
im = Image.new("RGBA", (S, S)); d = ImageDraw.Draw(im)
u = lambda *v: [int(x * S / 100) for x in v]
d.rounded_rectangle(u(3, 3, 97, 97), int(S * .2), fill="#24313a")
for x0, x1 in ((13, 26), (74, 87)):
    d.rounded_rectangle(u(x0, 44, x1, 54), int(S * .015), fill="#9aa7ae")
for x0, x1 in ((10, 16), (84, 90)):
    d.rounded_rectangle(u(x0, 39, x1, 59), int(S * .02), fill="#c3ccd1")
page = Image.new("L", (S, S)); ImageDraw.Draw(page).rounded_rectangle(u(25, 15, 75, 85), int(S * .06), fill=255)
halves = Image.new("RGBA", (S, S), "#8fcf6a")
ImageDraw.Draw(halves).polygon([(0, 0), (S, 0), (S, int(S * .40)), (0, int(S * .56))], fill="#eef3ea")
im.paste(halves, (0, 0), page)
ink = "#24313a"
d.line(u(25, 52, 75, 44), fill=ink, width=int(S * .018))
for i in range(5):
    x = 31 + i * 9.5; y = 52 - (x - 25) * .16
    d.line(u(x - .8, y - 5, x + .8, y + 5), fill=ink, width=int(S * .018))
for y, x1 in ((26, 58), (34, 66)): d.line(u(34, y, x1, y), fill="#9aa7ae", width=int(S * .025))
for y, x1 in ((64, 66), (73, 54)): d.line(u(34, y, x1, y), fill="#4f8a35", width=int(S * .025))
here = pathlib.Path(__file__).parent
for n in (16, 32, 48, 64, 128, 256, 512, 1024): im.resize((n, n), Image.LANCZOS).save(here / f"{n}x{n}.png")
