// Each result describes the standalone example, before adding an optional snippet.
const outcomes = {
  Window: 'A window titled “Example” displays “Ready” and processes events until you close it.',
  Label: '“Ready” appears as a read-only status label.',
  Button: 'Activate Save to print “Saved” in the terminal.',
  TextBox: 'A single-line field starts with “Example”. Editing its contents prints “Edited”.',
  TextArea: 'An editable multiline field opens with “Notes”. Press Enter to add a line.',
  PasswordBox: 'The field masks its initial value and any characters you type.',
  Checkbox: 'Autosave starts checked. Click it to turn the setting off.',
  RadioButton: 'Light is the selected choice.',
  ComboBox: 'GET is selected. Open the list to switch to POST or PATCH.',
  Slider: 'The thumb starts at 65 on a scale from 0 to 100.',
  Toggle: 'Sync starts pressed. Activate it again to switch it off.',
  ProgressBar: 'The bar starts 65 percent full.',
  Image: 'The control displays image.bmp. Put a BMP file with that name in the working directory before running.',
  Horizontal: 'Four buttons share one row, with equal gaps between them.',
  Vertical: 'Four buttons stack from A at the top to D at the bottom.',
  Grid: 'A and B occupy the first row. C and D occupy the second.',
  Panel: 'An Options frame surrounds a checked “Save a copy” control.',
  ScrollView: 'A small viewport scrolls through 20 numbered items.',
  SplitView: 'Drag the divider to change how much space Files and Preview occupy.',
  TabView: 'Details shows “Two files”. Choose Activity to see “Edited today”.',
  Separator: 'A horizontal rule divides adjacent sections of the window.',
  ListView: 'Notes starts selected above Tasks and Drafts.',
  TreeView: 'Projects opens expanded with Design and Development as children.',
  TableView: 'Two rows show the names and types of Notes and Cover.',
  MenuBar: 'The File menu offers New and Open. The sample uses empty handlers for both commands.',
  ContextMenu: 'A popup offers Copy and Paste. The terminal shows the chosen command ID or an empty selection.',
  Toolbar: 'New, Open and Save appear together. Replace the empty callbacks with the actions you need.',
  StatusBar: 'The two parts display “Ready” and “Line 1”.',
  Tooltip: 'Rest the pointer on Save to see “Save changes”.',
  RichTextEditor: 'The word “Notes” has a different text color from the rest of the line.',
  Canvas: 'The drawing surface shows a rectangle and a diagonal line.',
  WebView: 'The embedded browser renders the heading “Local page” and a greeting using its native web runtime.',
  DatePicker: 'The picker starts on May 12, 2026. Its appearance and formatting follow the selected platform.',
  ColorPicker: 'A chooser opens with a blue starting color. The selection is available when the chooser closes.',
  OpenFile: 'Selecting an existing file returns its path. Cancel closes the picker without choosing a path.',
  SaveFile: 'Accepting returns a destination path. Your application is responsible for writing the file.',
  FolderDialog: 'Selecting a folder returns its path. Cancel leaves the selection empty.',
  Alert: 'The application waits for dismissal and prints “Acknowledged”.',
  Confirm: 'The terminal shows the decision. Yes, No and Cancel are distinct results.',
  PrintDialog: 'Confirming creates a print job with the chosen settings. The example submits no pages.',
  ColorDialog: 'Accepting returns the chosen red, green and blue channels. Cancel returns no color.',
  FontDialog: 'Accepting returns the chosen font family, size and style. Cancel returns no font.'
};

