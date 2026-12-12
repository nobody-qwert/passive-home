# Casa Mureș

The [first house design](house-v1/index.html) is a self-contained static page with a 3D model, floor plan, service drawings and calculations. The [design requirements](house-v1/REQUIREMENTS.md) describe assumptions and items for engineering review.

## Preview

Open `house-v1/index.html` in a browser or run the following command at the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit [the local site](http://127.0.0.1:8000/). The root page forwards to `house-v1/` and preserves links such as `#plan` and `#water`.

## Edit and rebuild

Edit `house-v1/REQUIREMENTS.md`, the templates and scripts in `house-v1/src/`, or the drawings and images in `house-v1/assets/`. To regenerate the standalone page from the repository root, run

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r house-v1/requirements.txt
.venv/bin/python house-v1/build.py
```

Include the rebuilt `house-v1/index.html` with source changes. The five original files in `house-v1/originals/` are ignored by Git. Back them up separately. The build uses the WebP copies in `house-v1/assets/sketches/`.

The sky, distant scenery and lawn use [Meadow 2 by Sergej Majboroda](https://polyhaven.com/a/meadow_2), published under CC0 by Poly Haven. The landscape illustrates the design and does not represent a survey of the plot. WebP views in `house-v1/assets/` provide offline previews on devices without WebGL. Each exterior has landscape and portrait versions.

## Future GitHub Pages setup

Use the root of `main` as the publishing source. The root `index.html` uses a relative URL so the site also works under `/passive-home/`. Both HTML files are ready to serve directly.
