// Ordinary scripts and fragment links keep the guide usable directly from a checkout.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const articles = all('article');
  const links = all('#sidebar nav a');
  const element = (tag, text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const anchor = (href, text) => {
    const a = element('a', text);
    a.href = href;
    return a;
  };
  const icon = id => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'), use = document.createElementNS(ns, 'use');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#i-' + id);
    svg.append(use);
    return svg;
  };

  const colorize = window.forgeHighlight;

  function bindCopy(button, target) {
    let timer;
    const label = element('span', 'Copy');
    label.setAttribute('aria-live', 'polite');
    button.replaceChildren(icon('copy'), label);
    button.onclick = async () => {
      const code = target || byId(button.dataset.copy);
      if (!code.textContent) return;
      let message;
      try {
        await navigator.clipboard.writeText(code.textContent);
        message = 'Copied';
      } catch {
        window.getSelection().selectAllChildren(code);
        message = 'Selected';
      }
      clearTimeout(timer);
      label.textContent = message;
      timer = setTimeout(() => { label.textContent = 'Copy'; }, 1700);
    };
  }
  function snippet(pre) {
    const box = element('div'), bar = element('div'), copy = element('button');
    const code = pre.querySelector('code');
    box.className = 'snippet';
    bar.className = 'bar';
    copy.className = 'copy';
    copy.setAttribute('aria-label', 'Copy ' + (pre.getAttribute('aria-label') || pre.dataset.title));
    bindCopy(copy, code);
    colorize(code);
    bar.append(element('span', pre.dataset.title), copy);
    pre.tabIndex = 0;
    pre.replaceWith(box);
    box.append(bar, pre);
  }
  function greetingSource(key) {
    const link = '<link rel="stylesheet" href="style.css">\n';
    return (key === 'html' ? link : '') + window.forgeGreeting[key];
  }
  all('[data-greeting]').forEach(code => {
    code.textContent = greetingSource(code.dataset.greeting);
  });
  all('[data-copy]').forEach(button => bindCopy(button));
  all('pre[data-title]').forEach(snippet);
  all('table').forEach(table => {
    const wrapper = element('div');
    wrapper.className = 'table-wrap';
    table.replaceWith(wrapper);
    wrapper.append(table);
  });

  // Introduction and diagrams
  const demo = byId('demo-code');
  for (const button of all('[data-source]')) {
    button.onclick = () => {
      for (const item of all('[data-source]')) item.setAttribute('aria-pressed', item === button);
      const key = button.dataset.source;
      demo.dataset.lang = key === 'main' ? 'rust' : key;
      colorize(demo, greetingSource(key));
      demo.parentElement.scrollTo(0, 0);
    };
  }
  byId('greeting').onsubmit = event => {
    event.preventDefault();
    const name = byId('your-name').value.trim();
    byId('reply').textContent = name ? 'Hello, ' + name + '!' : 'Enter your name.';
    byId('reply').classList.toggle('done', !!name);
  };
  byId('reset-demo').onclick = () => {
    byId('greeting').reset();
    byId('reply').textContent = 'Ready';
    byId('reply').classList.remove('done');
    document.querySelector('[data-source="html"]').click();
  };
  byId('reset-demo').click();

  function drawLayout() {
    const type = byId('direction').value, gap = byId('gap').value + 'px';
    byId('layout-items').dataset.layout = type;
    byId('layout-items').style.gap = gap;
    byId('gap-value').textContent = gap;
    const rules = type === 'grid' ? 'display: grid;\n  grid-template-columns: repeat(2, 1fr);' :
      'display: flex;\n  flex-direction: ' + type + ';';
    colorize(byId('layout-code'), '#actions {\n  ' + rules + '\n  gap: ' + gap + ';\n}');
  }
  byId('direction').onchange = byId('gap').oninput = drawLayout;
  drawLayout();
  const split = byId('split-code'), splitSource = split.textContent;
  byId('divider').oninput = event => {
    const size = event.target.value;
    document.querySelector('.panes').style.gridTemplateColumns = size / 6 + '% 1fr';
    byId('divider-value').textContent = size + 'px';
    colorize(split, splitSource.replace('divider="180"', 'divider="' + size + '"'));
  };

  // The catalog and search share the same control definitions.
  const controls = window.forgeControls;
  const filter = byId('filter'), category = byId('category'), groups = [];
  for (const name of new Set(controls.map(c => c.category))) {
    category.add(new Option(name, name));
    const group = element('section');
    group.append(element('h2', name));
    for (const entry of controls.filter(c => c.category === name)) {
      const row = element('section'), heading = element('div');
      row.id = 'control-' + entry.feature;
      row.className = 'control-entry';
      row.dataset.search = [entry.name, ...entry.features, entry.html, entry.description].join(' ').toLowerCase();
      heading.className = 'control-heading';
      const feature = element('span', entry.features.length === 1 ? 'Feature ' : 'Features ');
      for (const name of entry.features) feature.append(element('code', name), ' ');
      const guide = anchor(entry.href, 'KGN UI ');
      guide.setAttribute('aria-label', 'KGN UI ' + entry.name + ' reference');
      guide.append(icon('link'));
      heading.append(element('h3', entry.name), feature, guide);

      const pair = element('div'), pre = element('pre'), source = element('code', entry.html);
      pair.className = 'control-pair';
      pre.dataset.title = 'HTML';
      pre.setAttribute('aria-label', entry.name + ' HTML');
      source.dataset.lang = 'html';
      pre.append(source);
      const example = element('div');
      example.className = 'control-example';
      example.setAttribute('role', 'img');
      example.setAttribute('aria-label', entry.name + ' example');
      example.append(window.forgeExample(entry));
      pair.append(pre, example);
      snippet(pre);
      row.append(heading, element('p', entry.description), pair);
      group.append(row);
    }
    groups.push({name, group});
    byId('catalog').append(group);
  }
  const words = value => value.toLowerCase().trim().split(/\s+/);
  function filterControls() {
    let count = 0;
    const terms = words(filter.value);
    for (const {name, group} of groups) {
      let matches = 0;
      for (const row of all('.control-entry', group)) {
        row.hidden = (category.value && name !== category.value) || !terms.every(t => row.dataset.search.includes(t));
        if (!row.hidden) matches++;
      }
      group.hidden = !matches;
      count += matches;
    }
    byId('count').textContent = count + (count === 1 ? ' control' : ' controls');
    byId('no-results').hidden = count > 0;
  }
  function clearFilters() {
    filter.value = category.value = '';
    filterControls();
  }
  filter.oninput = category.onchange = () => {
    const catalog = byId('catalog');
    const scrolled = catalog.getBoundingClientRect().top < filter.getBoundingClientRect().bottom;
    filterControls();
    if (scrolled) catalog.scrollIntoView({block:'start'});
  };
  byId('clear-filter').onclick = () => { clearFilters(); filter.focus(); };
  filterControls();

  // The platform table is generated from Kind::css_properties at documentation build time.
  const picker = byId('css-control'), properties = byId('css-properties');
  for (const name of Object.keys(window.forgeCssSupport)) picker.add(new Option(name, name));
  picker.value = 'Button';
  picker.onchange = () => {
    properties.replaceChildren();
    const rows = window.forgeCssSupport[picker.value];
    if (!rows.length) {
      const cell = properties.insertRow().insertCell();
      cell.colSpan = 4;
      cell.textContent = 'This component has no direct CSS properties.';
    }
    for (const values of rows) {
      const row = properties.insertRow();
      for (const value of values) row.insertCell().textContent = value ?? '—';
    }
  };
  picker.onchange();

  // Use real links for bookmarks, the browser's Back button and chapter search.
  const menu = byId('open-menu'), sidebar = byId('sidebar'), main = byId('content');
  const small = matchMedia('(max-width:900px)');
  function setMenu(open) {
    sidebar.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    main.inert = open;
    if (open) sidebar.querySelector('[aria-current]')?.focus();
  }
  menu.onclick = () => setMenu(!sidebar.classList.contains('open'));
  small.addEventListener('change', () => setMenu(false));

  let current;
  function navigate(hash, focus) {
    const requested = byId(hash.slice(1));
    const target = requested?.closest('article') || (requested === main && current) || articles[0];
    current = target;
    for (const page of articles) page.hidden = page !== target;
    const index = articles.indexOf(target);
    const section = ['api', 'wasm', 'cli'].includes(target.id) ? 'api' :
      target.id === 'controls' ? 'controls' : 'start';
    for (const link of [...links, ...all('.sections a')]) {
      const id = link.closest('aside') ? target.id : section;
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    setMenu(false);
    document.title = target.querySelector('h1').textContent + ' · KGN Forge HTML';
    const pager = byId('pager');
    pager.replaceChildren();
    for (const [link, caption] of [[links[index-1], 'Previous'], [links[index+1], 'Next']]) {
      if (!link) continue;
      const item = anchor(link.hash, link.textContent);
      item.className = caption.toLowerCase();
      item.prepend(element('small', caption));
      pager.append(item);
    }
    if (requested?.matches('.control-entry')) clearFilters();
    if (requested?.matches('#help details')) requested.open = true;
    if (focus) main.focus({preventScroll:true});
    if (requested && requested !== target && target.contains(requested)) {
      requested.scrollIntoView({block:'start'});
      if (focus) {
        const heading = requested.querySelector('summary, h3') || requested;
        if (!heading.matches('summary')) heading.tabIndex = -1;
        heading.focus({preventScroll:true});
      }
    } else window.scrollTo(0,0);
    if (!small.matches) {
      const bounds = links[index].getBoundingClientRect(), box = sidebar.getBoundingClientRect();
      if (bounds.bottom > box.bottom || bounds.top < box.top) sidebar.scrollTop += bounds.top - box.top - 40;
    }
  }

  const search = byId('search'), field = byId('query'), hits = byId('hits');
  const topics = [];
  for (const article of articles) {
    const title = article.querySelector('h1').textContent;
    let item = {id:article.id, title, subtitle:links[articles.indexOf(article)].textContent, content:''};
    topics.push(item);
    for (const node of article.children) {
      if (node.id === 'catalog' || node.matches('.demo,.filters')) continue;
      if (node.matches('h2,details')) {
        if (!node.id) node.id = 'fix-' + topics.length;
        item = {id:node.id, title:node.querySelector('summary')?.textContent || node.textContent, subtitle:title, content:''};
        topics.push(item);
      }
      item.content += ' ' + node.textContent;
    }
  }
  for (const control of controls) {
    topics.push({id:'control-' + control.feature, title:control.name, feature:control.feature,
      subtitle:'Control catalog · ' + control.feature, content:control.description+' '+control.html+' '+control.features.join(' ')});
  }
  function showResults() {
    const query = field.value.trim().toLowerCase(), terms = words(query);
    const matches = [];
    for (const topic of topics) {
      const title = topic.title.toLowerCase();
      const text = title + ' ' + topic.subtitle.toLowerCase() + ' ' + topic.content.toLowerCase();
      if (!query && !articles.includes(byId(topic.id))) continue;
      if (!terms.every(term => text.includes(term))) continue;
      const exact = title === query || topic.feature === query || topic.feature === terms.join('-');
      const score = exact ? 3 : title.startsWith(query) ? 2 : title.includes(query) ? 1 : 0;
      matches.push({topic, score});
    }
    hits.replaceChildren();
    for (const {topic} of matches.sort((a,b) => b.score-a.score)) {
      const row = anchor('#' + topic.id, topic.title);
      if (topic.subtitle !== topic.title) row.append(element('small', topic.subtitle));
      hits.append(row);
    }
    if (!matches.length) hits.append(element('p','No results. Try a tag, a feature name or a shorter phrase.'));
    hits.scrollTop = 0;
  }
  function openSearch() {
    setMenu(false);
    field.value = '';
    showResults();
    search.showModal();
    field.focus();
  }
  field.oninput = showResults;
  byId('find').onclick = byId('mobile-search').onclick = openSearch;
  byId('close-search').onclick = () => search.close();
  search.onclick = event => { if (event.target === search) search.close(); };
  search.onkeydown = event => {
    const rows = all('a',hits);
    if (!rows.length) return;
    if (event.key === 'Enter' && event.target === field) rows[0].click();
    if (['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const next = rows.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
      (rows[next] || field).focus();
    }
  };
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (!search.open) openSearch();
      else field.focus();
    }
    if (event.key === 'Escape' && sidebar.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (search.open) search.close();
    if (link.hash === location.hash || link.hash === '#content') {
      event.preventDefault();
      navigate(link.hash, true);
    }
  });
  const theme = byId('theme');
  function setTheme(dark) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    theme.title = dark ? 'Use light theme' : 'Use dark theme';
    theme.setAttribute('aria-label', theme.title);
  }
  theme.onclick = () => {
    setTheme(document.documentElement.dataset.theme !== 'dark');
    try { localStorage.setItem('kgn-doc-theme', document.documentElement.dataset.theme); } catch {}
  };
  setTheme(document.documentElement.dataset.theme === 'dark');
  window.addEventListener('hashchange', () => navigate(location.hash, true));
  navigate(location.hash, false);
})();
