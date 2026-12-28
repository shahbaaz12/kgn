'use strict';
function confirmDesign(title,message,label,action) {
  const dialog = $('confirm-action');
  $('question-title').textContent = title;
  $('question-body').textContent = message;
  $('accept-action').textContent = label;
  dialog.returnValue = '';
  dialog.onclose = () => { if (dialog.returnValue === 'accept') action(); };
  dialog.showModal();
}

const StudioLayouts = (() => {
  let category = 'components', choice = null;

  function browse(name) {
    category = name;
    choice = null;
    for (const button of document.querySelectorAll('[data-library]')) {
      button.setAttribute('aria-pressed',String(button.dataset.library === name));
    }
    const components = category === 'components';
    $('patterns').hidden = components;
    $('library').hidden = !components || !!selected;
    $('example').hidden = !components || !selected;
    if (components) return;
    $('pattern-list').replaceChildren();
    for (const item of StudioPatterns.layouts) {
      const button = el('button');
      const sample = {Row:'Horizontal',Column:'Vertical',Scroll:'ScrollView',Split:'SplitView',Tabs:'TabView'}[item] || item;
      button.append(illustration(sample),el('span',item));
      button.dataset.pattern = item;
      button.draggable = true;
      button.onclick = () => choose(item);
      $('pattern-list').append(button);
    }
    choose('Row');
  }
  function choose(name) {
    choice = name;
    for (const button of $('pattern-list').children) button.setAttribute('aria-pressed',String(button.dataset.pattern === name));
    refresh();
  }
  function refresh() {
    const destination = StudioDesigner.destination();
    const label = destination?.label || 'app';
    if (selected && selected !== 'Window') {
      $('insert').lastChild.textContent = destination ? 'Insert into ' + label : 'Insert into app';
      $('insert-hint').textContent = destination ? 'Select another parent in Layers to change the destination.' :
        'Drag to the canvas or insert at the HTML cursor.';
    } else if (selected) $('insert').lastChild.textContent = 'Insert into app';
    if (category === 'components') return;
    $('add-pattern').disabled = !compiler || !StudioDesigner.valid;
    $('add-pattern').lastChild.textContent = 'Insert ' + choice;
    $('destination').textContent = 'Into ' + (destination?.label || 'Window') + ' · ' + StudioPatterns.create(choice).description;
  }
  for (const button of document.querySelectorAll('[data-library]')) {
    button.onclick = () => {
      if (selected) closeExample();
      browse(button.dataset.library);
    };
  }
  $('add-pattern').onclick = () => insertComponent(choice,{pattern:true,...StudioDesigner.destination()?.placement});

  // A sparse grid requires real native layout nodes. Materialize them only when
  // a particular cell is chosen. The exported window has no dummy controls.
  function fillGrid(fragment,grid,cell,source) {
    const count = (grid.style.columns || 2) * 2;
    if (grid.children.length || !Number.isInteger(cell) || cell < 0 || cell >= count) {
      throw new Error('Select an empty cell in the current grid.');
    }
    const reserved = (source.html + source.css + fragment.html + fragment.css).replaceAll('-','_');
    let n = 0;
    const slots = Array.from({length:count},(_,i) => {
      do { n++; } while (reserved.includes('studio_cell_' + n));
      return '<div id="studio-cell-' + n + '">' + (i === cell ? fragment.html : '') + '</div>';
    });
    return {...fragment,html:slots.join('\n')};
  }
  return {components:() => browse('components'), refresh, fillGrid};
})();
