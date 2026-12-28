'use strict';
const platforms = {windows:'Windows',macos:'macOS',linux:'Linux'};
const starter = {html:'',css:''};
const workspace = StudioHistory.create(starter);
const editors = [$('html'),$('css')];
let target = 'windows', compiler, capabilities, timer;
let htmlCaret = null;
const encode = new TextEncoder(), decode = new TextDecoder();

function compileSource({html,css},strict = $('strict').checked) {
  const input = encode.encode(JSON.stringify({
    html, css, strict, target
  }));
  if (input.length > 128 * 1024) throw new Error('Use kgn-forge on the command line for projects over 128 KiB.');
  const offset = compiler.reserve(input.length);
  new Uint8Array(compiler.memory.buffer,offset,input.length).set(input);
  const length = compiler.process();
  const bytes = new Uint8Array(compiler.memory.buffer,compiler.output_ptr(),length);
  return JSON.parse(decode.decode(bytes));
}


function render() {
  clearTimeout(timer);
  timer = null;
  if (!compiler) return;
  let result;
  try { result = compileSource(workspace.current); }
  catch(error) { result = {diagnostics:[{line:1,source:'input',message:error.message,level:'error'}]}; }
  const {diagnostics,root,features,rust} = result;
  const count = diagnostics.length;
  StudioDesigner.update(root);
  $('cargo').textContent = '[dependencies]\nkgn-ui = { version = "0.1.0", features = ' +
    JSON.stringify(features || ['window']) + ' }\n\n[build-dependencies]\nkgn-forge-html = "0.1.0"';
  $('count').textContent = count;
  $('status').textContent = !root ? 'Build failed' : count ? count + (count===1 ? ' warning' : ' warnings') : 'Compiled';
  $('status').dataset.tone = !root ? 'error' : count ? 'warning' : 'ok';
  $('status').prepend(symbol(count ? 'warning' : 'check'));
  $('issues').replaceChildren();
  for (const d of diagnostics) {
    const p = el('p',d.message);
    p.prepend(el('strong',d.level + ' · ' + d.source + ' line ' + d.line));
    $('issues').append(p);
  }
  if (!count) $('issues').append(el('p','No warnings or errors for ' + platforms[target] + '.'));
  rustCode(rust || '');
  document.querySelector('[data-copy=rust]').disabled = !root;
  document.querySelector('[data-file=rust]').disabled = !root;
  // Never move focus or hide invalid text while the author is typing.
}
function showTab(name, followLayer = true) {
  for (const tab of document.querySelectorAll('[data-tab]')) {
    const active = name === tab.dataset.tab;
    tab.setAttribute('aria-pressed', String(active));
    $(tab.getAttribute('aria-controls')).hidden = !active;
  }
  for (const copy of document.querySelectorAll('.file-tools [data-copy]')) {
    copy.hidden = copy.dataset.copy !== name;
  }
  foldOutput(false, followLayer);
}

function foldOutput(folded, followLayer = true) {
  $('output').hidden = folded;
  $('fold').setAttribute('aria-expanded',String(!folded));
  $('fold').title = folded ? 'Show editors' : 'Collapse editors';
  $('fold').setAttribute('aria-label',$('fold').title);
  document.querySelector('main').classList.toggle('collapsed',folded);
  if (folded) expandOutput(false);
  for (const copy of document.querySelectorAll('.file-tools [data-copy]')) copy.disabled = folded || (copy.dataset.copy === 'rust' && !$('rust').textContent);
  if (!folded && followLayer) StudioDesigner.highlightSource({reopening:true});
}
function expandOutput(expanded) {
  if (expanded) foldOutput(false);
  document.querySelector('main').classList.toggle('expanded',expanded);
  $('expand').title = expanded ? 'Restore editor' : 'Expand editor';
  $('expand').setAttribute('aria-label',$('expand').title);
  $('expand').replaceChildren(symbol(expanded ? 'restore' : 'expand'));
}

