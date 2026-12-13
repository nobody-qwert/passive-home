"""Rebuild the self-contained page with python3 build.py (see requirements.txt).
The input SVGs, scripts and Markdown belong to this project and are trusted sources.
"""
from pathlib import Path
import base64
import re
from markdown_it import MarkdownIt
from bom import build_bom, VAT

ROOT = Path(__file__).resolve().parent
def read(path):
    return (ROOT / path).read_text(encoding="utf-8")

def data(path, mime):
    body = base64.b64encode((ROOT / path).read_bytes()).decode('ascii')
    return f'data:{mime};base64,{body}'

def icon(name):
    return f'<svg class="icon" aria-hidden="true"><use href="#i-{name}"/></svg>'

sketches = [
    ('floor-plan', 'Floor plan', 'Original room layout and measurements'),
    ('door-threshold', 'Door threshold', 'Küszöb · insulated sill and waterproofing'),
    ('base-model', 'Base model', 'Floor, wall and sill connection'),
    ('envelope-section', 'Foundation, wall and roof', 'Alap, fal, tető · original section'),
    ('timber-roof', 'Timber roof study', 'Fa tetőszerkezet vázlat · crossing the joists'),
]
markdown = MarkdownIt('commonmark',{'html':False}).enable('table')
parts = re.split('^## (.+)$',read('REQUIREMENTS.md'),flags=re.M)
chapters = {}
for heading, text in zip(parts[1::2],parts[2::2]):
    html = markdown.render(text)
    html = html.replace('<table>', '<div class="table-wrap" tabindex="0"><table>').replace('</table>', '</table></div>')
    html = re.sub('<a href="https:', '<a target="_blank" rel="noopener noreferrer" href="https:',html)
    for i,(stem,_,_) in enumerate(sketches):
        html=html.replace(f'href="assets/sketches/{stem}.webp"',f'href="#sketches" data-enlarge="{i}"')
    chapters[heading] = html

def service_drawing(kind):
    # Keep one source for openings, room outlines and furniture. Namespace the
    # background of each service plan so all SVGs can share one document.
    floor = read('assets/plan.svg').split('<g id="labels"')[0]
    floor = re.sub(r'<text\b[^>]*>.*?</text>', '', floor, flags=re.S)
    floor = re.sub(r'^[ \t]+$', '', floor, flags=re.M)
    floor = floor.replace('data-room=', 'data-base-room=')
    floor = floor.replace('fp-', 'base-')
    floor = re.sub(r'id="(?!base-)([^"]+)"', r'id="base-\1"', floor)
    floor = floor.replace('id="base-furniture"', 'id="base-furniture" opacity="0.30"')
    if kind == 'plumbing':
        title, desc = 'Indoor plumbing', 'Proposed cold, hot, WC flush and drainage routes.'
    else:
        title, desc = 'Electrical layout', 'Proposed socket, light and switch locations with cable routes.'
    floor = re.sub('<title .*?</title>', f'<title id="base-title">{title}</title>', floor, count=1)
    floor = re.sub('<desc .*?</desc>', f'<desc id="base-desc">{desc}</desc>', floor, count=1)
    floor = floor.replace('-147 -166 1714 1074','-48 -165 1516 1040').replace('width="1714" height="1074"','width="1516" height="1040"')
    return floor.replace('base-',kind+'-base-') + read(f'assets/{kind}.svg') + '</svg>'

