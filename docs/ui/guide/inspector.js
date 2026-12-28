// The native widget permissions are generated from the Rust catalog.
const isLayout = name => ['Grid','Horizontal','Vertical'].includes(name);
const familyChoices = {
  windows: ['Segoe UI', 'Arial', 'Georgia', 'Consolas'],
  macos: ['Helvetica', 'Arial', 'Georgia', 'Menlo'],
  linux: ['DejaVu Sans', 'Sans', 'Serif', 'Monospace']
};
const platformNames = { windows:'Windows', macos:'macOS', linux:'Linux' };
const demoSizes = {
  Window:[260,128], Button:[152,44], Label:[110,38], TextBox:[220,44], PasswordBox:[220,44],
  TextArea:[250,110], Checkbox:[140,44], Toggle:[128,44], RadioButton:[196,44], ComboBox:[168,44],
  ProgressBar:[200,16], Slider:[212,24], Image:[180,98], ScrollView:[220,116], SplitView:[248,94],
  TabView:[242,100], Horizontal:[258,60], Vertical:[166,200], Grid:[238,124], Separator:[244,78],
  Panel:[205,100], ListView:[190,104], TreeView:[220,120], TableView:[248,136], Toolbar:[238,56],
  StatusBar:[270,40], RichTextEditor:[246,108], Canvas:[256,102], WebView:[246,134],
  DatePicker:[198,48], ColorPicker:[186,54]
};
// A GTK calendar includes both the selected date and the month grid.
const platformSizes = {
  windows: {ComboBox:[168,27]},
  linux: {DatePicker:[260,242], Slider:[212,42]}
};

function supported(rule, os) {
  return rule==='all' || rule===os || (rule==='unix' && os!=='windows')
    || (rule==='win_linux' && os!=='macos');
}

function fieldsFor(name, os) {
  const layout = isLayout(name);
  const widget = widgetSupport[name];
  if(!widget && !layout && name!=='Window') return [];
  const [w,h] = platformSizes[os]?.[name] || demoSizes[name];
  const fields = [['width','Width',w,1,720],['height','Height',h,1,480],
    ['x','X',16,-320,640],['y','Y',16,-240,480]];
  if(name==='Window') return fields;
  fields.push(['margin','Margin',0,0,80]);
  if(layout || supported(widget.padding,os)) fields.push(['padding','Padding',6,0,80]);
  if(layout) fields.push(['gap','Gap',8,0,80]);
  if(widget && supported(widget.font,os)){
    fields.push(['family','Font family',familyChoices[os]],['size','Font size',15,1,96],
      ['weight','Weight',['Normal','Bold']]);
  }
  return fields;
}

// Share the Rust setter spelling between the editable example and the reference.
function styleCalls(name, v) {
  if(!('width' in v)) return {};
  const receiver = name==='Window'?'window':isLayout(name)?'layout':'item';
  const move = widgetSupport[name]?.move || 'set_position';
  const call = (method,value) => receiver+'.'+method+'('+value+')?;';
  const calls = {
    width:call('set_width',v.width),
    height:call('set_height',v.height),
    position:call(move,v.x+', '+v.y)
  };
  for(const key of ['margin','padding','gap']) {
    if(key in v) calls[key] = call('set_'+key,v[key]);
  }
  if(v.family) {
    calls.family = call('set_font_family',JSON.stringify(v.family));
    calls.size = call('set_font_size',v.size);
    calls.weight = call('set_font_weight','FontWeight::'+v.weight);
  }
  return calls;
}

function exampleStyles(name, v, os) {
  const calls = styleCalls(name,v);
  const [width,height] = platformSizes[os]?.[name] || demoSizes[name] || [];
  // Factory arguments already establish the initial geometry and layout gap.
  if (!isLayout(name)) {
    if(v.width===width) delete calls.width;
    if(v.height===height) delete calls.height;
    if(v.x===16 && v.y===16) delete calls.position;
  }
  if(!v.margin) delete calls.margin;
  if(v.gap===8) delete calls.gap;
  if(v.weight==='Normal') delete calls.weight;
  return Object.values(calls);
}

