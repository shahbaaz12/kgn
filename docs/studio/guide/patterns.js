// Native layout fragments. Pure builders: callers own insertion, history and confirmation.
const StudioPatterns = (() => {
  const layouts = ['Row', 'Column', 'Grid', 'Panel', 'Scroll', 'Split', 'Tabs'];
  const canonical = value => value.replaceAll('-', '_');
  function create(name, source = {}) {
    if (!layouts.includes(name)) throw new Error('Unknown pattern: ' + name);
    // Rust fields normalize hyphens to underscores. Reserve CSS references too,
    // including unused selectors, so insertion cannot activate an existing rule.
    const occupied = new Set(((source.html || '') + '\n' + (source.css || '')).match(/[A-Za-z_][\w-]*/g)?.map(canonical) || []);
    const rules = [];
    function id(base) {
      base = 'studio-' + base;
      let value = base, suffix = 2;
      while (occupied.has(canonical(value))) value = base + '-' + suffix++;
      occupied.add(canonical(value));
      return value;
    }
    function node(tag, base, body = '', css = '', attrs = '') {
      const key = id(base);
      if (css) rules.push('#' + key + ' { ' + css + ' }');
      const open = '<' + tag + ' id="' + key + '"' + attrs + '>';
      return open + body + '</' + tag + '>';
    }
    const column = base => node('div', base, '', 'display: flex; flex-direction: column; gap: 12px;');
    let html;
    // Allocate the fragment root first even when children are built first below.
    const root = id(name.toLowerCase());
    const wrap = (tag, body = '', css = '', attrs = '') => {
      if (css) rules.push('#' + root + ' { ' + css + ' }');
      return '<' + tag + ' id="' + root + '"' + attrs + '>' + body + '</' + tag + '>';
    };
    switch (name) {
      case 'Row': html = wrap('div', '', 'display: flex; gap: 12px;'); break;
      case 'Column': html = wrap('div', '', 'display: flex; flex-direction: column; gap: 12px;'); break;
      case 'Grid': html = wrap('div', '', 'display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;'); break;
      case 'Panel': html = wrap('native-panel', 'Panel'); break;
      case 'Scroll': html = wrap('native-scroll-view', node('native-panel', 'scroll-content', 'Content'), '', ' content-width="800" content-height="600"'); break;
      case 'Split': html = wrap('native-split-view', column('split-first') + column('split-second'), '', ' divider="240" min-first="80" min-second="80"'); break;
      case 'Tabs': html = wrap('native-tab-view', node('native-panel', 'tab-first', '', '', ' title="Tab 1"') + node('native-panel', 'tab-second', '', '', ' title="Tab 2"')); break;
    }
    const description = name === 'Grid' ? 'Two equal columns. Choose a cell in Design to keep its position.' :
      name === 'Split' ? 'Insert controls into either column. Drag the divider to set the starting size.' :
      ['Scroll', 'Tabs'].includes(name) ? 'Empty native container with required children. The operating system controls child bounds.' : 'Empty layout ready for ordered insertion.';
    return {html, css: rules.join('\n'), firstId:root, description};
  }
  return Object.freeze({layouts: Object.freeze(layouts), create});
})();