function behaviorOptions(name, os) {
  if(!widgetSupport[name]) return [];
  const options = [];
  const add = (title,code,result) => options.push({title,code,result});
  const checkable = ['Checkbox','RadioButton','Toggle'].includes(name);
  const editable = ['TextBox','TextArea','PasswordBox'].includes(name);
  if(name==='Button' || checkable || (name==='ColorPicker' && os==='windows')) {
    add('Handle a click','item.on_click(|| println!("Activated"))?;',
      'Runs this callback on activation. Registering it replaces the previous click handler.');
    add('Trigger a click','item.click()?;', 'Invokes the native action once if the control is enabled.');
  }
  if(checkable) {
    add('Change the initial state','item.set_checked(false)?;', 'Starts with the control unselected.');
    add('Read the state','let selected = item.is_checked();', 'Returns true when the control is selected.');
  }
  if(editable) {
    add('Handle edits','item.on_change(|| println!("Changed"))?;', 'Prints a message when the contents change. This replaces an earlier change handler.');
    add('Prevent edits','item.set_read_only(true)?;', 'Keeps the current value visible while blocking user edits.');
  }
  if(editable || checkable || ['Button','Label','Panel','RichTextEditor'].includes(name)) {
    const value = editable || name==='RichTextEditor' ? 'Draft' : name==='Label' ? 'Saved' : 'Continue';
    add('Replace the text','item.set_text("'+value+'")?;', name==='PasswordBox' ?
      'Replaces the stored value. Its characters remain masked on screen.' : 'Changes the displayed text to “'+value+'”.');
    add('Read the text','let text = item.text()?;', name==='PasswordBox' ?
      'Returns the actual password as a string. Keep it out of logs.' : 'Copies the current text into an owned Rust string.');
  }
  add('Disable the control','item.set_enabled(false)?;', 'Sets the control to disabled. Pass true to enable it again.');
  add('Check availability','let enabled = item.is_enabled();', 'Returns the current enabled state as a boolean.');
  // GTK shows every child when run() starts. Demonstrate visibility during layout instead.
  if(os==='linux') {
    add('Hide on narrow windows','window.on_resize(move |area| {\n    let _ = item.set_visible(area.width >= 400);\n})?;',
      'Narrow the window below 400 units to hide the control. Widen it again to reveal it.');
  } else {
    add('Hide the control','item.set_visible(false)?;', 'Hides the control while keeping its state. Pass true to show it again.');
  }
  return options;
}

function appearanceOptions(name, os) {
  const layout = isLayout(name);
  const dimensions = name==='Window' ? [560,360] : [280,96];
  const example = {width:dimensions[0], height:dimensions[1], x:32, y:24, margin:8, padding:10,
    family:familyChoices[os][1], size:18, weight:'Bold'};
  const values = {};
  for(const [key] of fieldsFor(name,os)) {
    // Layout-specific recipes already demonstrate set_gap.
    if(key in example) values[key] = example[key];
  }
  const calls = styleCalls(name, values);
  const geometry = [], text = [];
  const origin = name==='Window' ? 'screen' : 'parent';
  const location = 'Moves the origin to (32, 24) in '+origin+' coordinates.'+
    (name==='Window' && os==='linux' ? ' This requires X11. Wayland controls window placement.' : '');
  const descriptions = {
    width:['Width','Requests a width of '+values.width+' layout units.'],
    height:['Height','Requests a height of '+values.height+' layout units.'],
    position:['Position', location],
    margin:['Outer margin', layout ? 'Reserves eight units on every side before dividing the space into cells.' :
      'Offsets the control by eight units from its origin. A layout also reserves space around each side.'],
    padding:['Inner padding',layout ? 'Insets the content area by ten units before dividing it into cells.' :
      'Adds ten units of space inside the control around its content.'],
    family:['Font family','Requests '+values.family+' for the text. The system can substitute another font.'],
    size:['Font size','Sets the text size to 18 native layout units.'],
    weight:['Font weight','Uses bold text. Choose the Normal weight to restore regular text.']
  };
  for(const [key,code] of Object.entries(calls)) {
    const [title,result] = descriptions[key];
    const rows = ['family','size','weight'].includes(key) ? text : geometry;
    rows.push({title,code,result});
  }
  if(calls.position?.includes('.set_position(')) {
    geometry.push({title:'Position by location',code:calls.position.replace('set_position','set_location'),result:location+' This spelling also works with sliders and progress bars.'});
  }
  if(widgetSupport[name]) {
    geometry.push({title:'Read the bounds',code:'let bounds = item.bounds()?;',result:'Returns the current origin, width and height in a rectangle.'},
      {title:'Set all four coordinates',code:'item.set_bounds(Rect::new(24, 32, 260, 80))?;',result:'Moves the control to (24, 32) and resizes it to 260 × 80 in one call.'});
  }
  return [geometry,text];
}

