// Offline representations of the controls instantiated by the Rust backends.
// Listeners stay on the rendered children, so replacing a sample releases its state.
function previewControl(host, name, os) {
  const handled = [
    'Button',
    'Label',
    'TextBox',
    'TextArea',
    'PasswordBox',
    'Checkbox',
    'RadioButton',
    'ComboBox',
    'Slider',
    'Toggle',
    'ProgressBar',
    'DatePicker',
    'ColorPicker',
  ];
  if (!handled.includes(name)) return false;
  const arrow = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4 3 3 3-3"/></svg>';
  const output = '<output class="native-feedback" aria-live="polite"></output>';
  const button = (text, extra = '') =>
    '<button type="button" class="native-button" ' + extra + '>' + text + '</button>';
  const samples = {
    Button: button('Save') + '<output class="native-feedback" aria-live="polite">No clicks yet</output>',
    Label: '<span class="native-label">Ready</span>',
    TextBox: '<input class="native-field" aria-label="Text" value="Example">',
    TextArea:
      '<textarea class="native-field native-textarea" aria-label="Notes" spellcheck="false">Notes</textarea>',
    PasswordBox:
      '<input class="native-field" type="password" autocomplete="off" value="example" aria-label="Sample password">',
    Checkbox:
      '<label class="native-choice"><input type="checkbox" checked><span>Autosave</span></label>' + output,
    RadioButton:
      '<div class="native-radio-group" role="group" aria-label="Theme"><label class="native-choice"><input type="radio" name="preview-theme" checked value="Light"><span>Light</span></label><label class="native-choice"><input type="radio" name="preview-theme" value="Dark"><span>Dark</span></label></div>' +
      output,
    ComboBox:
      os === 'macos'
        ? '<div class="native-combo"><input class="native-field" role="combobox" aria-label="Method" aria-expanded="false" aria-controls="native-choices" aria-autocomplete="list" value="GET"><button type="button" class="native-combo-arrow" aria-label="Show methods" tabindex="-1">' +
          arrow +
          '</button><div id="native-choices" class="native-options" role="listbox" aria-label="Methods" hidden>' +
          ['GET', 'POST', 'PATCH']
            .map(
              (x) =>
                '<button type="button" role="option" aria-selected="' +
                (x === 'GET') +
                '">' +
                x +
                '</button>',
            )
            .join('') +
          '</div></div>' +
          output
        : '<select class="native-select" aria-label="Method"><option>GET</option><option>POST</option><option>PATCH</option></select>' +
          output,
    Slider:
      '<div class="native-slider" style="--value:65%;--fraction:.65"><input type="range" min="0" max="100" value="65" aria-label="Level">' +
      (os === 'linux'
        ? '<output class="native-scale-value">65</output></div>'
        : '</div><output class="native-feedback">65</output>'),
    Toggle: button('Sync', 'aria-pressed="true"') + output,
    ProgressBar:
      '<progress class="native-progress" max="100" value="65" aria-label="Progress"></progress><div class="native-helper">' +
      button('Advance') +
      '<output class="native-feedback" aria-live="polite">65%</output></div>',
    DatePicker:
      os === 'linux'
        ? '<div class="native-calendar"><output class="native-date-label" aria-live="polite"></output><div class="native-calendar-frame"><div class="native-calendar-heading"><button type="button" data-month="-1" aria-label="Previous month">' +
          arrow +
          '</button><span class="native-calendar-month"></span><button type="button" data-month="1" aria-label="Next month">' +
          arrow +
          '</button><button type="button" data-year="-1" aria-label="Previous year">' +
          arrow +
          '</button><span class="native-calendar-year"></span><button type="button" data-year="1" aria-label="Next year">' +
          arrow +
          '</button></div><div class="native-calendar-week">' +
          ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((x) => '<span>' + x + '</span>').join('') +
          '</div><div class="native-calendar-days" role="group" aria-label="Days"></div></div></div>'
        : '<div class="native-date">' +
          (os === 'windows' ? '<input type="checkbox" checked aria-label="Date enabled">' : '') +
          '<input class="native-date-field" type="text" inputmode="numeric" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" aria-label="Date, year-month-day" value="2026-05-12">' +
          (os === 'macos'
            ? '<div class="native-date-step"><button type="button" data-step="1" aria-label="Next day">' +
              arrow +
              '</button><button type="button" data-step="-1" aria-label="Previous day">' +
              arrow +
              '</button></div>'
            : '<label class="native-date-popup">' +
              arrow +
              '<input type="date" value="2026-05-12" aria-label="Choose calendar date"></label>') +
          '</div>' +
          output,
    ColorPicker:
      (os === 'windows'
        ? button('Choose color', 'aria-expanded="false"')
        : '<button type="button" class="native-button native-color-well" aria-label="Choose color" aria-expanded="false"><span style="background:#265b99"></span></button>') +
      '<div class="native-color-options" role="group" aria-label="Color choices" hidden>' +
      ['#265b99', '#35844b', '#b3423a', '#9856a6', '#cf9427', '#202020']
        .map(
          (c, i) =>
            '<button type="button" aria-label="' +
            ['Blue', 'Green', 'Red', 'Purple', 'Gold', 'Black'][i] +
            '" data-color="' +
            c +
            '" style="background:' +
            c +
            '"></button>',
        )
        .join('') +
      '<label>Custom <input type="color" value="#265b99" aria-label="Custom color"></label></div>' +
      output,
  };
  host.innerHTML = samples[name];
  const subject = host.firstElementChild;
  const feedback = host.querySelector('.native-feedback');
  const announce = (text) => {
    if (feedback) feedback.textContent = text;
  };
  if (name === 'Button') {
    let count = 0;
    subject.addEventListener('click', () =>
      announce('Saved ' + ++count + (count === 1 ? ' time' : ' times')),
    );
  }
  if (name === 'Toggle')
    subject.addEventListener('click', () => {
      const on = subject.getAttribute('aria-pressed') !== 'true';
      subject.setAttribute('aria-pressed', on);
      announce(on ? 'Sync on' : 'Sync off');
    });
  if (name === 'Checkbox')
    subject
      .querySelector('input')
      .addEventListener('change', (e) => announce(e.target.checked ? 'Autosave on' : 'Autosave off'));
  if (name === 'RadioButton')
    subject
      .querySelectorAll('input')
      .forEach((input) => input.addEventListener('change', () => announce(input.value + ' selected')));
  if (name === 'ComboBox') {
    if (os !== 'macos') subject.addEventListener('change', () => announce(subject.value + ' selected'));
    else {
      const field = subject.querySelector('input'),
        list = subject.querySelector('[role=listbox]');
      const open = (state) => {
        list.hidden = !state;
        field.setAttribute('aria-expanded', state);
      };
      subject.querySelector('.native-combo-arrow').addEventListener('click', () => {
        open(list.hidden);
        field.focus();
      });
      list.querySelectorAll('button').forEach((option) =>
        option.addEventListener('click', () => {
          field.value = option.textContent;
          list.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', x === option));
          open(false);
          field.focus();
          announce(field.value + ' selected');
        }),
      );
      field.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') open(false);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          open(true);
          list.querySelector('button').focus();
        }
      });
      list.addEventListener('keydown', (e) => {
        const options = [...list.children],
          i = options.indexOf(document.activeElement);
        if (e.key === 'Escape') {
          open(false);
          field.focus();
        }
        if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
          e.preventDefault();
          options[(i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length].focus();
        }
      });
      subject.addEventListener('focusout', (e) => {
        if (!subject.contains(e.relatedTarget)) open(false);
      });
    }
  }
  if (name === 'Slider')
    subject.querySelector('input').addEventListener('input', (e) => {
      subject.style.setProperty('--value', e.target.value + '%');
      subject.style.setProperty('--fraction', e.target.value / 100);
      host.querySelector('output').value = e.target.value;
    });
  if (name === 'ProgressBar')
    host.querySelector('button').addEventListener('click', () => {
      subject.value = subject.value === 100 ? 0 : Math.min(100, subject.value + 10);
      announce(subject.value + '%');
    });
  if (name === 'ColorPicker') {
    const palette = host.querySelector('.native-color-options');
    const custom = palette.querySelector('input');
    function closePalette(focus = false) {
      palette.hidden = true;
      subject.setAttribute('aria-expanded', 'false');
      if (focus) subject.focus();
    }
    function chooseColor(color, label) {
      const swatch = subject.querySelector('span');
      if (swatch) swatch.style.background = color;
      custom.value = color;
      announce((label ? label + ' · ' : '') + color);
    }
    subject.addEventListener('click', () => {
      palette.hidden = !palette.hidden;
      subject.setAttribute('aria-expanded', !palette.hidden);
      if (!palette.hidden) palette.querySelector('button').focus();
    });
    subject.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closePalette();
    });
    palette.querySelectorAll('button').forEach((choice) =>
      choice.addEventListener('click', () => {
        chooseColor(choice.dataset.color, choice.getAttribute('aria-label'));
        closePalette(true);
      }),
    );
    custom.addEventListener('input', () => chooseColor(custom.value));
    custom.addEventListener('change', () => closePalette(true));
    palette.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closePalette(true);
    });
    palette.addEventListener('focusout', (e) => {
      // A system color chooser can temporarily move focus outside the document.
      if (
        (!e.relatedTarget && e.target !== custom) ||
        (e.relatedTarget && !palette.contains(e.relatedTarget) && e.relatedTarget !== subject)
      )
        closePalette();
    });
  }
  if (name === 'DatePicker') {
    if (os === 'linux') {
      let year = 2026,
        month = 4,
        selected = '2026-05-12';
      const days = subject.querySelector('.native-calendar-days');
      const dateKey = (date) => date.toISOString().slice(0, 10);
      function selectDate(date, focus = false) {
        selected = dateKey(date);
        year = date.getUTCFullYear();
        month = date.getUTCMonth();
        render();
        if (focus) days.querySelector('[data-date="' + selected + '"]').focus();
      }
      function moveMonth(delta, deltaYear = 0) {
        const next = new Date(Date.UTC(year + deltaYear, month + delta, 1));
        if (next.getUTCFullYear() < 1 || next.getUTCFullYear() > 9999) return;
        const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
        next.setUTCDate(Math.min(Number(selected.slice(8)), lastDay));
        selectDate(next);
      }
      function render() {
        subject.querySelector('.native-date-label').textContent = selected;
        subject.querySelector('.native-calendar-month').textContent = new Date(
          Date.UTC(year, month, 1),
        ).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
        subject.querySelector('.native-calendar-year').textContent = year;
        const offset = new Date(Date.UTC(year, month, 1)).getUTCDay();
        days.innerHTML = Array.from({ length: 42 }, (_, i) => {
          const date = new Date(Date.UTC(year, month, i - offset + 1));
          const key = dateKey(date);
          return (
            '<button type="button" data-date="' +
            key +
            '" class="' +
            (date.getUTCMonth() === month ? '' : 'native-calendar-adjacent') +
            '" tabindex="' +
            (key === selected ? '0' : '-1') +
            '" aria-label="' +
            key +
            '" aria-pressed="' +
            (key === selected) +
            '">' +
            date.getUTCDate() +
            '</button>'
          );
        }).join('');
        days
          .querySelectorAll('button')
          .forEach((day) =>
            day.addEventListener('click', () => selectDate(new Date(day.dataset.date), true)),
          );
      }
      subject
        .querySelectorAll('[data-month]')
        .forEach((b) => b.addEventListener('click', () => moveMonth(Number(b.dataset.month))));
      subject
        .querySelectorAll('[data-year]')
        .forEach((b) => b.addEventListener('click', () => moveMonth(0, Number(b.dataset.year))));
      days.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
        if (!e.target.dataset.date) return;
        e.preventDefault();
        const date = new Date(e.target.dataset.date);
        if (e.key === 'Home') date.setUTCFullYear(year, month, 1);
        else if (e.key === 'End') date.setUTCFullYear(year, month + 1, 0);
        else
          date.setUTCDate(
            date.getUTCDate() + { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key],
          );
        const next = days.querySelector('[data-date="' + dateKey(date) + '"]');
        if (next) {
          days.querySelectorAll('button').forEach((day) => (day.tabIndex = day === next ? 0 : -1));
          next.focus();
        } else selectDate(date, true);
      });
      render();
    } else {
      const field = subject.querySelector('.native-date-field');
      const check = subject.querySelector('[type=checkbox]');
      const popup = subject.querySelector('[type=date]');
      function validDate(value) {
        return (
          /^\d{4}-\d{2}-\d{2}$/.test(value) &&
          !Number.isNaN(Date.parse(value)) &&
          new Date(value).toISOString().slice(0, 10) === value
        );
      }
      if (check)
        check.addEventListener('change', () => {
          field.disabled = !check.checked;
          if (popup) popup.disabled = !check.checked;
          announce(check.checked ? field.value : 'No date');
        });
      field.addEventListener('input', () => {
        const valid = validDate(field.value);
        field.setCustomValidity(valid ? '' : 'Enter a valid date as yyyy-MM-dd.');
        field.setAttribute('aria-invalid', !valid);
        if (valid && popup) popup.value = field.value;
      });
      field.addEventListener('change', () =>
        announce(validDate(field.value) ? field.value : 'Enter a valid date as yyyy-MM-dd.'),
      );
      if (popup)
        popup.addEventListener('change', () => {
          field.value = popup.value;
          field.setCustomValidity('');
          field.setAttribute('aria-invalid', 'false');
          announce(field.value);
        });
      subject.querySelectorAll('[data-step]').forEach((b) =>
        b.addEventListener('click', () => {
          const date = new Date(validDate(field.value) ? field.value : '2026-05-12');
          date.setUTCDate(date.getUTCDate() + Number(b.dataset.step));
          const value = date.toISOString().slice(0, 10);
          if (value.length === 10) {
            field.value = value;
            field.setCustomValidity('');
            field.setAttribute('aria-invalid', 'false');
            announce(field.value);
          }
        }),
      );
    }
  }
  return true;
}
