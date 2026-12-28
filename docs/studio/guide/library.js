'use strict';
const names = Object.values(groups).flat();
let selected = null, exampleSource;
const displayName = name => name.replace(/([a-z])([A-Z])/g,'$1 $2');

// Small, inert illustrations keep the library draggable even over a text field.
function illustration(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 88 34');
  svg.setAttribute('aria-hidden','true');
  const ink = '#465975', line = '#9caec5', accent = '#2463be', pale = '#deebff';
  function draw(type,attrs,text) {
    const shape = document.createElementNS(ns,type);
    for (const [key,value] of Object.entries(attrs)) shape.setAttribute(key,value);
    if (text) shape.textContent = text;
    svg.append(shape);
  }
  const box = (x,y,width,height,fill='white',stroke=line,rx=3) => draw('rect',{x,y,width,height,fill,stroke,rx});
  const path = (d,stroke=ink,width=1.4) => draw('path',{d,stroke,fill:'none','stroke-width':width});
  const dot = (cx,cy,r,fill=accent,stroke='none') => draw('circle',{cx,cy,r,fill,stroke});
  const txt = (x,y,text,size=10,fill=ink) => draw('text',{x,y,fill,'font-size':size},text);
  const field = () => box(7,6,74,22);
  switch(name) {
    case 'Window': case 'WebView':
      box(17,3,54,28); path('M17 11h54',line); dot(22,7,1.4); dot(27,7,1.4,line);
      if (name === 'WebView') {dot(44,20,7,'none',ink); path('M37 20h14m-7-7q-6 7 0 14q6-7 0-14',ink,1);}
      break;
    case 'Label': txt(26,22,'Label',14); break;
    case 'Button': box(12,5,64,24,accent,accent,5); txt(27,21,'Button',11,'white'); break;
    case 'TextBox': field(); txt(14,21,'Text'); path('M35 11v12',accent); break;
    case 'TextArea': case 'RichTextEditor':
      box(10,3,68,28); path('M16 11h43m-43 6h53m-53 6h26',line);
      if(name==='RichTextEditor') path('M16 11h31',accent,3);
      break;
    case 'PasswordBox': field(); for(let i=0;i<6;i++) dot(16+i*8,17,2,ink); break;
    case 'Checkbox': case 'RadioButton': case 'Toggle':
      if(name==='Checkbox') {box(15,10,14,14,accent,accent);path('M18 17l3 3 5-6','white',1.8);}
      if(name==='RadioButton') {dot(22,17,7,'white',accent);dot(22,17,4);}
      if(name==='Toggle') {box(26,8,36,18,accent,accent,10);dot(53,17,6.5,'white');}
      else txt(35,21,'Option',11);
      break;
    case 'ComboBox': field();txt(14,21,'Select'); path('m65 15 4 4 4-4'); break;
    case 'Slider': case 'ProgressBar':
      box(8,15,72,5,'#dae3f1','none');box(8,15,46,5,accent,'none');
      if(name==='Slider') dot(54,17.5,5.5,'white',accent);
      break;
    case 'Image': box(20,3,48,28,pale);dot(55,11,3);path('M23 26l12-12 10 10 7-6 10 8',accent);break;
    case 'Horizontal': case 'SplitView': case 'Vertical': case 'Grid': case 'Panel': case 'ScrollView': case 'TabView':
      if(name==='Horizontal'||name==='SplitView') {
        box(13,5,29,24,pale,accent);box(46,5,29,24);
        if(name==='SplitView') path('M44 5v24',ink);
      } else if(name==='Vertical') {box(17,4,54,11,pale,accent);box(17,19,54,11);}
      else if(name==='Grid') for(let i=0;i<4;i++) box(17+i%2*29,4+Math.floor(i/2)*15,25,11,i===0?pale:'white',i===0?accent:line);
      else {box(13,7,62,24);if(name==='TabView')box(13,3,23,9,pale,accent);
        if(name==='Panel')path('M20 7h21',accent,3);
        if(name==='ScrollView')path('M69 11v9',accent,3);
      }
      break;
    case 'Separator':path('M11 17h66',line);break;
    case 'ListView':case 'TreeView':case 'TableView':
      box(16,3,56,28);path('M24 10h37M24 17h33M24 24h41',line);
      if(name==='TreeView')path('M20 8v16h4m-4-7h4',accent);
      if(name==='ListView')box(20,14,48,6,pale,accent,1);
      if(name==='TableView')path('M16 13h56M35 3v28M54 3v28',accent,1);
      break;
    case 'MenuBar': case 'ContextMenu': case 'Toolbar': case 'StatusBar':
      if(name==='Toolbar'){box(9,7,70,20);path('M17 17h10m-5-5v10M37 12h11v10H37zM58 17h13',accent);}
      else if(name==='ContextMenu'){box(21,3,46,28);txt(29,14,'Copy');txt(29,25,'Paste');}
      else {field();txt(15,21,name==='MenuBar'?'File    Edit':'Ready');}
      break;
    case 'Tooltip': box(18,5,52,19,ink,ink);path('M39 24l5 5 5-5');txt(30,18,'Details',9,'white');break;
    case 'DatePicker': field();txt(13,21,'Apr 21');box(59,11,14,13);path('M59 15h14M62 9v4m7-4v4',accent);break;
    case 'ColorPicker': case 'ColorDialog': for(let i=0;i<4;i++) box(14+i*16,10,13,14,[accent,'#7c60bc','#ce6f53','#1b887d'][i],'none');break;
    case 'Canvas':box(15,3,58,28);path('M23 23Q42 -2 41 18T65 10',accent,2);break;
    default: box(19,3,50,28);path('M19 10h50M25 15h24',line);box(48,20,15,6,accent,accent,2);
  }
  return svg;
}