// Backticks mark Rust within an instruction, never HTML.
function instruction(node, message) {
  node.replaceChildren();
  message.split('`').forEach((part,i) => {
    node.append(i%2 ? highlight(document.createElement('code'), part) : part);
  });
}

// Expanded options use the same imports and current inspector values as the primary example.
const expandedOptions = new Set();
function contextButton(entry, os, option, code) {
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'context';
  toggle.textContent = 'View in example';
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-controls', code.id);
  const render = () => {
    const source = rustExample(entry,editedValues,os,option);
    const inserted = option.code.split('\n').map(line=>'    '+line).join('\n');
    const start = source.lastIndexOf(inserted);
    if(start<0) throw new Error('Missing option in '+entry.name+': '+option.title);
    const mark = highlight(document.createElement('mark'),inserted);
    code.replaceChildren(highlight(document.createElement('span'),source.slice(0,start)), mark,
      highlight(document.createElement('span'),source.slice(start+inserted.length)));
  };
  toggle.onclick = () => {
    const expand = !expandedOptions.has(render);
    if(expand) {
      render();
      expandedOptions.add(render);
    } else {
      expandedOptions.delete(render);
      highlight(code,option.code);
    }
    toggle.textContent = expand ? 'Show snippet' : 'View in example';
    toggle.setAttribute('aria-expanded',String(expand));
  };
  return toggle;
}

function optionPath(entry, os, title) {
  return [entry.feature,os,title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')].join('/');
}

function optionGroups({name,folder},os) {
  const [geometry, typography] = appearanceOptions(name,os);
  return [
    [folder==='dialogs' ? 'Handle the result' : name+' examples', componentOptions(name,os)],
    ['Behavior and state',behaviorOptions(name,os)],
    ['Size and placement',geometry],
    ['Typography',typography]
  ];
}

function renderOptions(entry,os) {
  const {name,folder} = entry;
  const before = folder==='dialogs' ? 'Ok(())' : isLayout(name) ? 'let cells' :
    name==='ContextMenu' ? 'window.show()' : 'window.run()';
  instruction(byId('insertion'), 'Try one change at a time. Unless stated otherwise, insert it just before `'+before+'` in the example above.');
  const notes = {
    'after-children':'Insert after the button loop, before `window.run()`.',
    'after-popup':'Insert after `let command`.',
    'replace-create':'Replace the `factory.create` line.',
    'replace-panes':'Replace the `set_panes` and `set_divider` lines.',
    'requires-tab-view':'Add `"tab-view"` to the features and replace the `set_panes` and `set_divider` lines.'
  };
  const host = byId('options');
  host.replaceChildren();
  expandedOptions.clear();
  let index = 0;
  for(const [name,rows] of optionGroups(entry,os)) {
    if(!rows.length) continue;
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = name;
    section.append(heading);
    for(const option of rows) {
      const {title,code,result,placement} = option;
      const row = document.createElement('div');
      row.className = 'option';
      if(placement) row.dataset.placement = placement;
      const description = document.createElement('div');
      const label = document.createElement('h4');
      row.id = optionPath(entry, os, title);
      const anchor = document.createElement('a');
      anchor.href = '#components/'+row.id;
      anchor.textContent = title;
      anchor.title = 'Link to this option for '+platformNames[os];
      label.append(anchor);
      const effect = document.createElement('p');
      effect.className = 'result';
      effect.textContent = result;
      description.append(label,effect);
      const example = document.createElement('div');
      if(placement) {
        const note = document.createElement('p');
        note.className = 'placement';
        instruction(note,notes[placement]);
        example.append(note);
      }
      const box = document.createElement('div');
      box.className = 'snippet';
      const pre = document.createElement('pre');
      const snippet = highlight(document.createElement('code'),code);
      snippet.id = 'option-'+index++;
      description.append(contextButton(entry,os,option,snippet));
      pre.append(snippet);
      box.append(pre);
      addSnippetCopy(pre,title);
      example.append(box);
      row.append(description,example);
      section.append(row);
    }
    host.append(section);
  }
}
