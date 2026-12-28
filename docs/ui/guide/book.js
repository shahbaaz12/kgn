// Hash routes work directly from a checkout, including offline and on file://.
const el = id => document.getElementById(id);
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const block = (source,lang='rust') => '<pre><code data-lang="'+lang+'">'+esc(source)+'</code></pre>';
const textOnly = html => {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content.textContent;
};
const directory = {
  'Getting started':'start', Components:'components', Guides:'lifecycle', Examples:'examples',
  'API reference':'api', 'Platform support':'platforms', Releases:'changes'
};
const releasePages = [
  {id:'changes', group:'Releases', title:'Changelog', intro:'What’s in KGN UI '+crateInfo.version+'.',
    html:'<h2 id="current">Current development version</h2>'+
    '<p>The Cargo package is <code>kgn-ui</code>. Use <code>native_ui</code> in Rust. The version at the top of the page identifies the documentation you’re reading.</p>'+
    '<ul><li>Use native controls, layouts and dialogs through one Rust API on Windows, macOS and Linux. <a href="#components">Browse all 42 components</a>.</li>'+
    '<li>Put one <a href="#api/SplitView">split view</a> inside another. Call <a href="#api/SplitView/remember_tabs">remember_tabs</a> to save a divider position for each tab.</li>'+
    '<li>On Windows, <a href="#api/TreeView/on_activate">TreeView::on_activate</a> tells you which item the user clicked or opened with Enter. Use <a href="#api/TreeView/selection">selection</a> to read the current choice on any desktop.</li>'+
    '<li>GTK windows can shrink and then return controls to their original positions. Try the <a href="#layout">layout demo</a>.</li>'+
    '<li>Try the <a href="#examples">twelve example apps</a> in your browser. Each page includes the Cargo settings and Rust program to run on your desktop.</li></ul>'+
    '<h2 id="verify">Check your version</h2><p>Run this command in your app folder to see which version of <code>kgn-ui</code> Cargo selected.</p>'+
    block('cargo tree -p kgn-ui --depth 0','shell')},
  {id:'migration',group:'Releases',title:'Migration guide',intro:'Update the KGN UI dependency in your app.',
    html:'<h2 id="baseline">Save a working build</h2><p>Save your working code, <code>Cargo.toml</code> and <code>Cargo.lock</code> together. Run your app and note how the main screens work.</p>'+
    block('cargo tree -e features -i kgn-ui\ncargo check','shell')+
    '<h2 id="switch">Set the package version</h2><p>Once the version you need is available in your Cargo registry, update the <code>kgn-ui</code> entry under <code>[dependencies]</code> in <code>Cargo.toml</code>. Keep all the <a href="#features">features</a> your app uses. This example uses the counter.</p>'+
    block(cargoDependency(['button', 'label', 'horizontal']),'toml')+
    '<p>Keep a single <code>kgn-ui</code> entry and continue to import <code>native_ui</code> in Rust. Check the <a href="#api">API reference</a> for new import paths or differences between platforms.</p>'+
    '<h2 id="test">Test each supported desktop</h2>'+block('cargo check\ncargo test\ncargo run','shell')+
    '<p>Check what changed in Cargo.lock. On each platform, try the keyboard, resize and close a window, and cancel a dialog. Check the <a href="#platforms">software your app needs</a> before you share it. To undo the update, restore the earlier code, manifest and lockfile together.</p>'}
];

