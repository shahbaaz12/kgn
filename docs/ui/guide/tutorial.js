// One app, ten small changes. Programs are also consumed by the offline check script.
function tutorialProgram(step) {
  const imports = [];
  if (step >= 2) imports.push('label::Label');
  if (step >= 3) imports.push('button::Button');
  if (step >= 6) imports.push('text_box::TextBox');
  const lines = [];
  if (imports.length) lines.push('use native_ui::components::{' + imports.join(', ') + '};');
  if (step >= 7) lines.push('use native_ui::layouts::{Layout, vertical::Vertical};');
  lines.push('use native_ui::{AbstractFactory, FactoryProvider' + (step >= 2 ? ', Rect' : '') + (step >= 5 ? ', Component' : '') + '};');
  if (step >= 5) lines.push('use std::rc::Rc;');
  lines.push('', 'fn main() -> native_ui::Result<()> {',
    '    let ui = FactoryProvider::system()?;',
    '    let window = ui.window("Greeting", 400, 200)?;');
  const create = (type, name, caption, rect, shared) => {
    lines.push('    let ' + name + ' = ' + (shared ? 'Rc::new(' : '') + 'ui.factory::<' + type + '>().create(',
      '        &window, "' + caption + '", ' + rect + ',', '    )?' + (shared ? ');' : ';'));
  };
  if (step >= 2) create('Label', step >= 5 ? 'label' : '_label', 'Hello, world!', 'Rect::new(20, 20, 340, 36)', step >= 5);
  if (step >= 6) create('TextBox', 'name', 'Ada', 'Rect::new(20, 64, 340, 32)', true);
  if (step >= 3) create('Button', step >= 4 ? 'button' : '_button', 'Say hello', step >= 6 ? 'Rect::new(20, 108, 140, 36)' : 'Rect::new(20, 76, 140, 36)', step >= 7);
  if (step === 4) lines.push('    button.on_click(|| println!("Hello from the button!"))?;');
  if (step >= 5) {
    lines.push('    let display = Rc::downgrade(&label);');
    if (step >= 6) lines.push('    let input = Rc::downgrade(&name);');
    lines.push('    button.on_click(move || {', '        let Some(display) = display.upgrade() else { return };');
    if (step >= 6) {
      lines.push('        let Some(input) = input.upgrade() else { return };',
        '        let name = match input.text() {',
        '            Ok(text) => text,',
        '            Err(error) => { eprintln!("Read name: {error}"); return; }',
        '        };');
      if (step >= 9) lines.push('        let name = name.trim();',
        '        let greeting = if name.is_empty() {',
        '            "Please enter your name.".to_owned()',
        '        } else {',
        '            format!("Hello, {name}!")',
        '        };');
      else lines.push('        let greeting = format!("Hello, {name}!");');
    }
    lines.push('        if let Err(error) = display.set_text(' + (step >= 6 ? '&greeting' : '"Hello from the button!"') + ') {',
      '            eprintln!("Update greeting: {error}");', '        }', '    })?;');
  }
  if (step >= 7) {
    lines.push('    let column = ui.factory::<Vertical>().layout(12);', '    column.set_padding(20)?;');
    if (step === 7) lines.push('    column.apply(window.client_rect()?, &[&*label, &*name, &*button])?;');
    else lines.push('    window.on_resize(move |area| {',
      '        if let Err(error) = column.apply(area, &[&*label, &*name, &*button]) {',
      '            eprintln!("Arrange controls: {error}");', '        }', '    })?;');
  }
  lines.push('    window.run()', '}');
  return lines.join('\n');
}

function tutorialFeatures(step) {
  return step === 1 ? ['window'] : ['label', ...(step >= 3 ? ['button'] : []),
    ...(step >= 6 ? ['text-box'] : []), ...(step >= 7 ? ['vertical'] : [])];
}

