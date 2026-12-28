// Fixed illustrations. The catalog supplies a component name, never markup to render.
(() => {
  'use strict';
  const paths = {
    window:'M2 4h20v16H2zM2 9h20M6 6.5h1',
    close:'M5 5l14 14M19 5 5 19',
    check:'M4 12l5 5L20 6',
    down:'M5 9l7 7 7-7',
    eye:'M2 12Q12-2 22 12Q12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    calendar:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h1m5 0h1',
    folder:'M2 6h8l2 2h10v12H2ZM2 10h20',
    file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h4',
    copy:'M8 8h12v13H8zM4 16V3h11',
    paste:'M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6m-6 4h4',
    save:'M3 3h15l3 3v15H3zM8 3v6h8V3M7 21v-8h10v8',
    undo:'M9 4 3 10l6 6M3 10h12a6 6 0 0 1 6 6v3',
    redo:'M15 4l6 6-6 6M21 10H9a6 6 0 0 0-6 6v3',
    image:'M2 4h20v16H2zM3 18l6-6 4 4 3-3 5 5M18 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    web:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 2Q4 12 12 22Q20 12 12 2ZM2 12h20',
    printer:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 13h12v8H6zM17 11h1',
    info:'M12 11v6M12 7v.5',
    question:'M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 14M12 17v.5',
  };
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
  }
  function part(name, ...children) {
    const node = document.createElement('span');
    node.className = 'fx-' + name;
    node.append(...children);
    return node;
  }
  const field = (...children) => part('field', ...children);
  const button = text => part('button', text);
  const row = (...children) => part('row', ...children);
  const drop = text => field(text, icon('down'));
  const line = (name, text) => row(icon(name), text);
  const title = text => part('title', text, icon('close'));
  function dialog(name, content, ...actions) {
    return part('window', title(name), part('content', content),
      part('actions', ...actions.map(action => part(action === 'Cancel' || action === 'Yes' ? 'button' : 'default', action))));
  }
  const samples = {
    Window: () => part('window', title(line('window', 'Notes')), part('document')),
    Label: () => part('label', 'Ready'),
    Button: () => button('Save'),
    TextBox: () => field('Ada'),
    TextArea: () => part('editor', 'First line\nSecond line'),
    PasswordBox: () => field('', icon('eye')),
    Checkbox: () => row(part('tick', icon('check')), 'Keep a copy'),
    RadioButton: () => part('stack', row(part('checked'), 'Light'), row(part('radio'), 'Dark')),
    ComboBox: () => drop('Large'),
    Slider: () => part('meter', part('scale', '25', part('value', '100'), '200'), part('track')),
    Toggle: () => part('toggle'),
    ProgressBar: () => part('progress'),
    Image: () => part('photo', icon('image')),
    Horizontal: () => part('pair', button('Cancel'), button('Save')),
    Vertical: () => part('column', 'Name', field()),
    Grid: () => part('grid', 'City', field(), 'Country', field()),
    Panel: () => part('panel', part('legend', 'Options'), row(part('box'), 'Wrap text')),
    ScrollView: () => part('scroll', part('rail')),
    SplitView: () => part('split', part('files', 'Files'), part('divider'), part('blank')),
    TabView: () => part('tabs', part('active', 'Draft'), part('tab', 'History'), part('page')),
    Separator: () => part('rule'),
    ListView: () => part('list', part('selected', 'Inbox'), part('item', 'Sent')),
    TreeView: () => part('list', part('item', row(icon('down'), icon('folder'), 'src')),
      part('branch', line('file', 'main.rs'))),
    TableView: () => part('table', part('heading', 'Name'), part('heading', 'City'),
      part('cell', 'Ada'), part('cell', 'London')),
    MenuBar: () => part('menu', part('menubar', part('selected', 'File')), part('popup', line('save', 'Save'))),
    ContextMenu: () => part('popup', line('copy', 'Copy'), line('paste', 'Paste')),
    Toolbar: () => part('toolbar', line('undo', 'Undo'), part('disabled', line('redo', 'Redo'))),
    StatusBar: () => part('status', 'Ready'),
    Tooltip: () => part('tip', button('Save'), part('hint', 'Save this note')),
    RichTextEditor: () => part('editor', part('ink', 'Draft')),
    Canvas: () => part('canvas'),
    WebView: () => part('web', icon('web')),
    DatePicker: () => field('2026-05-12', icon('calendar')),
    ColorPicker: () => button(row(part('chip'), 'Choose ink')),
    OpenFile: () => dialog('Open', part('list', part('selected', line('file', 'Notes.txt'))), 'Open', 'Cancel'),
    SaveFile: () => dialog('Save As', row('File name', field('Notes.txt')), 'Save', 'Cancel'),
    FolderDialog: () => dialog('Browse For Folder', part('list', part('selected', line('folder', 'Documents'))), 'OK', 'Cancel'),
    Alert: () => dialog('Information', part('message', icon('info'), 'Saved changes.'), 'OK'),
    Confirm: () => dialog('Confirm', part('message', icon('question'), 'Discard changes?'), 'Yes', 'No', 'Cancel'),
    PrintDialog: () => dialog('Print', row(icon('printer'), drop('Default printer')), 'Print', 'Cancel'),
    ColorDialog: () => dialog('Color', part('swatches', ...['#cc3642','#e47922','#efbb33','#329562','#1860bb','#7f50c4']
      .map(color => {
        const swatch = part('chip');
        swatch.style.backgroundColor = color;
        return swatch;
      })), 'OK', 'Cancel'),
    FontDialog: () => dialog('Font', row(drop('Segoe UI'), drop('12')), 'OK', 'Cancel'),
  };
  window.forgeExample = entry => part('art', samples[entry.name]());
})();
