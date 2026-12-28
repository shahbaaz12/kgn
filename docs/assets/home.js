'use strict';

const scene = document.getElementById('landscape');
const platforms = [...scene.querySelectorAll('[data-os]')];
const backends = {
  windows: 'The Windows app uses Win32.',
  macos: 'The macOS app uses AppKit.',
  linux: 'The Linux app uses GTK 3.'
};
const boxes = [...scene.querySelectorAll('input')];
const count = scene.querySelector('output');
const meter = scene.querySelector('progress');
const reset = document.getElementById('reset');

function update() {
  const packed = boxes.filter(box => box.checked).length;
  count.textContent = packed + ' of ' + boxes.length + ' packed';
  meter.value = packed;
  reset.disabled = packed === 0;
}
for (const button of platforms) {
  button.addEventListener('click', () => {
    scene.dataset.platform = button.dataset.os;
    if (selected === 'slider') renderSnippet();
    document.getElementById('backend').textContent = backends[button.dataset.os];
    platforms.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
  });
}
boxes.forEach(box => box.addEventListener('change', update));
reset.addEventListener('click', () => {
  boxes.forEach(box => box.checked = false);
  update();
});
update();

function enableCopy(button, code) {
  const label = button.querySelector('span');
  const original = label.textContent;
  let timeout;
  function resetLabel() {
    clearTimeout(timeout);
    label.textContent = original;
  }
  button.addEventListener('click', async () => {
    clearTimeout(timeout);
    try {
      const text = code.textContent;
      await navigator.clipboard.writeText(text);
      if (code.textContent !== text) return;
      label.textContent = 'Copied';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(code);
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = 'Selected';
    }
    timeout = setTimeout(resetLabel, 2100);
  });
  return resetLabel;
}
for (const command of document.querySelectorAll('.command')) {
  enableCopy(command.querySelector('button'), command.querySelector('code'));
}

const playground = document.querySelector('.playground');
const choices = playground.querySelectorAll('[data-demo]');
const level = document.getElementById('level');
const autosave = document.getElementById('autosave');
const position = document.getElementById('position');
const saved = document.getElementById('saved');
const snippet = document.getElementById('rust');
const example = document.getElementById('example');
const resetSnippetCopy = enableCopy(document.getElementById('copy-snippet'), snippet);
let selected = 'slider';

// Match the control dimensions in the UI handbook. GTK needs a taller slider.
function demoLines() {
  if (selected === 'checkbox') {
    return [
      'let factory = ui.factory::<Checkbox>();',
      'let area = Rect::new(16, 16, 140, 44);',
      'let item = factory.create(&window, "Autosave", area)?;',
      'item.set_checked(' + autosave.checked + ')?;'
    ];
  }
  if (selected === 'button') {
    return [
      'let factory = ui.factory::<Button>();',
      'let area = Rect::new(16, 16, 152, 44);',
      'let item = factory.create(&window, "Save", area)?;',
      'item.on_click(|| println!("Saved"))?;'
    ];
  }
  const height = scene.dataset.platform === 'linux' ? 42 : 24;
  return [
    'let factory = ui.factory::<Slider>();',
    'let area = Rect::new(16, 16, 212, ' + height + ');',
    'let item = factory.create(&window, "", area)?;',
    'item.set_range(0, 100)?;',
    'item.set_position(' + level.value + ')?;'
  ];
}

function renderSnippet() {
  position.value = level.value;
  const tokens = demoLines().join('\n').split(/("[^"]*"|\blet\b|\b(?:Slider|Button|Checkbox|Rect)\b|\b(?:true|false|\d+)\b)/);
  snippet.replaceChildren(...tokens.map((token, index) => {
    if (index % 2 === 0) return token;
    const span = document.createElement('span');
    if (token.startsWith('"')) span.className = 'string';
    else if (token === 'let') span.className = 'keyword';
    else if (/^[A-Z]/.test(token)) span.className = 'kind';
    else span.className = 'value';
    span.textContent = token;
    return span;
  }));
  resetSnippetCopy();
}

for (const button of choices) {
  button.addEventListener('click', () => {
    selected = button.dataset.demo;
    for (const choice of choices) {
      document.getElementById(choice.getAttribute('aria-controls')).hidden = choice !== button;
      choice.setAttribute('aria-pressed', String(choice === button));
    }
    saved.textContent = '';
    example.href = 'ui/index.html#components/' + selected + '/usage-title';
    renderSnippet();
  });
}
level.addEventListener('input', renderSnippet);
autosave.addEventListener('change', renderSnippet);
document.getElementById('save').addEventListener('click', () => {
  saved.textContent = 'Saved';
});
renderSnippet();
playground.hidden = false;
