;(() => {
  const get = name => document.getElementById('air-' + name);
  const delta = get('delta'), area = get('area'), back = get('return');
  function update() {
    // Two equal openings in series, sharing the buoyancy pressure equally.
    // The two bedrooms are separate, identical idealised loops.
    const dT = delta.valueAsNumber, free = area.valueAsNumber / 10000;
    const density = 1.2, height = 2.40 - .30, coefficient = .60;
    const pressure = density * 9.81 * height * dT / (293.15 + dT);
    const flow = back.checked ? 3600 * coefficient * free * Math.sqrt(pressure / density) : 0;
    const power = .33 * flow * dT;
    get('gap').textContent = dT + ' °C';
    get('area-value').textContent = area.value + ' cm²';
    delta.setAttribute('aria-valuetext',get('gap').textContent);
    area.setAttribute('aria-valuetext',get('area-value').textContent);
    get('hall').textContent = (20 + dT) + ' °C';
    get('watts').textContent = Math.round(power) + ' W';
    get('volume').textContent = flow.toFixed(1) + ' m³/h';
    get('paths').style.display = flow ? '' : 'none';
    get('reading').textContent = !back.checked
      ? 'A blocked return breaks the loop. The example assumes no other leakage.'
      : !dT ? 'The air temperatures are equal. There is no buoyancy to drive the loop.'
      : 'About ' + Math.round(2*power) + ' W shared in total. Only ' + pressure.toFixed(2) + ' Pa drives each loop.';
  }
  for(const control of [delta,area,back])control.oninput=update;
  get('reset').onclick=()=>{
    delta.value=delta.defaultValue;
    area.value=area.defaultValue;
    back.checked=true;
    update();
  };
  get('plan').onclick=()=>{
    const layer=document.querySelector('[data-layer="airflow"]');
    if(layer.getAttribute('aria-pressed')!=='true')layer.click();
  };
  update();
})();
