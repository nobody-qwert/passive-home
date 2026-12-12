"""Refresh the static previews for browsers without WebGL 2."""
from pathlib import Path
import sys
from PIL import Image

stills = Path(sys.argv[1]) / 'stills'
for src in sorted(stills.glob('*.png')):
    out = Path('assets') / (src.stem + '.webp')
    image = Image.open(src)
    if src.name.startswith('walk-'):
        image = image.resize((1500,755),Image.Resampling.LANCZOS)
    if not out.is_file() or image.size != Image.open(out).size:
        raise SystemExit(f'Check the camera and viewport for {src.name} ({image.size})')
    if image.getextrema()[1][1] - image.getextrema()[1][0] < 60:
        raise SystemExit(f'Missing image for {src.name}')
    image.save(out,quality=87,method=5)
    print(out, image.size)
