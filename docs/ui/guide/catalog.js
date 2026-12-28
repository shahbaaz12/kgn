// Each entry names the type, its job and an optional statement for the example.
const groups = {
  "Controls": [
    ["Window", "Holds controls and handles their events."],
    ["Label", "Shows a short piece of text."],
    ["Button", "Runs an action when clicked or activated from the keyboard.", 'item.on_click(|| println!("Saved"))?;'],
    ["TextBox", "Edits one line of text.", 'item.on_change(|| println!("Edited"))?;'],
    ["TextArea", "Edits multiple lines with vertical scrolling."],
    ["PasswordBox", "Hides the characters you type."],
    ["Checkbox", "Toggles a setting independently.", 'item.set_checked(true)?;'],
    ["RadioButton", "Selects one choice in a group.", 'item.set_checked(true)?;'],
    ["ComboBox", "Picks one value from a drop-down list.", 'item.push("POST")?;\nitem.push("PATCH")?;'],
    ["Slider", "Chooses an integer within a range.", "item.set_range(0, 100)?;\nitem.set_position(65)?;"],
    ["Toggle", "Keeps a button pressed while an option is on.", "item.set_checked(true)?;"],
    ["ProgressBar", "Displays progress within a range.", "item.set_range(0, 100)?;\nitem.set_position(65)?;"],
    ["Image", "Loads and owns a bitmap from a BMP file.", 'item.load_bmp(std::path::Path::new("image.bmp"))?;']
  ],
  "Layout": [
    ["Horizontal", "Arranges controls in a row and shares the available width."],
    ["Vertical", "Stacks controls with equal gaps."],
    ["Grid", "Arranges controls in a fixed number of columns."],
    ["Panel", "Groups related controls inside a labeled frame.",
      'let frame = item.bounds()?;\nlet inner = Rect::new(frame.x + 12, frame.y + 30, 140, 24);\nlet copy = ui.factory::<Checkbox>().create(&window, "Save a copy", inner)?;\ncopy.set_checked(true)?;'],
    ["ScrollView", "Lets you scroll through content that is larger than the space available.",
      'let rows = (1..=20).map(|n| format!("Item {n}")).collect::<Vec<_>>().join("\\n\\n");\nlet content = ui.factory::<Label>().create(&window, &rows, area)?;\nitem.set_content(&content)?;\nitem.set_content_size(400, 600)?;'],
    ["SplitView", "Divides space between two resizable panes.",
      'let files = ui.factory::<Label>().create(&window, "Files", area)?;\nlet preview = ui.factory::<Label>().create(&window, "Preview", area)?;'],
    ["TabView", "Selects one page at a time.",
      'let details = ui.factory::<Label>().create(&window, "Two files", area)?;\nlet activity = ui.factory::<Label>().create(&window, "Edited today", area)?;\nitem.add_tab("Details")?;\nitem.add_tab("Activity")?;\nitem.set_page(0, &details)?;\nitem.set_page(1, &activity)?;'],
    ["Separator", "Draws a horizontal divider."]
  ],
  "Data & actions": [
    ["ListView", "Displays selectable list entries.", 'for text in ["Notes", "Tasks", "Drafts"] {\n    item.push(text)?;\n}\nitem.select(0)?;'],
    ["TreeView", "Lets you expand a hierarchy.", 'let root = item.insert(None, "Projects")?;\nitem.insert(Some(root), "Design")?;\nitem.insert(Some(root), "Development")?;\nitem.expand(root, true)?;'],
    ["TableView", "Displays rows and columns.", 'item.add_column(0, "Name", 140)?;\nitem.add_column(1, "Type", 96)?;\nitem.push(&["Notes", "Text"])?;\nitem.push(&["Cover", "Image"])?;'],
    ["MenuBar", "Attaches menus to the parent window.", 'let file = item.add_menu("File")?;\nfile.add_item(&window, "New", || {})?;\nfile.add_item(&window, "Open", || {})?;'],
    ["ContextMenu", "Opens a popup with a list of commands.", 'item.add_item(1, "Copy")?;\nitem.add_item(2, "Paste")?;'],
    ["Toolbar", "Groups commands in a native toolbar.", 'for text in ["New", "Open", "Save"] {\n    item.add_button(&window, text, || {})?;\n}'],
    ["StatusBar", "Shows short status messages.", 'item.set_parts(&[176, -1])?;\nitem.set_part_text(0, "Ready")?;\nitem.set_part_text(1, "Line 1")?;'],
    ["Tooltip", "Displays a hint when the pointer rests on a control."],
    ["RichTextEditor", "Formats a selection in a native text editor.", 'item.select(0, 5);\nitem.set_text_color(0x993311)?;'],
    ["Canvas", "Draws lines, rectangles and labels on a native surface.", "item.rectangle(8, 8, 92, 44, 0x995B26)?;\nitem.line(64, 64, 232, 16, 0x205BD2)?;"],
    ["WebView", "Hosts a local HTML page in a native browser view.", 'item.set_html("<h2>Local page</h2><p>Hello from HTML.</p>")?;'],
    ["DatePicker", "Chooses a calendar date.", 'item.set_format("yyyy-MM-dd")?;\nitem.set_date(Some(SystemTime {\n    wYear: 2026, wMonth: 5, wDay: 12, ..Default::default()\n}))?;'],
    ["ColorPicker", "Provides a button and a system color chooser.", 'let chosen = item.choose(0x995B26)?;']
  ],
  "System dialogs": [
    ["OpenFile", "Returns the path of an existing file."],
    ["SaveFile", "Asks where to save a file."],
    ["FolderDialog", "Selects a directory."],
    ["Alert", "Shows a message."],
    ["Confirm", "Asks for a decision."],
    ["PrintDialog", "Returns a print job with the selected settings."],
    ["ColorDialog", "Returns a selected color."],
    ["FontDialog", "Returns the selected font settings."]
  ]
};

const catalog = Object.entries(groups).flatMap(([group, entries]) =>
  entries.map(([name, purpose, action]) => {
    const feature = name === "WebView" ? "webview" : name.replace(/[a-z][A-Z]/g, pair=>pair[0]+"-"+pair[1]).toLowerCase();
    const module = feature.replaceAll("-", "_");
    const folder = group === "Layout" ? "layouts" : group === "System dialogs" ? "dialogs" : "components";
    return {name, purpose, group, action, feature, module, folder};
  })
);
