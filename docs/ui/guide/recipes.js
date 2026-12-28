// Small changes with an explicit starting point. Complete apps remain the source
// for ownership, validation and native file handling used by these recipes.
function recipePages() {
  const links = entries => '<p>Continue · '+entries.map(([url,title])=>'<a href="#'+url+'">'+esc(title)+'</a>').join(' · ')+'</p>';
  const section = (id,title,description,source,related) => '<h2 id="'+id+'">'+esc(title)+'</h2><p>'+description+'</p>'+
    (source.split('\n').length>16 ? '<details class="recipe-source"><summary>Show Rust code</summary>'+block(source)+'</details>' : block(source))+links(related);
  let html='<p>Start with <a href="#start">Getting started</a>. Merge each recipe’s features into the existing <code>native-ui</code> dependency. Keep its path and other features. Each code block says where it belongs. The linked complete apps include working previews and Rust source.</p>';
  html+='<nav aria-label="Recipes"><a href="#recipes/validate-form">Validate a form</a> · <a href="#recipes/open-save">Open and save</a> · <a href="#recipes/edit-cell">Edit one cell</a> · <a href="#recipes/resize-layout">Resize a layout</a> · <a href="#recipes/style-control">Style a control</a> · <a href="#recipes/independent-choices">Independent choices</a> · <a href="#recipes/trait-imports">Trait imports</a></nav>';
  html+=section('validate-form','Validate a form before acting',
    'Enable <code>label, button, text-box</code>. Replace <code>src/main.rs</code> with this small version of <a href="#examples/simple_form/source">the Simple form source</a>.</p><p>Try an empty name or more than 60 characters. The callback reads the current text, validates it, and reports errors without panicking. It owns the field and status label. The button stays alive in main.',
`use native_ui::components::{button::Button, label::Label, text_box::TextBox};
use native_ui::{AbstractFactory, Component, FactoryProvider, Rect};

fn main() -> native_ui::Result<()> {
    let ui = FactoryProvider::system()?;
    let window = ui.window("Name form", 400, 220)?;
    let name = ui.factory::<TextBox>().create(
        &window, "", Rect::new(20, 20, 340, 36),
    )?;
    let submit = ui.factory::<Button>().create(
        &window, "Greet me", Rect::new(20, 72, 140, 36),
    )?;
    let status = ui.factory::<Label>().create(
        &window, "Enter your name.", Rect::new(20, 124, 340, 60),
    )?;
    submit.on_click(move || {
        let outcome = (|| -> native_ui::Result<()> {
            let value = name.text()?;
            let value = value.trim();
            let message = if value.is_empty() {
                "Please enter your name.".into()
            } else if value.chars().count() > 60 {
                "Please keep your name to 60 characters.".into()
            } else {
                format!("Hello, {value}!")
            };
            status.set_text(&message)
        })();
        if let Err(error) = outcome {
            eprintln!("Form: {error}");
        }
    })?;
    window.run()
}`,[['examples/simple_form','Try the simple form'],['examples/registration','Validate several fields'],['events','Events guide'],['api/TextBox/text','Read text'],['components/text-box','TextBox options']]);
  html+=section('open-save','Open, read and save a text file',
    'Enable <code>text-area, open-file, save-file, confirm</code>. Put these functions outside <code>main</code> in <code>src/main.rs</code>.</p><p>With a TextArea called <code>editor</code>, call <code>open_text(&amp;window, &amp;editor)?</code> or <code>save_text(&amp;window, &amp;editor)?</code> from a function returning <code>Result&lt;(), Box&lt;dyn std::error::Error&gt;&gt;</code>. In a click handler, handle the error there. See the <a href="#examples/text_editor">text editor</a> for a complete program.</p><p>Cancelling Open keeps your current text. Cancelling Save leaves the file alone.',
`use native_ui::components::text_area::TextArea;
use native_ui::dialogs::{Confirm, Dialog, OpenFile, SaveFile};
use native_ui::{Component, Window};
use std::{fs::OpenOptions, io::{Read, Write}};

fn open_text(window: &Window, editor: &TextArea)
    -> Result<(), Box<dyn std::error::Error>>
{
    let Some(path) = OpenFile::show(window, "Open UTF-8 text")? else {
        return Ok(()); // Cancel: leave the current buffer alone.
    };
    let file = std::fs::File::open(path)?;
    if !file.metadata()?.is_file() {
        return Err("Choose a regular text file".into());
    }
    let mut bytes = Vec::new();
    file.take(4 * 1024 * 1024 + 1).read_to_end(&mut bytes)?;
    if bytes.len() > 4 * 1024 * 1024 {
        return Err("Text files must be at most 4 MiB".into());
    }
    let text = String::from_utf8(bytes)?;
    if text.contains('\\0') {
        return Err("This file contains binary NUL characters".into());
    }
    editor.set_text(&text)?; // Change the buffer only after validation.
    Ok(())
}

fn save_text(window: &Window, editor: &TextArea)
    -> Result<(), Box<dyn std::error::Error>>
{
    let Some(path) = SaveFile::show(window, "Save UTF-8 text")? else {
        return Ok(());
    };
    let text = editor.text()?;
    let mut file = match OpenOptions::new().write(true).create_new(true).open(&path) {
        Ok(file) => file,
        Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => {
            if Confirm::show(window, "Replace this file's contents?")? != Some(true) {
                return Ok(()); // No or Cancel: leave the file alone.
            }
            OpenOptions::new().write(true).truncate(true).open(&path)?
        }
        Err(error) => return Err(error.into()),
    };
    file.write_all(text.as_bytes())?;
    file.flush()?;
    Ok(())
}`,[['examples/text_editor','Try the complete text editor'],['dialogs','Dialogs guide'],['api/OpenFile/show','OpenFile API'],['api/SaveFile/show','SaveFile API'],['components/open-file','OpenFile options'],['components/save-file','SaveFile options']]);
  html+='<p>Saving can fail after writing begins. These helpers do not provide an atomic replacement or a title-bar close prompt. The complete text editor also explains the window close limitation. Native file pickers and disk writes run in the Rust app. The browser preview uses sample files.</p>';
  html+=section('edit-cell','Update one selected table cell',
    'Enable <code>table-view, text-box</code>. Put this function outside <code>main</code>. Pass it a TableView and the TextBox where the user enters a quantity. The second column must hold the quantity because column numbers start at zero.</p><p>Call <code>update_quantity(&amp;table, &amp;quantity)?</code> from a function that returns <code>native_ui::Result</code>. Show the returned message to the user. The <a href="#examples/data_table/source">Editable inventory app</a> keeps updates in memory.',
`use native_ui::components::{table_view::TableView, text_box::TextBox};
use native_ui::Component;

fn update_quantity(table: &TableView, quantity: &TextBox)
    -> native_ui::Result<String>
{
    let Some(row) = table.selection() else {
        return Ok("Select an inventory row first.".into());
    };
    let Ok(value) = quantity.text()?.trim().parse::<u32>() else {
        return Ok("Quantity must be a whole number from 0 to 9999.".into());
    };
    if value > 9999 {
        return Ok("Quantity must be no greater than 9999.".into());
    }
    table.set_cell(row, 1, &value.to_string())?;
    table.select(row)?; // Restore selection if the backend reloads rows.
    Ok(format!("Updated row {} to quantity {value}.", row + 1))
}`,[['examples/data_table','Try editable inventory'],['state','State guide'],['api/TableView/set_cell','set_cell API'],['components/table-view','TableView options']]);
  html+=section('resize-layout','Resize with the window',
    'Start with the static <a href="#components/horizontal">Horizontal</a>, <a href="#components/vertical">Vertical</a> or <a href="#components/grid">Grid</a> component program. Keep its imports, layout settings and button creation loop. Insert this code after the loop, before <code>window.run()</code>. Alternatively select <strong>Resize with the window</strong> in that component’s Options to copy the full generated program. The existing program imports Component and Layout. Features are <code>button</code> plus the chosen layout feature (<code>horizontal</code>, <code>vertical</code> or <code>grid</code>).',
`window.on_resize(move |area| {
    let children = buttons.iter()
        .map(|button| button as &dyn Component)
        .collect::<Vec<_>>();
    if let Err(error) = layout.apply(area, &children) {
        eprintln!("Layout: {error}");
    }
})?;`,[['examples/counter','Try the resizing counter'],['layout','Layout guide'],['api/Window/on_resize','on_resize API'],['api/Layout/apply','apply API'],['api/Factory/layout','Choose a layout factory']]);
  html+='<p>The callback runs immediately and on later size changes. It owns the controls and layout until the window closes. Calculate the borrowed child list inside the callback so it does not outlive its controls. Run the generated Rust program to resize its native window. The component preview shows the static arrangement.</p>';
  html+=section('style-control','Make one button easier to read',
    'Start with the <a href="#components/button">Button component program</a> (feature <code>button</code>). Add the import near the top and the three method calls after creating <code>item</code>, before <code>window.run()</code>. These settings follow <a href="#examples/counter/source">the Counter source</a>. Change the same properties in the Button preview to compare native appearances.',
`use native_ui::FontWeight;

// After: let item = factory.create(...)?;
item.set_font_size(15)?;
item.set_font_weight(FontWeight::Bold)?;
item.set_padding(5)?;`,[['examples/counter','Counter styling in context'],['styling','Styling guide'],['api/Button/set_font_size','Font size API'],['components/button','Try Button properties']]);
  html+=section('independent-choices','Two independent choices on GTK',
    'On Linux (GTK), every RadioButton in one window shares a single group. A Panel only draws a frame. For separate appearance and size choices, use two ComboBox controls.</p><p>Enable <code>combo-box</code>. In the Getting started program, add the import at the top and insert the remaining lines before <code>window.run()</code>. Keep the existing Label feature and move the greeting if it overlaps.',
`use native_ui::components::combo_box::ComboBox;

// Inside main, after ui and window exist:
let appearance = ui.factory::<ComboBox>().create(
    &window, "Light", Rect::new(20, 76, 150, 32),
)?;
appearance.push("Dark")?;
appearance.select(0)?;
let size = ui.factory::<ComboBox>().create(
    &window, "Small", Rect::new(190, 76, 150, 32),
)?;
size.push("Large")?;
size.select(0)?;
// Read each selection() independently in your Apply action.`,[['examples/settings','Try applying settings'],['api/RadioButton','RadioButton API'],['components/radio-button','RadioButton options'],['components/combo-box','Try ComboBox'],['api/ComboBox/selection','Read the choice']]);
  html+='<h2 id="trait-imports">Which trait must I import?</h2><p>Rust requires the trait in scope when you call one of its methods. A concrete control may also expose an inherent convenience method. Its API page shows the trait beside the signature when applicable.</p>'+block(`use native_ui::{AbstractFactory, Component};
// AbstractFactory provides ui.window() and ui.factory().
// Component provides label.set_text() and field.text().
// Button::on_click is inherent: a concrete Button needs no Clickable import.
// For generic T: Clickable, import native_ui::Clickable.
// Direct Button::build requires native_ui::Build.
// Direct OpenFile::show requires native_ui::dialogs::Dialog.
// factory.create() and factory.show() need neither of those trait imports.
// layout.apply() requires native_ui::layouts::Layout.`)+links([['api/Component','Component'],['api/Clickable','Clickable'],['api/Build','Build'],['api/Dialog','Dialog'],['api/Factory','Factory'],['troubleshooting','Compiler error help']]);
  return [{id:'recipes',group:'Guides',title:'Practical recipes',intro:'Copy a focused change, then follow it into a complete native app.',keywords:'validation files cancel save table cell resize styling radio GTK trait imports',html}];
}
