// Browser simulations of the runnable Rust examples. All state belongs to one
// render: no requests, storage, file pickers, authentication or host bridge.
(() => {
  'use strict';
  const titles = {hello_world:'Hello world',counter:'Native counter',simple_form:'Simple form',login_form:'Sample login',registration:'Registration preview',calculator:'Calculator',settings:'Settings',data_table:'Data table',text_editor:'Local text editor — UTF-8',file_explorer:'Read-only local explorer',multi_panel:'Split notebook — in-memory workspace',embedded_browser:'Offline embedded HTML notebook'};
  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function button(text, action) {
    const el = node('button', 'native-button', text); el.type = 'button';
    el.addEventListener('click', action); return el;
  }
  function field(label, value = '', type = 'text') {
    const wrap = node('label', 'app-field');
    const input = node(type === 'textarea' ? 'textarea' : 'input', 'native-field');
    if (type !== 'textarea') input.type = type;
    input.value = value; input.autocomplete = 'off'; input.spellcheck = false;
    wrap.append(node('span', '', label), input); return {wrap, input};
  }
  function choice(text, checked = false) {
    const label = node('label', 'native-choice'); const input = node('input');
    input.type = 'checkbox'; input.checked = checked; label.append(input, node('span','',text));
    return {label, input};
  }
  function row(...children) { const el = node('div','app-actions'); el.append(...children); return el; }
  function textArea(text, label, readOnly = false) {
    const el = node('textarea','native-field app-text'); el.value = text;
    el.setAttribute('aria-label',label); el.readOnly = readOnly; el.spellcheck = false; return el;
  }
  function status(text) { const el = node('div','app-status',text); el.setAttribute('role','status'); return el; }
  function split(first, second, vertical = false, initial = 35) {
    const el = node('div','app-split' + (vertical ? ' stacked' : ''));
    const a = node('div','app-pane'), b = node('div','app-pane'); a.append(first); b.append(second);
    const bar = node('div','app-divider'); bar.tabIndex = 0; bar.setAttribute('role','separator');
    bar.setAttribute('aria-label','Resize panels'); bar.setAttribute('aria-valuemin','15'); bar.setAttribute('aria-valuemax','85');
    let value = initial, start = initial;
    function update(next) {
      value = Math.max(15,Math.min(85,next)); a.style.flex = `0 0 calc(${value}% - 3px)`;
      bar.setAttribute('aria-valuenow',String(Math.round(value)));
      bar.setAttribute('aria-orientation',el.classList.contains('stacked') ? 'horizontal' : 'vertical');
    }
    bar.addEventListener('pointerdown',e => { start = value; bar.setPointerCapture(e.pointerId); bar.focus(); e.preventDefault(); });
    bar.addEventListener('pointermove',e => {
      if (!bar.hasPointerCapture(e.pointerId)) return;
      const r = el.getBoundingClientRect(), stacked = el.classList.contains('stacked');
      update(100 * (stacked ? (e.clientY-r.top)/r.height : (e.clientX-r.left)/r.width));
    });
    bar.addEventListener('pointerup',e => { if(bar.hasPointerCapture(e.pointerId)) bar.releasePointerCapture(e.pointerId); });
    bar.addEventListener('dblclick',() => update(initial));
    bar.addEventListener('keydown',e => {
      const delta = {ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];
      if (delta) update(value + delta * (e.shiftKey ? 1 : 5));
      else if(e.key === 'Home') update(15); else if(e.key === 'End') update(85);
      else if(e.key === 'Escape') update(start); else return;
      e.preventDefault();
    });
    el.append(a,bar,b); update(initial);
    el.reset = () => update(initial); el.rotate = () => {el.classList.toggle('stacked'); update(value);};
    return el;
  }
  function list(items, onSelect, initial = 0) {
    const el = node('div','app-list'); el.setAttribute('role','listbox'); el.setAttribute('aria-label','Entries');
    el.setItems = (values, selected = initial) => {
      el.replaceChildren(); el.selected = selected;
      values.forEach((text,i) => {
        const item = button(text,() => {
          el.selected = i;
          [...el.children].forEach((c,j)=>c.setAttribute('aria-selected',String(i===j)));
          if(onSelect) onSelect(i);
        });
        item.className = 'app-list-item'; item.setAttribute('role','option'); item.setAttribute('aria-selected',String(i===selected));
        item.addEventListener('keydown',e=>{
          if(e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
          const target = el.children[Math.max(0,Math.min(values.length-1,i+(e.key==='ArrowDown'?1:-1)))];
          target.click(); target.focus(); e.preventDefault();
        });
        el.append(item);
      });
    };
    el.setItems(items); return el;
  }
  window.previewApp = function previewApp(name, host) {
    host.replaceChildren(); host.classList.add('app-preview'); host.scrollTop = 0;
    const frame = node('div','mock-window app-window app-' + name);
    const bar = node('div','native-titlebar'); bar.append(node('span','',titles[name] || 'Example'));
    const tools = node('div','window-tools'); tools.setAttribute('aria-hidden','true');
    ['minimize','maximize','window-close'].forEach(cls=>tools.append(node('i',cls))); bar.append(tools);
    const body = node('div','app-body'); frame.append(bar,body); host.append(frame);
    const add = (...els) => body.append(...els);
    const heading = text => add(node('div','app-heading',text));
    const hint = text => add(node('p','app-hint',text));
    // Dialog focus is trapped and restored. Removal on rerender discards all
    // dialog listeners along with the rest of this instance.
    function dialog(title, content, actions) {
      const previous = document.activeElement, overlay = node('div','app-dialog-overlay');
      const panel = node('div','app-dialog'); panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','true'); panel.setAttribute('aria-label',title);
      const buttons = row(); panel.append(node('div','app-heading',title),content,buttons); overlay.append(panel); frame.append(overlay);
      const close = callback => {overlay.remove(); if(previous?.isConnected) previous.focus(); if(callback) callback();};
      actions.forEach(([label,callback])=>buttons.append(button(label,()=>close(callback))));
      panel.addEventListener('keydown',e=>{
        if(e.key === 'Escape') {e.preventDefault(); close();}
        if(e.key !== 'Tab') return;
        const focus = [...panel.querySelectorAll('button,input,select,textarea')];
        const first = focus[0], last = focus[focus.length-1];
        if(e.shiftKey && document.activeElement===first) {last.focus();e.preventDefault();}
        else if(!e.shiftKey && document.activeElement===last) {first.focus();e.preventDefault();}
      });
      panel.querySelector('input,select,textarea,button')?.focus();
    }
    function confirm(message, action) { dialog('Confirm',node('p','app-hint',message),[['Cancel'],['Yes',action]]); }
    if(name === 'hello_world') {
      heading('Hello, native desktop!'); hint('One window, native controls, and a small interaction.');
      const s=status('Press Say hello to begin.'); let count=0;
      add(button('Say hello',()=>s.textContent=`Hello, world! Greeting number ${++count}.`),s);
    } else if(name === 'counter') {
      const label=node('span','app-counter-value','Count 0'); let count=0;
      add(row(label,button('Count up',()=>label.textContent=`Count ${++count}`)));
    } else if(name === 'simple_form') {
      heading('A personal welcome'); const f=field('Your name'), s=status('Enter a name, then choose Greet me.');
      add(f.wrap,button('Greet me',()=>{const value=f.input.value.trim();s.textContent=!value?'Please enter your name.':[...value].length>60?'Please keep your name to 60 characters.':`Hello, ${value}! Welcome to native-ui.`;}),s);
    } else if(name === 'login_form') {
      heading('Sample sign-in'); hint('Demo only: username demo, password practice123.');
      const user=field('Username','demo'), pass=field('Dummy password (masked)','','password'), s=status('Use the dummy credentials above. Nothing is stored or sent.');
      add(user.wrap,pass.wrap,button('Validate sample credentials',()=>{
        const u=user.input.value.trim(), p=pass.input.value;
        s.textContent=!u||!p?'Enter both the sample username and dummy password.':u==='demo'&&p==='practice123'?'Sample validation passed. This does not create a session.':'Sample credentials do not match. Try the values above.'; pass.input.value='';
      }),s);
    } else if(name === 'registration') {
      heading('Registration preview'); hint('Use fictional details and a dummy password. Local validation only.');
      const n=field('Display name (2–40 characters)'), email=field('Email (for example name@example.test)'), p=field('Dummy password (at least 8 characters)','','password'), c=field('Confirm dummy password','','password'), consent=choice('I understand this is a local demo'), s=status('Complete all fields to validate a sample registration.');
      add(n.wrap,email.wrap,p.wrap,c.wrap,consent.label,button('Validate registration',()=>{
        const name=n.input.value.trim(), address=email.input.value.trim(), pass=p.input.value;
        const at=address.indexOf('@'), domain=address.slice(at+1), dot=domain.indexOf('.');
        const valid=at>0&&!domain.includes('@')&&dot>0&&dot<domain.length-1&&!/\s/.test(address);
        let message;
        if([...name].length<2||[...name].length>40) message='Display name must contain 2-40 characters.';
        else if(new TextEncoder().encode(address).length>254||!valid) message='Enter an email with a name, @, and a domain such as example.test.';
        else if([...pass].length<8) message='Use a dummy password with at least 8 characters.';
        else if(pass!==c.input.value) message='The dummy passwords do not match.';
        else if(!consent.input.checked) message='Please acknowledge that this is a local demo.';
        else {message=`Validated sample for ${name}. No account was created.`;p.input.value='';c.input.value='';}
        s.textContent=message;
      }),s);
    } else if(name === 'calculator') {
      heading('Two-number calculator'); const a=field('First number','12'), b=field('Second number','3'), s=status('Choose an operation. Decimals and negatives are welcome.');
      add(a.wrap,b.wrap,row(...['+','-','*','/'].map(op=>button(op,()=>{
        const raw=[a.input.value.trim(),b.input.value.trim()];
        const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
        if(raw.some(v=>!numeric.test(v))) {s.textContent='Enter a valid number in both fields.';return;}
        const x=Number(raw[0]), y=Number(raw[1]);
        if(!Number.isFinite(x)||!Number.isFinite(y)) {s.textContent='Use finite numbers, not infinity or NaN.';return;}
        if(op==='/'&&y===0) {s.textContent='Cannot divide by zero. Change the second number.';return;}
        const result=op==='+'?x+y:op==='-'?x-y:op==='*'?x*y:x/y;
        s.textContent=Number.isFinite(result)?`${x} ${op} ${y} = ${result}`:'The result is outside the finite number range.';
      }))),s);
    } else if(name === 'settings') {
      heading('Workspace preferences'); hint('Changes take effect when you press Apply.');
      const reminders=choice('Show in-app reminders',true), compact=choice('Use compact spacing'), wrap=node('label','app-field'), select=node('select','native-select');
      ['System','Light','Dark'].forEach(t=>select.append(node('option','',t))); wrap.append(node('span','','Appearance preference'),select);
      const s=status('Applied: reminders on; spacing comfortable; appearance System.');
      add(reminders.label,compact.label,wrap,row(button('Apply',()=>s.textContent=`Applied: reminders ${reminders.input.checked?'on':'off'}; spacing ${compact.input.checked?'compact':'comfortable'}; appearance ${select.value}.`),button('Reset defaults',()=>{reminders.input.checked=true;compact.input.checked=false;select.value='System';s.textContent='Defaults restored and applied: reminders on; comfortable; System.';})),s);
    } else if(name === 'data_table') {
      heading('Desk inventory'); hint('Select a row, enter a quantity, then choose Update selected.');
      const table=node('table','app-table'), head=node('thead'), tr=node('tr'); ['Item','Quantity','Location'].forEach(t=>tr.append(node('th','',t))); head.append(tr);
      const rows=node('tbody'); let selected=0;
      [['Notebooks','12','Shelf A'],['Pens','24','Drawer 1'],['Folders','8','Shelf B'],['Markers','6','Drawer 2']].forEach((values,i)=>{
        const r=node('tr'); r.tabIndex=0;r.setAttribute('aria-selected',String(i===0));values.forEach(v=>r.append(node('td','',v)));
        const select=()=>{selected=i;[...rows.children].forEach((c,j)=>c.setAttribute('aria-selected',String(i===j)));};
        r.addEventListener('click',select);r.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){select();e.preventDefault();}});rows.append(r);
      });table.append(head,rows);
      const q=field('New quantity (0–9999)','12'), s=status('Notebooks is selected initially. Updates stay in this window.');
      add(table,q.wrap,button('Update selected',()=>{
        const value=q.input.value.trim();
        if(!/^\+?\d+$/.test(value)) s.textContent='Quantity must be a whole number from 0 to 9999.';
        else if(Number(value)>9999) s.textContent='Quantity must be no greater than 9999.';
        else {rows.children[selected].children[1].textContent=String(Number(value));s.textContent=`Updated row ${selected+1} to quantity ${Number(value)}.`;}
      }),s);
    } else if(name === 'text_editor') {
      const files=new Map([['welcome.txt','Welcome to native-ui.\n\nThis is a sample UTF-8 text file.'],['notes.txt','Project notes\n\nNext action: try the local editor.']]);
      const editor=textArea('','Plain text editor'), s=status('Untitled — save before closing the window'); let path='', saved='';
      const refresh=()=>s.textContent=`${path||'Untitled'}${editor.value!==saved?' *':''} — save before closing`;
      const discard=action=>editor.value===saved?action():confirm('Discard unsaved edits?',action);
      const open=()=>discard(()=>{
        const options=node('select','native-select'); options.setAttribute('aria-label','Sample text file');files.forEach((_,name)=>options.append(node('option','',name)));
        dialog('Open UTF-8 plain text — sample files',options,[['Cancel'],['Open',()=>{path=options.value;editor.value=files.get(path);saved=editor.value;refresh();}]]);
      });
      const save=()=>{
        const f=field('Sample filename',path||'untitled.txt');
        dialog('Save UTF-8 plain text — memory only',f.wrap,[['Cancel'],['Save',()=>{
          const name=f.input.value.trim(); if(!name){s.textContent='Enter a sample filename and try Save as again.';return;}
          const write=()=>{files.set(name,editor.value);path=name;saved=editor.value;s.textContent=`Saved ${path} in this preview — no file was written`;};
          files.has(name)?confirm(`Replace the contents of ${name}?`,write):write();
        }]]);
      };
      add(row(button('New',()=>discard(()=>{path='';saved='';editor.value='';refresh();})),button('Open…',open),button('Save as…',save)),editor,s);
      editor.addEventListener('input',refresh);
    } else if(name === 'file_explorer') {
      const dirs={'/workspace':[['[dir] docs','/workspace/docs'],['[file] README.txt','Native UI workspace\n\nLocal sample content.'],['[file] tasks.txt','Build examples\nReview native controls'],['[link] latest',null]],'/workspace/docs':[['[file] guide.txt','Getting started\n\nChoose a component, then run its Rust example.']]};
      const preview=textArea('','Read-only file preview',true), title=status(''); let path='/workspace';
      const entries=list([],null,-1), panels=split(entries,preview);
      const browse=next=>{path=next;entries.setItems(dirs[path].map(v=>v[0]),-1);title.textContent=`${path} — ${dirs[path].length} entries (read-only)`;preview.value='Select an entry and press Inspect / enter. Directories open in the left pane. Regular UTF-8 files have a preview up to 64 KiB; symbolic links are described without following them.';};
      const inspect=()=>{
        const entry=dirs[path][entries.selected];if(!entry){preview.value='Select an entry first.';return;}
        if(entry[0].startsWith('[dir]')) browse(entry[1]);
        else if(entry[1]===null) preview.value=`${entry[0].slice(7)}\nSymbolic link or special file; not opened.`;
        else preview.value=`${entry[0].slice(7)}\n${new TextEncoder().encode(entry[1]).length} bytes\n\n${entry[1]}`;
      };
      add(row(button('Choose folder…',()=>{
        const options=node('select','native-select');options.setAttribute('aria-label','Sample directory');Object.keys(dirs).forEach(d=>options.append(node('option','',d)));
        dialog('Browse a sample directory',options,[['Cancel'],['Choose',()=>browse(options.value)]]);
      }),button('Parent',()=>browse('/workspace')),button('Refresh',()=>browse(path)),button('Inspect / enter',inspect)),title,panels);browse(path);
    } else if(name === 'multi_panel') {
      const templates=['Welcome\n\nThis notebook lives only in memory. Try resizing all three panels.','Project outline\n\nGoal:\nMilestones:\nOpen questions:\nNext action:','Meeting notes\n\nAttendees:\nDiscussion:\nDecisions:\nActions:'];
      const entries=list(['Welcome','Project outline','Meeting notes']), notes=textArea('Welcome to the split notebook.\n\nSelect a template and load it, or write here.\nDrag either divider to resize your workspace.','Temporary notes'), summary=textArea('Press Analyze notes for a word, line and character summary.\n\nLoad selection replaces these temporary notes. Nothing is saved.','Note analysis',true);
      const inner=split(notes,summary,true,60), outer=split(entries,inner,false,27);
      add(row(button('Load selection',()=>notes.value=templates[entries.selected]),button('Analyze notes',()=>{
        const text=notes.value, lines=text?text.replace(/\n$/,'').split(/\r?\n/):[];
        summary.value=`NOTE ANALYSIS\n\nWords: ${text.trim()?text.trim().split(/\s+/u).length:0}\nLines: ${lines.length}\nUnicode characters: ${[...text].length}\nUTF-8 bytes: ${new TextEncoder().encode(text).length}\n\nFirst non-empty line:\n${lines.find(l=>l.trim())||'(empty)'}`;
      }),button('Rotate right panes',()=>inner.rotate()),button('Reset dividers',()=>{inner.reset();outer.reset();})),node('p','app-hint','Drag dividers; arrow keys move a focused divider. Notes are temporary.'),outer);
    } else if(name === 'embedded_browser') {
      const page=node('div','app-html-page'), s=status('Bundled HTML — click the page counter, then read its value'); let count=0;
      const render=()=>{
        count=0;page.replaceChildren();const output=node('output','app-html-count','0');output.setAttribute('aria-live','polite');
        const scratch=field('Temporary scratchpad','','textarea');scratch.input.placeholder='Write a local note…';
        page.append(node('h2','','A small offline notebook'),node('p','','This page is bundled inside the Rust application. Its counter and scratchpad work without a network connection. Reloading clears both.'),node('h3','','Session counter'),output,button('Add one',()=>output.textContent=String(++count)),scratch.wrap,node('p','','Use “Read page count” above to display the result in a native label.'));
      };
      add(row(button('Reset local page',()=>{render();s.textContent='Page reload requested — temporary page state cleared';}),button('Read page count',()=>s.textContent=`Page counter (JSON): ${JSON.stringify(String(count))}`)),s,page);render();
    } else hint('Select a runnable example to preview.');
  };
})();
