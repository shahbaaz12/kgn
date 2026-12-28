// Render only validated node types. User markup is never inserted into the page.
function el(tag, text, cls) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (cls) element.className = cls;
  return element;
}
function cssLength(length) {
  if (!length) return '';
  return length.Px !== undefined ? length.Px + 'px' : length.Percent + '%';
}
function dimensions(element, style) {
  const s = element.style;
  s.width = cssLength(style.width);
  s.height = cssLength(style.height);
  for (const [key, prop] of Object.entries({x:'left', y:'top', margin:'margin', gap:'gap', padding:'padding', size:'fontSize'})) {
    if (style[key] !== null) s[prop] = style[key] + 'px';
  }
  if (style.x !== null || style.y !== null) s.position = 'absolute';
  if (style.family) s.fontFamily = style.family;
  if (style.bold !== null) s.fontWeight = style.bold ? 'bold' : '400';
  if (style.color !== null) s.color = '#' + style.color.toString(16).padStart(6,'0');
  if (style.columns) s.gridTemplateColumns = 'repeat(' + style.columns + ', minmax(0, 1fr))';
}

function treeItem(item) {
  if (!item.children.length) return el('div',item.text);
  const branch = el('details');
  branch.open = 'expanded' in item.attrs;
  branch.append(el('summary',item.text));
  for (const child of item.children) branch.append(treeItem(child));
  return branch;
}
function tableRows(items, table) {
  for (const item of items) {
    if (item.tag === 'tr') {
      const row = table.insertRow();
      for (const cell of item.children) row.append(el(cell.tag === 'th' ? 'th' : 'td', cell.text));
    } else tableRows(item.children,table);
  }
}
function makeWidget(node, handles) {
  const {kind, text, attrs, data, children} = node;
  const input = type => {
    const result = el('input');
    result.type = type;
    result.value = text;
    return result;
  };
  const appendChildren = parent => {
    for (const child of children) parent.append(renderNode(child,handles));
    return parent;
  };
  switch (kind) {
    case 'Label': case 'StatusBar': return el('div',text);
    case 'Button': case 'ColorPicker': return el('button',text);
    case 'TextBox': return input('text');
    case 'PasswordBox': return input('password');
    case 'DatePicker': return input('date');
    case 'TextArea': case 'RichTextEditor': return el('textarea',text);
    case 'Checkbox': case 'Toggle': case 'RadioButton': {
      const wrapper = el('label');
      const box = input(kind === 'RadioButton' ? 'radio' : 'checkbox');
      box.name = handles.scope + '-radio';
      box.checked = 'checked' in attrs && !['false','0'].includes(attrs.checked);
      box.disabled = 'disabled' in attrs && !['false','0'].includes(attrs.disabled);
      wrapper.append(box,text);
      return wrapper;
    }
    case 'Slider': case 'ProgressBar': {
      const field = kind === 'Slider' ? input('range') : el('progress');
      field.max = attrs.max || 100;
      field.min = attrs.min || 0;
      field.value = Number(attrs.value) || 0;
      return field;
    }
    case 'ListView': case 'ComboBox': {
      const list = el('select');
      if (kind === 'ListView') list.size = Math.max(2,data.length);
      for (const row of data) {
        const option = el('option',row.text);
        option.selected = 'selected' in row.attrs;
        list.append(option);
      }
      if (attrs.selected !== undefined) list.selectedIndex = Number(attrs.selected);
      return list;
    }
    case 'TableView': {
      const table = el('table');
      tableRows(data,table);
      return table;
    }
    case 'TreeView': {
      const tree = el('div');
      for (const row of data) tree.append(treeItem(row));
      return tree;
    }
    case 'Image': return el('div',attrs.alt || 'Image');
    case 'Canvas': return el('div');
    case 'WebView': return el('div','Web content area');
    case 'Separator': return el('hr');
    case 'Panel': {
      const panel = el('fieldset');
      panel.append(el('legend',text));
      return appendChildren(panel);
    }
    case 'TabView': {
      const tabs = el('div'), bar = el('div',undefined,'tab-bar'), page = el('div',undefined,'tab-page');
      tabs.append(bar,page);
      const pages = children.map(c => renderNode(c,handles));
      tabs.selectPage = index => {
        if (!pages[index]) return;
        tabs.selectedPage = index;
        Array.from(bar.children).forEach((tab,i) => tab.setAttribute('aria-pressed',String(i === index)));
        page.replaceChildren(pages[index]);
        tabs.dispatchEvent(new CustomEvent('split-tabchange',{bubbles:true,detail:{index}}));
      };
      children.forEach((child, i) => {
        const tab = el('button',child.attrs.title || child.text);
        tab.dataset.page = child.id;
        tab.onclick = () => tabs.selectPage(i);
        bar.append(tab);
      });
      bar.children[Number(attrs.selected || 0)]?.click();
      return tabs;
    }
    case 'ScrollView': {
      const scroller = appendChildren(el('div'));
      if (scroller.firstChild) {
        scroller.firstChild.style.width = (attrs['content-width'] || 800) + 'px';
        scroller.firstChild.style.height = (attrs['content-height'] || 600) + 'px';
      }
      return scroller;
    }
    case 'SplitView': {
      const split = appendChildren(el('div'));
      return StudioSplitView.install(split,node,handles);
    }
    case 'MenuBar': case 'ContextMenu': case 'Toolbar': {
      const menu = el('div');
      for (const item of data) {
        if (kind === 'MenuBar') menu.append(treeItem({...item,text:item.attrs.label || item.attrs.title || item.text}));
        else menu.append(item.tag === 'hr' ? el('hr') : el('button', item.attrs.label || item.text));
      }
      return menu;
    }
    case 'Horizontal': case 'Vertical': case 'Grid': return appendChildren(el('div'));
    case 'Tooltip':
      handles.tips.push(node);
      return document.createComment('tooltip');
    default: {
      const dialog = el('div',kind,'deferred');
      dialog.append(el('small','Opens on request from Rust'));
      return dialog;
    }
  }
}
function renderNode(node, handles) {
  const view = makeWidget(node,handles);
  if (view.nodeType !== 1) return view;
  view.classList.add(node.kind);
  view.dataset.kind = node.kind;
  view.dataset.layerId = node.id;
  if (node.style.width) view.dataset.fixedWidth = '';
  if (node.style.height) view.dataset.fixedHeight = '';
  if (node.attrs.id) view.dataset.sourceId = node.attrs.id;
  view.dataset.line = node.line;
  handles.controls.set(node.id,view);
  dimensions(view,node.style);
  for (const [attr, property] of [['disabled','disabled'],['readonly','readOnly']]) {
    if (attr in node.attrs) view[property] = !['false','0'].includes(node.attrs[attr]);
  }
  return view;
}
function preview(root, target, scope = 'app') {
  const handles = {controls:new Map(), tips:[], scope};
  const frame = el('div',undefined,'frame ' + target);
  handles.frame = frame;
  frame.controls = handles.controls;
  const chrome = el('div',undefined,'chrome');
  const title = el('span',root.text);
  const buttons = el('span',target === 'macos' ? '' : target === 'linux' ? '−   □   ×' : '─   □   ×');
  buttons.setAttribute('aria-hidden','true');
  chrome.append(title,buttons);
  const body = el('div',undefined,'body');
  dimensions(body,{...root.style,x:null,y:null,width:null,height:null});
  if (root.style.width) frame.style.width = cssLength(root.style.width);
  if (root.style.height) body.style.height = cssLength(root.style.height);
  for (const child of root.children) body.append(renderNode(child,handles));
  for (const tip of handles.tips) {
    const control = handles.controls.get(tip.attrs.for);
    if (control) control.title = tip.text;
  }
  frame.append(chrome,body);
  return frame;
}
