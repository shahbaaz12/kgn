'use strict';
// Resolve a source position without serializing the rendered controls back into HTML.
function setupDrop() {
  const stage = $('stage'), editor = $('html'), marker = $('drop-mark');
  let active = null, pattern = false, zone, plan, rejection;
  const guides = el('div',undefined,'alignment-guides');
  guides.hidden = true;
  stage.parentElement.append(guides);
  function clearZone() {
    marker.hidden = true;
    guides.hidden = true;
    zone?.classList.remove('valid-zone');
    zone = null;
  }

  function finish() {
    active = null;
    clearZone();
    plan = rejection = null;
    document.body.classList.remove('dragging');
  }
  function line(x,y,size,vertical=false) {
    marker.hidden = false;
    Object.assign(marker.style,{
      left:x+'px', top:y+'px',
      width:(vertical ? 3 : size)+'px', height:(vertical ? size : 3)+'px'
    });
  }
  function overPreview(event) {
    const parent = stage.querySelector('.body') || stage;
    let widget = event.target.closest('[data-kind]');
    const cell = event.target.closest('[data-cell]');
    if (cell) {
      zone = cell;
      return {parentKey:widget.dataset.layerId,cell:Number(cell.dataset.cell)};
    }
    // A split owns its boundary, but its two layout groups remain editable.
    const fixed = event.target.closest('.ScrollView, .TabView');
    if (fixed && !widget?.closest('.Panel')) widget = fixed;
    // An empty strip between siblings is also a drop slot.
    if (!widget && parent.contains(event.target)) {
      widget = [...parent.children].find(child =>
        child.dataset.kind && child.getBoundingClientRect().top > event.clientY);
    }
    if (!widget || (!pattern && active === 'Window')) {
      zone = parent;
      const box = parent.getBoundingClientRect();
      const last = parent.lastElementChild?.getBoundingClientRect();
      line(box.left + 12, Math.min((last?.bottom || box.top+10)+6,box.bottom-6),box.width-24);
      return {};
    }
    const rect = widget.getBoundingClientRect();
    const horizontal = widget.parentElement.matches('.Horizontal, .Grid');
    const point = StudioViewport.point(widget,event.clientX,event.clientY);
    const fraction = horizontal ? point.x/widget.offsetWidth : point.y/widget.offsetHeight;
    const layout = widget.matches('.Horizontal,.Vertical,.Grid,.Panel');
    if (layout && widget === event.target) {
      // In the gap between controls, use the next sibling as the anchor.
      const row = widget.matches('.Horizontal,.Grid');
      const next = [...widget.children].find(child => {
        if (!child.dataset.kind) return false;
        const box = child.getBoundingClientRect();
        if (!row) return event.clientY < box.top;
        return event.clientY < box.top || (event.clientY < box.bottom && event.clientX < box.left);
      });
      if (next) {
        const box = next.getBoundingClientRect();
        if (row) line(box.left-4,box.top,box.height,true);
        else line(box.left,box.top-4,box.width);
        return relativeTo(next,'before');
      }
    }
    const inside = layout && (widget.classList.contains('vacant') || (fraction > .22 && fraction < .78));
    const before = fraction < .5;
    if (inside) {
      if (widget.matches('.Horizontal')) line(rect.right-4,rect.top,rect.height,true);
      else line(rect.left,rect.bottom-4,rect.width);
    } else if (horizontal) line(before ? rect.left-4 : rect.right+1,rect.top,rect.height,true);
    else line(rect.left,before ? rect.top-4 : rect.bottom+1,rect.width);
    return relativeTo(widget,inside ? 'inside' : before ? 'before' : 'after');
  }
  function relativeTo(widget,edge) {
    zone = edge === 'inside' ? widget : widget.parentElement;
    if (pattern) {
      const item = StudioDesigner.lookup(widget.dataset.layerId);
      if (!item) return null;
      if (edge === 'inside') return {parentKey:item.node.id};
      const parent = item.parent;
      return {parentKey:parent.kind === 'Window' ? 'window' : parent.id,
        index:parent.children.indexOf(item.node)+(edge === 'after' ? 1 : 0)};
    }
    return widget.dataset.sourceId ? {id:widget.dataset.sourceId,edge} : {line:Number(widget.dataset.line),edge};
  }
  function overEditor(event) {
    const box = editor.getBoundingClientRect(), css = getComputedStyle(editor);
    const text = editor.value.split('\n'), row = parseFloat(css.lineHeight);
    const top = box.top + parseFloat(css.paddingTop) - editor.scrollTop;
    const index = Math.min(text.length,Math.max(0,Math.round((event.clientY-top)/row)));
    line(box.left+6,Math.min(box.bottom-4,Math.max(top+index*row-1,box.top)),box.width-12);
    return {caret:index === text.length ? editor.value.length : text.slice(0,index).join('\n').length + (index ? 1 : 0)};
  }
  function destination(event) {
    clearZone();
    if (!StudioDesigner.valid || !StudioDesigner.design) return null;
    let placement;
    if (stage.contains(event.target)) placement = overPreview(event);
    else if (event.target === editor && !pattern) placement = overEditor(event);
    else {
      const layer = event.target.closest('[data-layer]');
      if (layer) {
        zone = layer;
        placement = {parentKey:layer.dataset.layer};
      }
    }
    if (!placement) return null;
    if (pattern) placement.pattern = true;
    const key = JSON.stringify(placement);
    if (key !== plan) {
      plan = key;
      rejection = null;
      try { prepareInsertion(active,placement); }
      catch (error) { rejection = error.message; }
    }
    if (rejection) { clearZone(); return null; }
    zone?.classList.add('valid-zone');
    if (zone && stage.contains(zone)) {
      const origin = stage.getBoundingClientRect(), bounds = zone.getBoundingClientRect();
      guides.hidden = false;
      guides.style.left = bounds.left-origin.left + 'px';
      guides.style.top = bounds.top-origin.top + 'px';
    }
    return placement;
  }

  document.addEventListener('dragstart',event => {
    const button = event.target.closest('[draggable=true]:is([data-name],[data-pattern])');
    if (!button || !compiler) return;
    if (!StudioDesigner.design || !StudioDesigner.valid) { event.preventDefault(); return; }
    pattern = !!button.dataset.pattern;
    active = button.dataset.pattern || button.dataset.name;
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData('application/x-kgn-component',active);
    document.body.classList.add('dragging');
  });
  document.addEventListener('dragover',event => {
    if (!active) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = destination(event) ? 'copy' : 'none';
  });
  document.addEventListener('drop',event => {
    if (!active) return;
    event.preventDefault();
    const placement = destination(event), name = active;
    if (!placement && rejection) notify(rejection,true);
    finish();
    if (placement) insertComponent(name,placement);
  });
  document.addEventListener('dragend',finish);
  document.addEventListener('dragleave',event => {
    if (!event.relatedTarget) clearZone();
  });
}
