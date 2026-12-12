;(() => {
  const study = document.getElementById('backup-study');
  if (!study) return;
  const diagram = study.querySelector('#backup-paths');
  const reading = study.querySelector('#backup-reading');
  const buttons = study.querySelectorAll('[data-backup]');
  const scenarios = {
    sun: {
      paths: ['pv', 'battery', 'output', 'essential', 'water'],
      status: {pv: 'Generating', battery: 'Charging', inverter: 'Solar + charge', transfer: 'Inverter', essential: 'Supplied', water: 'Surplus only'},
      note: reading.textContent
    },
    battery: {
      paths: ['battery', 'output', 'essential'],
      status: {battery: 'Discharging', inverter: 'Battery supply', transfer: 'Inverter', essential: 'Supplied'},
      note: 'With no sunshine, the battery supplies essentials through the inverter until its reserve limit. Water heating stays off. The generator needs a manual start.'
    },
    charge: {
      paths: ['charge', 'battery', 'output', 'essential'],
      status: {gen: 'Running', battery: 'Charging', inverter: 'Limited charge', transfer: 'Inverter', essential: 'Supplied'},
      note: 'A compatible inverter passes generator power to essentials. Charging uses only the remaining capacity and pauses if demand rises. The independent bypass stays isolated.'
    },
    bypass: {
      paths: ['bypass', 'essential'],
      status: {gen: 'Running', transfer: 'Generator', essential: 'Supplied'},
      note: 'If the inverter or battery fails, the generator can supply essentials through the independent transfer path. The whole solar and battery system stays isolated. Charging and electric water heating are off.'
    },
    off: {
      paths: [],
      status: {},
      note: 'With no available source, powered circulation, lights and pumps stop. The wood heater must remain safe even if the generator never starts.'
    }
  };
  const idle = {pv: 'No sun', battery: 'Unavailable', gen: 'Off', inverter: 'Off', transfer: 'Isolated', essential: 'Off', water: 'Shed'};
  buttons.forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.backup;
    const mode = scenarios[key];
    buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    diagram.dataset.state = key;
    diagram.querySelector('#backup-scenario').textContent = button.textContent.toUpperCase();
    diagram.querySelectorAll('[data-path]').forEach(path => path.classList.toggle('bp-on', mode.paths.includes(path.dataset.path)));
    diagram.querySelectorAll('[data-device]').forEach(node => {
      const name = node.dataset.device;
      const blocked = key === 'bypass' && ['pv', 'inverter', 'battery'].includes(name);
      node.classList.toggle('bp-blocked', blocked);
      node.classList.toggle('bp-on', Boolean(mode.status[name]));
      node.querySelector('.bp-status').textContent = blocked ? 'Isolated' : mode.status[name] || idle[name];
    });
    diagram.querySelector('#backup-desc').textContent = reading.textContent = mode.note;
  }));
})();
