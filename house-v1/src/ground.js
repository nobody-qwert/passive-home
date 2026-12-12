;(() => {
  const panel = document.getElementById('ground-study');
  if (!panel) return;
  const get = name => panel.querySelector('#ground-' + name);
  const layer = get('layer'), depth = get('depth'), soil = get('soil');
  const area = 13.2 * 6.3, perimeter = 39, width = 2 * area / perimeter;
  const edgeThickness = 0.15, conductivity = 0.036;

  // ISO 13370:2017 §7.1 and Annex D. Soil replaces the volume of the
  // vertical board in the reference calculation. Recompute ψ for each slab.
  function transfer(mm, buriedDepth, lambda) {
    const floorR = 0.15 + mm / 1000 / conductivity;
    const d = 0.50 + lambda * (0.17 + floorR + 0.04);
    const span = Math.PI * width;
    const u = d < width
      ? 2 * lambda / (span + d) * Math.log1p(span / d)
      : lambda / (0.457 * width + d);
    const extra = lambda * (edgeThickness / conductivity - edgeThickness / lambda);
    const psi = -lambda / Math.PI * (
      Math.log1p(2 * buriedDepth / d) - Math.log1p(2 * buriedDepth / (d + extra))
    );
    return area * u + perimeter * psi;
  }

  function showValue(input, text) {
    panel.querySelector('#' + input.id + '-value').textContent = text;
    input.setAttribute('aria-valuetext', text);
  }
  function update() {
    const mm = layer.valueAsNumber, D = depth.valueAsNumber, lambda = soil.valueAsNumber;
    const base = transfer(0, D, lambda), test = transfer(mm, D, lambda);
    showValue(layer, mm + ' mm');
    showValue(depth, D.toFixed(2) + ' m');
    showValue(soil, lambda.toFixed(1) + ' W/(m·K)');
    get('comparison').textContent = mm ? 'Estimate for ' + mm + ' mm of rigid board under the floor compared with perimeter insulation alone' : 'Perimeter insulation only, with the ground membrane retained';
    get('percent').textContent = (100 * (1 - test / base)).toFixed(1) + '%';
    get('caption').textContent = mm ? 'less heat transfer through the floor' : 'change in floor heat transfer';
    get('base').textContent = base.toFixed(1) + ' W/K';
    get('case').textContent = 'Perimeter + ' + mm + ' mm below';
    get('test').textContent = test.toFixed(1) + ' W/K';
    get('bar').style.width = (100 * (test / base)) + '%';

    function firstAt(percent) {
      for (let t = +layer.step; t <= +layer.max; t += +layer.step) {
        if (transfer(t, D, lambda) <= base * (1 - percent / 100)) return t + ' mm';
      }
      return 'above ' + layer.max + ' mm';
    }
    get('at20').textContent = firstAt(20);
    get('at50').textContent = firstAt(50);
  }
  for (const input of [layer, depth, soil]) input.addEventListener('input', update);
  get('reset').addEventListener('click', () => {
    for (const input of [layer, depth, soil]) input.value = input.defaultValue;
    update();
  });
  let expandForPrint = false;
  window.addEventListener('beforeprint', () => {
    expandForPrint = !panel.open;
    panel.open = true;
  });
  window.addEventListener('afterprint', () => {
    if (expandForPrint) panel.open = false;
    expandForPrint = false;
  });
  update();
})();
