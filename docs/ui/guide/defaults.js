// Constructor state, reviewed against src/platforms/{windows,linux,macos}/
// components/*/mod.rs and layouts/*/mod.rs, plus the shared files noted below.
// Native defaults are deliberately left unspecified when Rust sets no value.
// Example choices refer to guide/catalog.js, rather than constructor defaults.
const initialStates = {
  Window: [
    ['Title', '&str', 'Caller supplies the window title.'],
    ['Client size', '(i32, i32)', 'Caller supplies width and height, each between 1 and 65535.'],
    ['Placement', '(i32, i32)', 'macOS centers the new window. Windows and Linux leave placement to the native window system.']
  ],
  Label: [
    ['Text', '&str', 'Caller supplies the displayed text.'],
    ['Editing', 'bool', 'A display label. macOS explicitly disables editing, bezel and background drawing.']
  ],
  Button: [
    ['Caption', '&str', 'Caller supplies the displayed text.'],
    ['Click handler', "impl FnMut() + 'static", 'No application handler until on_click is called.']
  ],
  TextBox: [
    ['Text', '&str', 'Caller supplies the initial single-line text.'],
    ['Read-only', 'bool', 'The constructor does not request read-only mode. Native editor defaults apply.'],
    ['Change handler', "impl FnMut() + 'static", 'No application handler until on_change is called.']
  ],
  TextArea: [
    ['Text', '&str', 'Caller supplies the initial multiline text.'],
    ['Read-only', 'bool', 'The constructor does not request read-only mode. Native editor defaults apply.'],
    ['Rich text', 'bool', 'macOS explicitly disables rich text for this plain text control.']
  ],
  PasswordBox: [
    ['Text', '&str', 'Caller supplies the initial password. It is not necessarily empty.'],
    ['Masking', 'bool', 'Windows uses password style, Linux hides entry text, and macOS uses a secure text field.'],
    ['Read-only', 'bool', 'The constructor does not request read-only mode. Native editor defaults apply.']
  ],
  Checkbox: [
    ['Caption', '&str', 'Caller supplies the displayed text.'],
    ['Checked', 'bool', 'No initial checked value is assigned by Rust. Native defaults apply. The example explicitly sets true.']
  ],
  RadioButton: [
    ['Caption', '&str', 'Caller supplies the displayed text.'],
    ['Checked', 'bool', 'No visible radio is explicitly selected by the constructor. Use set_checked for an explicit choice. The example sets true.']
  ],
  ComboBox: [
    ['Items', '&str', 'A nonempty constructor string becomes one item. An empty string creates no items.'],
    ['Selection', 'Option<usize>', 'Nonempty constructor text explicitly selects index 0. With no items, there is no selection.'],
    ['Editing', 'bool', 'Windows and Linux create a choice-only control. macOS leaves native NSComboBox editability unchanged.']
  ],
  Slider: [
    ['Range', '(i32, i32)', 'Linux explicitly creates 0 through 100 with step 1. Windows and macOS leave the range to native defaults.'],
    ['Position', 'i32', 'Rust does not assign an initial position on any backend. Native defaults apply.'],
    ['Example range and position', '(i32, i32, i32)', 'The example explicitly sets range 0 through 100 and position 65.']
  ],
  Toggle: [
    ['Caption', '&str', 'Caller supplies the displayed text.'],
    ['Checked', 'bool', 'No initial checked value is assigned by Rust. Native defaults apply. The example explicitly sets true.']
  ],
  ProgressBar: [
    ['Range', '(i32, i32)', 'Linux stores 0 through 100. Windows and macOS leave the range to native defaults.'],
    ['Position', 'i32', 'Linux stores 0. Windows and macOS do not assign an initial value.'],
    ['Indeterminate', 'bool', 'macOS explicitly sets false. The other constructors do not enable an indeterminate mode.'],
    ['Example range and position', '(i32, i32, i32)', 'The example explicitly sets range 0 through 100 and position 65.']
  ],
  Image: [
    ['Image file', '&std::path::Path', 'No file is loaded by the constructor. Call load_bmp to display one.'],
    ['Constructor text', '&str', 'The text argument is not an image filename and does not load a file.']
  ],
  // Shared defaults: src/layouts/settings.rs and src/layouts/cells.rs.
  Horizontal: [
    ['Gap', 'i32', 'Caller supplies the gap. No fixed default gap is chosen.'],
    ['Distribution', 'Vec<Rect>', 'The layout divides the area into one row of approximately equal-width cells.'],
    ['Margin and padding', '(i32, i32)', 'Both start at 0.'],
    ['Size and location overrides', '(Option<i32>, Option<i32>, Option<(i32, i32)>)', 'All are None. The layout uses the supplied area.']
  ],
  Vertical: [
    ['Gap', 'i32', 'Caller supplies the gap. No fixed default gap is chosen.'],
    ['Distribution', 'Vec<Rect>', 'The layout divides the area into one column of approximately equal-height cells.'],
    ['Margin and padding', '(i32, i32)', 'Both start at 0.'],
    ['Size and location overrides', '(Option<i32>, Option<i32>, Option<(i32, i32)>)', 'All are None. The layout uses the supplied area.']
  ],
  Grid: [
    ['Columns', 'usize', 'Caller supplies the column count. The layout rejects zero columns.'],
    ['Gap', 'i32', 'Caller supplies the gap, used between rows and columns.'],
    ['Margin and padding', '(i32, i32)', 'Both start at 0.'],
    ['Size and location overrides', '(Option<i32>, Option<i32>, Option<(i32, i32)>)', 'All are None. Cells fill the supplied area in row order.']
  ],
  Panel: [
    ['Caption', '&str', 'Caller supplies the frame title.'],
    ['Contents', '&impl Component', 'The constructor adds no application controls. Create and place them separately.']
  ],
  ScrollView: [
    ['Content', '&impl Component', 'No application content is attached until set_content is called.'],
    ['Content size', '(i32, i32)', 'Windows stores 0 by 0. Linux and macOS leave sizing to the native container until configured.'],
    ['Scroll position', '(i32, i32)', 'Windows stores (0, 0). Linux and macOS leave the initial offset to native defaults.']
  ],
  // Group settings: src/layouts/split_group.rs. Legacy panes use native sizing.
  SplitView: [
    ['Panes and layout callback', "impl FnMut(Rect, Rect) -> Result<()> + 'static", 'No panes and no application layout callback are installed.'],
    ['Group orientation', 'bool', 'Panes start side by side. The vertical flag starts false.'],
    ['Group divider', 'i32', 'Preferred, actual and reset positions start at 110 pixels. Windows legacy pane mode instead starts at half the constructor width.'],
    ['Group pane limits', '(i32, i32, i32, i32)', 'Both panes start with minimum 0 and maximum i32::MAX.']
  ],
  TabView: [
    ['Tabs and pages', 'usize', 'Starts with no tabs or application pages. Call add_tab and set_page to populate it.'],
    ['Selection', 'Option<usize>', 'There is no selectable tab while the control is empty.'],
    ['Tab strip', 'bool', 'Linux explicitly enables scrolling of the tab strip. Other backends use native defaults.']
  ],
  Separator: [
    ['Orientation', 'bool', 'Windows and Linux explicitly create a horizontal separator. macOS creates a native separator box.'],
    ['Thickness', 'i32', 'Caller supplies the bounds. There is no shared fixed thickness.']
  ],
  ListView: [
    ['Items', 'usize', 'Starts empty. Constructor text does not insert a list item.'],
    ['Selection', 'Option<usize>', 'No row can be selected while empty. The example adds rows and explicitly selects index 0.']
  ],
  TreeView: [
    ['Nodes', 'TreeItem', 'Starts with no nodes or roots. Call insert to add a node.'],
    ['Selection', 'Option<TreeItem>', 'No node is selected while the tree is empty.'],
    ['Expansion', 'bool', 'The example expands its root after inserting the child nodes.'],
    ['Activation on Windows', "impl FnMut(TreeItem) + 'static", 'Call on_activate to handle a click or Enter. Use selection() to read the selected item on any platform.']
  ],
  TableView: [
    ['Columns', 'usize', 'Starts with no application columns. Call add_column with a title and width.'],
    ['Rows', 'usize', 'Starts with no rows. Constructor text does not insert data.'],
    ['Selection', 'Option<usize>', 'No row is selected while empty. Native selection behavior applies after population.']
  ],
  MenuBar: [
    ['Menus', 'usize', 'Starts with no application menus or commands. Call add_menu to create the first menu.'],
    ['Placement', 'Rect', 'Windows attaches to the window. macOS installs the application main menu. Linux uses the supplied child bounds.']
  ],
  ContextMenu: [
    ['Items', 'usize', 'Starts empty. Constructor text does not add a command.'],
    ['Popup result', 'Result<Option<u16>>', 'show returns the chosen command ID, or Ok(None) when dismissed without a choice.']
  ],
  Toolbar: [
    ['Buttons', 'usize', 'Starts with no buttons or command handlers. Use add_button to supply each caption and action.'],
    ['Spacing', 'i32', 'Linux creates a horizontal box with spacing 2. Windows and macOS use native spacing defaults.']
  ],
  StatusBar: [
    ['Initial text', '&str', 'Caller text is assigned to part 0.'],
    ['Parts', '&[i32]', 'Linux and macOS explicitly create one part with edge -1. Windows retains native partition defaults until set_parts.'],
    ['Example parts', '&[i32]', 'The example explicitly replaces the parts with [176, -1].']
  ],
  Tooltip: [
    ['Targets and text', '&str', 'Starts with no attached targets. Call attach with each target and its tooltip text.'],
    ['Maximum width', 'i32', 'Linux and macOS store 0, meaning no crate-imposed wrapping width. Windows leaves the native width unchanged.']
  ],
  RichTextEditor: [
    ['Text', '&str', 'Caller supplies the initial document text.'],
    ['Formatting and selection', '(i32, i32)', 'No application selection or text color is set by the constructor. Native formatting defaults apply.'],
    ['Undo', 'bool', 'macOS explicitly enables undo. Linux starts its history with the constructor text. Windows uses native rich-edit history.']
  ],
  Canvas: [
    ['Shapes', 'usize', 'Starts with no application shapes or text drawing commands.'],
    ['Background', 'u32', 'Windows and macOS explicitly start white (0xFFFFFF). Linux installs no initial fill command.']
  ],
  WebView: [
    ['HTML', '&str', 'Caller supplies the initial HTML, which the constructor loads.'],
    ['Browser data', '&Path', 'Windows defaults to LOCALAPPDATA/native-ui/WebView2, falling back to the temporary directory. Linux creates an ephemeral data manager. macOS uses WKWebView defaults.']
  ],
  DatePicker: [
    ['Date', 'Option<SystemTime>', 'macOS explicitly starts at the current date/time. Windows and Linux leave the initial date to the native control.'],
    ['Format', '&str', 'Windows requests short-date style. Linux starts with locale format %x. macOS leaves its initial native format unchanged.'],
    ['Example date', 'SystemTime', 'The example explicitly sets 2026-05-12 and the format yyyy-MM-dd.']
  ],
  ColorPicker: [
    ['Initial chooser color', 'u32', 'Caller supplies the initial COLORREF value to choose. The constructor does not open a chooser.'],
    ['Chooser result', 'Result<Option<u32>>', 'Returns the selected COLORREF value. Cancellation returns Ok(None).'],
    ['Example color', 'u32', 'The example explicitly passes 0x995B26 as the starting color.']
  ],
  // Dialog result contracts: src/factory/mod.rs and each backend dialogs/.
  OpenFile: [
    ['Result', 'Result<Option<PathBuf>>', 'Returns one selected file path. Cancellation returns Ok(None).'],
    ['Initial path', 'PathBuf', 'No filename or starting directory is supplied by Rust. Native chooser defaults apply. Windows uses an All files filter.']
  ],
  SaveFile: [
    ['Result', 'Result<Option<PathBuf>>', 'Returns the chosen save path. Cancellation returns Ok(None).'],
    ['Initial path', 'PathBuf', 'No filename or starting directory is supplied by Rust. Native chooser defaults apply.'],
    ['Overwrite confirmation', 'bool', 'Windows and Linux explicitly enable overwrite confirmation. macOS uses NSSavePanel behavior.']
  ],
  FolderDialog: [
    ['Result', 'Result<Option<PathBuf>>', 'Returns one selected directory path. Cancellation returns Ok(None).'],
    ['Initial folder', 'PathBuf', 'Rust supplies no starting folder. Native chooser defaults apply.']
  ],
  Alert: [
    ['Message', '&str', 'The show title argument supplies the message text. Windows uses the caption Information.'],
    ['Result', 'Result<Option<()>>', 'Acknowledgment or dismissal returns Ok(Some(())). This implementation has no None cancellation result.']
  ],
  Confirm: [
    ['Message', '&str', 'Caller supplies the question. Windows uses the caption Confirm.'],
    ['Result', 'Result<Option<bool>>', 'Yes returns Some(true), No returns Some(false), and cancellation or dismissal returns None, inside Result.'],
    ['Default button', 'bool', 'Windows explicitly makes No the default. Linux and macOS do not assign an initial default button in Rust.']
  ],
  PrintDialog: [
    ['Result', 'Result<Option<PrintJob>>', 'Returns selected printer settings in an owned job. Cancellation returns Ok(None). Showing the chooser does not print a document.'],
    ['Copies', 'u16', 'Windows initializes the chooser to 1 copy. Linux uses native settings. macOS copies shared print settings. Returned copies reflect the accepted settings.']
  ],
  ColorDialog: [
    ['Result', 'Result<Option<Color>>', 'Returns red, green and blue channels. Cancellation returns Ok(None).'],
    ['Initial color', 'u32', 'Windows and macOS explicitly initialize black (0). Linux leaves the chooser color to native defaults.']
  ],
  FontDialog: [
    ['Result', 'Result<Option<FontSelection>>', 'Returns the accepted font selection. Cancellation returns Ok(None).'],
    ['Initial font', '(String, i32)', 'macOS starts its size field at 13 points and lists installed families. Windows and Linux do not supply an initial selected font.'],
    ['Returned effects', '(bool, bool, u32)', 'Linux and macOS return underline false, strikeout false and color_ref 0. Windows returns the chooser effects.']
  ]
};
