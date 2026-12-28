// One practical question per catalog entry, plus shared native appearance help.
const platformAppearanceFaq = {
  id: 'appearance',
  question: 'Why do controls look different on each platform?',
  answer: 'Each system draws its own controls. KGN UI uses Win32 on Windows, AppKit on macOS and GTK 3 on Linux. Use the Platform selector to preview the differences.'
};

const componentFaqs = {
  Window: {
    id: 'keep-open',
    question: 'How do I keep the window open?',
    answer: 'Call <a href="#api/Window/run"><code>window.run()</code></a> after creating your controls. It shows the window and processes events until the window closes.'
  },
  Label: {
    id: 'change-text',
    question: 'How do I update a label?',
    answer: 'Call <a href="#api/Label/set_text"><code>set_text</code></a> with the new message. A label displays text without allowing the user to edit it.'
  },
  Button: {
    id: 'handle-click',
    question: 'How do I respond to a button click?',
    answer: 'Use <a href="#api/Button/on_click"><code>on_click</code></a> to choose what happens when the user clicks. A new callback replaces the previous one.'
  },
  TextBox: {
    id: 'read-edits',
    question: 'How do I detect changes to the text?',
    answer: 'Use <a href="#api/TextBox/on_change"><code>on_change</code></a> to run a callback after an edit. Inside the callback, use <code>text()</code> to read the new text.'
  },
  TextArea: {
    id: 'prevent-edits',
    question: 'Can I show multiline text without allowing edits?',
    answer: 'Call <a href="#api/TextArea/set_read_only"><code>set_read_only(true)</code></a> to keep the text visible while preventing user edits. Pass <code>false</code> to allow editing again.'
  },
  PasswordBox: {
    id: 'read-password',
    question: 'Does reading a password return masked characters?',
    answer: 'No. <a href="#api/PasswordBox/text"><code>text()</code></a> returns the actual password. Masking only changes what appears on screen. Keep the returned value out of logs.'
  },
  Checkbox: {
    id: 'read-state',
    question: 'How do I check whether the box is selected?',
    answer: 'Call <a href="#api/Checkbox/is_checked"><code>is_checked()</code></a>. It returns <code>true</code> when the box is checked.'
  },
  RadioButton: {
    id: 'initial-choice',
    question: 'How do I choose the initial radio option?',
    answer: 'Call <a href="#api/RadioButton/set_checked"><code>set_checked(true)</code></a> on the initial choice. On Linux (GTK), every RadioButton in the same window shares one group, including buttons inside different visual frames. For independent choices, use <a href="#recipes/independent-choices">two ComboBox controls</a>.'
  },
  ComboBox: {
    id: 'selected-choice',
    question: 'How do I find the selected choice?',
    answer: 'Read <a href="#api/ComboBox/selection"><code>selection()</code></a> for the selected index. It returns <code>None</code> when there is no selection. Indices start at zero.'
  },
  Slider: {
    id: 'value-or-location',
    question: 'How do I move the slider without changing its value?',
    answer: 'Call <a href="#api/Slider/set_location"><code>set_location</code></a> to move the slider on screen. Use <code>set_position</code> to change its value.'
  },
  Toggle: {
    id: 'pressed-state',
    question: 'How do I tell whether the toggle is on?',
    answer: 'Call <a href="#api/Toggle/is_checked"><code>is_checked()</code></a>. It returns <code>true</code> when the toggle is on.'
  },
  ProgressBar: {
    id: 'update-progress',
    question: 'How do I display 65 percent progress?',
    answer: 'Call <code>set_range(0, 100)</code>, then <a href="#api/ProgressBar/set_position"><code>set_position(65)</code></a>.'
  },
  Image: {
    id: 'load-image',
    question: 'Which image format can I load?',
    answer: 'Use <a href="#api/Image/load_bmp"><code>load_bmp</code></a> with a BMP file path. A relative path is resolved from the working directory of the running app.'
  },
  Horizontal: {
    id: 'move-controls',
    question: 'How do I move existing controls into a row?',
    answer: 'Call <a href="#api/Horizontal/apply"><code>apply</code></a> to move existing controls into a row. Use <code>arrange</code> if you only need to calculate their positions.'
  },
  Vertical: {
    id: 'row-spacing',
    question: 'How do I change the space between rows?',
    answer: 'Call <a href="#api/Vertical/set_gap"><code>set_gap</code></a> with the spacing you want. Arrange or apply the layout again to use the new gap.'
  },
  Grid: {
    id: 'column-count',
    question: 'How do I choose the number of columns?',
    answer: 'Pass the column count first and the gap second. For example, <a href="#api/Grid/new"><code>Grid::new(3, 12)</code></a> creates three columns with 12 units between cells.'
  },
  Panel: {
    id: 'panel-content',
    question: 'Does a panel automatically arrange its contents?',
    answer: 'No. A panel draws a frame. Use <a href="#api/Panel/bounds"><code>bounds()</code></a> to find the frame and place your controls inside it.'
  },
  ScrollView: {
    id: 'scroll-content',
    question: 'Why is my content not scrolling?',
    answer: 'Attach a control with <code>set_content</code> and give the content a size larger than the viewport with <a href="#api/ScrollView/set_content_size"><code>set_content_size</code></a>. Keep the content control alive while it is displayed.'
  },
  SplitView: {
    id: 'stack-panes',
    question: 'How do I put one pane above the other?',
    answer: 'Call <a href="#api/SplitView/set_vertical"><code>set_vertical(true)</code></a>. Use <code>set_divider</code> to set the divider distance from the top. Pass <code>false</code> to return to panes placed side by side.'
  },
  TabView: {
    id: 'tab-content',
    question: 'Why is my new tab empty?',
    answer: '<code>add_tab</code> creates the tab label and returns its index. Call <a href="#api/TabView/set_page"><code>set_page</code></a> with that index and a control to supply the page contents. Keep the page control alive.'
  },
  Separator: {
    id: 'divider-size',
    question: 'How do I place a thin horizontal divider?',
    answer: 'Create the separator with a wide, shallow <code>Rect</code> at the desired position. The native toolkit draws the divider within those bounds. See <a href="#components/separator/usage-title">the separator example</a>.'
  },
  ListView: {
    id: 'selected-text',
    question: 'How do I read the selected row text?',
    answer: 'Read <code>selection()</code> first. When it returns an index, pass that index to <a href="#api/ListView/item_text"><code>item_text</code></a>. Handle <code>None</code> when no row is selected.'
  },
  TreeView: {
    id: 'add-child',
    question: 'How do I add a child under an existing node?',
    answer: 'Pass <code>Some(parent)</code> to <a href="#api/TreeView/insert"><code>insert</code></a>, using the identifier returned when you created the parent. Pass <code>None</code> to create a root node.'
  },
  TableView: {
    id: 'update-cell',
    question: 'Can I update one cell without replacing the row?',
    answer: 'Yes. Call <a href="#api/TableView/set_cell"><code>set_cell</code></a> with the row number, column number and new text. Rows and columns start at zero.'
  },
  MenuBar: {
    id: 'menu-action',
    question: 'How do I connect a menu item to an action?',
    answer: 'Create a menu with <code>add_menu</code>, then call its <code>add_item</code> method with the window, label and callback. The callback runs when the command is chosen. See <a href="#components/menu-bar/usage-title">the menu bar example</a>.'
  },
  ContextMenu: {
    id: 'popup-choice',
    question: 'How do I find which popup command was chosen?',
    answer: 'Give each item a unique ID above zero. The <a href="#api/ContextMenu/show"><code>show</code></a> method returns <code>Ok(Some(id))</code> for a choice or <code>Ok(None)</code> if the user closes the menu.'
  },
  Toolbar: {
    id: 'disable-command',
    question: 'How do I disable a toolbar command?',
    answer: 'Keep the identifier returned by <code>add_button</code>. Pass it to <a href="#api/Toolbar/set_button_enabled"><code>set_button_enabled</code></a> with <code>false</code> to disable the command, or <code>true</code> to enable it.'
  },
  StatusBar: {
    id: 'status-parts',
    question: 'How do I split the status bar into sections?',
    answer: 'Call <a href="#api/StatusBar/set_parts"><code>set_parts</code></a> with each section’s right edge. Use <code>-1</code> for the last section to fill the remaining space. Update each section with <code>set_part_text</code>.'
  },
  Tooltip: {
    id: 'attach-hint',
    question: 'Why is my tooltip not appearing?',
    answer: 'Call <a href="#api/Tooltip/attach"><code>attach</code></a> with the control and hint text. Keep both the tooltip and the control alive while the window is open.'
  },
  RichTextEditor: {
    id: 'format-selection',
    question: 'How do I color only part of the text?',
    answer: 'Call <code>select</code> to choose the text range, then call <a href="#api/RichTextEditor/set_text_color"><code>set_text_color</code></a>. Selection offsets follow the native editor’s text indexing rules.'
  },
  Canvas: {
    id: 'clear-drawing',
    question: 'How do I erase the previous drawing?',
    answer: 'Call <a href="#api/Canvas/clear"><code>clear</code></a> with the background color before drawing new shapes or text. For example, <code>clear(0xFFFFFF)</code> fills the canvas with white.'
  },
  WebView: {
    id: 'local-html',
    question: 'Can I display HTML without hosting a website?',
    answer: 'Yes. Call <code>set_html</code> with your HTML string to load it directly into the native browser view. The browser runtime still needs to be installed. See <a href="#api/WebView/set_html">WebView.set_html</a> and the <a href="#platforms">platform requirements</a>.'
  },
  DatePicker: {
    id: 'clear-date',
    question: 'How do I clear the selected date?',
    answer: 'Call <a href="#api/DatePicker/set_date"><code>set_date(None)</code></a>. Once cleared, <code>date()</code> returns <code>Ok(None)</code>.'
  },
  ColorPicker: {
    id: 'cancel-color',
    question: 'How do I keep the old color when the chooser is cancelled?',
    answer: 'Pass the current color to <a href="#api/ColorPicker/choose"><code>choose</code></a>. Update it only if you get <code>Ok(Some(color))</code>. Cancel returns <code>Ok(None)</code>.'
  },
  OpenFile: {
    id: 'open-contents',
    question: 'Does choosing a file read its contents?',
    answer: 'No. The dialog returns the path in <code>Ok(Some(path))</code>. Your app reads the file. Cancel returns <code>Ok(None)</code>. See <a href="#api/OpenFile/show">OpenFile.show</a>.'
  },
  SaveFile: {
    id: 'write-file',
    question: 'Does accepting the save dialog write the file?',
    answer: 'No. The dialog returns the path in <code>Ok(Some(path))</code>. Your app writes the file. Cancel returns <code>Ok(None)</code>. See <a href="#api/SaveFile/show">SaveFile.show</a>.'
  },
  FolderDialog: {
    id: 'folder-result',
    question: 'What do I receive after choosing a folder?',
    answer: 'You get <code>Ok(Some(path))</code> with the folder path. Cancel returns <code>Ok(None)</code>. See <a href="#api/FolderDialog/show">FolderDialog.show</a>.'
  },
  Alert: {
    id: 'alert-message',
    question: 'Where do I supply the alert message?',
    answer: 'Pass the message as the text argument to <a href="#api/Alert/show"><code>show</code></a>. The call returns after the alert is dismissed. Use <a href="#components/confirm">Confirm</a> when you need a Yes, No or Cancel decision.'
  },
  Confirm: {
    id: 'cancel-decision',
    question: 'How do I distinguish No from Cancel?',
    answer: 'After handling the <code>Result</code>, match all three outcomes. Yes returns <code>Some(true)</code>, No returns <code>Some(false)</code> and Cancel returns <code>None</code>. See <a href="#api/Confirm/show">Confirm.show</a>.'
  },
  PrintDialog: {
    id: 'submit-print',
    question: 'Does clicking Print send the job to the printer?',
    answer: 'No. You get a <code>PrintJob</code> with the chosen settings. To print plain text, make the job mutable and call <a href="#api/PrintJob/print_text"><code>print_text</code></a>.'
  },
  ColorDialog: {
    id: 'color-value',
    question: 'How do I use the selected color in drawing code?',
    answer: 'Call <a href="#api/Color/to_colorref"><code>to_colorref()</code></a> on the chosen color. Pass the result to the drawing method.'
  },
  FontDialog: {
    id: 'font-size',
    question: 'How do I read the chosen font size in points?',
    answer: 'The size is in tenths of a point. Use <a href="#api/FontSelection/point_size_tenths"><code>point_size_tenths</code></a> as a floating-point number and divide it by <code>10.0</code>.'
  }
};
