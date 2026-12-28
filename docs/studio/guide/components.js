// Component defaults used by the palette, its previews and source insertion.
const groups = {
  Controls: ['Window','Label','Button','TextBox','TextArea','PasswordBox','Checkbox',
    'RadioButton','ComboBox','Slider','Toggle','ProgressBar','Image'],
  Layout: ['Horizontal','Vertical','Grid','Panel','ScrollView','SplitView','TabView','Separator'],
  'Data and tools': ['ListView','TreeView','TableView','MenuBar','ContextMenu','Toolbar',
    'StatusBar','Tooltip','RichTextEditor','Canvas','DatePicker','ColorPicker','WebView'],
  Dialogs: ['OpenFile','SaveFile','FolderDialog','Alert','Confirm','PrintDialog','ColorDialog','FontDialog']
};
const slug = name => name === 'WebView' ? 'webview' :
  name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();

const components = {
  Window: ['<native-window title="My App"></native-window>', 'native-window { width: 800px; height: 560px; }',
    'A fragment gets a window automatically. Use native-window to set its title and initial size.'],
  Label: ['<label id="heading">Label</label>', '#heading { height: 24px; }', 'Change the label text in Rust with set_text.'],
  Button: ['<button id="button">Button</button>', '#button { width: 112px; height: 34px; }',
    'The id becomes a typed Rust field. Register a click handler before calling app.run().'],
  TextBox: ['<input id="text">', '#text { height: 34px; padding: 6px; }', 'Read the current value with text().'],
  TextArea: ['<textarea id="area"></textarea>', '#area { height: 100px; padding: 8px; }', 'A multiline text field can be made readonly.'],
  PasswordBox: ['<input type="password" id="password">', '#password { height: 36px; }', 'Keep secrets out of source. Literal values are compiled into the application.'],
  Checkbox: ['<native-checkbox id="checkbox">Checkbox</native-checkbox>', '#checkbox { height: 24px; }', 'Use the checked attribute for the initial state.'],
  RadioButton: ['<native-radio-button id="radio">Option</native-radio-button>', '#radio { height: 28px; }', 'Radio buttons offer a single selection.'],
  ComboBox: ['<select id="combo"><option>Option</option></select>', '#combo { width: 200px; height: 32px; }', 'Use selected on an option to set the initial choice.'],
  Slider: ['<input type="range" id="slider" min="0" max="100" value="50">', '#slider { height: 32px; }', 'Range values are integers.'],
  Toggle: ['<native-toggle id="toggle">Toggle</native-toggle>', '#toggle { height: 32px; }', 'Use a toggle for an on or off setting.'],
  ProgressBar: ['<progress id="progress" value="0" max="100"></progress>', '#progress { height: 18px; }', 'Rust updates progress with set_position.'],
  Image: ['<img id="image" alt="Image">', '#image { width: 180px; height: 100px; }', 'For file builds use a local BMP in src. Studio shows an empty image area.'],
  Horizontal: ['<div id="row"></div>', '#row { display: flex; gap: 8px; }', 'A flex row shares spare width between unsized children.'],
  Vertical: ['<div id="column"></div>', '#column { display: flex; flex-direction: column; gap: 8px; }', 'A column lays out its children from top to bottom.'],
  Grid: ['<div id="grid"></div>', '#grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }', 'Use equal-width tracks with 1fr or repeat(n, 1fr).'],
  Panel: ['<native-panel id="panel">Panel</native-panel>', '#panel { height: 90px; }', 'A panel draws a frame. Place child controls inside it with margin.'],
  ScrollView: ['<native-scroll-view id="scroll" content-width="440" content-height="300"><native-panel></native-panel></native-scroll-view>', '#scroll { height: 120px; }', 'The native scroll view owns one content widget.'],
  SplitView: ['<native-split-view id="split" divider="240"><div></div><div></div></native-split-view>', '#split { height: 120px; }', 'Drag the divider to resize two widgets or groups. Add vertical to stack the panes.'],
  TabView: ['<native-tab-view id="tabs"><native-panel title="Tab 1"></native-panel><native-panel title="Tab 2"></native-panel></native-tab-view>', '#tabs { height: 120px; }', 'Each direct child is a native page. Its title names the tab.'],
  Separator: ['<hr id="rule">', '#rule { height: 2px; }', 'A separator divides groups of related controls.'],
  ListView: ['<ul id="list"><li>Item</li></ul>', '#list { height: 110px; }', 'The selected attribute uses a zero-based index.'],
  TreeView: ['<native-tree-view id="tree"><item expanded>Inventory<item selected>GET List items</item><item>POST Add stock</item></item><item>Orders<item>GET List orders</item></item></native-tree-view>', '#tree { height: 180px; font-size: 15px; }', 'Nest collection and request rows. Edit native typography in Properties. Windows on_activate reports user activation, including folders; your Rust handler decides whether to expand or open.'],
  TableView: ['<table id="table"><tr><th>Column</th></tr></table>', '#table { height: 108px; }', 'Header cells name columns. Each data row becomes one native item.'],
  MenuBar: ['<native-menu-bar id="menu"><menu label="Menu"><item id="action">Item</item></menu></native-menu-bar>', '', 'Items with ids expose on_click handlers in Rust.'],
  ContextMenu: ['<native-context-menu id="context"><item>Item</item></native-context-menu>', '', 'Show this menu from Rust. The selection returns the numbered command.'],
  Toolbar: ['<native-toolbar id="toolbar"><button id="action">Button</button></native-toolbar>', '#toolbar { height: 38px; }', 'Toolbar buttons with ids expose typed command handles.'],
  StatusBar: ['<native-status-bar id="status">Ready</native-status-bar>', '#status { height: 28px; }', 'The initial message fills the first status part.'],
  Tooltip: ['<button id="target">Button</button>\n<native-tooltip id="tip" for="target">Tooltip</native-tooltip>', '#target { width: 112px; height: 34px; }', 'The for attribute must match a native widget id. Hover over the button to see the tooltip.'],
  RichTextEditor: ['<div contenteditable id="editor"></div>', '#editor { height: 104px; padding: 8px; }', 'Rich text accepts a hex text color. Most controls use the system palette.'],
  Canvas: ['<canvas id="canvas"></canvas>', '#canvas { height: 120px; }', 'A blank drawing area. Draw from Rust after creation.'],
  DatePicker: ['<input type="date" id="date">', '#date { width: 180px; height: 34px; }', 'Dates use YYYY-MM-DD. The operating system controls the display format.'],
  ColorPicker: ['<native-color-picker id="color">Choose color</native-color-picker>', '#color { width: 150px; height: 34px; }', 'Open the native chooser from Rust with choose.'],
  WebView: ['<native-webview id="browser" />', '#browser { height: 124px; }', 'This optional control embeds a browser. Set trusted content from Rust.']
};
for (const name of groups.Dialogs) {
  const tag = 'native-' + slug(name);
  components[name] = ['<' + tag + ' id="prompt" />', '',
    'This creates a dialog factory. Show it from a Rust handler when the user requests it.'];
}