def previews():
    # Keep the fallback camera names identical to the interactive presets.
    views = {
        'outside': 'South entrance and east wall with high WC window',
        'garden': 'Kitchen and bathroom windows with separate garden doors',
        'plot': 'Whole 25 × 40 m plot with garden beds, well, water storage and outdoor generator',
        'inside': 'Furnished 3D floor plan viewed from above, north at the top',
        'cutaway': 'Angled cutaway of the furnished rooms with the masonry heater in the centre',
        'kitchen': 'Kitchen with induction hob, electric oven, sink and undercounter appliance bay',
    }
    for key in ['living','kitchen','west','east','entry','bath','wc','pantry','utility']:
        views['walk-'+key] = 'Interior view from ' + {
            'west':'Bedroom 1', 'east':'Bedroom 2', 'utility':'heater room',
            'living':'living room', 'wc':'WC', 'bath':'bathroom'
        }.get(key, key)
    images = []
    for mode, alt in views.items():
        for state in (['', '-closed'] if mode in ('outside','garden','kitchen') else ['']):
            image = mode + state
            attrs = [f'data-view="{image}"', f'src="{data(f"assets/{image}.webp","image/webp")}"']
            if mode in ('outside', 'garden'):
                attrs.append(f'data-tall="{data(f"assets/{image}-tall.webp","image/webp")}"')
            if mode == 'plot':
                attrs.append(f'data-portrait="{data("assets/plot-tall.webp","image/webp")}"')
            if image != 'outside':
                attrs.append('hidden')
            label = alt + (', shutters closed' if state else '')
            images.append('<img ' + ' '.join(attrs) + f' alt="{label}">')
    return '\n'.join(images)

budget = build_bom()
assets = {
    'css': '\n'.join(read(path) for path in ['src/styles.css', 'src/ground.css', 'src/bom.css', 'src/plumbing.css', 'src/tour.css']),
    'tour': read('src/tour.html').replace('{{script}}',read('tour/script.json')).replace(
        '{{poster}}',data('assets/tour.webp','image/webp')).replace('{{movie}}',data('assets/tour.mp4','video/mp4')),
    'bom': read('src/bom.html').replace('{{items}}',budget).replace('{{vat}}',VAT).replace(
        '{{xlsx}}',data('BOM.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')),
    'electrics': service_drawing('electrical'),
    'plumbing': read('src/plumbing.html').replace('{{house-pipes}}',service_drawing('plumbing')).replace(
        '{{garden-pipes}}',read('assets/garden-plumbing.svg')).replace('{{water-flow}}',read('assets/water-flow.svg')),
    'heater': read('src/heater.html').replace('{{heater-section}}',read('assets/heater.svg')),
    'backup': read('src/backup.html').replace('{{backup-diagram}}',read('assets/backup.svg')),
    'ground-study': read('src/ground.html'),
    'bedroom-heat': read('src/bedroom-heat.html'),
    'icons': read('src/icons.svg'),
    'js': '\n'.join(read(path).replace('export function ', 'function ') for path in [
        'assets/vendor/three.min.js','src/plants.js','src/plot.js','src/finish.js','src/house.js','src/walk.js',
        'src/viewer.js','src/tour.js','src/app.js','src/ground.js','src/bedroom-heat.js','src/bom.js','src/backup.js']),
    'licenses': ('Illustrative environment and lawn adapted from Meadow 2 by Sergej Majboroda, '
                 'Poly Haven, CC0. https://polyhaven.com/a/meadow_2\n') +
                '\n'.join(read(f'assets/vendor/{name}-LICENSE.txt') for name in ['Inter','Three']),
    'brief': data('REQUIREMENTS.md','text/markdown'),
    'sketches': ''.join(f'<button class="sketch" data-enlarge="{i}"><img alt="{label}" src="{data(f"assets/sketches/{name}.webp","image/webp")}"><strong>{label}</strong><span>{caption}</span></button>'
                        for i,(name,label,caption) in enumerate(sketches)),
    'preview-images': previews(),
    **{f'view-{v}':data(f'assets/{v}.webp','image/webp') for v in ['meadow','turf','bounce']},
    **{key:read('assets/'+key+'.svg') for key in ['plan','threshold','section','roof','site','services','supply','cable-section','shutter','kitchen','loads']},
    **{f'font-{s}':data(f'assets/vendor/inter-{s}-wght-normal.woff2','font/woff2') for s in ['latin','latin-ext']},
    **chapters
}
page = read('src/index.html')
page = page.replace('{{css}}', assets['css'])
page = re.sub(r'\{\{([^{}]+)\}\}',lambda m:assets[m[1]],page)
page = re.sub(r'\[icon:([a-z-]+)\]',lambda m:icon(m[1]),page)
file = ROOT / 'index.html'
file.write_text(page, encoding="utf-8")
print(f"Built {file.name} with {len(chapters)} chapters and {len(sketches)} references ({file.stat().st_size/1e6:.2f} MB)")
