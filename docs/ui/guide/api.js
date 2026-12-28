// The generated registry supplies the public types, signatures and supported targets.
// Notes about choosing and combining controls live alongside the guide.
const usageNotes = {
  Window:['Label Button Horizontal','Keep controls alive until the event loop returns. A closed window cannot accept new children.'],
  Label:['TextBox StatusBar','Keep the label in a variable. When its last owner is dropped, the native control goes away.'],
  Button:['Toggle Checkbox Label','Registering a second click handler replaces the first. Put both actions in one callback when both must run.'],
  TextBox:['PasswordBox TextArea Button','Use TextArea for line breaks. A change callback has no text argument, so read the current value when needed.'],
  TextArea:['TextBox RichTextEditor ScrollView','Use a multiline field for plain text. Use RichTextEditor to apply formatting to a selection.'],
  PasswordBox:['TextBox Button','Masking affects the display only. Avoid writing the string returned by text() to logs.'],
  Checkbox:['RadioButton Toggle','Set the initial check state explicitly and read it with is_checked(). The caption does not indicate the state.'],
  RadioButton:['Checkbox Toggle ComboBox','On Linux (GTK), all RadioButton controls in the same window share one group. Visual frames and creation order do not create separate groups. Use two ComboBox controls for independent choices.'],
  ComboBox:['ListView TextBox','Nonempty initial text creates a first choice. Count it when selecting by index.'],
  Slider:['ProgressBar Label','Use set_location(x, y) to move the slider. Use set_position(value) to change its value.'],
  Toggle:['Checkbox Button','Call is_checked() to see if the toggle is on.'],
  ProgressBar:['Slider StatusBar','Call set_range to choose your scale. The control can limit values to the maximum you set.'],
  Image:['Canvas Label','Supply a readable BMP path relative to the process working directory. Keep a mutable binding for loading or clearing.'],
  Horizontal:['Vertical Grid Button','Set a nonnegative gap. Reapply the layout when the window changes size.'],
  Vertical:['Horizontal Grid ScrollView','Reserve enough height for every gap and inset. Reapply when the available height changes.'],
  Grid:['Horizontal Vertical Panel','Start with at least one column and keep the child order consistent across resize callbacks.'],
  Panel:['Checkbox Grid TabView','The frame is visual. Position its controls in the window and allow clearance for the caption.'],
  ScrollView:['TextArea Label SplitView','Set the full size of the content as well as the size of the visible area. Keep the content control alive.'],
  SplitView:['TabView ScrollView Horizontal','Choose hosted panes or an on_layout callback. Enable tab-view as well as split-view to remember tab positions.'],
  TabView:['Panel SplitView Label','Add a tab before attaching its page. Preserve the page control for the lifetime of the tab.'],
  Separator:['Panel Horizontal Vertical','Leave enough vertical space around the horizontal rule to keep adjacent text legible.'],
  ListView:['ComboBox TableView TreeView','Check for an empty selection and resolve indices again after removing rows.'],
  TreeView:['ListView TableView TreeItem','Removing a branch invalidates its descendants. Keep opaque tree IDs separate from row indices.'],
  TableView:['ListView TreeView','Define columns first. Check the selected row before updating a cell and use zero-based indices.'],
  MenuBar:['ContextMenu Toolbar Submenu','Keep the menu owner alive while commands are in use. Use the command identifier returned by each item.'],
  ContextMenu:['MenuBar Toolbar','Reserve zero and give commands distinct IDs. macOS uses content-view coordinates, while Windows and GTK use screen coordinates.'],
  Toolbar:['MenuBar Button StatusBar','Use the returned command ID when enabling and disabling an action. The toolbar position can differ from the ID.'],
  StatusBar:['Toolbar Label ProgressBar','Create the parts before setting text. The part index starts at zero.'],
  Tooltip:['Button Label','Retain both the tooltip and its target. Put essential instructions directly in the interface as well.'],
  RichTextEditor:['TextArea FontDialog ColorDialog','Select the intended span before applying color. Native selection offsets need care with non-ASCII text.'],
  Canvas:['Image ColorDialog','Use nonnegative dimensions for shapes. Check the packed color order before drawing.'],
  WebView:['Window TextArea','Install the platform web runtime. Wait for the intended document to load before evaluating code that accesses its elements.'],
  DatePicker:['SystemTime TextBox','Validate the calendar date before assigning it. Reading an unset date can yield None.'],
  ColorPicker:['ColorDialog Canvas','Handle a cancelled selection and preserve the previous color. The explicit click hook is Windows-only.'],
  OpenFile:['SaveFile FolderDialog','Cancel returns Ok(None). Check that the user chose a file before you read it.'],
  SaveFile:['OpenFile Confirm','This dialog returns a path. Ask before replacing a file and check for errors when you write it.'],
  FolderDialog:['OpenFile ListView','Check for Cancel before listing the folder. Your app can lose access to the folder after the user selects it.'],
  Alert:['Confirm Window','An alert only shows a message. Use Confirm when you need a yes or no answer.'],
  Confirm:['Alert SaveFile','Handle Yes, No and Cancel independently. Cancellation should leave the pending action untouched.'],
  PrintDialog:['PrintJob FontDialog','Choosing print settings creates a job. Calling print_text actually submits content.'],
  ColorDialog:['Color ColorPicker Canvas','Keep the previous color on cancellation. Use the channel conversion helpers for packed drawing colors.'],
  FontDialog:['FontSelection FontWeight RichTextEditor','The point size is in tenths of a point. Convert it explicitly and account for the native layout units of the target control.']
};

