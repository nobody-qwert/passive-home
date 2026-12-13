# Casa Mureș

The [first house design](house-v1/index.html) is a self-contained static page with a 3D model, floor plan, service drawings and calculations. The [design requirements](house-v1/REQUIREMENTS.md) describe assumptions and items for engineering review.

## Preview

Open `house-v1/index.html` in a browser or run the following command at the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit [the local site](http://127.0.0.1:8000/). The root page forwards to `house-v1/` and preserves links such as `#walk`, `#plan` and `#water`.

## Explore the design

- **[House tour](house-v1/index.html#tour)** opens automatically. The [30-second film](house-v1/assets/tour.mp4) has English narration and the page shows synchronized captions. If your browser blocks audio, choose **Play with sound** to hear it from the start. Select a chapter to jump to a system. **Explore 3D** opens the model. A direct link to another view skips the film.
- In **3D model**, choose **3D plan** for a north-up overview or **Cutaway** to see the furnishings past the south wall. Drag to orbit and scroll or pinch to zoom. **Details** hides or shows the markers.
- Select **[Plot](house-v1/index.html#plot)** to see the assumed 25 × 40 m site. The generator runs uncovered on its outdoor pad. A removable storage cover can go on only after it has cooled and been disconnected. Confirm dry storage with the supplier.
- In **[Plumbing plan](house-v1/index.html#plumbing)**, select House or Garden and toggle individual pipe layers. The [connection diagram](house-v1/index.html#connections) shows the wall cylinder above the heater room pumps and the washer in the bathroom. Laundry drains to the bathroom greywater branch, which joins the kitchen sink and dishwasher at the outdoor inspection chamber. The WC has a dedicated drain. Both wastewater routes need approved disposal. The [pond study](house-v1/assets/garden-plumbing.svg) is for treated greywater only, subject to approval. The garden taps use rainwater.
- In **[Masonry heater](house-v1/index.html#heater)**, toggle combustion air, flue gases and stored heat. In **Walkthrough**, choose [Kitchen wall](house-v1/index.html#kitchen-wall) or [Bathroom wall](house-v1/index.html#bath-wall) to see the exposed masonry. The living and heater rooms show the locked glass and service doors.
- Use **[Backup power](house-v1/index.html#backup)** to compare solar, battery, generator charging, independent generator bypass and a complete outage. The heater and transfer system need specialist design and commissioning.
- Use **Shutters** in the exterior, garden or kitchen view to compare the five insulated shutters open and closed. The three south windows stay clear.
- In **Walkthrough**, drag to look around. Hold the on-screen arrows or use W A S D to move. The left and right arrow keys turn the camera. Choose a room to jump there, including the heater room with its independent garden entrance. The reset button returns to the selected starting point. Without WebGL 2 the room selector displays still views.
- In **Installation**, open **[Roof](house-v1/index.html#roof)** for the truss section, roof plan and build sequence. **[Review](house-v1/index.html#review)** lists structural and service checks to settle before construction. The wall and **[Loads](house-v1/index.html#loads)** sections show the plinth top 300 mm above finished ground. In the floor comparison, 0 mm keeps perimeter insulation only and 50 mm represents the thin rigid board option.
- Choose **Floor plan → Airflow** to see the proposed winter paths at both bedroom doors. **Energy systems** estimates passive heat transfer for different temperature gaps, free grille areas and blocked returns. Both assemblies need fire and ventilation review and are listed for quotation in the budget.
- In **[Bill of materials](house-v1/index.html#bom)**, expand any item for its takeoff and price source. Filter by supplier, group or price basis. Edit quantities and unit prices including VAT, then save the complete CSV before reloading. The Excel template retains the base estimate.

## Material costs

The estimate, tour and static fallback images predate the current appliance, pond, foundation, roof and service changes. Use the live model and drawings for this review.

The [Excel workbook](house-v1/BOM.xlsx) has an editable purchase list, calculated subtotals and scope notes. The [CSV](house-v1/BOM.csv) has the same base quantities and links. The [PDF](house-v1/BOM.pdf) is a print snapshot. A comparable product gives a price reference only. Confirm final specifications, stock and delivery in Mureș. Blank offers, retail freight, labour, site works, design fees and contingency are excluded from the base estimate.

## Edit and rebuild

Edit `house-v1/REQUIREMENTS.md`, the templates and scripts in `house-v1/src/`, or the drawings and images in `house-v1/assets/`. To regenerate the standalone page from the repository root, run

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r house-v1/requirements.txt
.venv/bin/python house-v1/build.py
```

Update supplier records in `house-v1/prices/*.csv`. Run the build to refresh `BOM.csv`, `BOM.xlsx` and the self-contained page. To update the print snapshot, run `libreoffice --headless --convert-to pdf --outdir house-v1 house-v1/BOM.xlsx`. Save personal offers in a separate workbook to keep them across builds.

Include the rebuilt `house-v1/index.html` with source changes. The five original files in `house-v1/originals/` are ignored by Git. Back them up separately. The build uses the WebP copies in `house-v1/assets/sketches/`.

The sky, distant scenery and lawn use [Meadow 2 by Sergej Majboroda](https://polyhaven.com/a/meadow_2), published under CC0 by Poly Haven. The landscape illustrates the design and does not represent a survey of the plot. WebP views in `house-v1/assets/` provide offline previews on devices without WebGL. Each exterior has landscape and portrait versions.

### Regenerate the tour

The normal build embeds the existing MP4 and poster. To change the film, edit [the timed script](house-v1/tour/script.json) and [camera positions and labels](house-v1/tour/shots.js). The renderer uses the same WebGL scene as the interactive model. Timings are in frames at 24 fps. Off-grid operation is a design goal. Confirm the winter energy balance, usable battery capacity and starting loads before sizing equipment.

After changing room geometry, rebuild the lighting and fallback views before rendering the film. The light map stores soft shadows and diffuse daylight for the illustrated layout with open shutters. It is an illustration, separate from the solar calculations. This step uses Playwright, Chromium, and Python with NumPy, Pillow, SciPy and `embreex`. Run from the repository root with a working folder outside the repository.

```sh
cd house-v1
work=/tmp/casa-mures
node tour/render.cjs "$work" --geometry
python tour/bake.py "$work"
node tour/render.cjs "$work" --stills
python tour/stills.py "$work"
```

For a new render, use Node with Playwright and Chromium, FFmpeg with libx264 and libwebp, and Python with `kokoro-onnx==0.6.1`, NumPy and SoundFile. The English narration uses [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) with the `af_heart` voice. Put [the two model files](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) named `kokoro-v1.0.onnx` and `voices-v1.0.bin` in a working directory outside the repository. Set `BROWSER` to a Chromium executable if using a system installation. Run these commands from the repository root with the Python environment active.

```sh
cd house-v1
work=/tmp/casa-mures
python tour/narrate.py "$work"
node tour/render.cjs "$work" --preview
node tour/render.cjs "$work"
sh tour/encode.sh "$work"
python tour/check.py
python build.py
```

The renderer checks the 3D image before adding labels. The final check decodes all 720 frames and flags missing images, repeated frames and abrupt brightness changes.

## Future GitHub Pages setup

Use the root of `main` as the publishing source. The root `index.html` uses a relative URL so the site also works under `/passive-home/`. Both HTML files are ready to serve directly.