function updateToolbar() {
  $('undo').disabled = !workspace.canUndo;
  $('redo').disabled = !workspace.canRedo;
  const state = $('save-state');
  const saved = workspace.saved, conflict = !saved && workspace.conflict;
  state.classList.toggle('unsaved',!saved);
  state.replaceChildren(symbol(saved ? 'check' : 'warning'),
    saved ? 'Saved locally' : conflict ? 'Another tab saved' : 'Session only');
  state.title = saved ? 'Saved in this browser' : conflict
    ? 'A newer draft exists in another tab. Save project before leaving this page.'
    : 'Local storage is unavailable. Save project before closing this tab.';
}

function loadSource(caret = null) {
  const source = workspace.current;
  sourceMatch = null;
  htmlCaret = caret;
  for (const editor of editors) {
    if (editor.value !== source[editor.id]) editor.value = source[editor.id];
    paint(editor);
  }
  if (caret !== null) revealCaret($('html'),caret);
  updateToolbar();
  render();
}

// A single preflight and undo boundary for visual changes to both files.
function preflight(next) {
  const result = compileSource(next);
  if (!result.root) throw new Error(result.diagnostics.find(d=>d.level==='error')?.message || 'Check Diagnostics before editing.');
  return result.root;
}
function applyEdit(next) {
  workspace.update(next);
  loadSource(next.caret);
  if (selected) refreshExample();
}
function prepareInsertion(name, placement) {
  if (timer) render();
  if (!StudioDesigner.valid) throw new Error('Resolve the errors in Diagnostics first.');
  const {html,css} = workspace.current;
  let next;
  if (placement.pattern || placement.parentKey) {
    const root = StudioDesigner.root;
    const parentKey = placement.parentKey || 'window';
    let fragment = placement.pattern ? StudioPatterns.create(name,{html,css}) : StudioInsert.snippet(name,html,css);
    if (placement.cell !== undefined) {
      const parent = StudioDesigner.lookup(parentKey)?.node;
      fragment = StudioLayouts.fillGrid(fragment,parent,placement.cell,{html,css});
    }
    if (!StudioInsert.scan(html).nodes.some(node => node.tag === 'native-window') && parentKey === 'window') {
      if (/<(?:html|body)\b/i.test(html)) throw new Error('Add an explicit native-window to the document before inserting a layout.');
      next = {html:'<native-window title="My App">\n' + html + '\n' + fragment.html + '\n</native-window>',
        css:css + (css && fragment.css ? '\n\n' : '') + fragment.css};
    } else {
      next = StudioStructure.insert({html,css},root,fragment.html,fragment.css,parentKey,placement.index);
    }
    if (fragment.firstId) next.firstId = fragment.firstId;
  } else next = StudioInsert.insert(name,html,css,name === 'Window' ? {} : placement);
  preflight(next);
  return next;
}
function insertComponent(name, placement = {}) {
  if (!compiler) return;
  try {
    const next = prepareInsertion(name,placement);
    applyEdit(next);
    if (next.firstId) StudioDesigner.selectSourceId(next.firstId);
    notify(name + ' inserted');
    const added = [...$('stage').querySelectorAll('[data-source-id]')].find(
      node => node.dataset.sourceId === next.firstId);
    added?.scrollIntoView({block:'nearest',inline:'nearest'});
    if (matchMedia('(max-width: 800px)').matches) $('stage').scrollIntoView({block:'nearest'});
  } catch(error) {
    notify('Could not insert ' + name + '. ' + error.message,true);
  }
}

function stepHistory(direction) {
  if (direction === 'undo' ? !workspace.canUndo : !workspace.canRedo) return;
  workspace[direction]();
  loadSource();
  if (selected) refreshExample();
}

