'use strict';
const StudioDesigner = (() => {
  const stage = $('stage'), main = document.querySelector('main');
  const layers = new Map();
  let root, valid = false, active = 'window', design = true;
  const keyOf = node => node.kind === 'Window' ? 'window' : node.id;
  const current = () => layers.get(active);
  let cell = null, directed = false, sourceMode = null;
  const refreshHandles = StudioResize.install({stage,entry:current,commit:StudioInspector.resize,
    enabled:() => design && valid && !StudioViewport.panning});
  const layout = node => StudioInspector.containers.has(node.kind);
  function destination() {
    const item = current();
    if (!item || !directed) return;
    const parent = layout(item.node) ? item.node : item.parent;
    if (!parent || !layout(parent)) return;
    const placement = {parentKey:keyOf(parent)};
    let label = parent.attrs.id || displayName(parent.kind);
    if (cell !== null) {
      placement.cell = cell;
      label += ' · cell ' + (cell + 1);
    }
    return {label,placement};
  }
  function clearDestination() {
    directed = false;
    cell = null;
    markTarget();
    StudioLayouts.refresh();
  }
  function markTarget() {
    for (const slot of stage.querySelectorAll('[data-cell]')) {
      slot.setAttribute('aria-pressed',String(slot.closest('[data-layer-id]').dataset.layerId === active && +slot.dataset.cell === cell));
    }
    for (const row of $('tree').querySelectorAll('[data-layer]')) row.classList.toggle('destination',row.dataset.layer === destination()?.placement.parentKey);
  }
  function selectSourceId(id) {
    const match = [...layers].find(([,entry]) => entry.node.attrs.id === id);
    if (match) select(match[0]);
  }
  const narrow = matchMedia('(max-width: 960px)');
  function showPane(name) {
    main.dataset.open = name;
    for (const button of document.querySelectorAll('[data-pane]')) {
      button.setAttribute('aria-pressed',String(button.dataset.pane === name));
    }
  }
  for (const button of document.querySelectorAll('[data-pane]')) button.onclick = () => showPane(button.dataset.pane);

  function layer(node, parent = null, depth = 0) {
    const key = keyOf(node), button = el('button');
    button.dataset.layer = key;
    button.style.setProperty('--level',depth);
    const icon = node === root ? 'monitor' : node.children.length ? 'layout' : node.kind === 'Label' ? 'text' : 'widget';
    button.append(symbol(icon),el('span',displayName(node.kind)));
    if (node.attrs.id) button.append(el('small',node.attrs.id));
    button.title = node.attrs.id ? 'app.' + node.id : node.kind + ' · HTML line ' + node.line;
    button.onclick = () => {
      select(key);
      if (narrow.matches) { showPane('properties'); $('kind').focus({preventScroll:true}); }
    };
    $('tree').append(button);
    layers.set(key,{node,button,parent,depth,view:node === root ? stage.querySelector('.frame') : null});
    for (const child of node.children) layer(child,node,depth+1);
    function commands(row) {
      if (row.attrs.id && !row.attrs.id.startsWith('__')) {
        const action = el('div','Action · ' + row.attrs.id,'layer-action');
        action.style.setProperty('--level',depth+1);
        $('tree').append(action);
      }
      row.children.forEach(commands);
    }
    node.data.forEach(commands);
  }
  function select(key, position = null, restoring = false) {
    const item = layers.get(key);
    if (!item) return;
    // Leaving HTML clears the insertion target, but the selected tab still
    // needs to be visible when a recompile creates a fresh preview.
    if (design) revealPage(item);
    directed = !restoring || (key === active && directed);
    if (!restoring) sourceMode = 'element';
    else if (key !== active) sourceMode = null;
    active = key;
    cell = position;
    for (const entry of layers.values()) {
      entry.button.setAttribute('aria-pressed',String(entry === item));
      entry.view?.classList.toggle('selected-layer',entry === item);
    }
    markTarget();
    inspect();
    refreshHandles();
    StudioLayouts.refresh();
    highlightSource({reveal:!restoring});
  }
  // Tabs show one native page at a time. Reveal the page before highlighting
  // a descendant selected from Layers, including nested tab controls.
  function revealPage(item) {
    if (!item.parent) return;
    const parent = layers.get(keyOf(item.parent));
    revealPage(parent);
    if (parent.node.kind === 'TabView' && parent.view) {
      parent.view.selectPage(parent.node.children.indexOf(item.node));
    }
  }
  function windowFields() {
    const size = StudioWindow.read(root);
    for (const field of ['title','width','height']) $('window-' + field).value = size[field];
    $('default-width').textContent = size.defaultWidth ? 'Default' : '';
    $('default-height').textContent = size.defaultHeight ? 'Default' : '';
    const preset = size.width + 'x' + size.height;
    $('window-preset').value = [...$('window-preset').options].some(option => option.value === preset) ? preset : 'custom';
  }
  function inspect() {
    const entry = current();
    $('window-fields').hidden = active !== 'window';
    $('window-fields').disabled = !valid;
    $('property-error').hidden = true;
    StudioInspector.renderFields(entry,root,layers,valid);
    if (!entry) return;
    const {node} = entry;
    $('kind').textContent = displayName(node.kind);
    $('identifier').textContent = node.attrs.id ? '#' + node.attrs.id : '';
    if (node === root) windowFields();
    if (valid && node.kind === 'Grid' && !node.children.length) {
      const field = el('label','Insert into');
      const picker = el('select');
      picker.id = 'grid-cell';
      picker.add(new Option('Next in order',''));
      const count = (node.style.columns || 2) * 2;
      if (count <= 64) {
        for (let i = 0; i < count; i++) picker.add(new Option('Cell ' + (i+1),String(i)));
      }
      picker.value = cell ?? '';
      picker.onchange = () => {
        cell = picker.value ? Number(picker.value) : null;
        directed = true;
        markTarget();
        StudioLayouts.refresh();
      };
      field.append(picker);
      $('properties-fields').prepend(field);
    }
  }
  function explain(error) {
    $('property-error').textContent = error.message;
    $('property-error').hidden = false;
    $('property-error').scrollIntoView({block:'nearest'});
  }
  function changeWindow(patch) {
    if (timer) render();
    if (!valid) return;
    try {
      const next = StudioWindow.edit(workspace.current,root,patch);
      const size = StudioWindow.read(preflight(next));
      for (const field in patch) {
        if (size[field] !== patch[field]) throw new Error('A source declaration overrides the ' + field + '. Check HTML and CSS.');
      }
      applyEdit(next);
    } catch (error) {
      windowFields();
      explain(error);
    }
  }
  for (const field of ['title','width','height']) {
    const input = $('window-' + field);
    input.onchange = () => changeWindow({[field]:field === 'title' ? input.value : input.valueAsNumber});
    input.onkeydown = event => {
      if (event.key === 'Enter') input.blur();
      if (event.key === 'Escape') { windowFields(); input.blur(); event.stopPropagation(); }
    };
  }
  $('window-preset').onchange = event => {
    if (event.target.value === 'custom') { $('window-width').select(); return; }
    const [width,height] = event.target.value.split('x').map(Number);
    changeWindow({width,height});
  };
  function highlightSource({jump, reveal = true, reopening = false} = {}) {
    if (jump && timer) render();
    const node = current()?.node;
    if (jump && node) sourceMode = 'element';
    let editor = jump ? $(jump) : !$('output').hidden && editors.find(item => !item.parentElement.hidden);
    if (!editor || (!jump && (!sourceMode || !valid || timer))) {
      clearSourceMatch();
      return;
    }
    // Reopening an unchanged pane preserves the author's own scroll position.
    if (reopening && sourceMatch?.editor === editor) return;
    const source = {html:$('html').value, css:$('css').value};
    // Embedded CSS and the element share one editor. Remember which the
    // author followed across typing, undo and redo in that editor.
    if (editor.id === 'css') sourceMode = 'element';
    const language = sourceMode === 'embedded' ? 'embedded' : editor.id;
    let ranges = valid ? StudioLayerSource.ranges(language, source, root, node) : [];
    if (jump === 'css' && valid && !ranges.length) {
      ranges = StudioLayerSource.ranges('embedded', source, root, node);
      if (ranges.length) {
        sourceMode = 'embedded';
        editor = $('html');
        notify('This layer’s CSS is in the HTML file.');
      } else notify('No CSS rule matches this layer.');
    }
    if (jump) showTab(editor.id, false);
    markSource(editor, ranges, reveal, !!jump);
  }
  $('go-html').onclick = () => highlightSource({jump:'html'});
  $('go-css').onclick = () => highlightSource({jump:'css'});
  $('stale').onclick = () => showTab('issues');
  $('select-window').onclick = () => { select('window'); showPane('properties'); };
  function mode(value) {
    design = value === 'design';
    document.body.classList.toggle('design',design);
    for (const button of document.querySelectorAll('[data-mode]')) {
      button.setAttribute('aria-pressed',String(button.dataset.mode === value));
    }
    $('drop-hint').textContent = design ? 'Drag a component onto the canvas' : 'Try the controls in Preview';
    // Keep the same preview DOM and its runtime values across mode changes.
    for (const control of stage.querySelectorAll('.frame :is(input,select,textarea,button,summary)')) {
      if (control.matches('[data-cell],[data-split-divider]')) continue;
      if (design) control.tabIndex = -1;
      else control.removeAttribute('tabindex');
    }
    refreshHandles();
    StudioSplitView.refresh(stage);
  }
  for (const button of document.querySelectorAll('[data-mode]')) button.onclick = () => mode(button.dataset.mode);
  stage.addEventListener('pointerdown',event => {
    if (event.target.closest('[data-split-divider]')) return;
    if (design && event.pointerType === 'mouse') event.preventDefault();
  });
  stage.addEventListener('click',event => {
    if (event.target.closest('.resize-overlay,[data-split-divider]') || (!design && !StudioViewport.panning)) return;
    event.preventDefault();
    event.stopPropagation();
    if (StudioViewport.panning || !valid) return;
    const widget = event.target.closest('[data-layer-id]');
    const slot = event.target.closest('[data-cell]');
    const page = event.target.closest('[data-page]');
    select(page?.dataset.page || widget?.dataset.layerId || 'window',slot ? Number(slot.dataset.cell) : null);
    if (narrow.matches) showPane('properties');
  },true);
  function addDropZones() {
    for (const {node,view} of layers.values()) {
      if (!view || node === root || !layout(node) || node.children.length) continue;
      view.classList.add('vacant');
      if (node.kind === 'Grid' && (node.style.columns || 2) <= 32) {
        const count = (node.style.columns || 2) * 2;
        for (let i=0; i<count; i++) {
          const slot = el('button','Cell ' + (i+1),'cell-slot');
          slot.dataset.cell = i;
          slot.title = 'Insert into cell ' + (i+1);
          view.append(slot);
        }
      } else view.append(el('div','Drop here','empty-layout'));
    }
  }
  function update(next) {
    valid = !!next;
    $('stale').hidden = valid;
    $('insert').disabled = !valid;
    if (!valid) {
      clearSourceMatch();
      if (!root) stage.replaceChildren(el('p','Fix the errors in Diagnostics to preview your app.'));
      inspect();
      refreshHandles();
      StudioLayouts.refresh();
      StudioSplitView.refresh(stage);
      return;
    }
    root = next;
    const size = StudioWindow.read(root);
    $('dimensions').textContent = size.width + ' × ' + size.height;
    const frame = preview(root,target);
    if (!root.children.length) {
      const hint = el('div','Drop a component here','empty-frame');
      hint.prepend(symbol('plus'));
      frame.querySelector('.body').append(hint);
    }
    StudioViewport.mount(frame,size);
    stage.setAttribute('aria-label',platforms[target] + ' app preview');
    const scroll = $('tree').scrollTop;
    $('tree').replaceChildren();
    layers.clear();
    layer(root);
    for (const view of frame.controls.values()) {
      const item = layers.get(view.dataset.layerId);
      if (item) item.view = view;
    }
    $('tree').scrollTop = scroll;
    addDropZones();
    const keep = layers.has(active);
    select(keep ? active : 'window',keep && !current().node.children.length ? cell : null,true);
    mode(design ? 'design' : 'preview');
  }
  stage.addEventListener('scroll',refreshHandles,true);
  stage.addEventListener('panchange',() => {
    refreshHandles();
    StudioSplitView.refresh(stage);
  });
  return {update,showPane,select,selectSourceId,highlightSource,destination,clearDestination,changeWindow,explain,lookup:key => layers.get(key),
    get root(){return root;},get valid(){return valid;},get design(){return design;}};
})();
