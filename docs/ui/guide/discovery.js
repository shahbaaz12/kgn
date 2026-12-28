// Keep the directory, the component filter and global search in agreement.
const componentAliases = {
  Window:'app window main form', Label:'static text caption', Button:'push button click',
  TextBox:'textfield text field text input single line input', TextArea:'multiline input text editor',
  PasswordBox:'password input masked field', Checkbox:'check box tick box',
  RadioButton:'radio group exclusive choice', ComboBox:'dropdown drop down select picker',
  Toggle:'switch toggle button', Slider:'range', ProgressBar:'progress indicator',
  Image:'bitmap picture', Horizontal:'row horizontal layout', Vertical:'column vertical layout',
  Grid:'grid layout', Panel:'group box', ScrollView:'scroll area',
  SplitView:'splitter resizable panes', TabView:'tabs tabbed pages', Separator:'divider',
  ListView:'listbox list box', TreeView:'tree hierarchy', TableView:'data grid table rows',
  MenuBar:'application menu', ContextMenu:'right click popup menu', Toolbar:'tool bar',
  StatusBar:'status message', Tooltip:'tool tip hint', RichTextEditor:'formatted text',
  Canvas:'drawing graphics', WebView:'browser HTML', DatePicker:'calendar',
  ColorPicker:'color chooser colour picker', OpenFile:'open file picker file chooser',
  SaveFile:'save as file picker', FolderDialog:'directory folder picker',
  Alert:'message box notification', Confirm:'confirmation yes no cancel',
  PrintDialog:'printer', ColorDialog:'colour dialog', FontDialog:'font picker'
};
function matchesComponent(entry,term) {
  const text = [entry.name,entry.feature,entry.group,componentAliases[entry.name],entry.purpose].join(' ').toLowerCase();
  return term.toLowerCase().trim().split(/\s+/).every(word=>text.includes(word));
}

// Use the same Cargo features as the tested applications. The first examples
// are the most useful starting points for controls used in many applications.
const suggestedApps = {
  Window:'hello_world',Button:'counter',Label:'counter',TextBox:'simple_form',TextArea:'text_editor',
  Checkbox:'settings',ListView:'file_explorer',SplitView:'multi_panel',Alert:'file_explorer'
};
function appsUsing(entry) {
  const matches=projects.filter(([id])=>entry.name==='Window'||exampleSources[id].features.includes(entry.feature));
  const preferred=suggestedApps[entry.name];
  return matches.sort(([a],[b])=>Number(b===preferred)-Number(a===preferred));
}
function appLinks(entry,os) {
  const matches=appsUsing(entry).slice(0,3);
  if(!matches.length) {
    if(isLayout(entry.name)) return '<p><a href="#recipes/resize-layout">Resize this layout with the window</a></p>';
    if(entry.name==='RadioButton') return '<p><a href="#recipes/independent-choices">Handle two independent choices on Linux</a></p>';
    const option=optionGroups(entry,os).flatMap(([,items])=>items)[0];
    return option ? '<p><strong>Try it</strong> · <a href="#components/'+optionPath(entry,os,option.title)+'">'+esc(option.title)+'</a></p>' : '';
  }
  return '<p><strong>Used in</strong> '+matches.map(([id,title])=>
    '<a href="#examples/'+id+'">'+esc(title)+'</a>').join(' · ')+'</p>';
}
function componentsInApp(features) {
  const entries=catalog.filter(c=>c.name==='Window'||features.includes(c.feature));
  return '<h2 id="components-used">Components in this app</h2><ul class="app-parts">'+entries.map(c=>
    '<li><a href="#components/'+c.feature+'">'+esc(c.name)+'</a> <a href="#api/'+c.name+
    '" aria-label="'+c.name+' API">API</a></li>').join('')+'</ul>';
}