for (const editor of editors) {
  const observe = new ResizeObserver(() => paint(editor));
  observe.observe(editor);
  editor.onscroll = () => syncScroll(editor);
  editor.oninput = event => {
    const typing = ['insertText','deleteContentBackward','deleteContentForward','insertCompositionText'].includes(event.inputType);
    workspace.update({html:$('html').value,css:$('css').value},typing ? editor.id : undefined);
    updateToolbar();
    clearSourceMatch(editor);
    paint(editor);
    // Keep the status and Rust actions in sync while the compiler is debounced.
    $('status').dataset.tone = 'pending';
    $('status').textContent = 'Compiling…';
    document.querySelector('[data-copy=rust]').disabled = true;
    document.querySelector('[data-file=rust]').disabled = true;
    clearTimeout(timer);
    timer = setTimeout(render,120);
  };
  editor.onbeforeinput = event => {
    if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') {
      event.preventDefault();
      stepHistory(event.inputType === 'historyUndo' ? 'undo' : 'redo');
    }
  };
}
$('html').onblur = () => { htmlCaret = $('html').selectionEnd; StudioDesigner.clearDestination(); };
$('undo').onclick = () => stepHistory('undo');
$('redo').onclick = () => stepHistory('redo');
$('insert').onclick = () => {
  const destination = StudioDesigner.destination();
  if (selected !== 'Window' && destination) {
    insertComponent(selected,destination.placement);
    return;
  }
  const markup = $('html').value;
  const atBoundary = htmlCaret === null || htmlCaret === markup.length || (htmlCaret === 0 && /^\s*<(native-window|html|body)\b/i.test(markup));
  insertComponent(selected,atBoundary ? {} : {caret:htmlCaret});
};
$('new-app').onclick = () => {
  $('blank').returnValue = '';
  $('blank').showModal();
};
$('blank').onclose = () => {
  if ($('blank').returnValue !== 'blank') return;
  workspace.update(starter);
  loadSource();
  if (selected) refreshExample();
  notify('Blank app created. Undo to restore your previous work.');
};
$('help').onclick = () => $('quick').showModal();
$('strict').onchange = render;
$('status').onclick = () => showTab('issues');
$('fold').onclick = () => foldOutput(!$('output').hidden);
$('expand').onclick = () => expandOutput(!document.querySelector('main').classList.contains('expanded'));
for (const tab of document.querySelectorAll('[data-tab]')) tab.onclick = () => showTab(tab.dataset.tab);
for (const button of document.querySelectorAll('[data-os]')) {
  button.onclick = () => {
    target = button.dataset.os;
    for (const other of document.querySelectorAll('[data-os]')) other.setAttribute('aria-pressed',String(other===button));
    render();
    if (selected) displayExample();
  };
}

