# Extrai a gravura do mockup de referência para assets/ (só se não houver o original isolado).
# Uso: python3 scripts/extract-gravura.py reference/graca-labs-mockup-editorial.png assets
# Requer Pillow e numpy.
import sys
from PIL import Image, ImageDraw
import numpy as np
src, outdir = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
box = (0, 180, 1120, 920)
c = im.crop(box)
a = np.asarray(c).astype(float)
# blank out the text column (headline, lede, CTA) that sits right of x=905 above y=720
x0, y1 = 905 - box[0], 720 - box[1]
src_bg = np.array([16, 16, 15.])
a[:y1, x0:, :] = src_bg
# push the paper black below the page colour (#141413); the page uses
# mix-blend-mode: lighten, so everything darker than the page vanishes seamlessly
a = (a - 12) * 255 / (255 - 12)
out = Image.fromarray(np.clip(a.round(), 0, 255).astype('uint8'))
out.save(f'{outdir}/gravura-graca.webp', quality=86, method=6)
out.resize((720, round(720 * out.height / out.width)), Image.LANCZOS).save(f'{outdir}/gravura-graca-720.webp', quality=84, method=6)

print(out.size)