const pages = [
  ...chapters.filter(page=>page.group==='Getting started').map(lessonPreview),
  ...tutorialPages(),
  componentDirectory(), ...componentPages(),
  ...chapters.filter(page=>page.group==='Guides').map(lessonPreview),
  ...recipePages(),
  ...examplePages(), ...apiPages(),
  ...chapters.filter(page=>page.group==='Platform support'), ...releasePages
];
const pageMap = new Map(pages.map(page=>[page.id,page]));
for(const page of pages) {
  page.faqs=page.entry ? [componentFaqs[page.entry.name],platformAppearanceFaq] : topicFaqs[page.id] || [];
}
const article = el('article');
let active;
let releasePage;
function link(page, title=page.title) {
  return '<a href="#'+page.id+'">'+esc(title)+'</a>';
}
function componentList(page) {
  const field=el('search'), list=el('list');
  function filter() {
    const term=field.value.trim().toLowerCase();
    list.innerHTML=Object.keys(groups).map(group=>{
      const items=catalog.filter(item=>item.group===group && matchesComponent(item,term));
      if(!items.length) return '';
      const open=term || items.includes(page.entry);
      return '<details'+(open?' open':'')+'><summary>'+esc(group)+'<span>'+items.length+'</span></summary>'+
        items.map(item=>'<a href="#components/'+item.feature+'"'+
          (page.entry===item?' aria-current="page"':'')+'>'+esc(item.name)+'</a>').join('')+'</details>';
    }).join('') || '<p role="status">No matching components.</p>';
  }
  field.oninput=filter;
  field.onkeydown=event=>{
    if(event.key==='Enter') list.querySelector('a')?.click();
    if(event.key==='Escape' && field.value) {
      event.preventDefault();
      event.stopPropagation();
      field.value='';
      filter();
    }
  };
  filter();
}
function revealTopic() {
  const nav=el('contents'), current=nav.querySelector('a[aria-current="page"]');
  if(!current || !nav.clientHeight) return;
  const hit=current.getBoundingClientRect(), region=nav.getBoundingClientRect();
  if(hit.bottom>region.bottom || hit.top<region.top) nav.scrollTop+=hit.top-region.top-region.height/3;
}
function sidebar(page) {
  const group = page.group;
  const nav = el('contents');
  const previous = group===active?.group ? nav.scrollTop : 0;
  nav.innerHTML = Object.entries(directory).map(([label,first])=>{
      const children = pages.filter(item=>item.group===label);
      if(label==='Getting started') {
        const steps=children.filter(item=>item.id.startsWith('tutorial'));
        const inTutorial=steps.includes(page);
        return '<div class="nav-section"><h2>'+label+'</h2>'+link(pageMap.get('start'),'Your first window')+
          link(pageMap.get('features'))+'<details class="tutorial-nav"'+(inTutorial?' open':'')+
          '><summary>Build a greeting app</summary>'+steps.map(item=>link(item)).join('')+'</details></div>';
      }
      if(label==='Components') {
        const heading=link(pageMap.get(first),label);
        const controls=page.entry ?
          '<input type="search" id="search" placeholder="Filter components" aria-label="Filter components" autocomplete="off"><div id="list"></div>' : '';
        return '<div class="nav-section"><h2>'+heading+'</h2>'+controls+'</div>';
      }
      if(label==='API reference' || label==='Examples') {
        const entries = group===label ? children.slice(1).map(item=>link(item)).join('') : '';
        return '<div class="nav-section"><h2>'+link(pageMap.get(first),label)+'</h2>'+entries+'</div>';
      }
      return '<div class="nav-section"><h2>'+label+'</h2>'+children.map(item=>
        link(item,item.id==='start'?'Your first window':item.title)).join('')+'</div>';
    }).join('');
  if(page.entry) componentList(page);
  else nav.querySelector('a[href="#'+page.id+'"]')?.setAttribute('aria-current','page');
  nav.scrollTop=previous;
  revealTopic();
  for(const a of el('sections').children) {
    if(a.hash==='#'+directory[group]) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
}

function prepareContent(node) {
  for(const code of node.querySelectorAll('code')) highlight(code);
  for(const pre of node.querySelectorAll('pre')) {
    const box = document.createElement('div');
    box.className='snippet';
    pre.before(box);
    box.append(pre);
    addSnippetCopy(pre,pre.querySelector('code').dataset.lang || 'code');
  }
  for(const table of node.querySelectorAll('table:not(#demo table)')) {
    const columns=[...table.querySelectorAll('thead th')].map(cell=>cell.textContent);
    for(const row of table.querySelectorAll('tbody tr')) {
      [...row.cells].forEach((cell,i)=>cell.dataset.label=columns[i]||'');
    }
    const wrapper = document.createElement('div');
    wrapper.className='table-scroll';
    table.before(wrapper);
    wrapper.append(table);
  }
}
function renderFaqs(items) {
  if(!items.length) return;
  const rows=items.map(({id,question,answer})=>
    '<details><summary id="faq-'+esc(id)+'">'+esc(question)+'</summary><p>'+answer+'</p></details>'
  ).join('');
  const end=article.querySelector('footer') || el('pager');
  end.insertAdjacentHTML('beforebegin','<section class="faq" aria-labelledby="faq">'+
    '<h2 id="faq" data-outline="FAQs">Frequently asked questions</h2>'+rows+'</section>');
}
function render(page, saved) {
  releasePage?.();
  const index = pages.indexOf(page);
  const previous = pages[index-1], next = pages[index+1];
  const content = page.render ? page.render() : page.html;
  article.classList.toggle('component-page',!!page.entry);
  const heading=page.entry?'':'<h1>'+esc(page.title)+'</h1><p class="intro">'+esc(page.intro)+'</p>';
  article.innerHTML = heading+content+
    '<nav id="pager" aria-label="Adjacent topics">'+
    (previous?'<a href="#'+previous.id+'"><span>Previous</span>'+esc(previous.title)+'</a>':'')+
    (next?'<a href="#'+next.id+'"><span>Next</span>'+esc(next.title)+'</a>':'')+'</nav>';
  renderFaqs(page.faqs);
  // The editable example and options have their own code and copy controls.
  if(!page.entry) prepareContent(article);
  releasePage=page.ready?.(saved);
  if(page.group==='Guides') buildGuidePrograms(page,article);
  const sections = [...article.querySelectorAll('h1[data-outline],h2[id]:not(#demo *)')];
  const outline = el('outline');
  outline.innerHTML = sections.length ? '<strong>On this page</strong>' : '';
  for(const heading of sections) {
    const a=document.createElement('a');
    a.href='#'+page.id+'/'+heading.id;
    a.textContent=heading.dataset.outline || heading.textContent;
    outline.append(a);
  }
  sidebar(page);
  document.title = page.title+' · KGN UI';
  active=page;
}
function setMenu(open) {
  el('menu').setAttribute('aria-expanded',String(open));
  el('book-rail').classList.toggle('open',open);
  if(open) revealTopic();
}

// The history entry holds only a key. Keep reading position and styling in this
// tab's memory, never text, passwords, document contents or application data.
history.scrollRestoration='manual';
const visits=new Map();
let visitKey,visitCount=0;
function changeVisit() {
  const key=history.state?.bookVisit;
  if(key && key===visitKey) return;
  if(active && visitKey) {
    const saved={id:active.id,scroll:window.scrollY,
      open:[...article.querySelectorAll('details')].map(item=>item.open)};
    if(active.entry) {
      saved.platform=componentPlatform;
      saved.properties={...editedValues};
      saved.spacing=el('guides').checked;
      saved.collapsed=el('toggle-properties').getAttribute('aria-expanded')==='false';
      saved.options=[...article.querySelectorAll('.context[aria-expanded=true]')].map(b=>b.closest('.option').id);
    }
    if(active.id==='components') {
      saved.filter=el('catalog-filter').value;
      saved.platform=componentPlatform;
    }
    visits.set(visitKey,saved);
    if(visits.size>100) visits.delete(visits.keys().next().value);
  }
  visitKey=key || performance.timeOrigin+'-'+(++visitCount);
  if(!key) history.replaceState({bookVisit:visitKey},'');
  return visits.get(visitKey);
}
function restoreVisit(saved) {
  if(active.id==='components') {
    el('catalog-filter').value=saved.filter;
    el('catalog-filter').oninput();
  }
  for(const id of saved.options || []) {
    el(id)?.querySelector('.context[aria-expanded=false]')?.click();
  }
  article.querySelectorAll('details').forEach((item,i)=>item.open=!!saved.open[i]);
  window.scrollTo(0,saved.scroll);
}
function missingSection(page,anchor,unknownPage) {
  const notice=document.createElement('div');
  notice.id='route-notice';
  notice.setAttribute('role','status');
  notice.textContent=unknownPage?'We couldn’t find the page “'+unknownPage+'”. ':'This page has no section named “'+anchor+'”. ';
  const methods=[...article.querySelectorAll('.method')];
  const similar=methods.find(m=>m.id.startsWith(anchor) ||
    [...m.id].some((_,i)=>m.id.slice(0,i)+m.id.slice(i+1)===anchor));
  const suggestion=document.createElement('a');
  if(similar) {
    suggestion.href='#'+page.id+'/'+similar.id;
    suggestion.textContent='Go to '+similar.id;
  } else {
    suggestion.href=el('methods')?'#'+page.id+'/methods':'#'+page.id;
    suggestion.textContent=el('methods')?'Browse available methods':'Read '+page.title;
  }
  notice.append(suggestion);
  article.prepend(notice);
}
function loadRoute() {
  let hash=location.hash.slice(1);
  try {hash=decodeURIComponent(hash);} catch {hash='';}
  const search=hash==='search';
  if(!hash || search) hash='start';
  if(search) history.replaceState(history.state,'','#start');
  // Keep bookmarks from the earlier standalone gallery working.
  const incoming=hash, first=hash.split('/')[0];
  if(hash==='components' || hash==='components/') hash=directory.Components;
  else if(!pageMap.has(first) && catalog.some(item=>item.feature===first)) hash='components/'+hash;
  if(hash!==incoming) history.replaceState(history.state,'','#'+hash);
  const parts=hash.split('/');
  let page=pageMap.get(hash);
  let anchor='', recipe='';
  if(parts[0]==='components' && parts.length===4) {
    page=pageMap.get(parts.slice(0,2).join('/'));
    recipe=parts.slice(1).join('/');
  } else if(!page && parts.length>1) {
    anchor=parts.pop();
    page=pageMap.get(parts.join('/'));
  }
  const unknownPage=!page && hash;
  if(!page) {page=pageMap.get('start');anchor='';recipe='';}
  const visit=changeVisit();
  const saved=visit?.id===page.id ? visit : null;
  setMenu(false);
  el('versions').open=false;
  if(el('lookup').open) el('lookup').close();
  if(page!==active) {
    if(active?.entry) expandedOptions.clear();
    if(saved?.platform) componentPlatform=saved.platform;
    render(page,saved);
  } else if(page.entry && el('search').value) {
    el('search').value='';
    componentList(page);
    revealTopic();
  }
  const option=page.entry && focusComponentOption(page.entry,recipe);
  el('route-notice')?.remove();
  const dest = option || (anchor && [...article.querySelectorAll('[id]')].find(n=>n.id===anchor));
  article.focus({preventScroll:true});
  article.querySelector('.jumped')?.classList.remove('jumped');
  if(dest) {
    for(let p=dest.parentElement; p!==article; p=p.parentElement) if(p.tagName==='DETAILS') p.open=true;
    if(dest.matches('.faq summary')) dest.focus({preventScroll:true});
    dest.scrollIntoView({block:'start'});
    if(!option) dest.classList.add('jumped');
  } else {
    if(unknownPage||anchor||recipe) missingSection(page,anchor||recipe,unknownPage);
    window.scrollTo(0,0);
  }
  if(saved) restoreVisit(saved);
  if(search) openSearch();
}

function selectTheme(theme) {
  document.documentElement.dataset.theme=theme;
  const label=theme==='dark'?'Use light theme':'Use dark theme';
  el('theme').title=label;
  el('theme').setAttribute('aria-label',label);
  try { localStorage.setItem('kgn-doc-theme',theme); } catch {}
}
selectTheme(document.documentElement.dataset.theme==='dark'?'dark':'light');
el('theme').onclick=()=>selectTheme(document.documentElement.dataset.theme==='light'?'dark':'light');
el('menu').onclick=()=>setMenu(el('menu').getAttribute('aria-expanded')!=='true');
el('version').textContent='v'+crateInfo.version;
// Only list locally available versions. Preserve the topic when changing checkouts.
const versions=[{label:crateInfo.version, file:'index.html'}];
for(const version of versions) {
  const option=document.createElement('a');
  const current=version.label===crateInfo.version;
  option.textContent='v'+version.label+(current?' · Current':'');
  option.href=version.file;
  if(current) option.setAttribute('aria-current','true');
  option.onclick=event=>{
    event.preventDefault();
    el('versions').open=false;
    if(!current) location.href=version.file+location.hash;
  };
  el('release-list').append(option);
}
document.addEventListener('click',event=>{
  const target=event.target.closest('a');
  if (!el('versions').contains(event.target) || target) el('versions').open=false;
  if (!el('book-rail').contains(event.target) && !el('menu').contains(event.target)) setMenu(false);
  if (target?.getAttribute('href')==='#article') {
    event.preventDefault(); article.focus();return;
  }
  if(target?.getAttribute('href')===location.hash) {
    event.preventDefault();
    loadRoute();
  }
});
window.addEventListener('hashchange',loadRoute);
const searchRows = [];
const normalize = value=>value.toLowerCase().replace(/[’']/g,'').replace(/[\s_:.?,\-/\[\]()\x60]+/g,' ').trim();
function addSearch(href,title,group,details='',faq) {
  searchRows.push({href,title,group,faq,heading:normalize(title),terms:normalize(title+' '+group+' '+details)});
}
for(const page of pages) {
  const group=page.entry?'Component preview':page.group;
  const terms=page.entry ? page.entry.feature+' '+componentAliases[page.entry.name] : page.keywords || '';
  addSearch('#'+page.id,page.title,group,page.intro+' '+(page.html?textOnly(page.html):'')+' '+terms);
  if(page.id==='recipes' || chapters.some(chapter=>chapter.id===page.id)) {
    const template=document.createElement('template');
    template.innerHTML=page.html;
    for(const heading of template.content.querySelectorAll('h2[id]')) {
      const terms=heading.id==='start-prerequisites' ? 'Rust installation and build tools' : heading.id;
      addSearch('#'+page.id+'/'+heading.id,heading.textContent,page.title,terms);
    }
  }
}
// Index a shared question once. Open it on the current page whenever it appears there.
const faqTopics=new Map();
for(const page of pages) {
  for(const item of page.faqs) {
    if(!faqTopics.has(item)) faqTopics.set(item,[]);
    faqTopics.get(item).push(page);
  }
}
for(const [item,topics] of faqTopics) {
  const target=topics.find(page=>page.id===directory[page.group]) ||
    topics.find(page=>page.id==='components/button') || topics[0];
  const label=topics.length>1 ? target.group : target.title;
  const titles=topics.map(page=>page.title).join(' ');
  addSearch('#'+target.id+'/faq-'+item.id,item.question,'FAQ · '+label,
    'FAQs '+target.group+' '+titles+' '+item.id+' '+textOnly(item.answer),item);
}
// Prefer the local toolkit for shared recipes and still index OS-specific options.
const preferredOS=/Mac/.test(navigator.platform)?'macos':/Linux/.test(navigator.platform)?'linux':'windows';
for(const entry of catalog) {
  const seen=new Set();
  for(const os of new Set([preferredOS,...Object.keys(platformNames)])) {
    for(const [,options] of optionGroups(entry,os)) for(const {title,result,code} of options) {
      if(seen.has(title)) continue;
      seen.add(title);
      addSearch('#components/'+optionPath(entry,os,title),entry.name+' · '+title,platformNames[os]+' example',code+' '+result);
    }
  }
}
for(const type of apiTypes) {
  const names = new Set();
  for (const member of type.members) {
    if(names.has(member.name)) continue;
    names.add(member.name);
    addSearch('#api/'+type.name+'/'+member.name,type.name+'::'+member.name,member.kind,member.signature+' '+member.doc);
  }
}
const lookup = el('lookup'), query = el('query'), hits = el('hits');
// A pasted diagnostic often contains crate names, line numbers and paths
// that are specific to the user's project. Match the actionable part first.
const diagnosticRoutes=[
  [/duplicate key|duplicate dependency/,'duplicate-key'],
  [/\be0432\b|unresolved import/,'imports'],
  [/\be0599\b|no method named/,'methods'],
  [/no matching package|failed to select a version|could not find .*cargo toml|failed to load source for dependency|failed to read .*cargo toml/,'path'],
  [/link exe|linker .*not found/,'linker'],
  [/cannot open display|cannot connect to a display/,'display']
];
// These tasks have more descriptive page titles than the terms people type.
const taskRoutes=new Map([
  ['tutorial','tutorial'], ['greeting app','tutorial'], ['build a greeting app','tutorial'],
  ['installation','start/start-prerequisites'], ['install','start/start-prerequisites'],
  ['feature list','features/feature-list'], ['cargo features','features/feature-list'],
  ['feature flags','features/feature-list'], ['feature groups','features/feature-list'],
  ['event handlers','events/events-list'], ['callbacks','events/events-list'],
  ['cargo build release','platforms/platforms-release'], ['release build','platforms/platforms-release'],
  ['deployment','platforms/platforms-release'], ['styling','styling'], ['file picker','components/open-file']
]);
function search() {
  const phrase = normalize(query.value);
  const words = phrase.split(' ').filter(Boolean);
  const error=diagnosticRoutes.find(([match])=>match.test(phrase));
  const target=error ? 'troubleshooting/troubleshooting-'+error[1] : taskRoutes.get(phrase);
  const preferred=target && '#'+target;
  const results = words.length ? searchRows.filter(row=>row.href===preferred || words.every(word=>row.terms.includes(word))) :
    searchRows.filter(row=>['#start','#features','#examples','#api','#platforms','#troubleshooting'].includes(row.href));
  if(words.length) {
    const score = row=>row.heading===phrase ? 0 : row.href===preferred ? 1 : row.heading.endsWith(' '+phrase) ? 2 :
      row.group==='Component preview' && (' '+normalize(componentAliases[row.title] || '')+' ').includes(' '+phrase+' ') ? 3 :
      row.heading.startsWith(phrase) ? 4 : row.heading.includes(' '+phrase) ? 5 :
      words.every(word=>row.heading.includes(word)) ? 6 : 7;
    const localFaq=row=>row.faq && active.faqs.includes(row.faq) ? 1 : 0;
    results.sort((a,b)=>score(a)-score(b) || localFaq(b)-localFaq(a));
  }
  const limit = /^faqs?$/.test(phrase) ? results.length : 50;
  hits.innerHTML = results.slice(0,limit).map(row=>{
    const href=row.faq && active.faqs.includes(row.faq) ? '#'+active.id+'/faq-'+row.faq.id : row.href;
    return '<a href="'+href+'"><span>'+esc(row.title)+'</span><small>'+esc(row.group)+'</small></a>';
  }).join('');
  el('matches').textContent = !words.length ? 'Type a topic, component or method name.' :
    results.length ? (results.length>limit?'Showing '+limit+' of ':'')+results.length+' result'+(results.length===1?'':'s') :
    'No matches. Try a shorter term, such as “click” or “resize”.';
  hits.scrollTop=0;
}
function openSearch() {
  setMenu(false);
  el('versions').open=false;
  query.value='';
  search();
  if(!lookup.open) lookup.showModal();
  query.focus();
}
query.oninput=search;
el('find-docs').onclick=el('open-search').onclick=openSearch;
el('close-search').onclick=()=>lookup.close();
lookup.addEventListener('click',event=>{
  if(event.target===lookup || event.target.closest('a')) lookup.close();
});
document.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey) && event.key.toLowerCase()==='k' ||
      event.key==='/' && !event.ctrlKey && !event.altKey && !event.metaKey &&
      !event.target.closest('input,select,textarea,[contenteditable]')) {
    event.preventDefault();openSearch();return;
  }
  if(event.key==='Escape') {
    if(lookup.open) {
      event.preventDefault();
      lookup.close();
      return;
    }
    if(el('book-rail').classList.contains('open')) el('menu').focus();
    setMenu(false); el('versions').open=false;
  }
  if(!lookup.open) return;
  if(event.key==='Enter' && document.activeElement===query) {
    event.preventDefault();hits.firstElementChild?.click();
  }
  if(event.key==='ArrowDown' || event.key==='ArrowUp') {
    event.preventDefault();
    const index=[...hits.children].indexOf(document.activeElement);
    const next=index+(event.key==='ArrowDown'?1:-1);
    if(next<0) query.focus();
    else hits.children[next]?.focus();
  }
});
loadRoute();
