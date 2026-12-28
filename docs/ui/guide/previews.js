// The selected toolkit controls the preview, even when the guide runs on another OS.
function titleBar(title, os, dialog = false) {
  const close = dialog
    ? '<button type="button" class="window-close" aria-label="Close"></button>'
    : '<i class="window-close"></i>';
  const controls = dialog || os === 'linux' ? close : '<i class="minimize"></i><i class="maximize"></i>' + close;
  return '<div class="native-titlebar"><span>' + title + '</span>' +
    '<div class="window-tools">' + controls + '</div></div>';
}

function preview(host, entry) {
  const {name} = entry;
  const os = host.dataset.os;
  host.oncontextmenu = null;
  host.replaceChildren();
  host.scrollTo(0, 0);
  if (entry.folder === 'dialogs') return previewDialog(host, name, os);
  if (previewControl(host, name, os) || previewData(host, name, os)) return;

  if (isLayout(name)) {
    // Layouts have no visual widget of their own. Show each computed cell with a native button face.
    host.innerHTML = '<div class="cells ' + name + '">' +
      ['A','B','C','D'].map(letter => '<span class="native-button">' + letter + '</span>').join('') +
      '</div>';
    return;
  }
  switch (name) {
    case 'Window':
      host.innerHTML = '<div class="mock-window">' + titleBar('Example', os) +
        '<div class="window-content">Ready</div></div>';
      break;
    case 'Image':
      host.innerHTML = `<div class="bitmap">
        <svg width="180" height="98" viewBox="0 0 180 98" role="img" aria-label="Geometric landscape">
          <rect width="180" height="98" fill="#dbeafe"/><circle cx="142" cy="24" r="13" fill="#ffb74a"/>
          <path d="M0 90 58 19 120 98H0Z" fill="#547cbc"/><path d="M60 98 125 43 180 84V98" fill="#264775"/>
        </svg></div>`;
      break;
    case 'Panel':
      host.innerHTML = `<fieldset class="native-panel"><legend>Options</legend>
        <label class="native-choice"><input type="checkbox" checked> Save a copy</label></fieldset>`;
      break;
    case 'ScrollView':
      host.innerHTML = '<div class="scroll" tabindex="0" aria-label="Items"><div>' +
        Array.from({length:20}, (_,i) => '<p>Item ' + (i+1) + '</p>').join('') + '</div></div>';
      break;
    case 'SplitView':
      previewSplit(host);
      break;
    case 'TabView':
      previewTabs(host);
      break;
    case 'Separator':
      host.innerHTML = '<div class="native-separator">Request<hr>Response</div>';
      break;
    case 'RichTextEditor':
      host.innerHTML = `<div class="native-editor" role="textbox" aria-multiline="true"
        contenteditable="true" aria-label="Edit text"><span>Notes</span> for today</div>`;
      break;
    case 'Canvas':
      host.innerHTML = '<canvas aria-label="A rectangle and a diagonal line"></canvas>';
      break;
    case 'WebView':
      host.innerHTML = '<iframe title="Embedded local example" sandbox srcdoc="<h2>Local page</h2><p>Hello from HTML.</p>"></iframe>';
      break;
  }
}

function previewTabs(host) {
  host.innerHTML = `<div class="tabs">
    <div role="tablist" aria-label="Pages">
      <button id="details-tab" role="tab" title="Details" aria-controls="tab-content" aria-selected="true">Details</button>
      <button id="activity-tab" role="tab" title="Activity" aria-controls="tab-content" aria-selected="false" tabindex="-1">Activity</button>
    </div>
    <div id="tab-content" role="tabpanel" tabindex="0" aria-labelledby="details-tab">Two files</div>
  </div>`;
  const tabs = [...host.querySelectorAll('[role=tab]')];
  const page = host.querySelector('[role=tabpanel]');
  function select(tab) {
    for (const other of tabs) {
      other.setAttribute('aria-selected', String(other === tab));
      other.tabIndex = other === tab ? 0 : -1;
    }
    page.setAttribute('aria-labelledby', tab.id);
    page.textContent = tab === tabs[0] ? 'Two files' : 'Edited today';
    tab.focus();
  }
  tabs.forEach((tab, index) => {
    tab.onclick = () => select(tab);
    tab.onkeydown = event => {
      const next = {ArrowLeft:1-index, ArrowRight:1-index, Home:0, End:1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(tabs[next]);
    };
  });
}

function previewSplit(host) {
  host.innerHTML = `<div class="split"><div id="files-pane">Files</div>
    <div role="separator" tabindex="0" aria-label="Divider position" aria-orientation="vertical"
      aria-controls="files-pane" aria-valuemin="0" aria-valuenow="140"></div>
    <div>Preview</div></div>`;
  const split = host.firstElementChild;
  const bar = split.querySelector('[role=separator]');
  const moveTo = pixels => {
    split.dataset.position = pixels;
    sizeSplit(split);
  };
  bar.onpointerdown = event => {
    if (event.button !== 0) return;
    bar.setPointerCapture(event.pointerId);
  };
  bar.onpointermove = event => {
    if (!bar.hasPointerCapture(event.pointerId)) return;
    moveTo(Math.round(event.clientX - split.getBoundingClientRect().left - bar.offsetWidth / 2));
  };
  bar.onkeydown = event => {
    const pos = Number(bar.getAttribute('aria-valuenow'));
    const step = event.shiftKey ? 1 : 10;
    const next = {ArrowLeft:pos-step, ArrowRight:pos+step, Home:0, End:split.clientWidth}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    moveTo(next);
  };
  bar.ondblclick = () => moveTo(Math.round((split.clientWidth - bar.offsetWidth) / 2));
}

function sizeSplit(split) {
  const bar = split.querySelector('[role=separator]');
  const max = Math.max(0, split.clientWidth - bar.offsetWidth);
  const position = Math.max(0, Math.min(max, Number(split.dataset.position ?? 140)));
  split.style.setProperty('--position', position + 'px');
  bar.setAttribute('aria-valuemax', max);
  bar.setAttribute('aria-valuenow', position);
}

// Native drawing coordinates stay fixed when the widget is resized.
function drawCanvas(canvas, width, height) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#265b99';
  ctx.fillRect(8, 8, 92, 44);
  ctx.strokeStyle = '#d25b20';
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(232, 16);
  ctx.stroke();
}
