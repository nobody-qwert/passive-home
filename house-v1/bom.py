"""Price sources and shared outputs for the Casa Mureș concept estimate."""
import csv
from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
GROUPS = ('Ground', 'Structure', 'Walls', 'Facade', 'Openings', 'Roof', 'Ceiling',
          'Finishes', 'Kitchen', 'Fixtures', 'Electrical', 'Water', 'Heat', 'Solar', 'Concrete')
LABELS = {'priced': 'Listed', 'proxy': 'Comparable', 'quote': 'Quote'}
HEADINGS = ['Group', 'Item', 'Quantity', 'Purchase unit', 'Unit RON', 'Line RON', 'Basis',
            'Supplier', 'Product or rate reference', 'Quantity and scope']
VAT = 'https://static.anaf.ro/static/10/Galati/Vrancea/Modif-TVA-Legea-141-25.pdf#page=1'
CENT = Decimal('0.01')


def load_items():
    rows = []
    for path in sorted((ROOT / 'prices').glob('*.csv')):
        with path.open(encoding='utf-8-sig', newline='') as source:
            for r in csv.DictReader(source):
                assert r['group'] in GROUPS and r['kind'] in LABELS, r
                assert r['unit'] and r['basis'] and Decimal(r['qty']) > 0, r
                if r['kind'] == 'quote':
                    assert not r['price'] and not r['url'], r
                    r['store'] = 'Contractor' if r['group'] == 'Concrete' else 'To confirm'
                else:
                    assert Decimal(r['price']) > 0 and r['product'], r
                    assert r['url'].startswith({
                        'Dedeman': 'https://www.dedeman.ro/',
                        'Leroy Merlin': 'https://www.leroymerlin.ro/',
                        'Contractor': 'https://comenzibeton.ro/'
                    }[r['store']]), r
                rows.append(r)
    assert len(set(r['item'] for r in rows)) == len(rows)
    assert set(r['group'] for r in rows) == set(GROUPS)
    return sorted(rows, key=lambda r: GROUPS.index(r['group']))


def cost(r):
    if r['price']:
        return (Decimal(r['qty']) * Decimal(r['price'])).quantize(CENT, rounding=ROUND_HALF_UP)
    return None


def write_csv(rows):
    with (ROOT / 'BOM.csv').open('w', encoding='utf-8-sig', newline='') as file:
        output = csv.writer(file)
        output.writerow(HEADINGS + ['URL'])
        for r in rows:
            output.writerow([r['group'], r['item'], r['qty'], r['unit'], r['price'], cost(r),
                             LABELS[r['kind']], r['store'], r['product'], r['basis'], r['url']])


