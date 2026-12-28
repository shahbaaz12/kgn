// Each page renders its program from the same source that Cargo compiles.
const projects = [
  ['hello_world','Hello world','Change a greeting when you click a button.',
    'Click Say hello twice. The greeting count goes up with each click.',
    'The click handler keeps a count. The form keeps its controls alive and adjusts their widths when the window content area changes.','events'],
  ['counter','Counter','Connect a button and a shared label in a row.',
    'Click Count up to increase the count. Resize the window to see both controls share the width.',
    'The click handler holds a reference to the label. The resize callback owns both controls and applies the layout again. The count resets when the app exits.','state'],
  ['calculator','Calculator','Add, subtract, multiply or divide two numbers.',
    'Enter 12 and 3, then click divide. Change the second number to zero and try again to see an error message.',
    'The app checks both numbers before it calculates the result. It rejects invalid input, infinity and division by zero.','events'],
  ['simple_form','Simple form','Read a name and show a greeting or a helpful message.',
    'Enter a name and click Greet me. Clear the field and try again to see the message for a missing name.',
    'The handler trims spaces from the input and checks its length. A status label shows the greeting or explains what to fix.','events'],
  ['login_form','Login form','Try a username and masked password field with sample values.',
    'Enter the sample name demo and dummy password practice123. Try a wrong password first to see the password field clear. Never enter real credentials.',
    'The app checks the values in memory. It never contacts a login service or starts a session. The password field hides what you type, but the app can still read it.','state'],
  ['settings','Settings','Change preferences with checkboxes and a combo box.',
    'Change the reminder and appearance settings. Click Apply to see a summary, then reset them to the starting values.',
    'The controls keep your draft choices. Apply reads them and updates the summary. These choices stay in the example and do not change your OS theme.','styling'],
  ['registration','Registration form','Check several fields before accepting a form.',
    'Enter a display name, sample email and matching dummy passwords of at least eight characters. Check the box and submit the form. Try passwords that do not match to see an error.',
    'The handler checks each condition in order and shows the first problem. When the form passes all checks, it clears both password fields.','accessibility'],
  ['data_table','Editable inventory','Select a table row and change its quantity.',
    'Select Pens, enter 18 and update the row. Only that row changes. Try a negative number or a number over 9999 to see the error.',
    'The handler checks that a row is selected and reads the quantity before updating one cell. Closing the window discards your changes.','state'],
  ['text_editor','Text editor','Open and save UTF-8 text with native file dialogs.',
    'Edit the sample text and try New. In the native app, Open reads a local file and Save as writes to the file you choose. Save your edits before closing the window.',
    'Open accepts UTF-8 files up to 4 MiB and rejects embedded null bytes. New and Open check for unsaved edits. Replacing an existing file requires confirmation. Closing the window from the title bar skips the save prompt.','dialogs'],
  ['file_explorer','File explorer','Browse a folder and preview files in a read-only split view.',
    'Choose a folder in the native app, then select an entry to inspect it. Drag the divider to make the preview wider.',
    'The list shows up to 10,000 folder entries. The preview reads up to 64 KiB of text and shows file details for other entries. The example leaves the selected files unchanged.','layout'],
  ['multi_panel','Multi-panel notebook','Put a template list, text editor and analysis in split panes.',
    'Select and load a template. Edit the text and analyze it. Try rotating the right panes or resetting the dividers.',
    'One split separates the list from the workspace. Another separates the editor from the analysis. The analysis counts words, lines, characters and bytes separately. Notes stay in memory.','layout'],
  ['embedded_browser','Embedded browser','Use a native toolbar with a local HTML notebook.',
    'Increase the page counter, then read the count from the toolbar. Reset the local page to clear the counter and scratchpad.',
    'The app loads a bundled document and runs a fixed expression to read its count. It needs WebView2 on Windows, WebKitGTK 4.1 on Linux or WKWebView on macOS. It can run without a remote page.','platforms']
];
function examplePages() {
  const entries=projects.map(([name,title,intro,tryIt,approach,guide])=>{
    const {source,features}=exampleSources[name];
    const note=['text_editor','file_explorer'].includes(name)
      ? 'The preview uses sample files. Run the Rust app to work with files on your computer.'
      : ['login_form','registration'].includes(name)
      ? 'Use made-up details. This demo runs locally and creates no account.' : '';
    const start='cargo new '+name+' --edition 2024\ncd '+name;
    const dependency='native-ui = { path = "../kgn-ui", features = ["'+features.join('", "')+'"] }';
    return {
      id:'examples/'+name, group:'Examples', title, intro, keywords:[name,...features].join(' '),
      render() {
        return previewStage()+
          (note?'<p class="subnote">'+note+'</p>':'')+
          '<h2 id="try">Try it</h2><p>'+esc(tryIt)+'</p><p>'+esc(approach)+'</p>'+
          '<h2 id="run">Run this app</h2><p>Follow the <a href="#platforms">setup steps for your OS</a>. Open a terminal in the folder that contains <code>kgn-ui</code>. Create a project next to the library. If the example name is taken, choose another name in both commands.</p>'+block(start,'shell')+
          componentsInApp(features)+
          '<h2 id="use">Use in your app</h2><p>In the <a href="#start/start-project">new project</a>, add this line under <code>[dependencies]</code> in <code>Cargo.toml</code>.</p>'+block(dependency,'toml')+
          '<p><strong>Existing app</strong> · Merge the features above into your one <code>native-ui</code> entry. Keep your path and all features you already use. <a href="#start/start-button">See an example</a>.</p>'+
          '<p>Replace the new project’s <code>src/main.rs</code> with the <a href="#examples/'+name+'/source">complete Rust program</a> below. Run this command from the new project folder.</p>'+block('cargo run','shell')+
          '<p>For more detail, read the <a href="#'+guide+'">'+esc(chapters.find(c=>c.id===guide).title)+'</a> guide.</p>'+
          '<h2 id="source">Complete Rust program</h2>'+block(source);
      },
      ready() {
        bindPreview(host=>previewApp(name,host));
      }
    };
  });
  const levels=['Beginner','Intermediate','Advanced'];
  return [{id:'examples',group:'Examples',title:'Example applications',
    intro:'Try twelve Rust apps. Each example has an interactive preview, a command to run it and the full Rust program.',
    html:levels.map((level,i)=>'<h2 id="'+level.toLowerCase()+'">'+level+'</h2><div class="directory">'+entries.slice(4*i,4*i+4).map(page=>'<a href="#'+page.id+'">'+page.title+'<span>'+page.intro+'</span></a>').join('')+'</div>').join('')},...entries];
}