const typeDescriptions = {
  AbstractFactory:'Creates windows and gives you a factory for each component type.',
  Factory:'Creates a control, layout or dialog of the type you choose.',
  FactoryProvider:'Sets up the native toolkit for your platform.',
  SystemFactory:'The factory returned by FactoryProvider::system on the UI thread.',
  Component:'Shared operations for a native control, including bounds, visibility, text and enabled state.',
  Build:'Construct a control from its parent window, initial text and rectangle. Factories call this trait for you.',
  Dialog:'Open a native dialog and distinguish its accepted value from cancellation.',
  Clickable:'Register or invoke an action on a control that supports activation.',
  Checkable:'Read and set the selected state of checkboxes, toggles and radio buttons.',
  Editable:'Register edit callbacks and toggle read-only mode for plain text inputs.',
  Control:'Backend wrapper used by native components. Keep access on the UI thread.',
  Result:'An operation that returns a value or a native UI error.',
  Error:'Distinguishes rejected arguments or state from failures reported by the operating system.',
  FontWeight:'The supported choices for changing text weight independently of size and family.',
  Sizing:'Set preferred control dimensions or override the area used by a layout.',
  Positioning:'Move a control within its parent or a window on the screen.',
  Margin:'Set equal outer spacing on all four sides of a control or layout.',
  Padding:'Set equal inner spacing on all four sides where the native control supports it.',
  Typography:'Change the font family, size and weight of controls that support text styling.',
  Rect:'An origin and size in client pixels, shared by controls and layouts.',
  Color:'Red, green and blue channels returned by the native color dialog.',
  FontSelection:'The selected font family, size, weight and other platform-supported settings.',
  PrintJob:'A native print job returned when the user accepts the print dialog.',
  Submenu:'A menu of commands created by MenuBar.',
  TreeItem:'An ID for one item in a TreeView. Use it to find the same item after rows move.',
  SYSTEMTIME:'Date and time fields used by the native date picker.',
  SystemTime:'Portable name for the date picker’s calendar fields.',
  Layout:'Compute child rectangles or apply them to a set of native controls.',
  wide:'Convert a string to a null-terminated wide character sequence on Windows.'
};
const memberDescriptions = {
  set_text:'Replace the control’s text. Use this on a control with an editable value or caption.',
  text:'Read the current text as an owned string.',
  set_visible:'Pass false to hide the control or true to show it. GTK shows child controls when the window opens.',
  set_enabled:'Change whether the control can receive user input.', is_enabled:'Read the enabled state.',
  bounds:'Read the current origin, width and height.', set_bounds:'Update the entire rectangle with one call.',
  control:'Borrow the backing native control.', build:'Construct the requested type for the supplied parent and bounds.',
  click:'Trigger native activation on an enabled control.', on_click:'Run the callback when the control is activated.',
  on_change:'Run the callback when the text changes. Call text() to read the new value. Registering again replaces the previous handler.',
  on_resize:'Get the client area once during registration and again when it changes. Windows and macOS replace the previous handler. Linux keeps each registered handler.',
  on_destroy:'Run the registered cleanup once when the window is destroyed.', on_command:'Run a callback for this window command ID. Registering the same ID again replaces its previous callback.',
  on_layout:'Register a callback to place controls in the two pane rectangles. It replaces the previous callback or hosted panes. Call arrange() to set the full area.',
  is_checked:'Read the current selection state.', set_checked:'Set the selection state explicitly.',
  set_read_only:'Pass true to prevent editing while keeping the contents available.',
  set_location:'Move the origin without changing the numeric value.', set_position:'Set the origin in parent coordinates.',
  set_width:'Set the width in native layout units.', set_height:'Set the height in native layout units.',
  set_margin:'Replace the outer spacing.', set_padding:'Replace the inner spacing.', set_gap:'Set the distance between cells.',
  set_font_family:'Request an installed typeface by name.', set_font_size:'Use a positive size in native layout units.',
  set_font_weight:'Choose normal or bold text.', set_range:'Set the minimum and maximum. The minimum cannot exceed the maximum.',
  selection:'Read the selected item if one exists.', len:'Return the current number of entries.', is_empty:'Return true when the collection has no entries.',
  Invalid:'The supplied argument or current UI state is invalid.', System:'The operating system rejected an operation. The error includes the operation and native code.',
  Output:'The value of a confirmed dialog result.', show:'Show the dialog and return the selected value or cancellation.',
  factory:'Get a factory for the requested component type.', window:'Create a native window with the specified client area.',
  set_limits:'For a split group, pass the first pane’s minimum and maximum, then the second pane’s minimum and maximum. Use 0 ≤ minimum ≤ maximum for each pair.', remember_tabs:'Requires both split-view and tab-view. Keep the split view in an Rc.',
  close:'Close the window. Its controls can no longer be used.', next_id:'Allocate a command identifier for this window.',
  handle:'Retrieve the live backend handle or report that the owner is closed.',
  hwnd:'Borrow the platform handle for native integration. Keep its owner alive.',
  client_rect:'Read the area available to child controls, excluding the outer window frame.',
  layout:'Choose a typed layout factory. Grid takes a column count before its gap.',
  position:'Read the position in the configured range.', set_vertical:'Choose vertically stacked panes when true or side-by-side panes when false.',
  set_divider:'Request a divider position in the current orientation.', divider:'Read the displayed position after applying size limits.',
  preferred_divider:'Read the saved target position even when the available space forces a smaller pane.',
  restore_divider:'Restore the preferred position for a group layout.', set_panes:'Host two existing controls. Keep both controls alive.',
  set_content:'Use an existing control as the scrollable content.', set_content_size:'Set the virtual extent independently of the viewport size.',
  scroll_to:'Request the horizontal and vertical offsets within the virtual content.',
  add_tab:'Append a tab and return its index.', set_page:'Attach a content control to an existing tab.',
  add_column:'Insert a column with a title and initial width.', set_cell:'Update one cell using its zero-based row and column.',
  push:'Append an entry and return its index.', item_text:'Copy the text of the requested entry.',
  insert:'Add a root node or a child of the supplied tree item.', remove:'Remove the selected entry from its collection.',
  expand:'Expand a branch when true or collapse it when false.', select:'Select an existing entry.',
  add_button:'Create a toolbar command and register its action.', set_button_enabled:'Enable or disable a toolbar command by ID.',
  add_menu:'Append a named submenu to the menu bar.', add_item:'Append a menu command with its visible caption.',
  add_separator:'Add a separator between groups of menu commands.', set_parts:'Set status areas by their right-hand boundaries, measured from the left edge. Use increasing edges. End with -1 to fill the remaining width. Use 1 to 255 parts for portable code.',
  set_part_text:'Change the text of one status area.', attach:'Show a hint when the pointer rests over the target.',
  date:'Read the selected calendar date, if any.', set_date:'Set the local calendar date or clear the current selection.',
  load_bmp:'Load a bitmap from the supplied path and retain the native image resource.',
  replace_selection:'Replace the selected span with the supplied text.', undo:'Undo the previous edit if one is available.',
  set_text_color:'Set the packed color of the current text selection.', line:'Draw a line between the specified endpoints.',
  rectangle:'Draw a rectangle using an origin, width, height and packed color.', draw_text:'Draw a string at the given origin.',
  navigate:'Request navigation to the supplied address.', with_data_folder:'Use a separate profile for the browser. Requires macOS 14 or later on Mac.',
  from_colorref:'Unpack a color with red in the least significant byte.', to_colorref:'Pack the red, green and blue channels for drawing.',
  choose:'Open the system chooser using the supplied initial color. Cancellation returns None.',
  print_info:'Borrow the native AppKit print settings while the job is alive.', copies:'Number of copies selected for the job.',
  checked:'Return this rectangle if its dimensions are nonnegative and x + width and y + height fit in i32. Negative origins and zero dimensions are allowed.',
  id:'Read the command identifier assigned to this native control.',
  red:'Red channel, from 0 to 255.', green:'Green channel, from 0 to 255.', blue:'Blue channel, from 0 to 255.',
  family:'Name of the selected font family.',
  weight:'Numeric font weight as an i32. A value of 400 means normal and 700 means bold.',
  italic:'Whether the selected font is italic.',
  underline:'Whether the selected font is underlined. Always false on macOS and Linux.',
  strikeout:'Whether the selected font has a line through it. Always false on macOS and Linux.',
  color_ref:'Selected text color in COLORREF order (0x00BBGGRR). macOS and Linux return zero because their font choosers do not select a color.',
  Normal:'Regular text weight.', Bold:'Bold text weight.',
  x:'Horizontal coordinate of the top-left corner in the coordinate space of the supplied area or parent.',
  y:'Vertical coordinate of the top-left corner in the coordinate space of the supplied area or parent.',
  width:'Horizontal extent in client pixels.', height:'Vertical extent in client pixels.',
  wYear:'Calendar year, for example 2026.', wMonth:'Month from 1 (January) to 12 (December).',
  wDay:'Day of the month, starting at 1. It must exist in the selected month and year.',
  wDayOfWeek:'Day of the week from 0 (Sunday) to 6 (Saturday). The picker computes this from the date.',
  wHour:'Local hour from 0 to 23. The Linux picker returns zero and ignores this field when setting a date.',
  wMinute:'Minute from 0 to 59. The Linux picker returns zero and ignores this field when setting a date.',
  wSecond:'Second from 0 to 59. The Linux picker returns zero and ignores this field when setting a date.',
  wMilliseconds:'Milliseconds from 0 to 999. The Linux picker returns zero and ignores this field when setting a date.'
};
const apiTitle = type => catalog.find(c=>c.name===type.name)?.purpose || typeDescriptions[type.name] || type.doc || type.path;
const osNames = keys=>keys.map(k=>platformNames[k]).join(', ');
const publicLink = name=>'<a href="#api/'+name+'">'+esc(name)+'</a>';
function featureFor(type) {
  const entry=catalog.find(entry=>entry.name===type.name);
  if(entry) return entry.feature;
  const extras={Color:'color-dialog',FontSelection:'font-dialog',PrintJob:'print-dialog',Submenu:'menu-bar',
    TreeItem:'tree-view',SystemTime:'date-picker',SYSTEMTIME:'date-picker'};
  if(extras[type.name]) return extras[type.name];
  if(['Rect','Error','Result'].includes(type.name)) return '';
  if(type.name==='Layout') return 'layout';
  if(type.name==='Dialog') return 'dialogs';
  return 'window';
}

