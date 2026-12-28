// Component recipes supplement the shared capabilities in reference.js.
// Default placement is after the catalog action, before window.run(), after
// `let choice` for dialogs and before `let cells` for calculated layouts.
// `replace-create` replaces the existing `let item = factory.create(...)` line.
// `after-children` inserts after the button creation loop, before window.run().
// `replace-panes` inserts after removing set_panes and set_divider calls.
// `requires-tab-view` also replaces panes and requires the tab-view feature.
// `after-popup` inserts after the ContextMenu example's command binding.
// Each recipe is an independent change to the base example.
function componentOptions(name, os) {
  const option = (title, code, result, placement) => ({title, code, result, ...(placement ? {placement} : {})});
  const recipes = {
    Window: [
      option('React to resizing', 'window.on_resize(|area| {\n    println!("Available space {} by {}", area.width, area.height);\n})?;', 'Reports the client area whenever the window is resized. Use these dimensions to recalculate child layouts.'),
      option('Release application state on close', 'window.on_destroy(|| println!("Window closed"))?;', 'Runs the cleanup closure once when the native window is destroyed.'),
      option('Reserve a command identifier', 'let command = window.next_id()?;\nwindow.on_command(command, || println!("Command received"))?;', 'Allocates a window command identifier and installs its handler. Native menu and toolbar commands can use the same dispatch mechanism.'),
      option('Inspect the available area', 'let client = window.client_rect()?;\nprintln!("Client size {} by {}", client.width, client.height);', 'Returns the drawable client rectangle without the title bar and window frame.'),
      option('Show before opening another native surface', 'window.show()?;', 'Makes the window visible before the message loop starts. This is useful before displaying an owned popup.'),
      option('Close the window programmatically', 'if std::env::args().any(|arg| arg == "--close") {\n    window.close()?;\n    return Ok(());\n}', 'Passing the --close argument closes the window and returns before the event loop starts. Without it, the example opens as usual.'),
      option('Inspect the native window handle', 'let native = window.handle()?;\nprintln!("Native window {native:?}");\nlet borrowed = window.hwnd();\nprintln!("Borrowed handle {borrowed:?}");', 'Returns the platform handle for native integration. Keep borrowed handles on the UI thread and within the window lifetime.')
    ],
    Label: [option('Add a secondary status line', 'let detail = factory.create(&window, "Last saved just now", Rect::new(16, 72, 240, 24))?;', 'Creates a second static label below the main status. Keep detail alive while the window runs.')],
    Button: [option('Add a companion action', 'let cancel = factory.create(&window, "Cancel", Rect::new(184, 16, 88, 44))?;\ncancel.on_click(|| println!("Cancelled"))?;', 'Adds a Cancel button beside Save with an independent action handler.')],
    TextBox: [option('Create a second form field', 'let email = factory.create(&window, "reader@example.com", Rect::new(16, 72, 260, 44))?;', 'Adds a separate single line input for an email address. Each field retains its own editable value.')],
    TextArea: [option('Start with a multiline checklist', 'item.set_text("Review draft\\r\\nCheck links\\r\\nPublish notes")?;', 'Shows three editable checklist lines. The native editor scrolls when the content exceeds its visible area.')],
    PasswordBox: [option('Require confirmation separately', 'let confirmation = factory.create(&window, "", Rect::new(16, 72, 220, 44))?;', 'Adds an empty masked confirmation field. Compare its value with the first field when submitting the form.')],
    Checkbox: [option('Offer independent preferences', 'let backup = factory.create(&window, "Keep a backup", Rect::new(16, 72, 220, 44))?;\nbackup.set_checked(false)?;', 'Adds an unchecked backup preference independent of Autosave. Either setting can be enabled without changing the other.')],
    RadioButton: [option('Add an exclusive alternative', 'let dark = factory.create(&window, "Dark", Rect::new(16, 72, 120, 44))?;\ndark.set_checked(false)?;', 'Adds a second choice below Light. On Linux (GTK), all RadioButton controls in the same window share one group, regardless of creation order or visual frames. For two independent choices use two ComboBox controls; see Recipes → Independent choices.')],
    ComboBox: [
      option('Append another choice', 'let index = item.push("DELETE")?;\nprintln!("Added choice {index}");', 'Appends DELETE to the drop down and returns its zero based index.'),
      option('Choose an existing value', 'item.select(1)?;', 'Selects POST after the initial GET entry.'),
      option('Read the selected index', 'match item.selection() {\n    Some(index) => println!("Selected entry {index}"),\n    None => println!("No selection"),\n}', 'Returns the zero based selection when a choice is active. An unselected combo box returns None.')
    ],
    Slider: [
      option('Set the numeric scale', 'item.set_range(-20, 120)?;\nitem.set_position(25)?;', 'Changes the slider range and places its thumb at 25. Use the same units when reading the value.'),
      option('Read the current value', 'let value = item.position()?;\nprintln!("Level {value}");', 'Returns the current integer position, including changes made by dragging the thumb.')
    ],
    Toggle: [option('Offer a second latched action', 'let offline = factory.create(&window, "Offline", Rect::new(184, 16, 100, 44))?;\noffline.set_checked(true)?;', 'Adds an independent toggle initially pressed for offline mode. It stays pressed until activated again.')],
    ProgressBar: [
      option('Track a known amount of work', 'item.set_range(0, 240)?;\nitem.set_position(60)?;', 'Shows one quarter of 240 work units completed. The position uses the configured range rather than a fixed percentage.'),
      option('Read reported progress', 'let completed = item.position()?;\nprintln!("Completed {completed} units");', 'Reads the stored progress position for a status message or other application logic.')
    ],
    Image: [
      option('Load a replacement bitmap', 'item.load_bmp(std::path::Path::new("preview.bmp"))?;', 'Replaces the displayed bitmap with preview.bmp. Provide an existing BMP file at this path.'),
      option('Release the displayed bitmap', 'item.clear();', 'Removes the image and releases its owned bitmap resource.')
    ],
    Horizontal: [], Vertical: [], Grid: [],
    Panel: [option('Add another preference to the frame', 'let inner = Rect::new(frame.x + 12, frame.y + 60, 140, 24);\nlet history = ui.factory::<Checkbox>().create(&window, "Keep history", inner)?;\nhistory.set_checked(false)?;', 'Places a second checkbox inside the visible frame using window coordinates. Panel supplies the frame while the window owns the controls.')],
    ScrollView: [
      option('Set the scrollable extent', 'item.set_content_size(800, 1200)?;', 'Expands the virtual content to 800 by 1200 pixels. The viewport keeps its existing size.'),
      option('Reveal a lower section', 'item.scroll_to(0, 160)?;', 'Moves the viewport down to the requested content offset. Native scrolling clamps positions to the available extent.'),
      option('Remember the scroll offset', 'let (x, y) = item.position();\nprintln!("Scroll offset {x}, {y}");', 'Returns the current horizontal and vertical offsets so the application can restore a reading position.'),
      option('Replace the document', 'let replacement = ui.factory::<Label>().create(&window, "A new document", area)?;\nitem.set_content(&replacement)?;\nitem.set_content_size(400, 300)?;', 'Replaces the hosted label and updates the virtual content size. Keep the replacement alive while it is displayed.')
    ],
    SplitView: [
      option('Stack the panes vertically', 'item.set_vertical(true)?;\nitem.set_divider(80)?;', 'Places Files above Preview with the divider 80 pixels from the top.'),
      option('Read the displayed divider', 'let pixels = item.divider();\nprintln!("Divider {pixels}");', 'Returns the current displayed divider position in pixels.'),
      option('Lay out independent pane groups', 'item.set_limits(80, 240, 100, 400)?;\nitem.on_layout(move |left, right| {\n    files.set_bounds(left)?;\n    preview.set_bounds(right)?;\n    Ok(())\n})?;\nitem.arrange(area)?;', 'Switches from hosted panes to a layout callback that positions both labels in window coordinates. Limits specify the minimum and maximum size of the first pane followed by the second pane.'),
      option('Restore a preferred divider', 'item.on_layout(move |left, right| {\n    files.set_bounds(left)?;\n    preview.set_bounds(right)?;\n    Ok(())\n})?;\nitem.arrange(area)?;\nitem.restore_divider(180)?;\nprintln!("Preferred {}", item.preferred_divider());', 'Restores a saved divider preference in callback layout mode. The preferred position remains available even when the current area forces a smaller displayed position.')
      ,option('Remember the divider for each tab', 'let item = std::rc::Rc::new(item);\nlet tabs = ui.factory::<native_ui::layouts::tab_view::TabView>().create(\n    &window, "", Rect::new(16, 200, 320, 40)\n)?;\ntabs.add_tab("First workspace")?;\ntabs.add_tab("Second workspace")?;\nitem.on_layout(move |left, right| {\n    files.set_bounds(left)?;\n    preview.set_bounds(right)?;\n    Ok(())\n})?;\nitem.arrange(area)?;\nitem.remember_tabs(&tabs)?;', 'Restores a separate preferred divider position when each workspace tab is selected. Enable the tab-view Cargo feature for this example and retain the Rc owner while the window runs.', 'requires-tab-view')
    ],
    TabView: [
      option('Open the second page', 'item.select(1)?;', 'Shows the Activity page and hides Details.'),
      option('Read the active page', 'match item.selection() {\n    Some(index) => println!("Active page {index}"),\n    None => println!("No active page"),\n}', 'Returns the active tab index or None when no tab is selected.'),
      option('Append a populated page', 'let index = item.add_tab("History")?;\nlet history = ui.factory::<Label>().create(&window, "No earlier versions", area)?;\nitem.set_page(index, &history)?;', 'Adds History and associates a label with the returned tab index. Keep the page control alive while the tabs are in use.'),
      option('Count available pages', 'println!("{} tabs, empty {}", item.len(), item.is_empty());', 'Reports the tab count and whether there are any pages to choose.')
    ],
    Separator: [option('Separate a second section', 'let divider = factory.create(&window, "", Rect::new(16, 112, 300, 2))?;', 'Draws another horizontal rule between two sections. Keep divider alive while the window runs.')],
    ListView: [
      option('Append and reveal a row', 'let index = item.push("Archive")?;\nitem.select(index)?;', 'Adds Archive and selects the row using the returned index.'),
      option('Read the selected text', 'if let Some(index) = item.selection() {\n    println!("Open {}", item.item_text(index)?);\n}', 'Reads the text of the active row. The guard avoids requesting a row when there is no selection.'),
      option('Remove the first row', 'item.remove(0)?;', 'Removes Notes from the example list. Later rows shift down by one index.'),
      option('Inspect the row count', 'println!("{} entries, empty {}", item.len(), item.is_empty());', 'Reports how many rows remain and whether the list is empty.'),
      option('Reset the list', 'item.clear();\nitem.push("No recent files")?;', 'Removes every row and replaces them with an empty history message.')
    ],
    TreeView: [
      option('Add and select a child', 'let docs = item.insert(Some(root), "Documentation")?;\nitem.select(docs)?;', 'Adds Documentation below Projects and selects the new tree item.'),
      option('Collapse a branch', 'item.expand(root, false)?;', 'Collapses Projects so its child items are hidden.'),
      option('Inspect the selected item', 'if let Some(selected) = item.selection() {\n    println!("Selected tree item {selected:?}");\n}', 'Returns the selected opaque item identifier. Keep application data keyed by these identifiers to resolve the selected record.'),
      option('Remove a subtree', 'item.remove(root)?;', 'Deletes Projects together with its descendants. Stop using their item identifiers after removal.'),
      option('Replace all tree items', 'item.clear();\nitem.insert(None, "New workspace")?;', 'Removes the old hierarchy and creates one new root item.')
    ],
    TableView: [
      option('Append a record', 'let row = item.push(&["Schedule", "Calendar"])?;\nitem.select(row)?;', 'Adds a row with values in the existing Name and Type columns and selects it.'),
      option('Update one cell', 'item.set_cell(0, 1, "Markdown")?;', 'Changes the first row Type cell to Markdown without recreating the row.'),
      option('Add a column', 'item.add_column(2, "Status", 100)?;', 'Adds a third column with a width of 100 pixels. Supply a third cell when adding subsequent rows.'),
      option('Read the selected record index', 'match item.selection() {\n    Some(row) => println!("Selected record {row}"),\n    None => println!("No selected record"),\n}', 'Returns the selected row index for looking up the matching application record.'),
      option('Inspect table size', 'println!("{} rows, empty {}", item.len(), item.is_empty());', 'Returns the row count and empty state without reading cell content.'),
      option('Clear the records', 'item.clear();', 'Removes the data rows while retaining the column definitions.')
    ],
    MenuBar: [
      option('Construct the menu bar directly', 'let item = MenuBar::new(&window)?;', 'Attaches a menu bar directly to the window without going through the component factory.', 'replace-create'),
      option('Separate groups of commands', 'file.add_separator()?;\nfile.add_item(&window, "Export", || println!("Export requested"))?;', 'Adds a separator after Open and an Export command below it.'),
      option('Add another menu', 'let help = item.add_menu("Help")?;\nlet command = help.add_item(&window, "About", || println!("Native UI example"))?;\nprintln!("About command {command}");', 'Creates a Help menu with a working About item. add_item returns the allocated command identifier.')
    ],
    ContextMenu: [
      option('Construct a popup directly', 'let item = ContextMenu::new()?;', 'Creates an owned popup menu without a parent or geometry. The parent is supplied when the popup is shown.', 'replace-create'),
      option('Separate destructive commands', 'item.add_separator()?;\nitem.add_item(3, "Delete")?;', 'Adds Delete below a separator. Use distinct nonzero identifiers for each command.'),
      option('Handle a popup choice', 'match command {\n    Some(1) => println!("Copy requested"),\n    Some(2) => println!("Paste requested"),\n    Some(command) => println!("Command {command}"),\n    None => println!("Popup dismissed"),\n}', os === 'macos' ? 'Handles the chosen identifier from the popup positioned in content view coordinates. Dismissing it returns None.' : 'Handles the chosen identifier from the popup positioned in screen coordinates. Dismissing it returns None.', 'after-popup')
    ],
    Toolbar: [
      option('Add an application command', 'let refresh = item.add_button(&window, "Refresh", || println!("Refresh requested"))?;\nprintln!("Refresh command {refresh}");', 'Adds a Refresh toolbar button and registers its callback with the window.'),
      option('Disable a command until ready', 'let export = item.add_button(&window, "Export", || println!("Export requested"))?;\nitem.set_button_enabled(export, false)?;', 'Adds Export in its disabled state. Pass true with the same command identifier when data is ready.')
    ],
    StatusBar: [
      option('Divide the status line', 'item.set_parts(&[120, 280, -1])?;\nitem.set_part_text(0, "Connected")?;\nitem.set_part_text(1, "UTF-8")?;\nitem.set_part_text(2, "Ready")?;', 'Creates three status parts ending at 120 and 280 pixels with the last part filling the remainder.'),
      option('Update a status part', 'item.set_part_text(1, "Line 24")?;', 'Updates the second part while preserving the first part and the existing boundaries.')
    ],
    Tooltip: [
      option('Wrap a longer hint', 'item.set_max_width(240);', 'Limits the hint width to about 240 pixels. AppKit inserts measured line breaks while GTK estimates character width.'),
      option('Explain another action', 'let export = ui.factory::<Button>().create(&window, "Export", Rect::new(184, 16, 88, 44))?;\nitem.attach(&export, "Export the current document as a copy")?;', 'Attaches another hint using the same Tooltip owner. Keep both the tooltip and target button alive.')
    ],
    RichTextEditor: [
      option('Replace selected content', 'item.select(0, 5);\nitem.replace_selection("Plans");', 'Replaces Notes with Plans in the initial text. Selection offsets use the native editor text indexing rules.'),
      option('Undo an edit', 'item.select(0, 5);\nitem.replace_selection("Plans");\nlet changed = item.undo();\nprintln!("Undo applied {changed}");', 'Attempts to undo the replacement and reports whether an undo operation was available.'),
      option('Lock a formatted document', 'item.set_read_only(true);', 'Keeps the formatted text visible while preventing user edits. This editor method returns no Result.'),
      option('Color the selection', 'item.select(6, 9);\nitem.set_text_color(0x205BD2)?;', 'Applies the supplied packed color to the selected text. It leaves the rest of the document formatting unchanged.')
    ],
    Canvas: [
      option('Clear the drawing surface', 'item.clear(0xFFFFFF)?;', 'Erases previous drawing operations and fills the canvas with white.'),
      option('Draw a filled rectangle', 'item.rectangle(12, 12, 80, 40, 0x995B26)?;', 'Adds a filled rectangle at 12 by 12 with an 80 by 40 pixel extent.'),
      option('Draw a line', 'item.line(12, 72, 220, 72, 0x205BD2)?;', 'Adds a horizontal line between the two canvas coordinates.'),
      option('Annotate the drawing', 'item.draw_text(12, 74, "Quarterly total", 0x222222)?;', 'Adds a text label with its origin at (12, 74) on the canvas.')
    ],
    WebView: [
      option('Replace the local page', 'item.set_html("<h2>Preview</h2><p>Updated locally.</p>")?;', 'Loads replacement HTML directly into the native browser without a remote URL.'),
      option('Navigate to a document', 'item.navigate("about:blank")?;', 'Navigates the browser to an empty document. Supply a valid URL to navigate elsewhere.'),
      option('Evaluate a script', 'let json = item.evaluate_script("JSON.stringify({answer: 6 * 7})")?;\nprintln!("Script result {json}");', 'Runs JavaScript in the current page and returns its JSON encoded result. Wait for the intended document to load before accessing its elements.'),
      option('Choose an isolated browser profile', 'let profile = std::env::temp_dir().join("native-ui-guide-profile");\nlet item = WebView::with_data_folder(&window, "<h2>Local page</h2>", area, &profile)?;', os === 'macos' ? 'Uses a WebKit profile keyed by the canonical folder path on macOS 14 or later. Older systems return an error.' : 'Creates the browser with a dedicated writable data folder for its profile.', 'replace-create')
    ],
    DatePicker: [
      option('Choose a date', 'item.set_date(Some(SystemTime {\n    wYear: 2026, wMonth: 12, wDay: 21, ..Default::default()\n}))?;', 'Selects 21 December 2026 in the native date control.'),
      option('Read the chosen date', 'match item.date()? {\n    Some(date) => println!("{}-{:02}-{:02}", date.wYear, date.wMonth, date.wDay),\n    None => println!("No date selected"),\n}', 'Reads the selected year, month and day. None represents an unset date.'),
      option('Clear the date', 'item.set_date(None)?;', 'Clears the selected value so date returns None.'),
      option('Show a readable date format', 'item.set_format("dd MMM yyyy")?;', 'Formats the displayed date with a day, abbreviated month and four digit year.')
    ],
    ColorPicker: [option('Use the chosen color or retain the old one', 'let color = chosen.unwrap_or(0x995B26);\nprintln!("Active color {color:06X}");', 'Uses the chooser result when accepted and retains the initial packed color on cancellation.')],
    OpenFile: [option('Use a selected path', 'match choice {\n    Some(path) => println!("Open {}", path.display()),\n    None => println!("Opening cancelled"),\n}', 'Returns the chosen existing file as a PathBuf. Cancel leaves application state unchanged.')],
    SaveFile: [option('Handle a destination without writing yet', 'match choice {\n    Some(path) => println!("Save destination {}", path.display()),\n    None => println!("Saving cancelled"),\n}', 'Returns the requested output path. Choosing a destination does not create or write the file.')],
    FolderDialog: [option('Use the selected directory', 'match choice {\n    Some(path) => println!("Workspace {}", path.display()),\n    None => println!("Folder selection cancelled"),\n}', 'Returns the selected directory as a PathBuf. Cancellation returns None.')],
    Alert: [option('Continue after acknowledgement', 'if choice.is_some() {\n    println!("Message acknowledged");\n}', 'Continues after the informational message is dismissed. Successful acknowledgement returns Some with a unit value.')],
    Confirm: [option('Handle every decision', 'match choice {\n    Some(true) => println!("Proceed with changes"),\n    Some(false) => println!("Keep the current version"),\n    None => println!("Decision cancelled"),\n}', 'Distinguishes Yes, No and Cancel. Treat cancellation separately from an explicit No response.')],
    PrintDialog: [
      option('Print an accepted job', 'match choice {\n    Some(mut job) => {\n        println!("Selected copies {}", job.copies);\n        job.print_text("Meeting notes", "Agenda\\nReview draft\\nNext steps")?;\n    }\n    None => println!("Printing cancelled"),\n}', 'Prints a page of plain text with the accepted printer settings. Cancellation submits no print job.'),
      option('Inspect the selected copy count', 'if let Some(job) = choice {\n    println!("Requested copies {}", job.copies);\n} else {\n    println!("No print job selected");\n}', 'Reads the selected copy count without submitting content. Dropping the job releases its native print resources.')
    ],
    ColorDialog: [
      option('Read individual color channels', 'match choice {\n    Some(color) => println!("RGB {}, {}, {}", color.red, color.green, color.blue),\n    None => println!("Color unchanged"),\n}', 'Returns separate red, green and blue channels from 0 to 255. Cancel returns None.'),
      option('Convert to a packed color', 'if let Some(color) = choice {\n    let packed = color.to_colorref();\n    println!("Packed color {packed:06X}");\n}', 'Converts the accepted channels to the packed COLORREF representation used by the drawing and color APIs.'),
      option('Decode a saved packed color', 'let color = native_ui::dialogs::color_dialog::Color::from_colorref(0x995B26);\nprintln!("RGB {}, {}, {}", color.red, color.green, color.blue);', 'Decodes a packed color with red in the least significant byte. This example produces red 38, green 91 and blue 153.')
    ],
    FontDialog: [
      option('Read the chosen font', 'match choice {\n    Some(font) => {\n        let points = f64::from(font.point_size_tenths) / 10.0;\n        println!("{} at {points} points", font.family);\n        println!("Weight {}, italic {}", font.weight, font.italic);\n    }\n    None => println!("Font unchanged"),\n}', 'Returns the family, size in tenths of a point, numeric weight and italic setting. Cancellation returns None.'),
      option('Inspect text effects', 'if let Some(font) = choice {\n    println!("Underline {}, strikeout {}", font.underline, font.strikeout);\n    println!("Packed color {:06X}", font.color_ref);\n}', os === 'windows' ? 'Reads the underline, strikeout and color effects selected in the system font chooser.' : 'The current backend returns false for underline and strikeout and zero for color because its chooser does not expose these effects.')
    ]
  };
  if (['Horizontal', 'Vertical', 'Grid'].includes(name)) {
    const constructor = name === 'Grid' ? 'Grid::new(3, 12)' : name + '::new(12)';
    recipes[name] = [
      option('Change the space between cells', 'layout.set_gap(16)?;', 'Leaves 16 pixels between adjacent cells on the next arrangement.'),
      option(name === 'Grid' ? 'Choose the column count' : 'Construct a reusable layout', 'let layout = ' + constructor + ';', name === 'Grid' ? 'Uses three columns and 12 pixel gaps. Four controls occupy a full first row and one cell on the next row.' : 'Creates the layout directly with a 12 pixel gap. Its geometry calculation can also be used without a native window.'),
      option('Calculate a smaller content region', 'let preview = layout.arrange(Rect::new(16, 16, 320, 160), 4)?;\nprintln!("Calculated {} cells", preview.len());', 'Calculates four rectangles without moving native controls. Use an explicit rectangle to reserve space for other interface sections.'),
      option('Apply the layout to existing controls', 'let children = buttons.iter().map(|button| button as &dyn Component).collect::<Vec<_>>();\nlayout.apply(window.client_rect()?, &children)?;', 'Repositions the existing buttons using the same layout rules and their placement settings.', 'after-children'),
      option('Resize with the window', 'window.on_resize(move |area| {\n    let children = buttons.iter()\n        .map(|button| button as &dyn Component)\n        .collect::<Vec<_>>();\n    if let Err(error) = layout.apply(area, &children) {\n        eprintln!("Layout: {error}");\n    }\n})?;', 'Arranges the four buttons immediately and whenever the client area changes. The callback owns the buttons and layout until the window closes. Run the Rust program and resize the native window to try it.', 'after-children')
    ];
  }
  if (name === 'DatePicker' && os === 'linux') {
    recipes[name].push(option('Use a GLib date format', 'item.set_format("%A, %d %B %Y")?;', 'Displays the full weekday and month names using GLib formatting. This format extension is available on Linux.'));
  }
  if (name === 'TreeView' && os === 'windows') {
    recipes[name].push(option('Handle a click or Enter on Windows',
      'item.on_activate(move |node| {\n    if node == root {\n        println!("Opened Projects");\n    } else {\n        println!("Opened child {node:?}");\n    }\n})?;',
      'Click a label or icon, or press Enter on the focused item. The callback receives the TreeItem returned by insert. Arrow keys and the expand arrow only change selection or expansion. Registering another callback replaces this one.'));
  }
  if (name === 'PrintDialog' && os === 'windows') {
    recipes[name].push(option('Borrow the printer context', 'if let Some(job) = choice {\n    let dc = job.hdc();\n    println!("Printer context {dc:?}");\n}', 'Borrows the native printer drawing context for custom Windows printing. The PrintJob retains ownership and releases it when dropped.'));
  }
  if (name === 'PrintDialog' && os === 'macos') {
    recipes[name].push(option('Borrow the print settings', 'if let Some(job) = choice {\n    let settings = job.print_info();\n    println!("Print settings {settings:?}");\n}', 'Borrows the AppKit print information object for native integration. Keep the PrintJob alive while using it.'));
  }
  if (name === 'SplitView') {
    for (const recipe of recipes[name]) {
      if (recipe.code.includes('.on_layout(') && !recipe.placement) recipe.placement = 'replace-panes';
    }
  }
  return recipes[name] || [];
}
