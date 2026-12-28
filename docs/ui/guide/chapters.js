// Consumer documentation for the local offline documentation shell.
const chapters = [
  {
    id: 'start', group: 'Getting started', title: 'Getting started',
    intro: 'Build native desktop apps in Rust with KGN UI. Try your first window here, then run it on your computer.',
    html: `<h2 id="start-prerequisites">What you need</h2>
<p>Install stable Rust and the tools for your system. Clone or download the KGN UI source repository into a folder named <code>kgn-ui</code>. Check that it contains <code>Cargo.toml</code> and <code>src/lib.rs</code>.</p>
<p><code>kgn-ui</code> is the local folder, <code>native-ui</code> is the Cargo package name and <code>native_ui</code> is the Rust import name.</p>
<ul>
<li><a href="#platforms/platforms-windows">Windows</a> needs the MSVC C++ build tools and the Windows SDK.</li>
<li><a href="#platforms/platforms-macos">macOS</a> needs the Xcode command line tools.</li>
<li><a href="#platforms/platforms-linux">Linux</a> needs the GTK 3 development libraries and a desktop session.</li>
</ul>
<h2 id="start-checks">Check your tools</h2>
<pre><code data-lang="shell">rustc --version
cargo --version</code></pre>
<p>Both commands should print a version. Use current stable Rust. This crate was checked with Rust 1.100.1. Follow the <a href="#platforms">OS setup checks</a> before continuing. If a command is not found, finish installing Rust and open a new terminal.</p>
<p>If you installed Rust with rustup, optionally check the active toolchain with <code>rustup show active-toolchain</code>.</p>
<h2 id="start-bundled">Try the counter first</h2>
<p>Open the <a href="#examples/counter">counter preview</a> and click Count up. To run it on your desktop, follow the <a href="#examples/counter/run">counter setup steps</a>. For a smaller program, start with the window below.</p>
<h2 id="start-project">1. Create your app</h2>
<p>Open a terminal in the parent folder of <code>kgn-ui</code>. These commands put your new app next to the library.</p>
<pre><code data-lang="shell">cargo new hello-native --edition 2024
cd hello-native</code></pre>
<pre><code data-lang="text">parent-folder/
  kgn-ui/
    Cargo.toml       (package name: native-ui)
  hello-native/
    Cargo.toml       (your app)
    src/main.rs</code></pre>
<p>The dependency path below is relative to your app’s <code>Cargo.toml</code>. Keep the library folder available when building. In <code>Cargo.toml</code>, add this line under the existing <code>[dependencies]</code>. The <code>label</code> feature gives you both a window and a text label.</p>
<pre><code data-lang="toml">native-ui = { path = "../kgn-ui", features = ["label"] }</code></pre>
<h2 id="start-program">2. Add your window</h2>
<p>Replace the contents of <code>src/main.rs</code> with this code. Cargo uses <code>native-ui</code> with a hyphen. Rust imports use <code>native_ui</code> with an underscore.</p>
<pre><code data-lang="rust" id="first-program">use native_ui::components::label::Label;
use native_ui::{AbstractFactory, FactoryProvider, Rect};

fn main() -&gt; native_ui::Result&lt;()&gt; {
    let ui = FactoryProvider::system()?;
    let window = ui.window("Hello native", 400, 180)?;
    let _greeting = ui.factory::&lt;Label&gt;().create(
        &amp;window, "Hello, world!", Rect::new(20, 24, 340, 40),
    )?;
    window.run()
}</code></pre>
<p>The <code>_greeting</code> variable keeps the label alive while <code>window.run()</code> handles clicks and other events.</p>
<h2 id="start-run">3. Run your app</h2>
<p>Run this command in the <code>hello-native</code> folder.</p>
<pre><code data-lang="shell">cargo run</code></pre>
<p>A window shows your message. Close it to end the app. See <a href="#api/Label">Label</a> for more text options.</p>
<h2 id="start-button">4. Add a button to this app</h2>
<p>Keep your greeting and edit the existing dependency entry. Merge <code>button</code> into its feature list and keep any other features and your chosen path. Keep a single <code>native-ui</code> entry.</p>
<pre><code data-lang="toml">native-ui = { path = "../kgn-ui", features = ["label", "button"] }</code></pre>
<p>Add this import to <code>src/main.rs</code>.</p>
<pre><code data-lang="rust">use native_ui::components::button::Button;</code></pre>
<p>Insert these lines immediately before <code>window.run()</code>.</p>
<pre><code data-lang="rust">let button = ui.factory::&lt;Button&gt;().create(
    &amp;window, "Say hello", Rect::new(20, 76, 140, 36),
)?;
button.on_click(|| println!("Hello from the button!"))?;</code></pre>
<p>Run <code>cargo run</code> again. The greeting stays visible. Clicking <strong>Say hello</strong> prints <code>Hello from the button!</code> in the terminal. Keep the <code>button</code> binding alive until the window closes. To change text inside the window, <a href="#features">build a counter</a> or follow the <a href="#tutorial">ten-step greeting app tutorial</a>.</p>`
  },
  {
    id: 'features', group: 'Getting started', title: 'Features and a counter',
    intro: 'Choose the controls your app needs, then build a button that updates a count.',
    html: `<h2 id="features-select">Choose Cargo features</h2>
<p>Enable the controls you use in <code>Cargo.toml</code>. Each one also enables the window. The <a href="#features/feature-list">feature list</a> shows which names to use and what each group includes.</p>
<p>For the counter, add <code>button</code> and <code>horizontal</code> to the <code>native-ui</code> line from <a href="#start">Getting started</a>. Keep <code>label</code>, your path and any other features you already use.</p>
<pre><code data-lang="toml">native-ui = { path = "../kgn-ui", features = ["button", "label", "horizontal"] }</code></pre>
<h2 id="features-counter">Build an interactive counter</h2>
<p>Use this complete program for the state, event, layout, styling and accessibility guide edits. It differs from the <a href="#examples/counter">counter demo</a>, which includes extra styling and uses different variable names.</p>
<p>Replace <code>src/main.rs</code> with this program, then run <code>cargo run</code>. Click Count up to change the label. Resize the window to see the row fit both controls inside the window content area.</p>
<pre><code data-lang="rust">use native_ui::components::{button::Button, label::Label};
use native_ui::layouts::{Layout, horizontal::Horizontal};
use native_ui::{AbstractFactory, Component, FactoryProvider, Rect};
use std::rc::Rc;

fn main() -&gt; native_ui::Result&lt;()&gt; {
    let ui = FactoryProvider::system()?;
    let window = ui.window("Counter", 400, 120)?;
    let label = Rc::new(ui.factory::&lt;Label&gt;().create(
        &amp;window, "Count 0", Rect::default(),
    )?);
    let button = Rc::new(ui.factory::&lt;Button&gt;().create(
        &amp;window, "Count up", Rect::default(),
    )?);
    let display = Rc::downgrade(&amp;label);
    let mut count = 0_u64;
    button.on_click(move || {
        count = count.saturating_add(1);
        if let Some(display) = display.upgrade() {
            if let Err(error) = display.set_text(&amp;format!("Count {count}")) {
                eprintln!("{error}");
            }
        }
    })?;
    let row = ui.factory::&lt;Horizontal&gt;().layout(12);
    row.set_padding(16)?;
    window.on_resize(move |area| {
        if let Err(error) = row.apply(area, &amp;[&amp;*label, &amp;*button]) {
            eprintln!("{error}");
        }
    })?;
    window.run()
}</code></pre>
<pre><code data-lang="shell">cargo run</code></pre>
<h2 id="features-library-example">Run the counter demo</h2>
<p>To compare this program with a second implementation, follow the <a href="#examples/counter/run">counter demo setup</a> in a separate project.</p>
<p>The tutorial uses a weak label reference in the click handler. The demo captures a strong label reference from the button, which is safe here because the label does not own that button. See <a href="#state">State and ownership</a> for ways to avoid a reference cycle.</p>
<p>Continue through <a href="#events">events</a>, <a href="#state">state</a> and <a href="#layout">layout</a>, or try a <a href="#recipes">recipe</a>.</p>
<p>Import <code>Component</code> to read or change a control’s text, size and position. You can call the style methods and <a href="#api/Button/on_click">Button.on_click</a> directly on the button. If an import is missing, check the <a href="#troubleshooting">Cargo features</a>.</p>`
  },
  {
    id: 'lifecycle', group: 'Guides', title: 'Open and close windows',
    intro: 'Create a window and keep its controls alive. Clean up your app when the window closes.',
    html: `<h2 id="lifecycle-order">Create controls and run the window</h2>
<p>Create the factory on the main thread. Then create a window, add controls with that window as their parent and add event handlers. Call <code>window.run()</code> last. It shows the window and handles events until the window closes. Keep native controls and their Rust owners on this thread.</p>
<p>Use <code>features = ["window"]</code> in your dependency to run this complete program. Close the window to see the cleanup message print once.</p>
<pre><code data-lang="rust">use native_ui::{AbstractFactory, FactoryProvider};
use std::{cell::Cell, rc::Rc};

fn main() -&gt; native_ui::Result&lt;()&gt; {
    let ui = FactoryProvider::system()?;
    let window = ui.window("Lifecycle", 360, 160)?;
    let stopped = Rc::new(Cell::new(false));
    let cleanup_state = Rc::clone(&amp;stopped);
    window.on_destroy(move || {
        cleanup_state.set(true);
        println!("Window resources released");
    })?;
    window.run()?;
    assert!(stopped.get());
    Ok(())
}</code></pre>
<h2 id="lifecycle-owners">Keep owners alive</h2>
<p>Keep a Rust binding for every control you use, even while its parent window is open. Dropping an owner can free native resources and remove event handlers. A resize callback can own the controls it arranges, as shown in the <a href="#features/features-counter">counter program</a>.</p>
<p>Call <code>close()</code> to close a window and handle any error. Calling it again is supported. Dropping a window also tries to close it, but a destructor cannot return an error. Call <code>close()</code> yourself when you need to handle failures. After a window closes, stop using its native handles and controls.</p>
<h2 id="lifecycle-cleanup">Keep cleanup small</h2>
<p>Use <code>on_destroy</code> for cleanup that runs once. It can remove app registrations or ask a worker to stop. Avoid capturing a strong reference to the same window. Keep cleanup short, and never wait there for work that needs the UI thread.</p>
<p>Give users a Save action before they close the window. By the time <code>on_destroy</code> runs, the app can no longer cancel the close. The shared API has no earlier close-request handler.</p>
<p>Run slow file or network work outside event handlers. Pass plain data to workers and keep controls on the UI thread. This library has no shared cross-platform way to send tasks to the UI thread. Choose how to deliver results to that thread before adding background updates. Read about <a href="#state">state ownership</a> and <a href="#events">callback errors</a>.</p>`
  },
  {
    id: 'state', group: 'Guides', title: 'State and ownership',
    intro: 'Keep data in a callback or share it with other handlers. Use weak references to avoid ownership cycles.',
    html: `<h2 id="state-local">Keep state in one callback</h2>
<p>Click and change handlers take an owned <code>FnMut</code> closure with a <code>'static</code> lifetime. You can move a value into the closure, as the <a href="#features/features-counter">counter program</a> does with its integer. The lifetime prevents the handler from borrowing stack variables that could be gone when an event runs.</p>
<h2 id="state-shared">Share a model with Rc</h2>
<p>Start with the complete counter from <a href="#features/features-counter">Features and a counter</a>. Use <code>Rc&lt;Cell&lt;T&gt;&gt;</code> to share a small copyable value. Use <code>Rc&lt;RefCell&lt;T&gt;&gt;</code> for a model you need to edit. In the counter, replace <code>display</code>, <code>count</code> and the <code>on_click</code> block with this code. Add the two imports shown. Keep the rest of the counter and its features.</p>
<pre><code data-lang="rust">use std::cell::Cell;
use std::rc::Weak;

let model = Rc::new(Cell::new(0_u64));
let clicks = Rc::clone(&amp;model);
let display: Weak&lt;Label&gt; = Rc::downgrade(&amp;label);
button.on_click(move || {
    let next = clicks.get().saturating_add(1);
    clicks.set(next);
    if let Some(display) = display.upgrade() {
        if let Err(error) = display.set_text(&amp;format!("Count {next}")) {
            eprintln!("{error}");
        }
    }
})?;</code></pre>
<h2 id="state-cycles">Avoid ownership cycles</h2>
<p>Native event state keeps the handler alive. If a handler captures a strong reference to its own owner, both can stay alive in a cycle. Use <code>Rc::downgrade</code> for references back to controls or windows. Call <code>upgrade</code> inside the handler before using the owner. If it returns <code>None</code>, the owner has been dropped.</p>
<p>Keep a strong owner in the main function or a resize callback so the control stays alive. Release <code>RefCell</code> borrows before calling UI methods that may trigger events immediately. Put model changes in a short scope to avoid borrowing the same model mutably during a nested event.</p>
<p>See <a href="#examples/settings">Settings</a> and <a href="#examples/registration">Registration form</a> for models with several fields. Continue to <a href="#events">Events and errors</a> to learn how to replace handlers.</p>`
  },
  {
    id: 'events', group: 'Guides', title: 'Events and errors',
    intro: 'Add event handlers and handle errors where they happen. Keep callbacks short so the window stays responsive.',
    html: `<h2 id="events-replace">Replace an event handler</h2>
<p>Adding an <code>on_click</code> or <code>on_change</code> handler replaces the previous handler for that event. <code>on_destroy</code> keeps separate cleanup callbacks.</p>
<p>Register one <code>on_resize</code> handler and arrange all controls there. Registration calls the new handler right away with the current window content rectangle. Windows and macOS replace the old handler on a second registration. Linux keeps both handlers.</p>
<p>Start with the complete <a href="#features/features-counter">counter program</a>. Add this code after creating its button. Use it in place of the existing click handler. Click the button to print Current handler.</p>
<pre><code data-lang="rust">button.on_click(|| println!("Old handler"))?;
button.on_click(|| println!("Current handler"))?;</code></pre>
<h2 id="events-list">Which event should I use?</h2>
<table><thead><tr><th>When the user…</th><th>What to use</th></tr></thead><tbody>
<tr><td>Clicks a button or changes a check mark</td><td>Use <a href="#api/Button/on_click"><code>on_click</code></a> for a Button, Checkbox, RadioButton or Toggle. For a checked state, import <code>native_ui::Checkable</code> and read <a href="#api/Checkable/is_checked"><code>is_checked()</code></a>. ColorPicker also supports <a href="#api/ColorPicker/on_click"><code>on_click</code> on Windows</a>.</td></tr>
<tr><td>Edits text</td><td>Use <a href="#api/TextBox/on_change"><code>on_change</code></a> on TextBox, TextArea or PasswordBox. Read the value with <a href="#api/Component/text"><code>text()</code></a>. Keep passwords out of logs.</td></tr>
<tr><td>Chooses a row or a value</td><td>In a button handler, read <a href="#api/ComboBox/selection"><code>selection()</code></a> for a list or combo box, or <a href="#api/Slider/position"><code>position()</code></a> for a slider. The <a href="#examples/settings">Settings app</a> reads choices when you click Apply.</td></tr>
<tr><td>Opens a tree item</td><td>On Windows, <a href="#api/TreeView/on_activate"><code>on_activate</code></a> passes the item you clicked or opened with Enter. For a shared Open button, read <a href="#api/TreeView/selection"><code>selection()</code></a> on any platform.</td></tr>
<tr><td>Chooses a command</td><td>Pass a callback to <a href="#api/Submenu/add_item"><code>add_item</code></a> or <a href="#api/Toolbar/add_button"><code>add_button</code></a>. Use <a href="#api/Window/on_command"><code>on_command</code></a> to replace an action by ID. A <a href="#api/ContextMenu/show">context menu</a> returns the chosen ID or <code>None</code>.</td></tr>
<tr><td>Resizes the window or drags a divider</td><td>Use <a href="#api/Window/on_resize"><code>on_resize</code></a> for the window and <a href="#api/SplitView/on_layout"><code>on_layout</code></a> for pane sizes. See the <a href="#layout/layout-split">two-pane program</a>.</td></tr>
<tr><td>Closes the window</td><td>Use <a href="#api/Window/on_destroy"><code>on_destroy</code></a> for cleanup. Ask about unsaved work before calling <a href="#api/Window/close"><code>close()</code></a>.</td></tr>
</tbody></table>
<h2 id="events-results">Handle errors</h2>
<p>Creating controls, changing properties and adding handlers return <code>native_ui::Result</code>. Use <code>?</code> in a setup function that returns a result. Click and change callbacks return <code>()</code>, so handle errors inside the closure. The <a href="#features/features-counter">counter program</a> prints them with <code>eprintln!</code>. You can also show errors in a status control in your app.</p>
<p><code>Error::Invalid</code> means an input or state was rejected. <code>Error::System</code> includes the native operation and numeric OS error. Keep the full error when reporting a problem. Negative sizes, embedded null bytes or a closed parent can cause errors before a native control is created.</p>
<h2 id="events-panic">Avoid panics and repeated events</h2>
<p>The library catches Rust panics at native callback boundaries. It reports an error through the event loop or a later checked operation. Handle invalid input with normal error handling. Avoid <code>unwrap()</code> in event handlers and keep handlers short.</p>
<p>Changing text in an <code>on_change</code> handler may trigger another change event. Release model borrows and compare the old and new values before writing. Avoid using recursive events to schedule updates across platforms. Split group layout rejects attempts to arrange the same group recursively.</p>
<p>Read <a href="#api/Button/on_click">Button.on_click</a> for its signature. See <a href="#dialogs">Dialogs and cancellation</a> to handle choices and errors, or try <a href="#examples/simple_form">Simple form</a> for text input.</p>`
  },
  {
    id: 'layout', group: 'Guides', title: 'Layout and split panes',
    intro: 'Fit controls to the window as it resizes. Add split groups when users need to resize individual panes.',
    html: `<h2 id="layout-resize">Arrange on every resize</h2>
<p><code>Horizontal</code>, <code>Vertical</code> and <code>Grid</code> calculate rectangles and apply them to controls in order. Import <code>Layout</code> to call <code>apply</code>. Pass the client rectangle, which describes the window content area.</p>
<p>Start with the <a href="#features/features-counter">counter program</a>. Double the gap between the label and button from 12 to 24. Keep the resize handler so the row fits the window when it opens and whenever you resize it.</p>
<pre><code data-lang="rust">let row = ui.factory::&lt;Horizontal&gt;().layout(24);
row.set_padding(16)?;
window.on_resize(move |area| {
    if let Err(error) = row.apply(area, &amp;[&amp;*label, &amp;*button]) {
        eprintln!("{error}");
    }
})?;</code></pre>
<h2 id="layout-preferred">Let layout place controls</h2>
<p>Layout treats requested control sizes as preferred sizes. Controls can shrink when the window is small and return to their preferred size when there is room. Each <code>apply</code> updates their bounds. Set fixed positions after layout only for controls you want to place outside it.</p>
<p>Use gap for space between layout cells, margin for space around each child and layout padding for space around all the content. Try a narrow window and larger fonts. Add a <a href="#api/ScrollView">ScrollView</a> if the content needs more space than the visible area.</p>
<h2 id="layout-split">Build a two-pane group</h2>
<p>Add <code>split-view</code> to the counter's Cargo features. After the button handler, replace the row and resize block with this code. It adds a divider you can drag between the label and button. Both controls keep the original window as their parent.</p>
<pre><code data-lang="rust">use native_ui::layouts::split_view::SplitView;

let split = Rc::new(ui.factory::&lt;SplitView&gt;().create(
    &amp;window, "", Rect::default(),
)?);
split.set_vertical(false)?;
split.set_divider(180)?;
split.set_limits(80, 400, 80, i32::MAX)?;
split.on_layout(move |left, right| {
    label.set_bounds(left)?;
    button.set_bounds(right)
})?;
window.on_resize(move |area| {
    if let Err(error) = split.arrange(area) {
        eprintln!("{error}");
    }
})?;</code></pre>
<h2 id="layout-group-rules">Place layouts inside panes</h2>
<p>Use <code>set_vertical(false)</code> for panes side by side or <code>true</code> to stack them. Pane rectangles use coordinates in the original parent window. Apply a row, column or nested splitter inside each rectangle. Call <code>arrange</code> to lay out a group, since setting its bounds alone does not arrange it.</p>
<p>The divider remembers its requested size when the window shrinks. Set limits as minimum and maximum pairs of zero or greater. If both minimum sizes cannot fit, the space is shared in proportion.</p>
<p>Use <code>on_layout</code> to arrange several controls in each pane while keeping them in the original window. If each pane has one control, <code>set_panes</code> moves the two controls into the splitter. They must be different controls from the same window. Keep both Rust owners alive.</p>
<p>Try <a href="#examples/multi_panel">Multi-panel notebook</a> for a complete app. Read <a href="#api/SplitView">SplitView</a> to learn about restoring dividers and remembering tab layouts.</p>`
  },
  {
    id: 'styling', group: 'Guides', title: 'Sizes, spacing and fonts',
    intro: 'Set control sizes, spacing and fonts. Check the result on each OS you support.',
    html: `<h2 id="styling-control">Change a control style</h2>
<p>In the <a href="#features/features-counter">counter program</a>, add this code after creating the button and before its handler and layout. Add the import shown. Keep the counter's existing features.</p>
<pre><code data-lang="rust">use native_ui::FontWeight;

button.set_width(152)?;
button.set_height(44)?;
button.set_margin(4)?;
button.set_padding(6)?;
button.set_font_size(15)?;
button.set_font_weight(FontWeight::Bold)?;</code></pre>
<h2 id="styling-spacing">Choose spacing</h2>
<p>Margin adds space around a child in a row, column or grid. On a standalone control, it moves the control inward from its starting point. Control padding adds space inside the control. Layout padding adds space inside the whole layout. Gap separates layout cells. Setting margin or padding again replaces the old value.</p>
<p>Sizes and positions use integer native layout units and rectangles in the window content area. Native font sizes and display scaling affect the result. Test your window on each target OS to check its actual size and appearance.</p>
<h2 id="styling-capabilities">Find supported methods</h2>
<p>Supported setters are methods on concrete types. Generic helpers can use <code>Sizing</code>, <code>Positioning</code>, <code>Margin</code>, <code>Padding</code> and <code>Typography</code> as trait bounds. The <a href="#components/button">Button preview</a> lists the options for each platform. Native menus, dialogs and tooltips have their own APIs.</p>
<p>Use <code>set_location(x, y)</code> to move controls that support it. On sliders and progress bars, <code>set_position(value)</code> changes the value. Placing a window on Linux requires X11. Under Wayland, the compositor chooses its position.</p>
<h2 id="styling-native">Check native rendering</h2>
<p>The shared API does not offer general CSS, background-color or border styling. Native themes control much of the appearance. Button fonts and padding are available on all three platforms. Checkbox, RadioButton, Toggle and ComboBox padding is limited to Linux and macOS. ListView, TreeView and TableView padding is Linux-only. Slider and ProgressBar have no font or padding setters. Check each <a href="#components">component’s platform options</a> before copying a setter to another control.</p>
<p><code>set_font_family</code> requests an installed font. The platform may choose another font or return an error. Keep the readable system default unless you need a specific font. Offline previews give an estimate of light native themes. Test screen readers, dark themes and exact appearance in the native app.</p>
<p>Follow the <a href="#accessibility">keyboard and accessibility checks</a>, or try <a href="#examples/login_form">Login form</a> for a small layout with styling.</p>`
  },
  {
    id: 'dialogs', group: 'Guides', title: 'Dialogs and cancellation',
    intro: 'Open native dialogs and handle a choice, cancellation or error. Keep dialogs on the UI thread.',
    html: `<h2 id="dialogs-result">Handle a dialog result</h2>
<p>A dialog factory returns <code>Result&lt;Option&lt;T&gt;&gt;</code>. A choice returns <code>Ok(Some(value))</code>. Closing or cancelling returns <code>Ok(None)</code>. A native failure returns <code>Err(error)</code>. Keep the current document or selection when the user cancels.</p>
<p>Use <code>features = ["open-file"]</code> to run this program. It shows a parent window, opens the native file picker and prints the choice. Close the picker, then close the parent window to end the app.</p>
<pre><code data-lang="rust">use native_ui::dialogs::OpenFile;
use native_ui::{AbstractFactory, FactoryProvider};

fn main() -&gt; native_ui::Result&lt;()&gt; {
    let ui = FactoryProvider::system()?;
    let window = ui.window("Choose a file", 360, 180)?;
    window.show()?;
    match ui.factory::&lt;OpenFile&gt;().show(&amp;window, "Open a document") {
        Ok(Some(path)) =&gt; println!("Selected {}", path.display()),
        Ok(None) =&gt; println!("Selection cancelled"),
        Err(error) =&gt; eprintln!("{error}"),
    }
    window.run()
}</code></pre>
<h2 id="dialogs-confirm">Keep No separate from Cancel</h2>
<p>Add the <code>confirm</code> feature. Replace the match block above with this code and add the import at the top of the program. Handle each of the three choices separately.</p>
<pre><code data-lang="rust">use native_ui::dialogs::Confirm;

match ui.factory::&lt;Confirm&gt;().show(&amp;window, "Save your changes?") {
    Ok(Some(true)) =&gt; println!("Save requested"),
    Ok(Some(false)) =&gt; println!("Continue without saving"),
    Ok(None) =&gt; println!("Keep editing"),
    Err(error) =&gt; eprintln!("{error}"),
}</code></pre>
<h2 id="dialogs-io">Read or write the selected file</h2>
<p>A file picker gives you a path. Your app must then read or write the file and handle any file errors, including a failed write after a save picker succeeds. Update the document state only after the read or write succeeds. Keep native paths as <code>PathBuf</code> when working with files.</p>
<p>In a button handler, keep a weak reference to the parent window. Upgrade it before showing a dialog. Avoid a strong reference cycle back to the same window. Modal dialogs can trigger native events, so release model borrows before opening them.</p>
<h2 id="dialogs-platforms">Check platform requirements</h2>
<p>Enable the dialog features you need, or use <code>dialogs</code> to enable the group. Printing depends on the OS print setup. <code>print_text</code> is shared across platforms, while lower-level print objects differ. Linux tests without a desktop need an isolated graphical display. macOS dialogs still need testing on a Mac.</p>
<p>Try <a href="#examples/text_editor">Text editor</a> and <a href="#examples/file_explorer">File explorer</a> to see dialogs in an app. Read the <a href="#api/OpenFile">OpenFile API</a> for details.</p>`
  },
  {
    id: 'accessibility', group: 'Guides', title: 'Keyboard and accessibility',
    intro: 'Make controls easy to understand and use with a keyboard. Test readability and assistive technology on each target desktop.',
    html: `<h2 id="accessibility-labels">Write clear control labels</h2>
<p>Give buttons clear text, such as Save document. Put a visible label beside each input and explain input errors in text. This API does not link a nearby label to an input for assistive technology. Include written instructions when color, placeholder text or tooltips need more explanation.</p>
<p>Enable controls only when the user can use their action. Add this code after creating the button in the <a href="#features/features-counter">counter program</a>. It disables the button, then enables it again. The counter already imports <code>Component</code>.</p>
<pre><code data-lang="rust">button.set_enabled(false)?;
button.set_enabled(true)?;</code></pre>
<h2 id="accessibility-keyboard">Test keyboard navigation</h2>
<p>On Windows, the event loop supports dialog-style Tab navigation. Other desktops depend on the toolkit and, on macOS, keyboard navigation settings. Create focusable controls in a useful order. Test Tab and Shift+Tab in the native window. Check that focus is visible and that buttons and inputs respond to the platform's usual keys.</p>
<p>In split groups, arrow keys move the divider by ten units. Shift+Arrow moves it by one unit. Home and End move it to either limit. Escape cancels a drag, and double-click resets the divider. Test these actions on each target OS. Try <a href="#examples/multi_panel">Multi-panel notebook</a> to get started.</p>
<h2 id="accessibility-limits">Check the API limits</h2>
<p>The shared API has no general key-event hook, shortcut registration, focus setter or accessibility name and role setters. Menu text alone does not create keyboard shortcuts. Nearby labels do not automatically name inputs for assistive technology. Plan separate accessibility support for a custom canvas or embedded web document.</p>
<h2 id="accessibility-verify">Verify on the real desktop</h2>
<p>Test the app with the target screen reader, larger system fonts, display scaling, high contrast and keyboard input alone. Shrink the window and check that key actions stay usable as text starts to clip. Native controls provide toolkit behavior. The recorded smoke tests do not prove accessibility conformance.</p>
<p>Windows and Linux have runtime smoke tests. macOS has compilation checks, with tests on a Mac still pending. Linux tests on a virtual display cannot confirm screen reader support. See the <a href="#platforms">test status for each platform</a>.</p>`
  },
  {
    id: 'platforms', group: 'Platform support', title: 'Platforms and deployment',
    intro: 'Install the tools for your OS, then build and test your app. Check what has been tested on each platform.',
    html: `<h2 id="platforms-matrix">Platforms and test status</h2>
<p>Use stable Rust. This crate uses edition 2024 and was checked with Rust 1.100.1. Cargo picks the native toolkit for each platform. The table shows where we ran the apps and where we only checked the Rust code.</p>
<table><thead><tr><th>Platform</th><th>Toolkit and build setup</th><th>Deployment requirements</th><th>Verification</th></tr></thead><tbody>
<tr><td>Windows</td><td>Win32 with MSVC Rust, C++ build tools and Windows SDK</td><td>Native system controls. Install Edge WebView2 Runtime for the optional WebView. Package the application for your target architecture.</td><td>Native tests and counter smoke passed on Windows. A local WebView DOM and lifecycle test passed.</td></tr>
<tr><td>macOS</td><td>AppKit with Xcode command line tools</td><td>System AppKit and optional WKWebView. WebView data-folder support needs macOS 14 or newer. App bundle, signing and distribution are application responsibilities.</td><td>Rust checks passed for Apple Silicon and Intel. On-device windows, styling, dialogs, printing and WebView validation remain pending.</td></tr>
<tr><td>Linux</td><td>GTK 3 development libraries with a graphical session</td><td>GTK 3 runtime and a working display. Add WebKitGTK 4.1 for the optional WebView. Ship against compatible distribution libraries.</td><td>Native suite, resize/counter, dialog cancellation, PDF and WebView DOM checks passed on a virtual display. Desktop appearance and accessibility need manual checks.</td></tr>
</tbody></table>
<h2 id="platforms-windows">Set up Windows</h2>
<p>Install stable Rust with the MSVC toolchain. In Visual Studio Build Tools, select <strong>Desktop development with C++</strong>. Include the MSVC compiler and Windows SDK.</p>
<p>Open a Developer PowerShell or Native Tools terminal for your installed Build Tools and run these checks.</p>
<pre><code data-lang="shell">rustc -vV
cargo --version
where.exe cl
where.exe link</code></pre>
<p>The Rust host should end in <code>-pc-windows-msvc</code>. The last two commands should find the Visual Studio tools. If not, repair the C++ workload and reopen that terminal. Then run the <a href="#start/start-bundled">counter demo</a>. Other Windows toolchains are not covered by these checks.</p>
<h2 id="platforms-macos">Set up macOS</h2>
<pre><code data-lang="shell">xcode-select --install</code></pre>
<p>Run the install command only if the tools are missing, then run these checks.</p>
<pre><code data-lang="shell">xcode-select -p
clang --version
rustc -vV
cargo --version</code></pre>
<p>The first command should print a developer tools directory. Use <code>aarch64-apple-darwin</code> on Apple Silicon or <code>x86_64-apple-darwin</code> on Intel. Create and run the UI on the main thread. Rust checks passed for both architectures. Native windows, styling and dialogs still need validation on a Mac. Run the <a href="#start/start-bundled">counter demo</a> as your first runtime check.</p>
<h2 id="platforms-linux">Set up Linux</h2>
<p>On Debian or Ubuntu, install a C compiler, linker, pkg-config and the GTK 3 development files. On other distributions, use the equivalent packages.</p>
<pre><code data-lang="shell">sudo apt install build-essential pkg-config libgtk-3-dev
cc --version
pkg-config --modversion gtk+-3.0
rustc -vV
cargo --version
printenv DISPLAY WAYLAND_DISPLAY</code></pre>
<p>The GTK check should print a version. Run from a graphical desktop terminal with a valid display variable, then try the <a href="#start/start-bundled">counter demo</a>. An SSH or headless shell needs a display setup too.</p>
<p>X11 allows explicit window placement. Under Wayland, the compositor chooses window positions and the positioning method returns an error. Test the session type your app needs.</p>
<h2 id="platforms-browser">Optional browser dependencies</h2>
<p>These are needed only for <code>webview</code> or <code>all</code>. The first app and counter do not need them.</p>
<ul>
<li>Windows needs Edge WebView2 Runtime on each machine that runs the browser app.</li>
<li>Linux builds on Debian/Ubuntu need <code>libwebkit2gtk-4.1-dev</code>. Deployment needs the matching WebKitGTK 4.1 runtime libraries. Check with <code>pkg-config --modversion webkit2gtk-4.1</code>.</li>
<li>macOS supplies WKWebView. WebView data-folder support needs macOS 14 or newer and uses a WebKit-managed profile identifier. Files may be stored outside the requested folder.</li>
</ul>
<h2 id="platforms-release">Build and test before you ship</h2>
<p>From your app folder, such as <code>hello-native</code>, build using its manifest features.</p>
<pre><code data-lang="shell">cargo build --release</code></pre>
<p>Look for <code>target/release/hello-native.exe</code> on Windows or <code>target/release/hello-native</code> on macOS and Linux. The file takes its name from your app.</p>
<details class="recipe-source"><summary>Find a workspace or cross-target build</summary><p>Cargo uses the workspace’s target folder unless you configure another one. With <code>--target &lt;triple&gt;</code>, look under <code>target/&lt;triple&gt;/release/</code>.</p></details>
<ul>
<li>On Windows, copy the release executable and any app assets to another Windows machine of the same architecture. Test launch without development tools, native controls and any optional WebView2 runtime. Check and package any runtime DLLs your chosen toolchain requires.</li>
<li>On Linux, test on the oldest distribution you intend to support with compatible GTK 3 runtime libraries and an active desktop. Copy your assets too. Run <code>ldd target/release/hello-native</code> to identify missing shared libraries. Test dialogs and both display sessions if you support them.</li>
<li>On macOS, build and run on each supported Mac architecture. Cargo produces an executable. Include your assets in the app bundle. Sign and notarize it as needed for distribution. Test the distributed app on another Mac, including the oldest macOS you support.</li>
</ul>
<p>Test launching from outside your project folder too. A relative asset path starts at the process's working directory, which a desktop launcher may change. Choose asset paths that work in the installed app.</p>
<p>A cross-target <code>cargo check</code> checks Rust types. Linking, controls, fonts, printers, displays and accessibility still need runtime tests. Run the finished app on every supported OS and architecture with its runtime dependencies installed. You will need to provide your own installer, app bundle and distribution process.</p>
<p>See <a href="#examples/embedded_browser">Embedded browser</a> for browser setup, <a href="#api/WebView">WebView</a> for platform methods and <a href="#troubleshooting">Troubleshooting</a> for help with setup errors.</p>`
  },
  {
    id: 'troubleshooting', group: 'Platform support', title: 'Troubleshooting',
    intro: 'Find help for build errors, missing controls and windows that stop responding. Use a small example to narrow down the problem.',
    html: `<h2 id="troubleshooting-duplicate-key">Cargo reports duplicate key</h2>
<p><code>duplicate key</code> for <code>native-ui</code> means the dependency was added twice in the same table. Keep one entry under <code>[dependencies]</code> and merge features. For the greeting plus button, use this entry.</p>
<pre><code data-lang="toml">[dependencies]
native-ui = { path = "../kgn-ui", features = ["label", "button"] }</code></pre>
<p>Preserve your existing path and any other enabled features. Do not replace <code>label</code> with <code>button</code>. Follow <a href="#start/start-button">Add a button</a> for the matching imports and insertion.</p>
<h2 id="troubleshooting-imports">E0432: unresolved import</h2>
<p><code>error[E0432]: unresolved import</code> for <code>native_ui::components::label</code> or <code>button</code> usually means its feature is missing. Use the combined dependency above. In Rust use these imports.</p>
<pre><code data-lang="rust">use native_ui::components::{button::Button, label::Label};
use native_ui::{AbstractFactory, FactoryProvider, Rect};</code></pre>
<p>Controls are off by default. Use <code>native-ui</code> in Cargo and <code>native_ui</code> in Rust. <a href="#features/feature-list">Check the feature list</a>.</p>

<h2 id="troubleshooting-methods">E0599: no method named</h2>
<p><code>error[E0599]: no method named</code> <code>set_text</code> or <code>set_bounds</code> can mean the <code>Component</code> trait is not in scope. For <code>apply</code>, import <code>Layout</code>. For factory methods, import <code>AbstractFactory</code>. Add the relevant import to the existing program.</p>
<pre><code data-lang="rust">use native_ui::Component; // set_text, set_bounds
use native_ui::layouts::Layout; // apply
use native_ui::AbstractFactory; // window, factory</code></pre>
<p>If the method still fails, check the concrete type and its platform support in <a href="#components">Components</a>. Trait imports cannot enable unsupported setters.</p>
<h2 id="troubleshooting-path">Cargo cannot find the local dependency</h2>
<p><code>failed to load source for dependency</code> or <code>failed to read</code> a <code>Cargo.toml</code> means the local path may be wrong. For the <a href="#start/start-project">sibling folder layout</a>, use <code>path = "../kgn-ui"</code>. Start the path at the folder containing your app’s <code>Cargo.toml</code>. Check that the destination contains the library’s manifest with <code>name = "native-ui"</code>. <code>could not find Cargo.toml</code> means you should change into your app folder before running Cargo.</p>
<h2 id="troubleshooting-tools">Rust or Cargo command not found</h2>
<p><code>cargo: command not found</code>, <code>rustc: command not found</code> or PowerShell’s <code>The term 'cargo' is not recognized</code> means the tool is missing from PATH. Finish the Rust installation, open a new terminal and repeat the <a href="#start/start-checks">version checks</a>. If edition 2024 is rejected, update the stable toolchain with <code>rustup update stable</code>.</p>
<h2 id="troubleshooting-linker">The linker reports an error</h2>
<p>For <code>linker 'link.exe' not found</code> on Windows, install the C++ workload and SDK, then use the <a href="#platforms/platforms-windows">MSVC terminal checks</a>. A Linux <code>Package gtk+-3.0 was not found</code> error needs GTK 3 development files and pkg-config. <code>Package webkit2gtk-4.1 was not found</code> needs the <a href="#platforms/platforms-browser">optional browser development package</a> or removal of the unused <code>webview</code>/<code>all</code> features. On macOS, <code>xcrun: error: invalid active developer path</code> needs the <a href="#platforms/platforms-macos">Xcode tools setup</a>.</p>

<h2 id="troubleshooting-runtime">Build succeeds but the app will not launch elsewhere</h2>
<p><code>error while loading shared libraries</code> on Linux points to missing runtime libraries. Install compatible GTK 3 runtimes and any optional WebKitGTK runtime on the target machine. On Windows, a missing DLL or WebView2 initialization error needs the matching runtime for your build. Follow the <a href="#platforms/platforms-release">release output and per-OS shipping checks</a>. A successful Cargo build does not package runtimes or assets.</p>
<h2 id="troubleshooting-display">GTK cannot connect to a display</h2>
<p>Run the app in an active graphical session with valid display environment variables. GTK libraries alone cannot provide a display. If GTK cannot start, the system factory reports that it could not connect to a display. Keep GTK calls on the UI thread that initialized it.</p>
<p>If Xvfb is installed, run this command from <code>kgn-ui</code> to check that a GTK window resizes correctly. A virtual display checks that native controls can be created and used. Check appearance and accessibility separately on a real desktop.</p>
<pre><code data-lang="shell">xvfb-run -a cargo test --features button,text-box,tab-view,scroll-view,split-view --test gtk_resize -- --ignored --test-threads=1</code></pre>
<p>Some isolated Linux sessions print warnings about missing D-Bus or theme files. Check the app's returned error and test result to find out whether it failed. Interactive file and print dialogs may need extra desktop services.</p>
<h2 id="troubleshooting-wayland">Window placement fails on Wayland</h2>
<p>The Wayland compositor chooses top-level window positions. Remove the position request, or use X11 if your app needs an exact position. Handle any positioning error. Layout inside the window still uses coordinates in its content area.</p>
<h2 id="troubleshooting-blank">A window is blank or stops responding</h2>
<p>Keep control owners alive and call <code>window.run()</code>. Returning right after <code>show()</code> drops the window. Move slow work out of event handlers. Use one <a href="#events/events-replace">resize handler</a> to arrange all controls.</p>
<p>Default rectangles have zero size until layout runs. <code>on_resize</code> runs the first layout pass right away. Report layout errors in the callback. Try a larger window to check whether the controls are clipped.</p>
<h2 id="troubleshooting-callbacks">An event fires unexpectedly or state leaks</h2>
<p>Adding a click or change handler replaces the old one. Use one resize handler because <a href="#events/events-replace">registration differs by platform</a>. Updating text can trigger change events, so compare values before writing. A handler that owns a strong reference back to its own owner can create a cycle. Use <a href="#state">weak references</a> and release model borrows before native calls.</p>
<p>A callback panic often comes from an unchecked result, a <code>RefCell</code> borrow conflict or an app panic. Handle results directly instead of using operations that can panic. A dialog returns <code>None</code> when the user cancels.</p>
<h2 id="troubleshooting-reproduce">Find a small example of the problem</h2>
<p>Run the <a href="#examples/counter">counter demo</a> from the <code>kgn-ui</code> folder. Compare your app with the <a href="#features/features-counter">complete counter program</a>. Add one control or handler at a time until the problem returns. Record the OS, architecture, display session, Cargo features, full error and smallest failing program. For runtime problems on macOS, test on a Mac.</p>`
  }
];
