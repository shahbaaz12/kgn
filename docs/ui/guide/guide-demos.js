// Small, local illustrations of the guide excerpts. Each render owns its state.
(() => {
  'use strict';
  const titles = {
    lifecycle: 'Lifecycle', state: 'Shared counter', events: 'Event handlers',
    layout: 'Responsive counter', styling: 'Styled counter',
    dialogs: 'Choose a file', accessibility: 'Keyboard counter'
  };
  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function button(text, action) {
    const el = node('button', 'native-button', text);
    el.type = 'button';
    el.addEventListener('click', action);
    return el;
  }
  function status(text) {
    const el = node('div', 'app-status', text);
    el.setAttribute('role', 'status');
    return el;
  }
  function choice(text, checked, action) {
    const wrap = node('label', 'native-choice');
    const input = node('input');
    input.type = 'checkbox'; input.checked = checked;
    input.addEventListener('change', () => action(input.checked));
    wrap.append(input, node('span', '', text));
    return wrap;
  }
  function counter() {
    let count = 0;
    const value = status('Count 0');
    value.classList.add('app-counter-value');
    const up = button('Count up', () => { value.textContent = `Count ${++count}`; });
    const row = node('div', 'guide-counter-row');
    row.append(value, up);
    return { row, up };
  }
  window.previewGuide = function previewGuide(id, host) {
    host.replaceChildren();
    host.classList.add('app-preview', 'guide-preview');
    if (!titles[id]) return;
    const frame = node('div', 'mock-window app-window guide-' + id);
    const bar = node('div', 'native-titlebar');
    bar.append(node('span', '', titles[id]));
    const tools = node('div', 'window-tools');
    ['minimize', 'maximize', 'window-close'].forEach(cls => {
      const icon = node('i', cls);
      icon.setAttribute('aria-hidden', 'true');
      tools.append(icon);
    });
    bar.append(tools);
    const body = node('div', 'app-body');
    frame.append(bar, body); host.append(frame);
    const hint = text => node('p', 'app-hint', text);

    if (id === 'lifecycle') {
      const output = status('The event loop is running.');
      const close = () => {
        // Replacing the window also removes its event handlers.
        const result = node('div', 'guide-closed');
        const reopen = button('Open again', () => { window.previewGuide(id, host); host.querySelector('button')?.focus(); });
        result.append(status('Window resources released'), hint('The cleanup ran once. The event loop has stopped.'), reopen);
        host.replaceChildren(result); reopen.focus();
      };
      const closeTool = button('', close);
      closeTool.className = 'window-close';
      closeTool.setAttribute('aria-label', 'Close preview window');
      tools.lastElementChild.replaceWith(closeTool);
      body.append(hint('Close this window to run its cleanup.'), output, button('Close window', close));
    } else if (id === 'state') {
      body.append(counter().row, hint('The handler updates the shared count and then the label.'));
    } else if (id === 'events') {
      const output = status('Two handlers were registered. The second replaced the first.');
      let run = () => { output.textContent = 'Old handler'; };
      run = () => { output.textContent = 'Current handler'; };
      body.append(button('Run handler', () => run()), output, hint('Each click runs only the current handler.'));
    } else if (id === 'layout') {
      const label = node('label', 'guide-width-control');
      const caption = node('span', '', 'Window width');
      const slider = node('input');
      slider.type = 'range'; slider.min = '240'; slider.max = '460'; slider.value = '400'; slider.step = '10';
      label.append(caption, slider);
      host.prepend(label);
      const count = counter();
      const instruction = hint('Change the width. The row keeps a 12-unit gap and 16-unit padding.');
      const split = node('div', 'guide-counter-split');
      const left = node('div', 'guide-split-pane');
      const right = node('div', 'guide-split-pane');
      const divider = node('div', 'app-divider');
      divider.tabIndex = 0;
      divider.setAttribute('role', 'separator');
      divider.setAttribute('aria-label', 'Resize counter panes');
      divider.setAttribute('aria-orientation', 'vertical');
      let requested = 180, dragStart = 180;
      function resize(next) {
        const width = split.getBoundingClientRect().width;
        const minimum = Math.min(80, Math.max(0, (width - 8) / 2));
        const maximum = Math.max(minimum, width - 8 - minimum);
        requested = Math.max(80, Math.min(400, next));
        // CSS also caps the pane when the browser viewport shrinks.
        left.style.flexBasis = `min(${requested}px, max(calc((100% - 8px) / 2), calc(100% - 88px)))`;
        divider.setAttribute('aria-valuemin', String(Math.round(minimum)));
        divider.setAttribute('aria-valuemax', String(Math.round(maximum)));
        divider.setAttribute('aria-valuenow', String(Math.round(Math.max(minimum, Math.min(maximum, requested)))));
      }
      divider.addEventListener('pointerdown', event => {
        dragStart = requested; divider.guidePointer = event.pointerId;
        divider.focus(); divider.setPointerCapture(event.pointerId); event.preventDefault();
      });
      divider.addEventListener('focus', () => resize(requested));
      divider.addEventListener('pointermove', event => {
        if (divider.hasPointerCapture(event.pointerId)) resize(event.clientX - split.getBoundingClientRect().left);
      });
      divider.addEventListener('pointerup', event => {
        if (divider.hasPointerCapture(event.pointerId)) divider.releasePointerCapture(event.pointerId);
      });
      divider.addEventListener('pointercancel', () => resize(dragStart));
      divider.addEventListener('dblclick', () => resize(180));
      divider.addEventListener('keydown', event => {
        const current = Number(divider.getAttribute('aria-valuenow'));
        const step = event.shiftKey ? 1 : 10;
        if (event.key === 'ArrowLeft') resize(current - step);
        else if (event.key === 'ArrowRight') resize(current + step);
        else if (event.key === 'Home') resize(Number(divider.getAttribute('aria-valuemin')));
        else if (event.key === 'End') resize(Number(divider.getAttribute('aria-valuemax')));
        else if (event.key === 'Escape') {
          resize(dragStart);
          // End the drag so later pointer motion cannot overwrite cancellation.
          if (Number.isInteger(divider.guidePointer) && divider.hasPointerCapture(divider.guidePointer)) divider.releasePointerCapture(divider.guidePointer);
        } else return;
        event.preventDefault();
      });
      split.append(left, divider, right);
      const toggle = choice('Split view', false, checked => {
        if (checked) {
          left.append(count.row.firstElementChild); right.append(count.up);
          count.row.replaceWith(split); resize(requested);
          instruction.textContent = 'Drag the divider or focus it and use Left or Right. Shift moves one unit. Double-click resets it.';
        } else {
          count.row.append(left.firstElementChild, count.up); split.replaceWith(count.row);
          instruction.textContent = 'Change the width. The row keeps a 12-unit gap and 16-unit padding.';
        }
      });
      const update = () => {
        frame.style.width = slider.value + 'px';
        slider.setAttribute('aria-valuetext', slider.value + ' preview units');
        if (split.isConnected) resize(requested);
      };
      slider.addEventListener('input', update); update();
      body.append(count.row, toggle, instruction);
    } else if (id === 'styling') {
      const count = counter();
      const output = status('Preferred button size 152 × 44. Bold text at 15.');
      const toggle = choice('Use the guide’s button styles', true, checked => {
        count.up.classList.toggle('guide-styled-button', checked);
        output.textContent = checked ? 'Preferred button size 152 × 44. Bold text at 15.' : 'Default button size and text.';
      });
      count.up.classList.add('guide-styled-button');
      body.append(count.row, toggle, output);
    } else if (id === 'dialogs') {
      const selected = status('No file selected.');
      const output = status('Choose a sample file. Nothing is read from your computer.');
      function showDialog(title, content, actions, cancelled) {
        const previous = document.activeElement;
        const overlay = node('div', 'app-dialog-overlay');
        const panel = node('div', 'app-dialog');
        panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-label', title);
        const finish = action => {
          action();
          body.inert = false; overlay.remove();
          if (previous?.isConnected) previous.focus();
        };
        const buttons = node('div', 'app-actions');
        actions.forEach(([text, action]) => buttons.append(button(text, () => finish(action))));
        panel.append(node('div', 'app-heading', title));
        if (content) panel.append(content);
        panel.append(buttons);
        panel.addEventListener('keydown', event => {
          if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); finish(cancelled); }
          if (event.key !== 'Tab') return;
          const controls = [...panel.querySelectorAll('select, button')];
          const first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) { last.focus(); event.preventDefault(); }
          else if (!event.shiftKey && document.activeElement === last) { first.focus(); event.preventDefault(); }
        });
        overlay.append(panel); frame.append(overlay); body.inert = true;
        panel.querySelector('select, button').focus();
      }
      function openPicker() {
        const label = node('label', 'app-field');
        const select = node('select', 'native-select');
        ['hello.rs', 'counter.rs', 'notes.txt'].forEach(name => select.append(node('option', '', name)));
        label.append(node('span', '', 'Sample file'), select);
        const cancel = () => { output.textContent = 'Selection cancelled. The previous selection is kept.'; };
        showDialog('Open a document', label, [['Cancel', cancel], ['Open', () => {
          selected.textContent = `Selected ${select.value}`;
          output.textContent = 'A path was returned. No file was read.';
        }]], cancel);
      }
      function confirmSave() {
        const cancel = () => { output.textContent = 'Keep editing'; };
        showDialog('Save your changes?', null, [
          ['Cancel', cancel],
          ['No', () => { output.textContent = 'Continue without saving'; }],
          ['Yes', () => { output.textContent = 'Save requested'; }]
        ], cancel);
      }
      const actions = node('div', 'app-actions');
      actions.append(button('Open a document', openPicker), button('Save changes?', confirmSave));
      body.append(selected, actions, output);
    } else if (id === 'accessibility') {
      const count = counter(); count.up.disabled = true;
      const output = status('Count up is disabled. Enable it to continue.');
      body.append(hint('Use Tab to reach the checkbox, then Space to enable counting. Tab to Count up and press Enter or Space.'),
        choice('Enable counting', false, checked => {
          count.up.disabled = !checked;
          output.textContent = checked ? 'Count up is enabled.' : 'Count up is disabled. The count is kept.';
        }), count.row, output);
    }
  };
})();