def workbook(rows, path, digest):
    import xlsxwriter
    book = xlsxwriter.Workbook(path)
    book.set_properties({'title': 'Casa Mureș | Bill of materials', 'author': 'Casa Mureș',
                         'created': datetime(2026, 12, 12)})
    book.set_custom_property('InputHash', digest)
    summary, items, notes = [book.add_worksheet(s) for s in ('Budget', 'Items', 'Assumptions')]
    green, dark, muted, blue = '#24543F', '#1F3228', '#53695E', '#155D99'
    money = '#,##0.00'
    def fmt(**kwargs):
        return book.add_format({'font_name': 'Calibri', 'font_size': 11, 'font_color': dark,
                                'valign': 'vcenter', **kwargs})

    title = fmt(bold=True, bg_color=green, font_color='white', font_size=16, indent=1)
    sub = fmt(font_color=muted, text_wrap=True, indent=1, bg_color='#F2F6F1')
    header = fmt(bold=True, bg_color='#DBE8DF', font_color=green, indent=1)
    link = fmt(underline=1, font_color=green, text_wrap=True, indent=1)
    total = fmt(bold=True, num_format=money, font_size=13, bg_color=green, font_color='white', align='right', indent=1)
    band = fmt(bold=True, bg_color=green, font_color='white', indent=1)
    band_number = fmt(bold=True, bg_color=green, font_color='white', align='right', indent=1)
    currency = fmt(num_format=money, bold=True, font_color=green, align='right', indent=1)
    count = fmt(indent=1, align='right')
    label = fmt(indent=1, bold=True)
    alert = fmt(font_color='#8C510F', bg_color='#FFF0D7', text_wrap=True, indent=1)
    for sheet in (summary, items, notes):
        sheet.hide_gridlines(2)
        sheet.set_paper(9)
        sheet.fit_to_pages(1, 1)
        sheet.set_margins(.3, .3, .44, .62)
        sheet.set_footer('&L&9Casa Mureș   /   Concept estimate   /   12 Dec 2026&R&9&P of &N', {'margin': .35})
        sheet.set_tab_color(green if sheet != items else blue)
        sheet.set_row(0, 35)
        sheet.set_row(1, 32)
    items.set_landscape()
    items.set_paper(8)
    items.fit_to_pages(1, 0)
    items.freeze_panes(3, 2)
    items.repeat_rows(0, 2)
    items.set_zoom(85)
    items.merge_range('A1:J1', '02    /    Purchases and quotes     ·     RON', title)
    items.merge_range('A2:J2', 'Edit the blue quantity and unit price cells. Enter tax-inclusive offers in amber cells. Blank lines stay outside the total. Click a product name to check the source.', sub)
    for j, width in enumerate((16, 33, 14, 22, 16, 16, 17, 18, 42, 72)):
        items.set_column(j, j, width)
    items.set_row(2, 24)
    items.write_row(2, 0, HEADINGS, header)
    last = len(rows) + 3
    items.autofilter(2, 0, last-1, 9)
    items.data_validation('C4:C%d' % last, {'validate': 'decimal', 'criteria': '>=', 'value': 0})
    items.data_validation('E4:E%d' % last, {'validate': 'decimal', 'criteria': '>=', 'value': 0})
    items.conditional_format('E4:E%d' % last, {'type': 'blanks', 'format': fmt(bg_color='#FFEDC8')})
    styles = []
    for bg in ('#FFFFFF', '#F3F7F4'):
        shared = dict(bg_color=bg, indent=1, text_wrap=True)
        styles.append((fmt(**shared), fmt(**shared, font_color=muted, font_size=10),
                       fmt(**shared, font_color=blue, num_format='General'),
                       fmt(**shared, font_color=blue, num_format=money),
                       fmt(**shared, font_color=green, bold=True, num_format=money),
                       fmt(**shared, font_color=green, font_size=10, underline=1)))
    for i, r in enumerate(rows, 3):
        nr = i+1
        normal, small, qty, price, amount, ref = styles[i%2]
        lines = max((len(r['product'])+32)//33, (len(r['basis'])+59)//60, 2)
        items.set_row(i, max(48, 15*lines + 6))
        items.write(i, 0, r['group'], normal)
        items.write(i, 1, r['item'], normal)
        items.write_number(i, 2, float(r['qty']), qty)
        items.write(i, 3, r['unit'], normal)
        if r['price']:
            items.write_number(i, 4, float(r['price']), price)
            items.write_url(i, 8, r['url'], ref, r['product'])
        else:
            items.write_blank(i, 4, None, price)
            items.write(i, 8, 'Request an offer', small)
        items.write_formula(i, 5, f'=IF(COUNT(C{nr},E{nr})=2,ROUND(C{nr}*E{nr},2),"")',
                            amount, float(cost(r)) if r['price'] else '')
        items.write(i, 6, LABELS[r['kind']], normal if r['price'] else alert)
        items.write(i, 7, r['store'], normal)
        items.write(i, 9, r['basis'], small)

    def rng(column):
        return f'Items!${column}$4:${column}${last}'
    priced = [r for r in rows if r['price']]
    def sum_of(subset):
        return float(sum(cost(r) for r in subset if r['price']))
    summary.set_column('A:A', 28)
    summary.set_column('B:C', 17)
    summary.set_column('D:D', 23)
    summary.set_default_row(20)
    summary.merge_range('A1:D1', '01    /    Casa Mureș     ·     Materials budget', title)
    summary.merge_range('A2:D2', '12 December 2026   /   House v1   /   Romanian lei including VAT where assumed.\nConcept pricing only. Blank prices are excluded. See Assumptions for scope.', sub)
    summary.write_row('A4', ['Allocation', 'Included', 'Missing', 'Subtotal RON'], header)
    def rollup(line, name, column, value, subset):
        summary.write('A'+str(line), name, label)
        # A numeric helper is unnecessary. COUNTIFS on the two inputs excludes cleared cells.
        criteria = f'{rng(column)},"{value}"'
        missing = sum(not r['price'] for r in subset)
        summary.write_formula('B'+str(line), f'=COUNTIFS({criteria},{rng("C")},"<>",{rng("E")},"<>")', count, len(subset)-missing)
        summary.write_formula('C'+str(line), f'=COUNTIF({criteria})-B{line}', count, missing)
        summary.write_formula('D'+str(line), f'=SUMIF({criteria},{rng("F")})', currency, sum_of(subset))
    for line, supplier in enumerate(('Dedeman', 'Leroy Merlin', 'Contractor', 'To confirm'), 5):
        rollup(line, 'Concrete company' if line == 7 else supplier, 'H', supplier, [r for r in rows if r['store']==supplier])
    summary.set_row(8, 28)
    summary.write('A9', 'Priced subtotal', band)
    summary.write_formula('B9', f'=COUNT({rng("F")})', band_number, len(priced))
    summary.write_formula('C9', f'=ROWS({rng("F")})-B9', band_number, len(rows)-len(priced))
    summary.write_formula('D9', f'=SUM({rng("F")})', total, sum_of(rows))
    summary.merge_range('A10:C10', 'Retailers only   /   Dedeman + Leroy Merlin', sub)
    summary.write_formula('D10', '=SUM(D5:D6)', currency, sum_of([r for r in rows if r['store'] in ('Dedeman','Leroy Merlin')]))
    summary.write_row('A12', ['Original price basis', 'Included', 'Missing', 'Subtotal RON'], header)
    for line, (key, name) in enumerate(LABELS.items(), 13):
        rollup(line, name, 'G', name, [r for r in rows if r['kind']==key])
    summary.write_row('A17', ['Work group', 'Included', 'Missing', 'Subtotal RON'], header)
    for line, group in enumerate(GROUPS, 18):
        rollup(line, group, 'A', group, [r for r in rows if r['group']==group])
    for cells in ['C5:C8','C13:C15','C18:C32']:
        summary.conditional_format(cells, {'type':'cell', 'criteria':'>', 'value':0, 'format':fmt(bg_color='#FFF0D7',font_color='#8C510F')})
    summary.merge_range('A34:D34', 'The three breakdowns show the same costs. Use the subtotal once. Labour, site works and retail delivery are outside the base estimate.', alert)
    summary.set_row(33, 32)
    summary.write_url('A36', 'internal:Items!A1', link, 'Edit the items  →')
    summary.merge_range('B36:D36', '', link)
    summary.write_url('B36', 'internal:Assumptions!A1', link, 'Review assumptions and exclusions  →')
    notes.set_column('A:A', 24)
    notes.set_column('B:B', 74)
    notes.merge_range('A1:B1', '03    /    How to read this estimate', title)
    notes.merge_range('A2:B2', 'Casa Mureș   /   Single storey   /   14.20 × 7.30 m exterior   /   103.66 m² footprint   /   77.82 m² of labelled plan area including the heater.', sub)
    for i, (name, note) in enumerate([
        ('Scope', 'Preliminary material quantities for House v1. Confirm structural sizes, the site survey, thermal details, equipment compatibility and local requirements before ordering.'),
        ('Listed', 'Retail product price. Quantities include indicated cutting or pack allowances. Verify local stock, promotional dates, pallet terms and delivery to the site.'),
        ('Comparable', 'A retailer product used as a cost reference or a contractor benchmark. Dimensions, rating, system or coverage may differ. Custom windows use an area adjustment. Get actual offers.'),
        ('Quote', 'Missing offers are excluded. Enter the gross price per purchase unit in column E. A zero is an explicit zero. Use quantity 1 for a single package covering multiple units.'),
        ('Editing', 'Change blue inputs in Items. The original source and basis remain for reference. Totals include all rows even when filtered. Use one breakdown at a time. Avoid duplicate charges in bundled offers.'),
        ('Envelope', '300 mm BCA and 200 mm mineral wool. Allow 400 mm ceiling wool and 50 mm rigid XPS under the floor, separate from the load-bearing supports. Set the floor XPS quantity to zero for perimeter only.'),
        ('Ground', 'Bagged gravel and sand model retail purchasing. To compare bulk, use one lot and its full rate. Foundation dimensions, steel, thicknesses and timber volumes are provisional.'),
        ('Retail VAT', 'Displayed consumer prices used as listed in RON. No additional tax added to retailer lines. All input prices should include any applicable tax.'),
        ('Concrete', 'Pricing example only. 35.9 m³ across four assumed pours. Local guide midpoints of 395 and 440 RON/m³ net. Confirm concrete specifications, volumes and minimum charges with the supplier.'),
        ('Haul and pump', 'Eight trips × 30 billed km at 8.50 RON/km and four visits × two pump hours at 475 RON/hour, both treated as net. Contractor rates include assumed 21% VAT rounded per unit.'),
        ('Major gaps', 'Obtain offers for the heater, ventilation, shutters, well, rainwater controls, sealed wastewater tanks, specialist protection and fittings. Check the full list by filtering Items for Quote.'),
        ('Outside base', 'Retail freight, placing and finishing, general labour, commissioning, land, surveys, engineering, permits, excavation, landscaping, pond, loose furniture and contingency are excluded.'),
    ], 3):
        notes.set_row(i, 51)
        notes.write(i, 0, name, label)
        notes.write(i, 1, note, sub)
    for line, name, url in [(17, 'Concrete and haulage guide for Târgu Mureș', 'https://comenzibeton.ro/beton/mures/targu-mures'),
                            (18, 'Concrete pumping guide', 'https://comenzibeton.ro/beton-cu-pompa'),
                            (19, 'ANAF  ·  Standard VAT rate', VAT)]:
        notes.write_url(f'B{line}', url, link, name)
    book.close()


def build_bom():
    rows = load_items()
    payload = json.dumps(rows, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    digest = hashlib.sha256(Path(__file__).read_bytes() + payload.encode()).hexdigest()
    path = ROOT / 'BOM.xlsx'
    # Reuse the standalone workbook for builds that only change the drawings.
    current = False
    if path.exists():
        with ZipFile(path) as xlsx:
            current = digest.encode() in xlsx.read('docProps/custom.xml')
    if not current:
        workbook(rows, path, digest)
    write_csv(rows)
    print(f'BOM: {len(rows)} lines, {sum(cost(r) for r in rows if r["price"]):,.2f} RON, '
          f'{sum(not r["price"] for r in rows)} pending quotes')
    return payload


if __name__ == '__main__':
    build_bom()