// These are inert miniatures of the same local controls. Shadow DOM keeps
// each sample's IDs, CSS and form inputs separate from the documentation.
function drawThumbnail(tile,entry,os) {
  const root=tile.shadowRoot || tile.attachShadow({mode:'open'});
  let host=root.getElementById('demo');
  if(!host) {
    for(const file of ['style','previews','controls','data','dialogs']) {
      const link=document.createElement('link');
      link.rel='stylesheet';
      link.href='guide/'+file+'.css';
      root.append(link);
    }
    const style=document.createElement('style');
    style.textContent='#demo{padding:0;gap:0;overflow:visible;background:transparent;border:0;max-width:none}'+
      '#demo .native-feedback,#demo .data-feedback{display:none}';
    host=document.createElement('div');
    host.id='demo';
    root.append(style,host);
  }
  host.dataset.os=os;
  host.dataset.name=entry.name;
  preview(host,entry);
  const subject=host.firstElementChild;
  const [width,height]=platformSizes[os]?.[entry.name] || demoSizes[entry.name] || [];
  if(width) {
    subject.classList.add('subject');
    Object.assign(subject.style,{width:width+'px',height:height+'px'});
    if(isLayout(entry.name)) subject.style.gap='8px';
    if(entry.name==='Canvas') drawCanvas(subject,width,height);
  }
  if(entry.name==='SplitView') sizeSplit(subject);
}

function componentDirectory() {
  const sections=Object.keys(groups).map((name,i)=>
    '<section class="catalog-group"><h2 id="group-'+i+'">'+esc(name)+'</h2><div class="catalog-grid">'+
    catalog.filter(c=>c.group===name).map(c=>
      '<a href="#components/'+c.feature+'" data-item="'+c.feature+'">'+
      '<span class="catalog-picture" inert aria-hidden="true"><span></span></span>'+
      '<strong>'+esc(c.name)+'</strong><span>'+esc(c.purpose)+'</span></a>').join('')+
    '</div></section>').join('');
  return {id:'components',group:'Components',title:'Components',
    intro:'Browse all '+catalog.length+' controls, layouts and dialogs. Choose one to try it and copy the Rust code.',
    keywords:'component directory visual index gallery',
    html:'<div class="catalog-tools"><input id="catalog-filter" type="search" placeholder="Find a component" aria-label="Find a component" autocomplete="off">'+
      '<label>Platform <select id="catalog-platform">'+Object.entries(platformNames).map(([os,label])=>
      '<option value="'+os+'">'+label+'</option>').join('')+'</select></label></div>'+
      '<p id="catalog-status" role="status" class="subnote"></p>'+sections,
    ready() {
      const field=el('catalog-filter'), platform=el('catalog-platform');
      platform.value=componentPlatform;
      const tiles=new Map([...article.querySelectorAll('[data-item]')].map(a=>
        [a,catalog.find(c=>c.feature===a.dataset.item)]));
      const fit=new ResizeObserver(entries=>{
        for(const {target} of entries) {
          const tile=target.classList.contains('catalog-picture') ? target.firstElementChild : target;
          const box=tile.parentElement;
          if(!tile.offsetWidth) continue;
          tile.style.transform='scale('+Math.min(1,(box.clientWidth-20)/tile.offsetWidth,(box.clientHeight-16)/tile.offsetHeight)+')';
          const split=tile.shadowRoot.querySelector('.split');
          if(split) sizeSplit(split);
        }
      });
      const visible=new IntersectionObserver(entries=>{
        for(const {target,isIntersecting} of entries) {
          if(!isIntersecting) continue;
          const slot=target.querySelector('.catalog-picture');
          const tile=slot.firstElementChild;
          drawThumbnail(tile,tiles.get(target),componentPlatform);
          fit.observe(slot);
          fit.observe(tile);
          visible.unobserve(target);
        }
      },{rootMargin:'320px'});
      for(const a of tiles.keys()) visible.observe(a);
      platform.onchange=()=>{
        componentPlatform=platform.value;
        for(const [a,entry] of tiles) {
          const tile=a.querySelector('.catalog-picture>span');
          if(tile.shadowRoot) drawThumbnail(tile,entry,componentPlatform);
        }
      };
      field.oninput=()=>{
        let count=0;
        for(const [a,c] of tiles) {
          a.hidden=!matchesComponent(c,field.value);
          if(!a.hidden) count++;
        }
        for(const section of article.querySelectorAll('.catalog-group')) {
          section.hidden=!section.querySelector('a:not([hidden])');
          const id=section.querySelector('h2').id;
          const jump=el('outline').querySelector('a[href="#components/'+id+'"]');
          if(jump) jump.hidden=section.hidden;
        }
        el('catalog-status').textContent=!field.value.trim()?'':count?
          count+' matching component'+(count===1?'':'s'):'No matching components. Try a shorter name or a task like “open file”.';
      };
      field.onkeydown=event=>{
        if(event.key==='Enter') article.querySelector('[data-item]:not([hidden])')?.click();
      };
      return ()=>{visible.disconnect();fit.disconnect();};
    }
  };
}