function describeScope(entry,os,values) {
  const {name} = entry;
  const hasSize = 'width' in values;
  const missing = [];
  for(const [key,label] of [['margin','Margin'],['padding','Padding'],['family','Font']]){
    if(!(key in values)) missing.push(label);
  }
  const remarks = [];
  if(hasSize && missing.length) remarks.push('Unavailable on this control · '+missing.join(', '));
  if(!hasSize) remarks.unshift(entry.folder==='dialogs'?'The OS controls the dialog’s appearance.':
    name==='Tooltip'?'Attach a hint and set its maximum width.':'Menu appearance follows the system theme.');
  if(!missing.length) remarks.push('Edit a value to update the Rust example.');
  if(name==='Button') remarks.push('Turn on Show spacing to see the outer margin in amber and inner padding in green.');
  if(name==='Window' && os==='linux') remarks.push('Window placement requires X11. Wayland controls placement.');
  if(['Slider','ProgressBar'].includes(name)) remarks.push('Position in the preview moves the control without changing its numeric value.');
  byId('scope').textContent=remarks.join(' ');
}

function makeField([key,label,value,min,max],previous) {
  const wrap=document.createElement('label');
  wrap.textContent=label;
  const select=Array.isArray(value);
  const input=document.createElement(select?'select':'input');
  input.id='style-'+key;
  if(select) {
    value.forEach(option=>input.add(new Option(option,option)));
    if(value.includes(previous)) input.value=previous;
  } else {
    input.type='number';
    input.required=true;
    input.min=min;
    input.max=max;
    input.value=previous ?? value;
  }
  wrap.dataset.field=key;
  wrap.append(input);
  byId('settings').append(wrap);
  return input;
}

function drawProperties(entry,v) {
  const host=byId('demo');
  const sample=host.firstElementChild;
  const guides=byId('guides').checked;
  if(sample && 'width' in v){
    sample.classList.add('subject');
    const style=sample.style;
    const layout = isLayout(entry.name);
    const margin = v.margin || 0;
    const reserve = layout ? 2 * margin : 0;
    style.width=Math.max(0,v.width-reserve)+'px';
    style.height=Math.max(0,v.height-reserve)+'px';
    // The preview centers the initial origin. Moving X and Y changes that offset.
    const offset=layout ? 0 : margin;
    style.translate=(v.x-16+offset)+'px '+(v.y-16+offset)+'px';
    style.margin=margin+'px';
    // GTK tree padding belongs to each cell renderer, including rows added later.
    if('padding' in v && entry.name!=='TreeView') style.padding=v.padding+'px';
    if('gap' in v) style.gap=v.gap+'px';
    if(v.family) {
      const substitute = {Helvetica:'Arial',Menlo:'Consolas',Sans:'sans-serif',Serif:'serif',Monospace:'monospace'};
      style.fontFamily='"'+v.family+'", '+(substitute[v.family] || 'system-ui')+', sans-serif';
      style.fontSize=v.size+'px';
      style.fontWeight=v.weight==='Bold'?700:400;
    }
    style.setProperty('--outer',(v.margin||0)+'px');
    style.setProperty('--inner',(v.padding||0)+'px');
    if(entry.name==='SplitView') sizeSplit(sample);
    if(entry.name==='Canvas') drawCanvas(sample,v.width,v.height);
    host.classList.toggle('guides',guides);
  }
  byId('dimensions').textContent = 'width' in v ? v.width+' × '+v.height+' units' : 'System managed';
  highlight(byId('code'), rustExample(entry,v,host.dataset.os));
  for(const render of expandedOptions) render();
  byId('copy').textContent='Copy code';
}

let editedValues={};
function editProperties(entry,preserve=false,restored) {
  const os=byId('platform').value;
  const host=byId('demo');
  const previousOs=host.dataset.os;
  host.dataset.os=os;
  host.dataset.name=entry.name;
  host.classList.remove('guides');
  preview(host,entry);
  byId('preview-label').textContent=platformNames[os]+' · HTML preview';
  byId('settings').replaceChildren();
  const fields=fieldsFor(entry.name,os);
  const old=restored || (preserve?{...editedValues}:{});
  // Keep explicit edits while allowing an untouched control to take its native size.
  if(preserve && previousOs!==os) {
    for(const [key,,value] of fieldsFor(entry.name,previousOs)) {
      if(old[key]===value) delete old[key];
    }
  }
  const v={};
  editedValues=v;
  for(const field of fields) {
    const key=field[0];
    const input=makeField(field,old[key]);
    function update(){
      if(!input.validity.valid) return;
      v[key]=input.type==='number'?input.valueAsNumber:input.value;
      drawProperties(entry,v);
    }
    input.oninput=update;
    input.onchange=update;
    input.onblur=()=>{ if(!input.validity.valid) input.value=v[key]; };
    v[key]=input.type==='number'?input.valueAsNumber:input.value;
  }
  byId('guides-label').hidden=!('margin' in v);
  if(!preserve && !restored) byId('guides').checked=false;
  byId('guides').onchange=()=>drawProperties(entry,v);
  describeScope(entry,os,v);
  drawProperties(entry,v);
}