function tutorialDiff(source, previous) {
  const after = source.split('\n'), before = previous ? previous.split('\n') : [];
  const lengths = Array.from({length: before.length + 1}, () => new Uint16Array(after.length + 1));
  for (let i = before.length - 1; i >= 0; i--) for (let j = after.length - 1; j >= 0; j--)
    lengths[i][j] = before[i] === after[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
  const unchanged = new Set();
  let i = 0, j = 0;
  while (i < before.length && j < after.length) {
    if (before[i] === after[j]) { unchanged.add(j); i++; j++; }
    else if (lengths[i + 1][j] >= lengths[i][j + 1]) i++;
    else j++;
  }
  const changed = after.map((_, index) => !unchanged.has(index));
  const visible = new Set();
  changed.forEach((yes, index) => {
    if (yes) for (let k = Math.max(0, index - 2); k <= Math.min(after.length - 1, index + 2); k++) visible.add(k);
  });
  const chunks = [];
  for (let index = 0; index < after.length; index++) {
    if (!visible.has(index)) continue;
    if (index && !visible.has(index - 1)) chunks.push('// … unchanged lines …');
    chunks.push(after[index]);
  }
  return {changed, excerpt: chunks.join('\n')};
}

// Highlight only insertions. Preserve the exact newlines for the Copy action.
function markTutorialLines(code,source,previousSource) {
  const diff = tutorialDiff(source,previousSource);
  code.replaceChildren();
  source.split('\n').forEach((line, i, all) => {
    const span = document.createElement('span');
    span.className = 'tutorial-line' + (line.trim() && diff.changed[i] ? ' tutorial-added' : '');
    span.dataset.lang = 'rust';
    highlight(span, line);
    code.append(span);
    if (i < all.length - 1) code.append('\n');
  });
}

function tutorialPages() {
  const lessons = [
    ['tutorial', 'Open a window', 'Start a greeting app with an empty native window.',
      'Use the <code>hello-native</code> app next to your local <code>kgn-ui</code> folder. If you already made it in Getting started, save a copy of <code>src/main.rs</code> and reuse the folder. Skip the create command below. Replace <code>src/main.rs</code> with the full program on this page. The folder is <code>kgn-ui</code>, the Cargo package is <code>native-ui</code>, and Rust imports use <code>native_ui</code>. Check the <a href="#start/start-prerequisites">platform tools</a> first.',
      'A window titled Greeting opens. Close it to stop the program.'],
    ['tutorial/label', 'Add a label', 'Put the greeting inside the same window.',
      'Import <code>Label</code> and <code>Rect</code>, then create the label before <code>window.run()</code>. Keep the returned control in a variable so it stays alive.',
      'The window shows Hello, world!'],
    ['tutorial/button', 'Add a button', 'Keep the label and add a second control.',
      'Add <code>button</code> to your existing feature list. Create the button below the label. It has no click handler yet.',
      'Both controls are visible. Clicking Say hello does nothing yet.'],
    ['tutorial/click', 'Respond to a click', 'Run a little Rust code when the button is pressed.',
      'Rename <code>_button</code> to <code>button</code> and add <code>on_click</code> before <code>window.run()</code>. The code inside runs later, once per click.',
      'Click Say hello. The terminal prints Hello from the button! The label stays the same.'],
    ['tutorial/update', 'Update the greeting', 'Make the click change the label on screen.',
      'Rename <code>_label</code> to <code>label</code> and wrap it in <code>Rc</code> so the click code can reach it later. The handler keeps a weak reference. <code>upgrade()</code> gets the label if it is still alive. Import <code>Component</code> for <code>set_text</code>. Show a failed update in the terminal.',
      'Click Say hello. The label changes to Hello from the button!'],
    ['tutorial/input', 'Accept a name', 'Read a text box when the button is pressed.',
      'Add <code>text-box</code> to the dependency. Add a <code>TextBox</code> containing Ada. The click handler reads its current text with <code>Component::text</code> and builds a greeting.',
      'Edit Ada to your name and click Say hello. The label greets that name.'],
    ['tutorial/layout', 'Arrange the controls', 'Let a column place the label, name and button.',
      'Add <code>vertical</code> to the dependency. Wrap the button in <code>Rc</code> too. Import <code>Layout</code> and <code>Vertical</code>, then apply the column once to the inside of the window. It gives each control an equal share of the height, with 12 units between them and 20 units around them.',
      'The three controls fill one column. This step arranges them once. Resizing does not run layout again.'],
    ['tutorial/resize', 'Arrange again on resize', 'Keep the column fitted to the window.',
      'Replace the single <code>apply</code> call with <code>on_resize</code>. It calls your code right away with the space inside the window, then on later size changes. Move the column and controls into this handler. The click handler still uses weak references.',
      'Change Window width in the preview or resize the native window. The controls follow the available width.'],
    ['tutorial/validation', 'Handle an empty name', 'Give a useful response to missing input.',
      'Trim spaces before building the greeting. If the name is empty, show “Please enter your name.” in the label. The terminal still shows errors when reading text, changing the label or arranging controls.',
      'Clear the name and click Say hello to see the prompt. Enter a name and click again to recover.'],
    ['tutorial/release', 'Build your app to share', 'Build the same greeting app with release settings.',
      'Keep the program from step 9. Run the release build from <code>hello-native</code>. Build separately for each operating system and processor type you support.',
      'The release executable opens the same greeting app. Test name entry, empty input, keyboard focus, resizing and closing on the destination machine.']
  ];
  return lessons.map(([id, title, intro, instruction, expected], index) => {
    const step = index + 1;
    return { id, group: 'Getting started', title: step + '. ' + title, intro,
      keywords: 'tutorial greeting beginner step ' + step + ' ' + tutorialFeatures(step).join(' ') +
        (step === 9 ? ' validation errors empty input duplicate key E0432 unresolved import no method named set_text' : '') + (step === 10 ? ' deployment release executable' : ''),
      render() {
        const source = tutorialProgram(step);
        const diff = tutorialDiff(source, step > 1 ? tutorialProgram(step - 1) : '');
        return '<div class="tutorial-page"><p class="tutorial-progress">Greeting app · Step ' + step + ' of 10</p>' +
          previewStage() + '<p class="tutorial-simulation">Browser simulation of this step. Run the Rust program to test native behavior.</p>' +
          '<h2 id="change">' + (step === 10 ? 'Build the release' : 'Make this change') + '</h2><p>' + instruction + '</p>' +
          (step === 1 ? '<p>If you have no app yet, open a terminal in the folder containing <code>kgn-ui</code> and run these commands.</p>' + block('cargo new hello-native --edition 2024\ncd hello-native', 'shell') +
            block('parent/\n  kgn-ui/\n  hello-native/\n    Cargo.toml\n    src/main.rs', 'shell') : '') +
          '<h2 id="dependency">Cargo.toml</h2><p>' + (step === 1 ? 'Add this under <code>[dependencies]</code>. If the entry already exists, merge its features into that entry.' : 'Keep one <code>native-ui</code> dependency. Merge these features into its existing list. Keep any others you use and your actual path.') + '</p>' +
          block('native-ui = { path = "../kgn-ui", features = [' + tutorialFeatures(step).map(f => '"' + f + '"').join(', ') + '] }', 'toml') +
          (step === 10 ? block('cargo build --release', 'shell') +
            '<p>With Cargo’s default output folder, Windows writes <code>target/release/hello-native.exe</code>. macOS and Linux write <code>target/release/hello-native</code>. A custom output folder or <code>--target</code> changes this path. You can package this file in an installer or a macOS app bundle later.</p><p>Check <a href="#platforms">Platform support</a> and <a href="#platforms/platforms-release">release requirements</a> for native runtimes and platform testing.</p>' : step === 1 ? '' :
            '<h2 id="changed-code">Change these parts</h2><p>The nearby lines show where each change goes in the previous program. Lines marked with … are left out here. The full program below has all the code, with new or changed lines highlighted.</p>' + block(diff.excerpt)) +
          '<details class="tutorial-source"' + (step === 1 ? ' open' : '') + '><summary>Full program after this change · src/main.rs</summary>' +
          '<div class="tutorial-full">' + block(source) + '</div></details>' +
          '<h2 id="try">Run and check</h2>' + block(step === 10 ? 'cargo run --release' : 'cargo run', 'shell') +
          '<p><strong>Expected result</strong> · ' + expected + '</p>' +
          (step === 9 ? '<p>If the build fails, check for a <a href="#troubleshooting/troubleshooting-duplicate-key">duplicate dependency</a>, a <a href="#troubleshooting/troubleshooting-imports">missing feature</a> or a <a href="#troubleshooting/troubleshooting-methods">missing trait import</a>.</p>' : '') +
          '</div>';
      },
      ready() {
        // Preserve syntax colors and exact copyable text while marking changed lines.
        const code = document.querySelector('.tutorial-full code');
        markTutorialLines(code,tutorialProgram(step),step > 1 ? tutorialProgram(step-1) : '');
        tutorialPreview(step);
      }
    };
  });
}

function tutorialPreview(step) {
  let name = 'Ada', greeting = 'Hello, world!', output = '', width = 400, closed = false;
  bindPreview((host, reset) => {
    if (reset) { name = 'Ada'; greeting = 'Hello, world!'; output = ''; width = 400; closed = false; }
    host.classList.add('tutorial-preview');
    host.innerHTML = (step >= 8 ? '<label class="tutorial-width">Window width <input type="range" min="260" max="460" step="10" value="' + width + '" aria-label="Window width"><output>' + width + '</output></label>' : '') +
      '<div class="tutorial-window-scroll"><div class="mock-window app-window tutorial-window">' + titleBar('Greeting', host.dataset.os, true) +
      '<div class="tutorial-body' + (step >= 7 ? ' tutorial-column' : '') + '">' +
      (step >= 2 ? '<div class="tutorial-label" role="status">' + esc(greeting) + '</div>' : '') +
      (step >= 6 ? '<input class="native-field tutorial-name" type="text" aria-label="Name" value="' + esc(name) + '">' : '') +
      (step >= 3 ? '<button type="button" class="native-button tutorial-hello">Say hello</button>' : '') +
      '</div></div></div><div class="tutorial-closed" hidden><span role="status">The window is closed.</span> <button type="button">Reopen window</button></div>' +
      (step === 4 ? '<p class="tutorial-terminal" role="status">' + esc(output || 'Terminal output appears here after a click.') + '</p>' : '');
    const frame = host.querySelector('.tutorial-window');
    const closedMessage = host.querySelector('.tutorial-closed');
    const setOpen = () => { frame.hidden = closed; closedMessage.hidden = !closed; };
    frame.querySelector('.window-close').onclick = () => { closed = true; setOpen(); closedMessage.querySelector('button').focus(); };
    closedMessage.querySelector('button').onclick = () => { closed = false; setOpen(); frame.querySelector('.window-close').focus(); };
    setOpen();
    const input = host.querySelector('.tutorial-name');
    if (input) input.oninput = () => { name = input.value; };
    const hello = host.querySelector('.tutorial-hello');
    if (hello) hello.onclick = () => {
      if (step === 4) { output = 'Hello from the button!'; host.querySelector('.tutorial-terminal').textContent = output; }
      if (step >= 5) {
        const value = step >= 9 ? name.trim() : name;
        greeting = step >= 9 && !value ? 'Please enter your name.' : step >= 6 ? 'Hello, ' + value + '!' : 'Hello from the button!';
        host.querySelector('.tutorial-label').textContent = greeting;
      }
    };
    const slider = host.querySelector('[type="range"]');
    const resize = () => {
      frame.style.width = width + 'px';
      if(step>=8) frame.style.setProperty('--fit',(100 * width / 460)+'%');
    };
    if (slider) slider.oninput = () => { width = Number(slider.value); host.querySelector('output').textContent = width; resize(); };
    resize();
  });
}
