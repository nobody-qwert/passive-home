;(() => {
  const $ = id => document.getElementById('budget' + id);
  const items = JSON.parse($('Data').textContent);
  const groups = [...new Set(items.map(item => item.group))];
  const labels = {priced: 'Listed', proxy: 'Comparable', quote: 'Quote'};
  const number = new Intl.NumberFormat('en-GB', {minimumFractionDigits:2,maximumFractionDigits:2});
  const money = cents => number.format(cents / 100);
  const filters = ['Search','Group','Store','Kind'].map($);
  const table = $('List').tBodies[0];
  const edited = r => r.qty !== r.base.qty || r.price !== r.base.price;
  const sum = rows => rows.reduce((a,r) => a + (r.cents ?? 0), 0);
  const groupButtons = new Map();
  const element = (parent, tag, text='', cls='') => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (cls) node.className = cls;
    return parent.appendChild(node);
  };
  function value(input) {
    const s = input.value.trim().replace(',','.');
    if (s === '') return null;
    return /^\d{0,7}(?:\.\d{0,2})?$/.test(s) && Number.isFinite(Number(s)) ? Number(s) : NaN;
  }
  function calculate(r) {
    const fields = [r.q, r.p];
    const numbers = fields.map(value);
    fields.forEach((field,i) => {
      const bad = Number.isNaN(numbers[i]);
      field.setAttribute('aria-invalid', String(bad));
      field.setCustomValidity(bad ? 'Use a non-negative number with up to two decimals.' : '');
      field.nextElementSibling.textContent = field.value || '—';
    });
    [r.qty, r.price] = numbers;
    // Multiply integer hundredths before rounding the extension to one ban.
    r.cents = numbers.every(Number.isFinite) ?
      Math.round(Math.round(r.qty * 100) * Math.round(r.price * 100) / 100) : null;
    r.line.textContent = numbers.some(Number.isNaN) ? 'Check input' : r.cents == null ? 'Excluded' : money(r.cents);
    r.tr.classList.toggle('is-blank', r.cents == null);
    r.tr.classList.toggle('is-edited', edited(r));
  }
  function input(r, title, raw) {
    const td = element(r.tr,'td');
    td.dataset.label = title;
    const field = element(td, 'input');
    field.setAttribute('aria-label',r.item + ' · ' + title);
    field.inputMode = 'decimal';
    field.autocomplete = 'off';
    field.placeholder = '—';
    field.value = field.defaultValue = raw;
    field.addEventListener('input', () => { calculate(r); update(); });
    // Keep the filtered list in place while the user enters a batch of quotes.
    element(td,'span',raw,'budget-print');
    return field;
  }
  function addItem(r) {
    r.search = [r.item, r.product, r.group, r.store, r.basis, r.url].join(' ').toLowerCase();
    r.base = {qty:Number(r.qty), price:r.price === '' ? null : Number(r.price)};
    r.tr = element(table,'tr');
    const desc = element(r.tr,'td');
    const details = element(desc,'details');
    element(details,'summary',r.item);
    element(details,'p',r.basis);
    if (r.url) {
      const link = element(details,'a',r.product+' ↗');
      link.href = r.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    element(desc,'small',r.group+'  ·  '+r.store);
    element(r.tr,'td',labels[r.kind]);
    r.q = input(r, 'Quantity', r.qty);
    element(r.tr,'td',r.unit);
    r.p = input(r, 'RON / unit', r.price);
    r.line = element(r.tr,'td');
    r.line.dataset.label = 'Line RON';
    calculate(r);
  }
  function update() {
    const priced = items.filter(r => r.cents != null);
    const store = name => sum(items.filter(r => r.store===name));
    const dedeman = store('Dedeman'), leroy = store('Leroy Merlin');
    $('Total').textContent = money(sum(items));
    $('Retail').textContent = money(dedeman+leroy);
    $('Dedeman').textContent = money(dedeman);
    $('Leroy').textContent = money(leroy);
    $('Concrete').textContent = money(store('Contractor'));
    const mix = priced.filter(r => r.group==='Concrete' && r.unit==='m³');
    $('Volume').textContent = mix.reduce((a,r) => a+r.qty,0).toLocaleString('en-GB')+' m³ · '+money(sum(mix));
    $('Haul').textContent = 'Haul + pump · '+money(sum(items.filter(r => r.group==='Concrete' && ['truck-km','hour'].includes(r.unit))));
    $('Missing').textContent = items.length-priced.length;
    $('Count').textContent = priced.length+' of '+items.length+' lines included';
    $('Added').hidden = !priced.some(r => r.store==='To confirm');
    $('Added').textContent = 'Other offers · '+money(store('To confirm'));
    $('Split').textContent = 'Breakdown by original price basis in RON · '+Object.keys(labels)
      .map(kind => labels[kind]+' '+money(sum(priced.filter(r => r.kind===kind)))).join('  ·  ');
    const shown = items.filter(r => !r.tr.hidden);
    const included = shown.filter(r => r.cents != null).length;
    $('Shown').textContent = shown.length+' lines  ·  '+(shown.length-included)+' excluded  ·  '+money(sum(shown))+' RON shown';
    $('Empty').hidden = !!shown.length;
    $('Reset').hidden = !items.some(edited);
    for (const [group, btn] of groupButtons) {
      const subtotal = sum(items.filter(r => r.group===group));
      btn.lastChild.textContent = money(subtotal);
      btn.style.setProperty('--share', 100 * subtotal / Math.max(1,sum(items))+'%');
    }
  }
  function filter() {
    const [query,group,store,kind] = filters.map(e => e.value.trim());
    for (const r of items) {
      const matches = !kind || r.kind===kind || (kind==='blank' && r.cents==null) || (kind==='changed' && edited(r));
      r.tr.hidden = !matches || (group && r.group!==group) || (store && r.store!==store) || !r.search.includes(query.toLowerCase());
    }
    update();
  }
  function select(group='', kind='') {
    filters.forEach(el => {el.value=''});
    $('Group').value = group;
    $('Kind').value = kind;
    filter();
    document.querySelector('.budget-filters').scrollIntoView({block:'start'});
  }
  function exportCSV() {
    const invalid = document.querySelector('#budgetList [aria-invalid=true]');
    if (invalid) {
      select();
      invalid.focus();
      invalid.reportValidity();
      return;
    }
    const rows = [['Group','Item','Quantity','Purchase unit','Unit RON','Line RON','Basis','Supplier',
                   'Product or rate reference','Quantity and scope','URL','Edited']];
    for (const r of items) {
      rows.push([r.group,r.item,r.qty ?? '',r.unit,r.price?.toFixed(2) ?? '',r.cents==null ? '' : (r.cents/100).toFixed(2),
                 labels[r.kind],r.store,r.product,r.basis,r.url,edited(r)?'Yes':'']);
    }
    const csv = rows.map(row => row.map(cell => '"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
    const a = document.createElement('a');
    a.href=url;
    a.download='Casa-Mures-BOM.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url),2000);
  }
  for (const group of groups) {
    $('Group').add(new Option(group,group));
    const btn = element($('Groups'),'button');
    element(btn,'span',group);
    element(btn,'b');
    btn.onclick = () => select(group);
    groupButtons.set(group,btn);
  }
  items.forEach(addItem);
  filters.forEach(el => el.addEventListener('input',filter));
  $('Quotes').onclick = () => select('', 'blank');
  $('Clear').onclick = () => select();
  $('Export').onclick = exportCSV;
  $('Reset').onclick = () => {
    if (!confirm('Restore the original quantities and prices for all groups?')) return;
    for (const r of items) {
      r.q.value = r.q.defaultValue;
      r.p.value = r.p.defaultValue;
      calculate(r);
    }
    filter();
  };
  filter();
})();
