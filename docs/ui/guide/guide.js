const byId = id => document.getElementById(id);

function cargoDependency(features) {
  const names = features.map(name => JSON.stringify(name)).join(', ');
  return crateInfo.name + ' = { version = "' + crateInfo.version + '", features = [' + names + '] }';
}

const textFor = {
  Button:"Save", Label:"Ready", TextBox:"Example", TextArea:"Notes", Checkbox:"Autosave",
  RadioButton:"Light", Toggle:"Sync", ComboBox:"GET", Panel:"Options", RichTextEditor:"Notes for today",
  PasswordBox:"example", ColorPicker:"Choose color"
};
const companion = {
  Window:'Label', Horizontal:'Button', Vertical:'Button', Grid:'Button', Panel:'Checkbox',
  ScrollView:'Label', SplitView:'Label', TabView:'Label', Tooltip:'Button'
};

function rustExample(entry, values, os, option) {
  const {name, folder, module, action} = entry;
  const setters = exampleStyles(name, values, os);
  const placement = option?.placement;
  const insert = where => option && placement===where ? [option.code] : [];
  const size = name==='Window' ? '260, 128' : name==='DatePicker' && os==='linux' ? '480, 340' : '480, 260';
  const lines = ['let ui = FactoryProvider::system()?;', 'let window = ui.window("Example", '+size+')?;'];
  const imports = ['use native_ui::*;'];
  if(name!=='Window') imports.push('use native_ui::'+folder+'::'+module+'::'+name+';');
  if(companion[name]) {
    const type=companion[name];
    imports.push('use native_ui::components::'+type.toLowerCase()+'::'+type+';');
  }
  if(name==='DatePicker') imports.push('use native_ui::components::date_picker::SystemTime;');
  if(name!=='Window') lines.push('let factory = ui.factory::<'+name+'>();');
  if(name==='Window') {
    lines.push(...setters, 'let area = Rect::new(16, 16, 110, 38);',
      'let _ready = ui.factory::<Label>().create(&window, "Ready", area)?;', ...insert());
  } else if(folder === 'dialogs') {
    lines.push('let choice = factory.show(&window, '+JSON.stringify(dialogTitle(name,os))+')?;');
    lines.push(name==='Confirm' ? 'println!("Decision: {choice:?}");' :
      'if choice.is_some() { println!("'+(name==='Alert'?'Acknowledged':'Selection accepted')+'"); }', ...insert());
  } else if(isLayout(name)) {
    imports.push('use native_ui::layouts::Layout;');
    lines.push('let layout = factory.layout('+(name==='Grid'?'2, ':'')+'8);', ...setters, ...insert(),
      'let cells = layout.arrange(window.client_rect()?, 4)?;',
      'let mut buttons = Vec::new();',
      'for (text, cell) in ["A", "B", "C", "D"].into_iter().zip(cells) {',
      '    buttons.push(ui.factory::<Button>().create(&window, text, cell)?);',
      '}', ...insert('after-children'));
  } else {
    const mutable = ['Image','Tooltip'].includes(name) ? 'mut ' : '';
    const [width,height] = platformSizes[os]?.[name] || demoSizes[name] || [76,26];
    lines.push('let area = Rect::new(16, 16, '+width+', '+height+');',
      placement==='replace-create' ? option.code :
        'let '+mutable+'item = factory.create(&window, "'+(textFor[name]||'')+'", area)?;');
    lines.push(...setters);
    if (name==='Tooltip') {
      lines.push('let button = ui.factory::<Button>().create(&window, "Save", area)?;', 'item.attach(&button, "Save changes")?;');
    } else if(action) lines.push(action);
    if(name==='SplitView') {
      if(placement==='replace-panes' || placement==='requires-tab-view') lines.push(option.code);
      else lines.push('item.set_panes(&files, &preview)?;', 'item.set_divider(140)?;');
    }
    lines.push(...insert());
    if(name==='ContextMenu') {
      lines.push('window.show()?;', 'let command = item.show(&window, 240, 160)?;', 'println!("Command: {command:?}");', ...insert('after-popup'));
    }
  }
  if(folder!=='dialogs') lines.push('window.run()?;');
  const body = lines.join('\n').split('\n').map(line=>'    '+line);
  return [...imports, '', 'fn main() -> native_ui::Result<()> {', ...body, '    Ok(())', '}'].join('\n');
}

