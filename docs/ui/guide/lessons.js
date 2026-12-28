// Every preview lives inside the current article. Reset discards its local state.
function previewStage(extra='') {
  return '<div class="app-stage"><div class="app-controls"><label>Preview <select id="app-os" aria-label="Preview platform">'+
    Object.entries(platformNames).map(([os,label])=>'<option value="'+os+'">'+label+'</option>').join('')+
    '</select></label><button type="button" id="app-reset">Reset</button></div>'+
    '<div id="demo" class="app-preview"></div>'+extra+'</div>';
}

function bindPreview(draw) {
  const platform=el('app-os'), host=el('demo');
  platform.value=preferredOS;
  function show(reset) {
    host.dataset.os=platform.value;
    host.replaceChildren();
    draw(host,reset);
  }
  platform.onchange=()=>show(false);
  el('app-reset').onclick=()=>show(true);
  show(true);
}

function cargoFeatureList() {
  const componentLink = feature =>
    '<a href="#components/'+feature+'"><code>'+feature+'</code></a>';
  const rows = Object.entries(crateInfo.featureGroups).map(([name, features]) =>
    '<tr><td><code>'+name+'</code></td><td>'+features.map(componentLink).join(', ')+'</td></tr>'
  ).join('');
  return '<h2 id="feature-list">Cargo feature list</h2>'+
    '<p>By default you get <a href="#api/Rect">Rect</a>, <a href="#api/Error">Error</a> and <a href="#api/Result">Result</a>. Add <code>window</code> for an empty window. Any component also enables it.</p>'+
    '<p>Use a group name or pick individual features. Open a feature to see its component and Rust code.</p>'+
    '<table id="cargo-features"><thead><tr><th>Group</th><th>Individual features</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<p>For an embedded browser, add '+componentLink('webview')+'. The <code>all</code> feature includes all four groups and the browser. Check the <a href="#platforms/platforms-browser">browser requirements</a> before you build.</p>'+
    '<p>For example, to add a file picker to a basic app, use <code>basic</code> and <code>open-file</code> together.</p>'+
    block('native-ui = { path = "../kgn-ui", features = ["basic", "open-file"] }','toml')+
    '<p>Run this in your app folder to see which features Cargo enabled and which dependencies requested them.</p>'+
    block('cargo tree -e features -i native-ui','shell');
}

function lessonPreview(page) {
  const edit='<div class="greeting-editor"><label for="greeting">Message</label>'+
    '<input id="greeting" type="text" maxlength="36" autocomplete="off" aria-describedby="greeting-help">'+
    '<span id="greeting-help">Edit the message to update the window and the <a href="#start/start-program">Rust code</a>.</span></div>';
  const reference = page.id === 'features' ? cargoFeatureList() : '';
  return {...page,html:previewStage(page.id==='start'?edit:'')+page.html+reference, ready() {
    if(page.id==='start') return firstWindow();
    bindPreview(host=>{
      host.classList.add('guide-preview');
      if(page.id==='features') {
        previewApp('counter',host);
        host.querySelector('.native-titlebar span').textContent='Counter';
        host.querySelector('.app-counter-value').setAttribute('role','status');
      } else previewGuide(page.id,host);
    });
  }};
}

function firstWindow() {
  const field=el('greeting'), code=el('first-program');
  const source=code.textContent;
  const original='Hello, world!';
  bindPreview((host, reset)=>{
    if(reset) field.value=original;
    host.classList.add('first-preview');
    host.innerHTML='<div class="mock-window app-window">'+
      '<div class="native-titlebar"><span>Hello native</span><div class="window-tools">'+
      '<i class="minimize" aria-hidden="true"></i><i class="maximize" aria-hidden="true"></i>'+
      '<button type="button" class="window-close" aria-label="Close window" title="Close window"></button></div></div>'+
      '<div class="first-label" role="status"></div></div>'+
      '<div class="first-closed" hidden><span role="status">The window is closed.</span>'+
      '<button class="native-button" type="button">Reopen window</button></div>';
    const frame=host.querySelector('.mock-window'), closed=host.querySelector('.first-closed');
    const close=frame.querySelector('button'), reopen=closed.querySelector('button');
    function setOpen(open) {
      frame.hidden=!open;
      closed.hidden=open;
    }
    close.onclick=()=>{setOpen(false);reopen.focus();};
    reopen.onclick=()=>{setOpen(true);close.focus();};
    function update() {
      setOpen(true);
      // A Rust string needs escapes for quotes, backslashes and control characters.
      const value=field.value.replaceAll('\0','');
      const literal=value.replace(/["\\]/g,'\\$&').replace(/[\x01-\x1f\x7f]/g,
        ch=>'\\x'+ch.charCodeAt(0).toString(16).padStart(2,'0'));
      frame.querySelector('.first-label').textContent=value;
      highlight(code,source.replace('"'+original+'"',()=>'"'+literal+'"'));
    }
    field.oninput=update;
    update();
  });
}
