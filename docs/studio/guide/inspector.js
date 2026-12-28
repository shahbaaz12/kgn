'use strict';
const StudioInspector = (() => {
  let state;
  const host = $('properties-fields');
  const names = {width:'Width',height:'Height',margin:'Margin',gap:'Gap',padding:'Padding','font-size':'Font size',
    'font-family':'Font family','font-weight':'Weight',color:'Text color','flex-direction':'Direction','grid-template-columns':'Columns',
    orientation:'Orientation',divider:'First pane (px)','min-first':'First minimum (px)','max-first':'First maximum (px)',
    'min-second':'Second minimum (px)','max-second':'Second maximum (px)',remember:'Remember tab positions',resizable:'Resizable'};
  const containers = new Set(['Window','Horizontal','Vertical','Panel','Grid']);
  const managed = new Set(['TabView','SplitView','ScrollView']);
  const label = node => node.attrs.id || (node.kind === 'Window' ? 'Window' : displayName(node.kind) + ' · line ' + node.line);
  const key = node => node.kind === 'Window' ? 'window' : node.id;
  const px = value => value == null ? '' : value + 'px';
  const asCSS = (name,node) => {
    const s = node.style;
    switch (name) {
      case 'width': case 'height': return cssLength(s[name]) || 'auto';
      case 'left': return px(s.x);
      case 'top': return px(s.y);
      case 'font-family': return s.family || '';
      case 'font-size': return px(s.size);
      case 'font-weight': return s.bold == null ? '' : s.bold ? 'bold' : 'normal';
      case 'color': return s.color == null ? '' : '#' + s.color.toString(16).padStart(6,'0');
      case 'display': return node.kind === 'Grid' ? 'grid' : 'flex';
      case 'flex-direction': return node.kind === 'Horizontal' ? 'row' : 'column';
      case 'grid-template-columns': return 'repeat(' + s.columns + ', 1fr)';
      default: return px(s[name]);
    }
  };
  function verify(node,patch) {
    const {root,layers} = state;
    const next = StudioStyle.edit(workspace.current,root,node,patch);
    const path = [];
    for (let child = node; child !== root;) {
      const parent = layers.get(key(child)).parent;
      path.unshift(parent.children.indexOf(child));
      child = parent;
    }
    let result = preflight(next);
    for (const index of path) result = result.children[index];
    for (const [name,value] of Object.entries(patch)) {
      const expected = value.replace(/^["']|["']$/g,'');
      if (!result || asCSS(name,result) !== expected) {
        throw new Error('The compiled ' + name + ' differs from your edit. Check for overrides in HTML and CSS.');
      }
    }
    applyEdit(next);
    StudioDesigner.select(key(result));
  }
  function attempt(action) {
    if (timer) {
      render();
      StudioDesigner.explain(new Error('Source changed. Select the layer again to edit its current properties.'));
      return;
    }
    if (!StudioDesigner.valid) return;
    try { action(); }
    catch (error) { StudioDesigner.explain(error); }
  }
  function resize(node,delta) {
    attempt(() => {
      if (node === state.root) return StudioDesigner.changeWindow(delta);
      verify(node,Object.fromEntries(Object.entries(delta).map(([name,value]) => [name,px(value)])));
    });
  }
  function split(node,patch) {
    attempt(() => {
      const {root,layers} = state;
      if (layers.get(key(node))?.node !== node) throw new Error('Select the current split again before editing its attributes.');
      const next = StudioSplitSource.edit(workspace.current,root,node,patch), path = [];
      for (let child=node;child!==root;) {
        const parent=layers.get(key(child))?.parent;
        if (!parent) throw new Error('Select the current split again before editing.');
        path.unshift(parent.children.indexOf(child));child=parent;
      }
      let result=preflight(next);
      for(const index of path)result=result?.children[index];
      const actual=StudioSplitSource.read(result);
      for(const [name,value]of Object.entries(patch))if(actual[name]!==value)throw new Error('The compiled split '+name+' differs from your edit. Review the HTML source.');
      applyEdit(next);
      StudioDesigner.select(key(result));
    });
  }
  function structure(method,...args) {
    attempt(() => {
      const {root,entry} = state;
      const source = workspace.current, id = key(entry.node);
      const edit = confirmed => {
        const call = method === 'remove' ? [confirmed] : args;
        const next = StudioStructure[method](source,root,id,...call);
        preflight(next);
        applyEdit(next);
        if (method === 'remove') StudioDesigner.select(key(entry.parent));
        else if (next.firstId) StudioDesigner.selectSourceId(next.firstId);
      };
      try { edit(false); }
      catch(error) {
        if (!error.needsConfirmation) throw error;
        confirmDesign('Delete ' + label(entry.node) + '?',error.message,'Delete',() => attempt(() => edit(true)));
      }
    });
  }
  function fill(select,options) {
    select.replaceChildren();
    for (const [value,text] of options) select.add(new Option(text,value));
  }
  function control(parent,name,value,options,change) {
    const field = el('label',names[name] || 'Layer ID');
    const input = el(options ? 'select' : 'input');
    input.id = 'prop-' + name;
    if (options) fill(input,options);
    else {
      input.autocomplete = 'off';
      input.placeholder = name === 'id' ? 'Add an ID' : name === 'font-family' ? 'System font' : 'Default';
      input.onkeydown = event => {
        if (event.key === 'Tab' && input.value.trim() !== String(value)) {
          // Commit before the browser decides where Tab or Shift+Tab goes.
          // A successful edit replaces this field during the recompile.
          input.blur();
          $(input.id)?.focus({preventScroll:true});
        }
        if (event.key === 'Enter') input.blur();
        if (event.key === 'Escape') { input.value = value; input.blur(); event.stopPropagation(); }
      };
    }
    input.value = value;
    input.onchange = () => {
      const next = input.value.trim();
      const focusedSelect = options && document.activeElement === input;
      input.value = value;
      if (next !== String(value)) change(next);
      if (focusedSelect && !input.isConnected) $(input.id)?.focus({preventScroll:true});
    };
    field.append(input);
    parent.append(field);
  }
  function renderFields(entry,root,layers,valid) {
    state = {entry,root,layers};
    host.replaceChildren();
    host.disabled = !valid;
    $('layer-tools').hidden = !entry?.parent || !valid;
    $('parent-layer').hidden = !entry?.parent;
    if (!entry) return;
    const {node,parent} = entry;
    const platform = Object.keys(platforms).indexOf(target);
    const supported = new Map(capabilities[node.kind]?.[platform] || []);
    const locked = managed.has(parent?.kind);
    const note = message => host.append(el('p',message,'field-note'));
    if (parent) {
      $('parent-layer').replaceChildren(symbol('back'),'Parent · ' + label(parent));
      $('parent-layer').onclick = () => StudioDesigner.select(key(parent));
      control(host,'id',node.attrs.id || '',null,value => structure('rename',value));
      const index = parent.children.indexOf(node);
      $('move-up').disabled = index <= 0;
      $('move-down').disabled = index === parent.children.length-1;
      $('wrap-split').disabled = locked || index === parent.children.length-1;
      $('move-up').onclick = () => structure('move',key(parent),index-1);
      $('move-down').onclick = () => structure('move',key(parent),index+1);
      const inside = candidate => {
        for (let ancestor = candidate; ancestor; ancestor = layers.get(key(ancestor))?.parent) if (ancestor === node) return true;
        return false;
      };
      const destinations = [...layers.values()].filter(({node:item}) => containers.has(item.kind) && item !== parent && !inside(item));
      fill($('move-target'),destinations.map(({node:item}) => [key(item),label(item)]));
      $('move-target').disabled = $('reparent').disabled = !destinations.length;
      fill($('wrap-through'),parent.children.slice(index).map(item => [key(item),label(item)]));
      if (locked) note(displayName(parent.kind) + ' controls the size of this child. Select its parent to adjust the layout.');
    }
    function group(properties) {
      const row = el('div',undefined,'pair');
      for (const name of properties) {
        if (!supported.has(name)) continue;
        let value = asCSS(name,node), options = null;
        if (name === 'grid-template-columns') value = String(node.style.columns || 2);
        if (name === 'font-weight') options = [...(!value ? [['','Default']] : []),['normal','Normal'],['bold','Bold']];
        if (name === 'flex-direction') options = [['row','Row'],['column','Column']];
        control(row,name,value,options,raw => attempt(() => {
          const patch = {};
          if (name === 'grid-template-columns') {
            if (!/^[1-9]\d*$/.test(raw)) throw new Error('Use a whole number of columns.');
            raw = 'repeat(' + raw + ', 1fr)';
          } else if (name === 'flex-direction') patch.display = 'flex';
          else if (name === 'font-family') raw = '"' + raw + '"';
          else if (name === 'color') raw = raw.toLowerCase();
          else if (/^\d+$/.test(raw)) raw += 'px';
          patch[name] = raw;
          verify(node,patch);
        }));
      }
      if (row.children.length) host.append(row);
    }
    if (parent && !locked) {
      group(['width','height']);
      if (supported.has('width')) note('Use px, 0–100% or auto. Auto shares remaining flow space.');
    }
    if (valid && ['Horizontal','Vertical'].includes(node.kind) &&
        StudioLayerSource.canChangeDirection($('html').value,root,node)) group(['flex-direction']);
    if (node.kind === 'Grid') group(['grid-template-columns']);
    if (node.kind === 'SplitView') {
      const settings=StudioSplitSource.read(node);
      control(host,'orientation',settings.vertical ? 'vertical' : 'horizontal', [['horizontal','Side by side'],['vertical','Stacked']],value=>split(node,{vertical:value==='vertical'}));
      for(const names of [['divider'],['min-first','max-first'],['min-second','max-second']]) {
        const row=el('div',undefined,'pair');
        for(const name of names)control(row,name,settings[name] ?? '',null,raw=>{
          if(!raw && name!=='divider')return split(node,{[name]:null});
          if(!/^\d+(?:px)?$/.test(raw))return StudioDesigner.explain(new Error('Use whole nonnegative pixels from 0 to 32767. Leave a limit empty for the default.'));
          split(node,{[name]:parseInt(raw,10)});
        });
        host.append(row);
      }
      control(host,'remember',String(settings.remember),[['false','Off'],['true','On']],value=>split(node,{remember:value==='true'}));
      control(host,'resizable',String(!settings.disabled),[['true','On'],['false','Off']],value=>split(node,{disabled:value!=='true'}));
      note('The divider uses 6 px. Both pane limits apply; tight windows compress minimum sizes proportionally.');
      if(node.children[0]?.kind!=='TabView')note('Per-tab positions require a Tab View as the first child.');
    }
    group(['padding','gap','margin']);
    if (!supported.has('padding') && capabilities[node.kind]?.some(entries => new Map(entries).has('padding'))) {
      note(platforms[target] + ' manages ' + displayName(node.kind).toLowerCase() + ' padding.');
    }
    group(['font-size','font-weight']);
    group(['font-family']);
    if (node.kind === 'TreeView') note('Native tree typography applies to all rows. Nest <item> elements in HTML to group collections. Bind user activation in Rust; selecting a row in Design edits the layout.');
    group(['color']);
  }
  $('duplicate').onclick = () => structure('duplicate');
  $('remove').onclick = () => structure('remove');
  $('reparent').onclick = () => structure('move',$('move-target').value);
  $('wrap-row').onclick = () => structure('wrap','Row',$('wrap-through').value);
  $('wrap-column').onclick = () => structure('wrap','Column',$('wrap-through').value);
  $('wrap-split').onclick = () => {
    const {node,parent,view} = state.entry;
    const next = parent.children[parent.children.indexOf(node)+1];
    if (next) structure('wrap','Split',key(next),parent.kind === 'Horizontal' ? view?.offsetWidth : view?.offsetHeight);
  };
  $('tree').addEventListener('keydown',event => {
    if (!event.target.dataset.layer || !StudioDesigner.valid || event.target.dataset.layer === 'window') return;
    const action = event.key === 'Delete' ? 'remove' : event.altKey && event.key === 'ArrowUp' ? 'move-up' :
      event.altKey && event.key === 'ArrowDown' ? 'move-down' : (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd' ? 'duplicate' : null;
    if (!action) return;
    event.preventDefault();
    StudioDesigner.select(event.target.dataset.layer);
    $(action).click();
    $('tree').querySelector('[aria-pressed=true]')?.focus();
  });
  return {renderFields,resize,split,containers};
})();