function catalog() {
  const nav = $('catalog');
  const query = $('search').value.trim().toLowerCase().replace(/[ _-]/g,'').replace(/^native/,'');
  nav.replaceChildren();
  let count = 0;
  for (const [group,items] of Object.entries(groups)) {
    const visible = items.filter(n => n.toLowerCase().includes(query));
    count += visible.length;
    if (!visible.length) continue;
    const section = el('details'), heading = el('summary',group), tiles = el('div',undefined,'tiles');
    section.open = true;
    heading.append(symbol('down'));
    section.append(heading,tiles);
    for (const name of visible) {
      const button = el('button',undefined,'component');
      button.append(illustration(name),el('span',displayName(name)));
      button.dataset.name = name;
      button.draggable = true;
      button.title = 'View ' + name + ' or drag it into your app';
      button.onclick = () => openExample(name);
      tiles.append(button);
    }
    nav.append(section);
  }
  $('total').textContent = count;
  if (!count) nav.append(el('p','No matches. Try “button” or “grid”.'));
}

function binding(node) {
  if (node.kind === selected && !node.id.startsWith('__')) return node.id;
  for (const child of node.children) {
    const id = binding(child);
    if (id) return id;
  }
}
function snippet(root) {
  const id = root && binding(root);
  if (!id) return 'Give the component an id to access it in Rust.';
  const field = 'app.' + id;
  if (groups.Dialogs.includes(selected)) return 'let choice = ' + field + '.show(&app.window, "Choose")?;';
  if (selected === 'Button') return field + '.on_click(|| println!("Clicked"))?;';
  if (selected === 'TreeView') return target === 'windows' ? '#[cfg(windows)]\n' + field + '.on_activate(|item| {\n    // Map the stable TreeItem to a collection or request.\n    println!("Activated {item:?}");\n})?;' : 'let selected = ' + field + '.selection();\n// User activation binding is currently available on Windows.';
  if (['Label','TextBox','TextArea','PasswordBox'].includes(selected)) return 'let value = ' + field + '.text()?;';
  return 'let control = &' + field + ';';
}


function openExample(name) {
  StudioDesigner.showPane('library');
  StudioLayouts.components();
  selected = name;
  $('library').hidden = true;
  $('example').hidden = false;
  $('name').textContent = displayName(name);
  $('note').textContent = components[name][2];
  $('insert').dataset.name = name;
  $('insert-hint').textContent = name === 'Window' ? 'Wraps a fragment. Only one window is allowed.' :
    'Drag to the preview or insert at the HTML cursor.';
  refreshExample();
  StudioLayouts.refresh();
  $('example').querySelector('.example-body').scrollTop = 0;
  $('library-back').focus({preventScroll:true});
  if (location.hash !== '#' + slug(name)) history.replaceState(null,'','#' + slug(name));
}

function closeExample() {
  const previous = selected;
  selected = null;
  $('example').hidden = true;
  $('library').hidden = !$('patterns').hidden;
  if (location.hash) history.replaceState(null,'',location.href.split('#')[0]);
  $('catalog').querySelector('[data-name="' + previous + '"]')?.focus({preventScroll:true});
}

function locationExample() {
  const name = names.find(n => slug(n) === location.hash.slice(1));
  if (name) openExample(name);
  else if (selected) closeExample();
}

// Keep both halves stable while someone copies the HTML and then the CSS.
function refreshExample() {
  const {html,css} = workspace.current;
  try { exampleSource = StudioInsert.snippet(selected,html,css); }
  catch { exampleSource = StudioInsert.snippet(selected); }
  highlight($('example-html'),exampleSource.html,'html');
  highlight($('example-css'),exampleSource.css,'css');
  $('sample-styles').hidden = !exampleSource.css;
  displayExample();
}
function displayExample() {
  if (!compiler || !exampleSource) return;
  const {root} = compileSource(exampleSource,false);
  if (!root) return;
  $('example-preview').classList.toggle('window',selected === 'Window');
  $('example-preview').replaceChildren(preview(root,target,'sample'));
  $('snippet').textContent = snippet(root);
}

// Keep collapsed desktop groups reachable in the horizontal mobile library.
matchMedia('(max-width: 800px)').addEventListener('change',event => {
  if (event.matches) $('catalog').querySelectorAll('details').forEach(group => {group.open = true;});
});
$('search').oninput = catalog;
$('search').onkeydown = event => {
  if (event.key === 'Enter') $('catalog').querySelector('.component')?.click();
};
$('library-back').onclick = closeExample;
$('previous').onclick = () => openExample(names[(names.indexOf(selected)+names.length-1)%names.length]);
$('next').onclick = () => openExample(names[(names.indexOf(selected)+1)%names.length]);
$('support').onclick = () => {
  const support = capabilities[selected].map(entries => new Map(entries));
  const rows = new Map(capabilities[selected].flat());
  $('support-title').textContent = selected + ' CSS';
  $('css-note').textContent = rows.size ? 'Sizes use native layout units. A dash means the property is unavailable.' :
    'The operating system manages this component. It has no direct CSS settings.';
  $('matrix').closest('table').hidden = !rows.size;
  $('matrix').replaceChildren();
  for (const [property,value] of rows) {
    const row = el('tr'), label = el('td');
    label.append(el('code',property),el('small',value));
    row.append(label);
    for (const platform of support) row.append(el('td',platform.has(property) ? 'Yes' : '—'));
    $('matrix').append(row);
  }
  $('properties').showModal();
};
