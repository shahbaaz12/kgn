'use strict';

// The preview and the Studio download start with the same three items.
const files = {
  'Cargo.toml': `[package]
name = "trail-pack"
version = "0.1.0"
edition = "2024"
publish = false

[dependencies]
native-ui = { path = "../kgn-ui", features = ["window", "label", "checkbox", "progress-bar", "button"] }

[build-dependencies]
html-to-native = { path = "../kgn-forge-html" }`,
  'build.rs': `fn main() -> Result<(), html_to_native::CompileError> {
    html_to_native::compile("ui/index.html")?;
    Ok(())
}`,
  'ui/index.html': `<link rel="stylesheet" href="style.css">
<native-window title="Trail pack">
  <label id="heading">Day hike</label>
  <native-checkbox id="map" checked>Trail map</native-checkbox>
  <native-checkbox id="water" checked>Water bottle</native-checkbox>
  <native-checkbox id="aid">First aid kit</native-checkbox>
  <progress id="packed" max="3" value="2"></progress>
  <label id="total">2 of 3 packed</label>
  <button id="reset">Reset</button>
</native-window>`,
  'ui/style.css': `native-window {
  width: 340px;
  height: 292px;
  padding: 20px;
  gap: 8px;
}
#heading { height: 32px; font-size: 20px; font-weight: bold; }
native-checkbox { height: 26px; }
progress { height: 12px; }
#total { height: 24px; }
button { width: 96px; height: 32px; }`,
  'src/main.rs': `include!(concat!(env!("OUT_DIR"), "/native_ui.rs"));

fn main() -> native_ui::Result<()> {
    use native_ui::Checkable;
    use std::rc::Rc;

    let app = AppUi::new()?;
    let items = [app.map.clone(), app.water.clone(), app.aid.clone()];
    let weak = items.each_ref().map(Rc::downgrade);
    let total = app.total.clone();
    let progress = app.packed.clone();

    let refresh = move || {
        let count = weak.iter().filter_map(|item| item.upgrade())
            .filter(|item| item.is_checked()).count();
        let _ = progress.set_position(count as i32);
        let _ = total.set_text(&format!("{count} of 3 packed"));
    };
    for item in &items {
        item.on_click(refresh.clone())?;
    }
    app.reset.on_click(move || {
        for item in &items {
            let _ = item.set_checked(false);
        }
        refresh();
    })?;
    app.run()
}`,
};

const scene = document.getElementById('landscape');
const platforms = [...scene.querySelectorAll('[data-os]')];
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
    platforms.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
  });
}
boxes.forEach(box => box.addEventListener('change', update));
reset.addEventListener('click', () => {
  boxes.forEach(box => box.checked = false);
  update();
});
update();

document.getElementById('download').addEventListener('click', () => {
  const project = {
    format: 'kgn-studio-project', version: 1,
    html: files['ui/index.html'].split('\n').slice(1).join('\n'),
    css: files['ui/style.css']
  };
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(project, null, 2)], {type: 'application/json'}));
  link.download = 'trail-pack.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
});

const picker = document.getElementById('file');
const source = document.getElementById('source-text');
const copyFile = document.getElementById('copy-file');
const copyLabel = copyFile.querySelector('span');
let timeout;
function showFile() {
  source.textContent = files[picker.value];
  source.parentElement.scrollTo(0, 0);
  copyLabel.textContent = 'Copy';
}
picker.addEventListener('change', showFile);
showFile();
copyFile.addEventListener('click', async () => {
  clearTimeout(timeout);
  try {
    await navigator.clipboard.writeText(source.textContent);
    copyLabel.textContent = 'Copied';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(source);
    selection.removeAllRanges();
    selection.addRange(range);
    copyLabel.textContent = 'Selected';
  }
  timeout = setTimeout(() => copyLabel.textContent = 'Copy', 2100);
});