const browsers = { windows:'WebView2', macos:'WKWebView', linux:'WebKitGTK 4.1' };

function describeComponent(entry) {
  const {name} = entry;
  const platform = byId('platform').value;
  byId('source').href = '#components/'+entry.feature+'/usage-title';
  byId('api-link').href = '#api/'+name;
  byId('api-link').textContent = name+' API';
  byId('used-in').innerHTML=appLinks(entry, platform);
  byId('purpose').textContent = name==='WebView'
    ? 'Hosts a local HTML page using '+browsers[platform]+'.'
    : entry.purpose;
  byId('usage-title').textContent = 'Use '+name;
  byId('outcome').textContent = outcomes[name];
  const features = [entry.feature];
  if (companion[name]) features.push(companion[name].toLowerCase());
  highlight(byId('feature'), cargoDependency(features));
  renderOptions(entry, platform);
}

// The book owns routing, navigation and scrolling. Components only bind their
// rendered workbench and keep the last selected platform between pages.
const componentHost = navigator.platform.toLowerCase();
let componentPlatform = componentHost.startsWith('mac') ? 'macos' :
  componentHost.startsWith('linux') ? 'linux' : 'windows';

function componentPages() {
  return catalog.map(entry => ({
    id: 'components/'+entry.feature,
    group: 'Components',
    title: entry.name,
    intro: entry.purpose,
    entry,
    render: () => byId('component-template').innerHTML,
    ready(saved) {
      byId('name').textContent = entry.name;
      const features=[entry.feature];
      if(companion[entry.name]) features.push(companion[entry.name].toLowerCase());
      byId('needed-features').innerHTML=features.map(f=>'<code>'+esc(f)+'</code>').join(' and ');
      const toggle=byId('toggle-properties');
      toggle.setAttribute('aria-expanded',String(!saved?.collapsed));
      toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
      const base='#components/'+entry.feature+'/';
      byId('name').closest('main').querySelector('.compact-jumps').innerHTML=
        [['name','Preview'],['usage-title','Code'],['options-title','Options'],['faq','FAQs']]
        .map(([id,title])=>'<a href="'+base+id+'">'+title+'</a>').join('');
      const platform = byId('platform');
      platform.value = componentPlatform;
      const content = byId('name').closest('main');
      for (const code of content.querySelectorAll('code')) {
        highlight(code);
        const pre = code.closest('pre');
        if (pre?.parentElement.classList.contains('snippet')) {
          addSnippetCopy(pre, code.id === 'feature' ? 'Cargo dependency' : 'example');
        }
      }
      bindCopy(byId('copy'), byId('code'));
      byId('reset').onclick = () => editProperties(entry);
      platform.onchange = () => {
        componentPlatform = platform.value;
        // A recipe belongs to one OS. Keep ordinary section links intact.
        const route = location.hash.slice(1).split('/');
        if (route[0] === 'components' && route[1] === entry.feature &&
            Object.hasOwn(platformNames, route[2]) && route.length > 3) {
          history.replaceState(history.state, '', '#components/'+entry.feature);
        }
        describeComponent(entry);
        editProperties(entry, true);
      };
      describeComponent(entry);
      byId('guides').checked=!!saved?.spacing;
      editProperties(entry,false,saved?.properties);
    }
  }));
}

// Called for every component route, including same-page recipe and section
// changes. Returning the row lets the book apply its usual scroll behavior.
function focusComponentOption(entry, path) {
  const [feature, os, option] = path.split('/');
  const recipe = feature === entry.feature && option && Object.hasOwn(platformNames, os);
  if (recipe && byId('platform').value !== os) {
    componentPlatform = os;
    byId('platform').value = os;
    describeComponent(entry);
    editProperties(entry, true);
  }
  for (const row of byId('options').querySelectorAll('.is-target')) {
    row.classList.remove('is-target');
    row.querySelector('h4 a')?.removeAttribute('aria-current');
  }
  const target = recipe ? byId(path) : null;
  if (target?.classList.contains('option')) {
    target.classList.add('is-target');
    target.querySelector('h4 a').setAttribute('aria-current', 'location');
    return target;
  }
  return null;
}
