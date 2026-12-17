"""Draws the placeholder stage-light pictures used in the style samples."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1280, 560
def layer(): return Image.new("RGB", (W, H))
def add(a, im, k=1.0): return a + np.asarray(im, float) * k
def scene(name, base, beams, lights, seed, crowd=False, n=46):
    r = np.random.default_rng(seed)
    y = np.linspace(0, 1, H)[:, None, None]
    a = np.array(base[0], float) * (1 - y) + np.array(base[1], float) * y
    a = np.repeat(a, W, 1)
    for x0, x1, w, c, k in beams:
        im = layer(); ImageDraw.Draw(im).polygon([(x0*W-6, -20), (x0*W+6, -20), ((x1+w)*W, H*1.05), ((x1-w)*W, H*1.05)], fill=c)
        a = add(a, im.filter(ImageFilter.GaussianBlur(26)), k * (1 - .75 * y))
        im = layer(); d = ImageDraw.Draw(im); d.ellipse([x0*W-26, -26, x0*W+26, 26], fill=c)
        a = add(a, im.filter(ImageFilter.GaussianBlur(22)), 1.5)
    for depth, blur, k in ((1, 1.5, .34), (2, 5, .30), (3, 14, .34)):
        im = layer(); d = ImageDraw.Draw(im)
        for _ in range(n // depth):
            x, yy, s = r.uniform(0, W), r.normal(H*.46, H*.17), r.uniform(7, 19) * depth
            c = lights[r.integers(len(lights))]; f = r.uniform(.35, 1)
            t = layer(); ImageDraw.Draw(t).ellipse([x-s, yy-s, x+s, yy+s], fill=tuple(int(v*f) for v in c))
            im = Image.fromarray(np.clip(np.asarray(im, int) + np.asarray(t, int), 0, 255).astype("uint8"))
        a = add(a, im.filter(ImageFilter.GaussianBlur(blur)), k)
    if crowd:
        m = Image.new("L", (W, H)); d = ImageDraw.Draw(m)
        for row, top in ((0, .80), (1, .88)):
            x = -30
            while x < W + 30:
                s = r.uniform(19, 26) * (1 + .45*row); hy = H * top + r.uniform(-9, 9)
                d.ellipse([x-s*.78, hy-s, x+s*.78, hy+s], fill=255)
                d.rounded_rectangle([x-s*1.9, hy+s*.95, x+s*1.9, H+40], s*1.3, fill=255)
                if r.random() < .16:
                    d.line([(x+s, hy+s*1.6), (x+s*1.7, hy-s*1.9)], fill=255, width=int(s*.55)); d.rounded_rectangle([x+s*1.1, hy-s*3.1, x+s*2.4, hy-s*1.5], 4, fill=255)
                x += s * r.uniform(2.2, 3.1)
        m = np.asarray(m.filter(ImageFilter.GaussianBlur(1.6)), float)[..., None] / 255
        a = a * (1 - m * .95)
    a += r.normal(0, 3.2, (H, W, 1))
    Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(f"art/{name}.jpg", quality=80)
scene("grade", ((4,22,26),(8,40,44)), [(.30,.42,.10,(255,150,60),.62),(.52,.50,.09,(255,178,90),.60),(.78,.62,.12,(20,150,160),.75),(.10,.22,.10,(16,130,145),.7)], [(255,160,70),(255,120,40),(30,160,170)], 3)
scene("night", ((6,10,30),(14,26,62)), [(.62,.60,.13,(80,130,255),.5),(.85,.72,.10,(130,170,255),.42)], [(90,140,255),(150,190,255),(255,190,130),(60,90,220)], 11, n=74)
scene("safe", ((20,4,6),(44,8,10)), [(.70,.40,.16,(255,60,40),.62),(.74,.80,.10,(255,110,70),.42)], [(255,60,40),(255,120,70),(160,20,30)], 7, n=30)
scene("stage", ((12,10,18),(26,20,38)), [(.24,.36,.10,(210,80,255),.5),(.50,.50,.11,(120,110,255),.55),(.80,.64,.10,(255,90,170),.5)], [(200,110,255),(255,110,180),(120,130,255)], 21)