function propertyTable(entry) {
  const {name} = entry;
  const platforms = ['windows','macos','linux'];
  const configs=platforms.map(os=>new Map(fieldsFor(name,os).map(([key,label,value])=>[key,{label,value:Array.isArray(value)?value[0]:value}])));
  const keys=[...new Set(configs.flatMap(config=>[...config.keys()]))];
  if(!keys.length) {
    const info=entry.folder==='dialogs'?'The OS owns the dialog size, fonts and spacing. Supply a parent window and title when calling the factory.':
      name==='Tooltip'?'Attach text to a control and optionally set the maximum width. The platform positions and draws the hint.':
      'Menu geometry, fonts and spacing follow the system theme. Add commands through the menu API.';
    return '<h2 id="properties">Properties</h2><p>'+info+'</p>';
  }
  const types={family:'&str',weight:'FontWeight'};
  return '<h2 id="properties">Properties by platform</h2><p>These are the values you can change in the preview. A dash means the platform does not support that property.</p>'+
    '<table><thead><tr><th>Property</th><th>Rust type</th><th>Windows</th><th>macOS</th><th>Linux</th></tr></thead><tbody>'+
    keys.map(key=>'<tr><td>'+configs.find(c=>c.has(key)).get(key).label+'</td><td><code>'+esc(types[key]||'i32')+'</code></td>'+
      configs.map(c=>'<td>'+(c.get(key)?.value??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+
    '<p><strong>Native defaults.</strong> '+(name==='Window'?'You choose the size of the area inside the window. The system places the window unless you set a position. On Linux, setting a position requires X11.':
    isLayout(name)?'You choose the area and the gap between controls. Margin and padding start at zero.':
    'You set the size and position when you create the control. Margin starts at zero. The system sets the padding and font unless you change them.')+'</p>';
}

function stateTable(name) {
  const rows=initialStates[name];
  return '<h2 id="initial">Initial state</h2>'+
    '<table><thead><tr><th>Property</th><th>Rust type</th><th>Behavior</th></tr></thead><tbody>'+
    rows.map(([label,type,detail])=>'<tr><td>'+esc(label)+'</td><td><code>'+esc(type)+'</code></td><td>'+esc(detail)+'</td></tr>').join('')+
    '</tbody></table>';
}

function signatureGroup(type, name, list) {
  if(type.name==='Factory') return factoryMethod(name,list);
  // An inherent method is the natural call on a concrete control. Its trait spelling
  // is documented on the trait page, including generic bounds and argument names.
  const direct=list.filter(m=>!m.trait);
  const visible=direct.length ? direct.concat(list.filter(m=>m.trait && m.platforms.some(os=>!direct.some(d=>d.platforms.includes(os))))) : list;
  const traits=[...new Set(list.map(m=>m.trait).filter(t=>t && apiTypes.some(i=>i.name===t)))];
  let note=visible.find(m=>m.doc)?.doc || memberDescriptions[name] || '';
  // Event rustdoc can describe replacement without saying what triggers the event.
  if(name==='on_click') note='Run the callback when the control is activated. Registering again replaces the previous click handler.';
  if(name==='on_change') note=memberDescriptions.on_change;
  if(name==='on_resize') note=memberDescriptions.on_resize;
  if(name==='new') {
    if(type.name==='Rect') note='Create a rectangle from x, y, width and height without validation. Use checked() to validate it.';
    if(type.name==='Grid') note='Create a grid with the given column count and gap. Use at least one column and a nonnegative gap. The layout checks both when you call arrange().';
    if(['Horizontal','Vertical'].includes(type.name)) note='Create a '+(type.name==='Horizontal'?'row':'column')+' layout with the given gap. Use a nonnegative gap. The layout checks it when you call arrange().';
    if(type.name==='ContextMenu') note='Create an empty popup menu. Add commands before calling show().';
    if(type.name==='MenuBar') note='Create an empty menu bar attached to this window. Add submenus with add_menu().';
  }
  if(name==='arrange' && type.name==='SplitView') note='Lay out the divider in the supplied parent-relative area and call on_layout with both pane rectangles. Register on_layout first, then call arrange again when the window resizes.';
  if(name==='position' && type.name==='ScrollView') note='Read the horizontal and vertical scroll offsets.';
  if(name==='select' && type.name==='RichTextEditor') note='Select text from start to just before end. Count UTF-16 units on Windows and macOS. Count characters on GTK. Convert Rust byte offsets before passing them in.';
  if(name==='undo' && type.name==='RichTextEditor') note='Undo the previous edit. Return true if an edit was undone, or false if none was available.';
  if(name==='set_text_color' && type.name==='RichTextEditor') note='Color the selected text using COLORREF order (0x00BBGGRR). Select a span first. With no selection, GTK colors the whole document.';
  if(name==='clear') note=type.name==='Image'?'Release the displayed bitmap.':type.name==='Canvas'?'Clear the drawing and set its background color.':'Remove all entries from the control.';
  if(name==='remove' && type.name==='TreeView') note='Remove the specified branch and all its descendants.';
  if(name==='remove' && ['ComboBox','ListView','TableView'].includes(type.name)) note='Remove the entry at this zero-based index. Later entries shift down by one.';
  if(name==='on_activate' && type.name==='TreeView') note='The callback receives the TreeItem when the user clicks its label or icon, or presses Enter on the focused item. Moving the selection or expanding a branch alone skips the callback. Registering again replaces it.';
  if(name==='set_position' && isLayout(type.name)) note='Choose a new origin for subsequent layout calculations.';
  if(name==='show' && type.name==='Window') note='Make the window visible before entering the event loop.';
  if(name==='show' && type.name==='Alert') note='Wait for acknowledgement and return a unit value on success.';
  if(name==='show' && type.name==='Confirm') note='Yes returns Some(true), No returns Some(false) and cancellation returns None.';
  if(name==='show' && type.name==='ContextMenu') note='Show the popup and return the selected command ID, or None when dismissed. Windows and GTK use screen coordinates. macOS uses coordinates inside the window.';
  if(name==='set_position' && ['Slider','ProgressBar'].includes(type.name)) note='Change the numeric value inside the current range. Use set_location to move the control.';
  if(name==='set_position' && type.name==='Window') note='Request a screen position. This requires X11 on Linux.';
  if(name==='set_location' && type.name==='Window') note='Move the outer window in screen coordinates without resizing it. Linux requires X11 for this. Wayland controls window placement.';
  if(name==='set_format' && type.name==='DatePicker') note='Choose the displayed date format. Windows uses date-picker tokens such as yyyy-MM-dd. GTK accepts those tokens or GLib strftime formats containing %. macOS passes the format to NSDateFormatter.';
  if(name==='with_data_folder' && type.name==='WebView') note='Create a browser with initial HTML and a writable profile folder. On macOS 14 or later, the folder identifies a profile in WebKit storage. Older macOS versions return an error.';
  if(name==='build' && type.name==='WebView') note='Create a browser with the supplied HTML as its initial document. Install the web runtime for your platform first.';
  if(name==='choose' && type.name==='ColorPicker') note='Open the system color dialog with the supplied initial color. Return a selected color or None on cancellation. Both colors use COLORREF order (0x00BBGGRR).';
  if(type.name==='Canvas' && ['clear','line','rectangle','draw_text'].includes(name)) note+=' Colors use COLORREF order (0x00BBGGRR). Coordinates start at the corner of the canvas.';
  if(name==='set_text' && traits.includes('Component')) note+=' Import native_ui::Component to call this trait method.';
  if(name==='run' && type.name==='Window') note='Show the window and process events on the UI thread until it closes. Keyboard navigation follows the platform settings.';
  if(name==='handle' && type.name==='Control') note='Borrow the native handle while this control is alive. A closed control returns an error.';
  if(name==='checked' && type.name==='Rect') note=memberDescriptions.checked;
  if(name==='on_click' && direct.length) note+=' Call on_click directly on this control. Import Clickable when writing a generic function with that trait bound.';
  return '<section class="method" id="'+name+'"><h3><a href="#api/'+type.name+'/'+name+'">'+esc(name)+'</a></h3>'+
    (note?'<p>'+esc(note)+'</p>':'')+
    (traits.length?'<small>Trait · '+traits.map(publicLink).join(', ')+'</small>':'')+
    visible.map(m=>((m.platforms.length!==3||visible.length>1)?'<small>'+osNames(m.platforms)+'</small>':'')+block(m.signature)).join('')+'</section>';
}
function factoryMethod(name,list) {
  let html='<section class="method" id="'+name+'"><h3><a href="#api/Factory/'+name+'">'+esc(name)+'</a></h3>';
  if(name==='layout') {
    html+='<p>Choose a layout type first. Each implementation has its own Cargo feature. Import <code>AbstractFactory</code> for <code>ui.factory()</code> and <code>Layout</code> for <code>apply()</code>.</p>';
    for(const type of ['Grid','Horizontal','Vertical']) {
      const signature=list.find(m=>m.signature.endsWith('-> '+type));
      const feature=type.toLowerCase();
      html+='<h4><code>impl Factory&lt;'+type+'&gt;</code> · feature <code>'+feature+'</code></h4>'+block(signature.signature)+
        block('use native_ui::{AbstractFactory, FactoryProvider};\nuse native_ui::layouts::{Layout, '+feature+'::'+type+'};\n// Inside your UI setup, after creating ui:\nlet layout = ui.factory::<'+type+'>().layout('+(type==='Grid'?'2, ':'')+'8);');
    }
    html+='<p><a href="#recipes/resize-layout">Apply a layout when the window resizes</a> or try the <a href="#layout">layout guide</a>.</p>';
  } else {
    const create=name==='create';
    html+='<p><code>impl&lt;T: '+(create?'Build':'Dialog')+'&gt; Factory&lt;T&gt;</code>. '+(create?'Choose a type that implements <code>Build</code>. Enable its control feature.':'Choose a type that implements <code>Dialog</code>. Enable its dialog feature. Cancel returns <code>Ok(None)</code>.')+'</p>'+list.map(m=>block(m.signature)).join('');
    html+=block(create ? 'use native_ui::{AbstractFactory, FactoryProvider, Rect};\nuse native_ui::components::button::Button; // feature: button\n// Inside main, after creating ui and window:\nlet button = ui.factory::<Button>().create(\n    &window, "Save", Rect::new(16, 16, 120, 36),\n)?;' : 'use native_ui::{AbstractFactory, FactoryProvider};\nuse native_ui::dialogs::OpenFile; // feature: open-file\n// Inside main, after creating ui and window:\nlet choice = ui.factory::<OpenFile>().show(&window, "Open text")?;\nif let Some(path) = choice {\n    println!("Chosen {}", path.display());\n}');
    html+='<p>'+ (create?'The factory calls <a href="#api/Build">Build</a> for you. Import <code>Build</code> for a direct call such as <code>Button::build()</code>. See <a href="#recipes/validate-form">form validation</a>.':'The factory calls <a href="#api/Dialog">Dialog</a> for you. Import <code>Dialog</code> for a direct call such as <code>OpenFile::show()</code>. See <a href="#recipes/open-save">opening and saving files</a>.')+'</p>';
    html+='<p>'+ (create?'The text is the initial value or caption. Some controls ignore it. The factory checks that the parent is open, the text contains no null byte and the rectangle is valid. Keep the returned control alive while it is displayed.':'The factory checks that the parent is open and the title contains no null byte. An accepted dialog returns <code>Ok(Some(value))</code>. Failures return <code>Err</code>. For a file dialog, use the returned path to read or write the file.')+'</p>';
  }
  return html+'</section>';
}
function typePage(type) {
  const entry=catalog.find(c=>c.name===type.name);
  const feature=featureFor(type);
  let availability = feature ? 'Enable <code>'+feature+'</code>' : 'Available without features';
  if(type.name==='Layout') availability='Enable any layout feature or the <code>layout</code> group';
  if(type.name==='Dialog') availability='Enable any dialog feature or the <code>dialogs</code> group';
  let html='<p class="subnote">'+osNames(type.platforms)+' · '+availability+'</p>';
  if(entry) html+='<p><a href="#components/'+entry.feature+'">Try '+entry.name+' and see the Rust code</a></p>';
  html+='<h2 id="import">Import</h2>'+block('use '+type.path+';');
  const notes={
    Rect:'Rect::new does not validate its arguments. Rect::default() is an empty rectangle at (0, 0). Rectangle coordinates belong to the area or parent that receives them.',
    Component:'Import Component to call its methods on a control. Controls without a text property may ignore writes, return an empty string or report an error. Use controls on the UI thread while their parent is alive.',
    Control:'Use Component for routine control operations. Keep the window and control alive while using their native handles. Prefer handle() to receive an error when the owner is closed. Where provided, hwnd() returns a null handle on failure.',
    FontSelection:'Divide point_size_tenths by 10 for points. Convert that value to the control’s font units before calling set_font_size. Only Windows exposes underline, strikeout and color choices.',
    TreeItem:'An item belongs to the tree that inserted it. Removing a branch or clearing its tree invalidates its tokens, including those of its descendants.',
    SystemTime:'Use the date picker’s SystemTime for a local calendar date. Start with Default::default() and fill in the year, month and day. Linux uses only the date fields. Windows and macOS also accept time fields.',
    SYSTEMTIME:'SystemTime is the portable spelling of these same calendar fields. This is a local date and time, without a time zone or UTC offset.',
    Color:'Use to_colorref() to pack red, green and blue as 0x00BBGGRR for Canvas, ColorPicker and RichTextEditor.'
  };
  if(notes[type.name]) html+='<p>'+esc(notes[type.name])+'</p>';
  if(['Component','Clickable','Build','AbstractFactory','Factory','Dialog'].includes(type.name)) html+='<p><a href="#recipes/trait-imports">Which trait must I import?</a> Compare <code>set_text</code>, <code>on_click</code>, <code>build</code> and <code>factory</code> calls.</p>';
  if(type.name==='RadioButton') html+='<p><a href="#recipes/independent-choices">Make two independent choices on GTK</a>.</p>';
  if(entry) {
    const [related,caution]=usageNotes[type.name];
    html+=stateTable(type.name)+propertyTable(entry)+'<p><strong>Common mistake.</strong> '+esc(caution)+'</p><p>Related · '+related.split(' ').map(publicLink).join(' · ')+'</p>';
  }
  html+='<h2 id="definition">Declaration</h2>'+type.declarations.map(d=>(type.declarations.length>1?'<small class="subnote">'+osNames(d.platforms)+'</small>':'')+block(d.signature)).join('');
  const members=new Map();
  for(const m of type.members) {
    if(!members.has(m.name)) members.set(m.name,[]);
    members.get(m.name).push(m);
  }
  const sets = [['fields','Fields and associated items',m=>m.kind!=='method'],
    ['events','Events',m=>m.kind==='method' && m.name.startsWith('on_')],
    ['methods','Methods',m=>m.kind==='method' && !m.name.startsWith('on_')]];
  for(const [id,title,match] of sets) {
    const group=[...members].filter(([,list])=>match(list[0]));
    if(!group.length) continue;
    html+='<h2 id="'+id+'">'+title+'</h2><div class="method-nav">'+group.map(([name])=>'<a href="#api/'+type.name+'/'+name+'">'+esc(name)+'</a>').join('')+'</div>';
    html+=group.map(([name,list])=>signatureGroup(type,name,list)).join('');
  }
  return html;
}
function apiPages() {
  const groups = [...new Set(catalog.map(c=>c.group))];
  const blocks=groups.map(group=>[group,apiTypes.filter(t=>catalog.some(entry=>entry.name===t.name&&entry.group===group))]);
  blocks.push(['Shared types and traits',apiTypes.filter(t=>!catalog.some(entry=>entry.name===t.name))]);
  const html=blocks.map(([label,types])=>'<h2 id="'+label.toLowerCase().replace(/[^a-z]+/g,'-')+'">'+label+'</h2><div class="directory">'+
    types.map(type=>'<a href="#api/'+type.name+'">'+type.name+'<span>'+esc(apiTitle(type))+'</span></a>').join('')+'</div>').join('');
  return [{id:'api',group:'API reference',title:'API reference',
    intro:'Choose a component or type to find its import, methods and supported platforms.',
    html:'<p>Each page lists the <a href="#features/feature-list">Cargo feature</a> you need. A method with no platform label works on all three desktops. For <a href="#events/events-list">event handlers</a>, start with the action you want to handle. The signatures come from the library’s <a href="#platforms">Windows, macOS and Linux</a> builds.</p>'+html+
      '<h2 id="rustdoc">Generate local rustdoc</h2><p>To open the API documentation for the features your app enables, run this command from your app folder.</p>'+block('cargo doc -p kgn-ui --no-deps --open','shell')},
    ...apiTypes.map(type=>({id:'api/'+type.name,title:type.name,intro:apiTitle(type),group:'API reference',
      keywords:type.path+' '+type.kind+' '+featureFor(type),render:()=>typePage(type)}))];
}
