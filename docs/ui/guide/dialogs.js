function dialogTitle(name, os) {
  const win = os === 'windows';
  const titles = {
    OpenFile: 'Open file',
    SaveFile: win ? 'Save As' : 'Save file',
    FolderDialog: win ? 'Browse For Folder' : 'Choose folder',
    Alert: 'Changes saved',
    Confirm: 'Save changes?',
    PrintDialog: 'Print',
    ColorDialog: win ? 'Color' : 'Select color',
    FontDialog: win ? 'Font' : 'Choose font',
  };
  return titles[name];
}

// Local simulations of the system dialogs used by the Rust backends.
// No file access, printing, browser color panels, or native dialogs occur here.
function previewDialog(host, name, os) {
  const win = os === 'windows',
    mac = os === 'macos';
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const icons = {
    folder: '<path d="M2 5h7l2 2h11v13H2z" fill="#eac268" stroke="#a58135"/>',
    file: '<path d="M6 2h8l5 5v15H6z" fill="white" stroke="#82929c"/><path d="M14 2v6h5M9 12h7M9 16h7" fill="none" stroke="#82929c"/>',
    info: '<circle cx="12" cy="12" r="10" fill="#2877b7"/><path d="M12 10v8M12 6v1" stroke="white" stroke-width="2.5"/>',
    question:
      '<circle cx="12" cy="12" r="10" fill="#2877b7"/><path d="M9 8a3 3 0 1 1 4 3c-1 .5-1 1-1 3M12 17v1" fill="none" stroke="white" stroke-width="2"/>',
    app: '<rect x="2" y="2" width="20" height="20" rx="4" fill="#588ac8"/><path d="M7 7v10M17 7l-6 5 6 5" stroke="white" stroke-width="2" fill="none"/>',
  };
  const icon = (kind) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[kind] + '</svg>';
  const button = (label, action, primary = false) =>
    '<button type="button" class="native-button' +
    (primary ? ' primary' : '') +
    '" data-action="' +
    action +
    '">' +
    label +
    '</button>';
  const select = (label, values, extra = '') =>
    '<select class="native-select" aria-label="' +
    label +
    '" ' +
    extra +
    '>' +
    values.map((v, i) => '<option' + (!i ? ' selected' : '') + '>' + v + '</option>').join('') +
    '</select>';
  const field = (label, value, extra = '') =>
    '<input class="native-field" aria-label="' + label + '" value="' + value + '" ' + extra + '>';
  const check = (label, extra = '') =>
    '<label class="dialog-check"><input type="checkbox" ' + extra + '>' + label + '</label>';
  let title = dialogTitle(name, os),
    body = '',
    accept = 'OK',
    cancel = true;
  if (!title) return;
  const fileDialog = ['OpenFile', 'SaveFile', 'FolderDialog'].includes(name);
  if (fileDialog) {
    const folder = name === 'FolderDialog',
      save = name === 'SaveFile';
    accept = !win && !mac ? 'Select' : win && folder ? 'OK' : save ? 'Save' : 'Open';
    if (win && folder) {
      body =
        '<p class="dialog-prompt">Select a folder:</p><div class="folder-tree" role="group" aria-label="Folders"><div class="tree-label">' +
        icon('folder') +
        'Desktop</div><div class="tree-branch"><div class="tree-label">' +
        icon('folder') +
        'This PC</div><div class="tree-branch">' +
        ['Documents', 'Downloads', 'Pictures']
          .map(
            (v, i) =>
              '<button type="button" class="file-row' +
              (!i ? ' selected' : '') +
              '" data-folder="' +
              v +
              '">' +
              icon('folder') +
              v +
              '</button>',
          )
          .join('') +
        '</div></div></div><div class="dialog-row"><span>Folder:</span>' +
        field('Selected folder', 'Documents', 'data-filename') +
        '</div>';
    } else {
      body =
        (save && mac
          ? '<div class="dialog-row"><span>Save As:</span>' +
            field('File name', 'Notes.txt', 'data-filename') +
            '</div>'
          : '') +
        '<div class="dialog-location"><span>' +
        (win ? (save ? 'Save in:' : 'Look in:') : 'Location:') +
        '</span>' +
        select('Location', ['Documents', 'Downloads', 'Pictures'], 'data-location') +
        '</div><div class="file-browser"><div class="file-places">' +
        ['Documents', 'Downloads', 'Pictures']
          .map(
            (v, i) =>
              '<button type="button" class="place' +
              (!i ? ' selected' : '') +
              '" data-place="' +
              v +
              '">' +
              icon('folder') +
              '<span>' +
              v +
              '</span></button>',
          )
          .join('') +
        '</div><div class="file-list" role="group" aria-label="Files"><div class="file-list-heading">Name</div>' +
        (folder ? ['Projects', 'Reports', 'Archive'] : ['Projects', 'Notes.txt', 'Cover.bmp'])
          .map(
            (v, i) =>
              '<button type="button" class="file-row' +
              (i === (folder ? 0 : 1) ? ' selected' : '') +
              '" data-file="' +
              v +
              '" data-is-folder="' +
              (folder || i === 0) +
              '">' +
              icon(folder || i === 0 ? 'folder' : 'file') +
              '<span>' +
              v +
              '</span></button>',
          )
          .join('') +
        '</div></div>' +
        (!mac || !save
          ? '<div class="dialog-row"><span>' +
            (folder ? 'Folder:' : 'File name:') +
            '</span>' +
            field(
              folder ? 'Selected folder' : 'File name',
              folder ? 'Projects' : 'Notes.txt',
              'data-filename',
            ) +
            '</div>'
          : '') +
        (win && !folder
          ? '<div class="dialog-row"><span>' +
            (save ? 'Save as type:' : 'Files of type:') +
            '</span>' +
            select('File type', ['All files (*.*)']) +
            '</div>'
          : '');
    }
  } else if (name === 'Alert' || name === 'Confirm') {
    cancel = name === 'Confirm' && (mac || win);
    accept = name === 'Confirm' ? 'Yes' : 'OK';
    body =
      '<div class="dialog-message">' +
      icon(mac ? 'app' : name === 'Alert' ? 'info' : 'question') +
      '<div><strong>' +
      title +
      '</strong></div></div>';
  } else if (name === 'ColorDialog') {
    const colors = [
      '#ff8080',
      '#ffff80',
      '#80ff80',
      '#00ff80',
      '#80ffff',
      '#0080ff',
      '#ff80c0',
      '#ff80ff',
      '#ff0000',
      '#ffff00',
      '#80ff00',
      '#00ff40',
      '#00ffff',
      '#0080c0',
      '#8080c0',
      '#ff00ff',
      '#804040',
      '#ff8040',
      '#00ff00',
      '#008080',
      '#004080',
      '#8080ff',
      '#800040',
      '#ff0080',
      '#800000',
      '#ff8000',
      '#008000',
      '#008040',
      '#0000ff',
      '#0000a0',
      '#800080',
      '#8000ff',
      '#400000',
      '#804000',
      '#004000',
      '#004040',
      '#000080',
      '#000040',
      '#400040',
      '#400080',
      '#000000',
      '#808000',
      '#808040',
      '#808080',
      '#408080',
      '#c0c0c0',
      '#400040',
      '#ffffff',
    ];
    body = mac
      ? '<div class="dialog-message">' +
        icon('app') +
        '<strong>' +
        title +
        '</strong></div><button type="button" class="color-well" aria-label="Show color choices" aria-expanded="false"><span style="background:#000000"></span></button><div class="color-palette" hidden>'
      : '<div class="color-palette">' + (win ? '<p>Basic colors:</p>' : '');
    body +=
      '<div class="color-grid">' +
      colors
        .map(
          (c, i) =>
            '<button type="button" class="color-swatch' +
            (i === 40 ? ' chosen' : '') +
            '" style="--swatch:' +
            c +
            '" data-color="' +
            c +
            '" aria-label="' +
            c +
            '" aria-pressed="' +
            (i === 40) +
            '"></button>',
        )
        .join('') +
      '</div></div>';
    if (win)
      body +=
        '<p>Custom colors:</p><div class="custom-colors">' +
        Array.from(
          { length: 16 },
          (_, i) =>
            '<button type="button" data-custom-color="#000000" aria-label="Custom color ' +
            (i + 1) +
            '" style="background:#000000"></button>',
        ).join('') +
        '</div><button type="button" class="native-button add-custom-color">Add to Custom Colors</button>';
    if (win) {
      body =
        '<div class="color-layout"><div>' +
        body +
        '</div><div class="color-mixer">' +
        '<button type="button" class="color-spectrum" aria-label="Color spectrum; use arrow keys to adjust hue and saturation"><span></span></button>' +
        '<label class="color-lightness">Luminance<input type="range" min="0" max="100" value="50" data-lightness aria-label="Luminance"></label>' +
        '<div class="color-channels">' +
        ['Hue', 'Red', 'Sat', 'Green', 'Lum', 'Blue']
          .map(
            (label) =>
              '<label>' +
              label +
              ':' +
              field(
                label,
                label === 'Lum' ? '120' : '0',
                'type="number" min="0" max="' +
                  (['Hue', 'Sat', 'Lum'].includes(label) ? '240' : '255') +
                  '" data-channel="' +
                  label +
                  '"',
              ) +
              '</label>',
          )
          .join('') +
        '</div></div></div>';
    }
    body +=
      '<div class="dialog-row color-values"><span>HTML:</span>' +
      field('Color hexadecimal', '#000000', 'data-color-text maxlength="7"') +
      '<span class="chosen-color" style="background:#000000"></span></div>';
    accept = mac || win ? 'OK' : 'Select';
  } else if (name === 'FontDialog') {
    const families = win
      ? ['Segoe UI', 'Arial', 'Calibri', 'Consolas', 'Georgia', 'Times New Roman']
      : mac
        ? ['Helvetica', 'Arial', 'Georgia', 'Menlo', 'Times New Roman']
        : ['Sans', 'DejaVu Sans', 'DejaVu Serif', 'Liberation Sans', 'Monospace'];
    body =
      (mac ? '<div class="dialog-message">' + icon('app') + '<strong>' + title + '</strong></div>' : '') +
      '<div class="font-controls"><label>Font:' +
      select('Font family', families, 'data-font-family ' + (!mac ? 'size="4"' : '')) +
      '</label>' +
      (!mac
        ? '<label>Font style:' +
          select('Font style', ['Regular', 'Italic', 'Bold', 'Bold Italic'], 'data-font-style size="4"') +
          '</label>'
        : '') +
      '<label>Size:' +
      field('Font size', mac ? '13' : '12', 'type="number" min="1" max="96" data-font-size') +
      '</label></div>';
    if (win || mac)
      body +=
        '<div class="font-effects">' +
        (mac ? check('Bold', 'data-bold') : check('Strikeout', 'data-strike')) +
        check(mac ? 'Italic' : 'Underline', mac ? 'data-italic' : 'data-underline') +
        '</div>';
    if (!mac)
      body +=
        '<fieldset class="font-sample"><legend>Sample</legend><span data-font-sample>AaBbYyZz</span></fieldset>';
    accept = win || mac ? 'OK' : 'Select';
  } else if (name === 'PrintDialog') {
    if (win) {
      body = '<fieldset class="printer-group"><legend>Printer</legend><div class="dialog-row"><span>Name:</span>' +
        select('Printer', ['Microsoft Print to PDF', 'Default printer'], 'data-printer') +
        '</div><div class="printer-status"><span>Status:</span> Ready</div><div class="printer-status"><span>Where:</span> Local</div></fieldset>';
    } else if (mac) {
      body = '<div class="print-sheet" aria-hidden="true"></div><div class="dialog-row"><span>Printer:</span>' +
        select('Printer', ['Default printer', 'Save as PDF'], 'data-printer') + '</div>';
    } else {
      body = '<div class="printer-list"><strong>Printer</strong>' +
        select('Printer', ['Print to File', 'Default printer'], 'data-printer size="2"') + '</div>';
    }
    body += '<div class="print-options"><fieldset><legend>Page range</legend><label class="dialog-check"><input type="radio" name="preview-pages" value="all" checked> All</label><label class="dialog-check"><input type="radio" name="preview-pages" value="pages" ' +
      (win ? 'disabled' : '') +
      '> Pages</label>' +
      field('Page range', '1', 'data-pages disabled') +
      '</fieldset><fieldset><legend>Copies</legend><label class="copies-label">Number of copies:' +
      field('Number of copies', '1', 'type="number" min="1" max="99" data-copies') +
      '</label>' +
      check('Collate', 'checked') +
      '</fieldset></div>';
    accept = win ? 'OK' : 'Print';
  }
  const alertAccessory = mac && ['Alert', 'Confirm', 'ColorDialog', 'FontDialog'].includes(name);
  const cancelButton = cancel ? button('Cancel', 'cancel') : '';
  const primary = button(accept, 'accept', true);
  let actions = win ? primary + cancelButton : cancelButton + primary;
  if (name === 'Confirm') {
    actions = win
      ? button('Yes', 'accept') + button('No', 'no', true) + cancelButton
      : cancelButton + button('No', 'no') + primary;
  }
  const caption = win && name === 'Confirm' ? 'Confirm' : win && name === 'Alert' ? 'Information' : title;
  host.innerHTML =
    '<div class="dialog dialog-' +
    name +
    (alertAccessory ? ' dialog-accessory' : '') +
    '" role="group" aria-label="' +
    escape(title) +
    ' preview">' +
    (!alertAccessory ? titleBar(caption, os, true) : '') +
    '<form class="dialog-form"><div class="dialog-content">' +
    body +
    '</div><div class="dialog-actions">' +
    actions +
    '</div></form><div class="dialog-result" hidden><output aria-live="polite"></output>' +
    button('Try again', 'reset') +
    '</div></div>';
  const dialog = host.querySelector('.dialog'),
    form = dialog.querySelector('form');
  const q = (s) => dialog.querySelector(s),
    all = (s) => dialog.querySelectorAll(s);
  function finish(action) {
    let value = '';
    if (action === 'accept') {
      if (!form.reportValidity()) return;
      if (fileDialog) {
        value = q('[data-filename]').value.trim();
        if (!value) {
          q('[data-filename]').focus();
          return;
        }
      }
      if (name === 'ColorDialog') value = q('[data-color-text]').value;
      if (name === 'FontDialog') {
        const style =
          q('[data-font-style]')?.value ||
          [q('[data-bold]')?.checked ? 'Bold' : '', q('[data-italic]')?.checked ? 'Italic' : '']
            .filter(Boolean)
            .join(' ');
        value =
          q('[data-font-family]').value +
          ' · ' +
          q('[data-font-size]').value +
          ' pt' +
          (style ? ' · ' + style : '');
      }
      if (name === 'PrintDialog') {
        const copies = q('[data-copies]').value;
        value = q('[data-printer]').value + ' · ' + copies + (copies === '1' ? ' copy' : ' copies');
      }
    }
    form.hidden = true;
    q('.dialog-result').hidden = false;
    q('output').textContent =
      action === 'cancel'
        ? 'Canceled'
        : action === 'no'
          ? 'No selected'
          : name === 'Confirm'
            ? 'Yes selected'
            : name === 'Alert'
              ? 'Acknowledged'
              : 'Selected' + (value ? ' · ' + value : '');
    q('[data-action=reset]').focus();
  }
  all('[data-action]').forEach((el) =>
    el.addEventListener('click', () =>
      el.dataset.action === 'reset' ? previewDialog(host, name, os) : finish(el.dataset.action),
    ),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    finish(win && name === 'Confirm' ? 'no' : 'accept');
  });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      finish('cancel');
    }
  });
  all('[data-file],[data-folder]').forEach((el) =>
    el.addEventListener('click', () => {
      all('.file-row').forEach((row) => row.classList.remove('selected'));
      el.classList.add('selected');
      q('[data-filename]').value = el.dataset.file || el.dataset.folder;
    }),
  );
  function place(value) {
    all('[data-place]').forEach((el) => el.classList.toggle('selected', el.dataset.place === value));
    if (q('[data-location]')) q('[data-location]').value = value;
    if (name === 'FolderDialog') {
      q('[data-filename]').value = value;
      all('.file-row').forEach((row) => row.classList.remove('selected'));
    }
  }
  all('[data-place]').forEach((el) => el.addEventListener('click', () => place(el.dataset.place)));
  q('[data-location]')?.addEventListener('change', (e) => place(e.target.value));
  function color(value) {
    if (!/^#[0-9a-f]{6}$/i.test(value)) return;
    q('[data-color-text]').value = value;
    q('[data-color-text]').setCustomValidity('');
    q('.chosen-color').style.background = value;
    if (q('.color-well span')) q('.color-well span').style.background = value;
    all('[data-color]').forEach((el) => {
      const chosen = el.dataset.color.toLowerCase() === value.toLowerCase();
      el.classList.toggle('chosen', chosen);
      el.setAttribute('aria-pressed', String(chosen));
    });
    if (win) {
      const rgb = [1, 3, 5].map((start) => parseInt(value.slice(start, start + 2), 16));
      ['Red', 'Green', 'Blue'].forEach((channel, i) => (q('[data-channel=' + channel + ']').value = rgb[i]));
      const [r, g, b] = rgb.map((c) => c / 255),
        max = Math.max(r, g, b),
        min = Math.min(r, g, b),
        delta = max - min;
      const light = (max + min) / 2;
      const sat = delta === 0 ? 0 : delta / (1 - Math.abs(2 * light - 1));
      const hue =
        delta === 0
          ? 0
          : ((max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60 +
              360) %
            360;
      q('[data-channel=Hue]').value = Math.round((hue / 360) * 240);
      q('[data-channel=Sat]').value = Math.round(sat * 240);
      q('[data-channel=Lum]').value = Math.round(light * 240);
      q('[data-lightness]').value = Math.round(light * 100);
      q('.color-spectrum span').style.left = (hue / 360) * 100 + '%';
      q('.color-spectrum span').style.top = (1 - sat) * 100 + '%';
    }
  }
  function hslColor(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(1, s));
    l = Math.max(0, Math.min(1, l));
    const chroma = (1 - Math.abs(2 * l - 1)) * s,
      x = chroma * (1 - Math.abs(((h / 60) % 2) - 1)),
      m = l - chroma / 2;
    const rgb =
      h < 60
        ? [chroma, x, 0]
        : h < 120
          ? [x, chroma, 0]
          : h < 180
            ? [0, chroma, x]
            : h < 240
              ? [0, x, chroma]
              : h < 300
                ? [x, 0, chroma]
                : [chroma, 0, x];
    color(
      '#' +
        rgb
          .map((c) =>
            Math.round((c + m) * 255)
              .toString(16)
              .padStart(2, '0'),
          )
          .join(''),
    );
  }
  all('[data-channel]').forEach((el) =>
    el.addEventListener('input', () => {
      if (['Red', 'Green', 'Blue'].includes(el.dataset.channel)) {
        color(
          '#' +
            ['Red', 'Green', 'Blue']
              .map((c) =>
                Math.round(Math.max(0, Math.min(255, Number(q('[data-channel=' + c + ']').value))))
                  .toString(16)
                  .padStart(2, '0'),
              )
              .join(''),
        );
      } else
        hslColor(
          (Number(q('[data-channel=Hue]').value) / 240) * 360,
          Number(q('[data-channel=Sat]').value) / 240,
          Number(q('[data-channel=Lum]').value) / 240,
        );
    }),
  );
  q('[data-lightness]')?.addEventListener('input', (e) =>
    hslColor(
      (Number(q('[data-channel=Hue]').value) / 240) * 360,
      Number(q('[data-channel=Sat]').value) / 240,
      Number(e.target.value) / 100,
    ),
  );
  q('.color-spectrum')?.addEventListener('click', (e) => {
    const bounds = e.currentTarget.getBoundingClientRect();
    hslColor(
      Math.min(359, Math.max(0, ((e.clientX - bounds.left) / bounds.width) * 360)),
      Math.max(0, Math.min(1, 1 - (e.clientY - bounds.top) / bounds.height)),
      0.5,
    );
  });
  q('.color-spectrum')?.addEventListener('keydown', (e) => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    let h = (Number(q('[data-channel=Hue]').value) / 240) * 360,
      s = Number(q('[data-channel=Sat]').value) / 240;
    h = (h + (e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0) + 360) % 360;
    s = Math.max(0, Math.min(1, s + (e.key === 'ArrowUp' ? 0.05 : e.key === 'ArrowDown' ? -0.05 : 0)));
    hslColor(h, s, 0.5);
  });
  all('[data-color]').forEach((el) => el.addEventListener('click', () => color(el.dataset.color)));
  let customIndex = 0;
  all('[data-custom-color]').forEach((el) =>
    el.addEventListener('click', () => color(el.dataset.customColor)),
  );
  q('.add-custom-color')?.addEventListener('click', () => {
    const value = q('[data-color-text]').value;
    if (!q('[data-color-text]').reportValidity()) return;
    const target = all('[data-custom-color]')[customIndex++ % 16];
    target.dataset.customColor = value;
    target.style.background = value;
    target.setAttribute('aria-label', 'Custom color ' + customIndex + ' ' + value);
  });
  q('[data-color-text]')?.addEventListener('input', (e) => {
    color(e.target.value);
    e.target.setCustomValidity(
      /^#[0-9a-f]{6}$/i.test(e.target.value) ? '' : 'Use a six-digit hexadecimal color, such as #2557b7.',
    );
  });
  q('.color-well')?.addEventListener('click', () => {
    const palette = q('.color-palette');
    palette.hidden = !palette.hidden;
    q('.color-well').setAttribute('aria-expanded', String(!palette.hidden));
  });
  function font() {
    const sample = q('[data-font-sample]');
    if (!sample) return;
    sample.style.fontFamily = q('[data-font-family]').value + ', sans-serif';
    sample.style.fontSize = Math.min(32, Math.max(1, Number(q('[data-font-size]').value))) + 'px';
    const style = q('[data-font-style]')?.value || '';
    sample.style.fontWeight = style.includes('Bold') ? '700' : '400';
    sample.style.fontStyle = style.includes('Italic') ? 'italic' : 'normal';
    sample.style.textDecoration = [
      q('[data-underline]')?.checked ? 'underline' : '',
      q('[data-strike]')?.checked ? 'line-through' : '',
    ].join(' ');
  }
  if (name === 'FontDialog') {
    all('input,select').forEach((el) => el.addEventListener('input', font));
    font();
  }
  all('[name=preview-pages]').forEach((el) =>
    el.addEventListener('change', () => (q('[data-pages]').disabled = el.value !== 'pages')),
  );
  // Simulated title-bar close buttons also cancel the preview.
  all('.window-close').forEach((el) => el.addEventListener('click', () => finish('cancel')));
  if (name === 'ColorDialog') color('#000000');
}