function downloads(open) {
  if (open) $('recover-draft').hidden = !workspace.previousDraft;
  $('downloads').hidden = !open;
  $('export').setAttribute('aria-expanded',String(open));
}
function downloadFile(content,name,type) {
  const link = el('a');
  link.download = name;
  link.href = URL.createObjectURL(new Blob([content],{type}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),5000);
}
function saveProject() {
  try {
    const project = {format:'kgn-studio-project',version:1,...workspace.current};
    downloadFile(JSON.stringify(project,null,2) + '\n','kgn-studio-project.json','application/json;charset=utf-8');
    notify('Project download started. Use File → Open project to reopen it.');
  } catch (error) { notify('Could not download project. ' + error.message,true); }
}
function replaceProject(source,message,label) {
  confirmDesign(label + '?',message + ' Save project first to keep a separate copy. You can undo this change until you close or reload Studio.',label,() => {
    workspace.update(source);
    loadSource();
    if (selected) refreshExample();
    notify('Project opened. Undo to restore your previous work.');
  });
}
$('save-project').onclick = saveProject;
$('open-project').onclick = () => {
  downloads(false);
  $('project-file').click();
};
$('project-file').onchange = async () => {
  const file = $('project-file').files[0];
  $('project-file').value = '';
  if (!file) return;
  try {
    const project = JSON.parse(await file.text());
    if (!project || project.format !== 'kgn-studio-project' || project.version !== 1 ||
        typeof project.html !== 'string' || typeof project.css !== 'string') {
      throw new Error('Choose a version 1 KGN Studio project JSON file.');
    }
    replaceProject({html:project.html,css:project.css},'This replaces the current HTML and CSS with the selected project.','Open project');
  } catch (error) { notify('Could not open project. ' + error.message,true); }
};
$('recover-draft').onclick = () => {
  downloads(false);
  const previous = workspace.previousDraft;
  if (!previous) { updateToolbar(); notify('No previous draft is available.',true); return; }
  replaceProject(previous,'This replaces the current HTML and CSS with the previous browser draft. The previous draft stays untouched.','Recover previous draft');
};
$('export').onclick = () => {
  if (timer) render();
  downloads($('downloads').hidden);
};
document.addEventListener('click',event => {
  if (!event.target.closest('.export')) downloads(false);
});
for (const button of document.querySelectorAll('[data-file]')) {
  button.onclick = () => {
    const id = button.dataset.file;
    const content = id === 'rust' ? $('rust').textContent : $(id).value;
    downloadFile(content,button.querySelector('span').textContent,'text/plain;charset=utf-8');
    downloads(false);
  };
}

document.addEventListener('keydown',event => {
  if (event.isComposing) return;
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's') {
    event.preventDefault();
    // Properties commit on blur. A recompile can replace the focused field.
    if (event.target.matches('#inspector input')) {
      const id = event.target.id;
      event.target.blur();
      $(id)?.focus({preventScroll:true});
    }
    saveProject();
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  if (event.key === 'Escape') {
    if (!$('downloads').hidden) { downloads(false); $('export').focus(); }
    else if (document.querySelector('main').classList.contains('expanded')) expandOutput(false);
    else if (selected) closeExample();
    else if ($('search').value) { $('search').value = ''; catalog(); }
    return;
  }
  const editing = event.target.closest('input, textarea, select, [contenteditable]');
  if (event.key === '/' && !editing && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    StudioDesigner.showPane('library');
    if (selected) closeExample();
    StudioLayouts.components();
    $('search').focus();
    $('search').select();
  }
  if (!(event.ctrlKey || event.metaKey) || event.altKey || (editing && !editors.includes(editing))) return;
  if (['z','y'].includes(event.key.toLowerCase())) {
    event.preventDefault();
    stepHistory(event.shiftKey || event.key.toLowerCase() === 'y' ? 'redo' : 'undo');
  }
});

window.addEventListener('storage',updateToolbar);
loadSource();
catalog();
setupDrop();
WebAssembly.instantiate(Uint8Array.from(atob(compilerBytes),c => c.charCodeAt(0))).then(({instance}) => {
  compiler = instance.exports;
  const bytes = compiler.capabilities();
  capabilities = JSON.parse(decode.decode(new Uint8Array(compiler.memory.buffer,compiler.output_ptr(),bytes)));
  $('support').disabled = $('insert').disabled = false;
  render();
  if (selected) refreshExample();
  else locationExample();
  window.addEventListener('hashchange',locationExample);

  // Open the bundled example once. Protect a saved project with the usual
  // confirmation and undo path, even when the visitor follows a shared link.
  if (location.hash === '#trail-pack') {
    history.replaceState(null, '', location.href.split('#')[0]);
    const {html, css} = workspace.current;
    if (!html && !css) {
      workspace.update(trailPack);
      loadSource();
    } else if (html !== trailPack.html || css !== trailPack.css) {
      replaceProject(trailPack, 'This replaces your current HTML and CSS with Trail pack.', 'Open Trail pack');
    }
  }
}).catch(error => {
  $('status').textContent = 'Compiler unavailable';
  $('status').dataset.tone = 'error';
  $('stage').replaceChildren(el('p',error.message));
});
