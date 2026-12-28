// Source-only edits: never serialize a DOM or rewrite existing application code.
const StudioInsert = (() => {
  const voids = new Set(['input', 'img', 'hr', 'br', 'meta', 'link']);
  const containers = new Set(['body', 'native-window', 'div', 'native-panel', 'native-tab-view',
    'native-horizontal','native-vertical','native-grid','main','section','article','form','aside','nav','header','footer','fieldset']);
  const fail = message => { throw new Error(message); };
  const attrPattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  function attributes(tag) {
    const result = {};
    for (const match of tag.replace(/^<\s*[\w-]+/, '').matchAll(attrPattern)) {
      result[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
    }
    return result;
  }
  function scan(source, {lookup = false} = {}) {
    const root = {tag: '', start: 0, openEnd: 0, closeStart: source.length, end: source.length, children: []};
    const stack = [root], nodes = [], protectedRanges = [];
    // Only read-only lookups can rely on implicit boundaries. Edits still
    // require explicit, balanced tags so splicing cannot change the tree.
    function closeOptional(at) {
      const node = stack.pop();
      node.closeStart = node.end = at;
    }
    const optional = tag => ['p','li','dt','dd'].includes(tag);
    let position = 0;
    while (position < source.length) {
      const start = source.indexOf('<', position);
      if (start < 0) break;
      if (source.startsWith('<!--', start)) {
        const end = source.indexOf('-->', start + 4);
        if (end < 0) fail('Finish the HTML comment before inserting.');
        protectedRanges.push([start, end + 3]); position = end + 3; continue;
      }
      let end = start + 1, quote = '';
      for (; end < source.length; end++) {
        const char = source[end];
        if (quote) { if (char === quote) quote = ''; }
        else if (char === '"' || char === "'") quote = char;
        else if (char === '>') break;
      }
      if (end === source.length) fail('Finish the HTML tag before inserting.');
      const raw = source.slice(start, end + 1);
      protectedRanges.push([start, end + 1]);
      position = end + 1;
      if (/^<!/i.test(raw)) continue;
      const match = raw.match(/^<\s*(\/?)\s*([\w-]+)/);
      if (!match) fail('Fix the HTML tag before inserting.');
      const tag = match[2].toLowerCase();
      if (match[1]) {
        if (lookup) {
          while (stack.at(-1).tag !== tag && optional(stack.at(-1).tag)) closeOptional(start);
        }
        const node = stack.pop();
        if (!node || node === root || node.tag !== tag) fail('Close HTML elements in order before inserting.');
        node.closeStart = start; node.end = position;
      } else {
        const last = stack.at(-1).tag;
        if (lookup && optional(last) && (last === tag ||
          (['dt','dd'].includes(last) && ['dt','dd'].includes(tag)))) closeOptional(start);
        const parent = stack[stack.length - 1];
        const node = {tag, start, openEnd: position, closeStart: position, end: position,
          attrs: attributes(raw), parent, children: []};
        nodes.push(node); parent.children.push(node);
        if (tag === 'style' || tag === 'script' || tag === 'textarea') {
          const close = new RegExp('</' + tag + '\\s*>', 'ig');
          close.lastIndex = position;
          const found = close.exec(source);
          if (!found) fail('Close the ' + tag + ' element before inserting.');
          node.closeStart = found.index; node.end = close.lastIndex;
          protectedRanges.push([node.openEnd, node.end]); position = node.end;
        } else if (!voids.has(tag) && !/\/\s*>$/.test(raw)) stack.push(node);
      }
    }
    if (lookup) while (optional(stack.at(-1).tag)) closeOptional(source.length);
    if (stack.length !== 1) fail('Close HTML elements before inserting.');
    return {root, nodes, protectedRanges};
  }
  function editable(node) {
    return !node.tag || (containers.has(node.tag) && !('contenteditable' in node.attrs));
  }
  function edits(source, changes) {
    for (const change of changes.sort((a, b) => b.start - a.start)) {
      source = source.slice(0, change.start) + change.text + source.slice(change.end);
    }
    return source;
  }
  function snippet(name, appHtml = '', appCss = '') {
    if (!Object.prototype.hasOwnProperty.call(components, name)) fail('Choose a component.');
    let [html, css] = components[name];
    const parsed = scan(html), occupied = new Set();
    const normalize = id => id.replaceAll('-', '_');
    const existing = scan(appHtml).nodes;
    for (const node of existing) if (node.attrs.id) occupied.add(normalize(node.attrs.id));
    const existingCss = appCss + existing.filter(node => node.tag === 'style')
      .map(node => appHtml.slice(node.openEnd, node.closeStart)).join('\n');
    for (const match of existingCss.matchAll(/#([a-zA-Z_][\w-]*)/g)) occupied.add(normalize(match[1]));
    const mappings = new Map(), ids = new Map(), changes = [];
    for (const node of parsed.nodes) {
      if (node.tag === 'style' || node.tag === 'script') continue;
      const base = (node.attrs.id || node.tag.replace(/^native-/, '')).replace(/[^\w-]/g, '-');
      let index = 1, id;
      do { id = 'studio-' + base + '-' + index++; } while (occupied.has(normalize(id)));
      occupied.add(normalize(id)); ids.set(node, id);
      if (node.attrs.id) mappings.set(node.attrs.id, id);
      const raw = html.slice(node.start, node.openEnd);
      const changed = /\bid\s*=/i.test(raw)
        ? raw.replace(/\bid\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, 'id="' + id + '"')
        : raw.replace(/\s*\/?\s*>$/, ending => ' id="' + id + '"' + ending);
      changes.push({start: node.start, end: node.openEnd, text: changed});
    }
    function scopedCss(source) {
      return source.replace(/([^{}]+)\{([^{}]*)\}/g, (_, selectors, declarations) => {
        const scoped = [];
        for (const selector of selectors.trim().split(/\s*,\s*/)) {
          if (/^#[\w-]+$/.test(selector)) {
            const mapped = mappings.get(selector.slice(1));
            if (mapped) scoped.push('#' + mapped);
          } else if (/^[\w-]+$/.test(selector)) {
            for (const node of parsed.nodes) if (node.tag === selector && ids.has(node)) scoped.push('#' + ids.get(node));
          }
        }
        return scoped.length ? scoped.join(', ') + ' {' + declarations + '}' : '';
      }).trim();
    }
    for (const change of changes) change.text = change.text.replace(/\bfor\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
      (raw, a, b, c) => mappings.has(a ?? b ?? c) ? 'for="' + mappings.get(a ?? b ?? c) + '"' : raw);
    for (const node of parsed.nodes) if (node.tag === 'style') changes.push({
      start: node.openEnd, end: node.closeStart, text: scopedCss(html.slice(node.openEnd, node.closeStart))
    });
    html = edits(html, changes);
    return {html, css: scopedCss(css)};
  }
  function destination(source, parsed, placement) {
    const {nodes, root, protectedRanges} = parsed;
    let point, parent;
    if (placement.id !== undefined || placement.line !== undefined) {
      const matches = nodes.filter(node => placement.id !== undefined ? node.attrs.id === placement.id :
        source.slice(0, node.start).split('\n').length === placement.line);
      if (matches.length !== 1) fail('Choose an element with a unique source location.');
      const target = matches[0], edge = placement.edge || 'after';
      if (edge === 'inside') {
        if (target.openEnd === target.end) fail('This element cannot contain components.');
        point = target.closeStart; parent = target;
      } else if (edge === 'before' || edge === 'after') {
        point = edge === 'before' ? target.start : target.end; parent = target.parent;
      } else fail('Choose before, after, or inside the element.');
    } else if (placement.caret !== undefined) {
      point = placement.caret;
      if (!Number.isInteger(point) || point < 0 || point > source.length) fail('Choose a valid HTML caret position.');
      if (protectedRanges.some(([start, end]) => point > start && point < end)) fail('Move the caret between complete HTML elements.');
      parent = nodes.filter(node => point >= node.openEnd && point <= node.closeStart && node.openEnd !== node.end)
        .sort((a, b) => b.start - a.start)[0] || root;
      // Any text directly around the caret belongs to the current element.
      const left = Math.max(parent.openEnd, ...parent.children.filter(node => node.end <= point).map(node => node.end));
      const right = Math.min(parent.closeStart, ...parent.children.filter(node => node.start >= point).map(node => node.start));
      if (source.slice(left, right).replace(/<!--[\s\S]*?-->/g, '').trim()) fail('Move the caret between complete HTML elements.');
    } else {
      parent = nodes.find(node => node.tag === 'native-window') || nodes.find(node => node.tag === 'body') || root;
      if (parent.tag && parent.openEnd === parent.end) fail('Expand the self-closing window before inserting components.');
      point = parent.closeStart;
    }
    if (!editable(parent)) fail('Choose a window or layout container for this component.');
    if (parent === root && nodes.some(node => ['native-window', 'body', 'html'].includes(node.tag))) {
      fail('Insert this component inside the application window or body.');
    }
    return {point, parent};
  }
  function insert(name, appHtml = '', appCss = '', placement = {}) {
    const parsed = scan(appHtml), fragment = snippet(name, appHtml, appCss);
    const newline = appHtml.includes('\r\n') ? '\r\n' : '\n';
    let html, caret;
    if (name === 'Window') {
      if (parsed.nodes.some(node => ['native-window', 'html', 'body'].includes(node.tag))) fail('A window already exists. Insert components inside it.');
      if (Object.keys(placement).length) fail('Window wraps the whole HTML fragment. Use the default insertion position.');
      const window = scan(fragment.html).nodes[0];
      const open = fragment.html.slice(0, window.openEnd);
      const content = appHtml || fragment.html.slice(window.openEnd, window.closeStart);
      html = open + newline + content + newline + '</native-window>';
      caret = open.length + newline.length + content.length;
    } else {
      const {point, parent} = destination(appHtml, parsed, placement);
      const lineStart = appHtml.lastIndexOf('\n', point - 1) + 1;
      const leading = appHtml.slice(lineStart, point);
      const parentLine = appHtml.lastIndexOf('\n', parent.start - 1) + 1;
      const parentIndent = (appHtml.slice(parentLine, parent.start).match(/^[\t ]*/) || [''])[0];
      const indent = parent.tag ? parentIndent + '  ' : '';
      const text = fragment.html.replace(/\r?\n/g, newline + indent);
      // Existing whitespace is retained, including indentation of the next element.
      const addition = /^[\t ]*$/.test(leading)
        ? indent.slice(leading.length) + text + newline + leading
        : newline + indent + text + newline + (point === parent.closeStart ? parentIndent : indent);
      html = appHtml.slice(0, point) + addition + appHtml.slice(point);
      caret = point + addition.length;
    }
    const css = appCss + (fragment.css ? (appCss ? newline + newline : '') + fragment.css.replace(/\r?\n/g, newline) : '');
    const firstId = fragment.html.match(/\bid="([^"]+)"/)?.[1];
    return {html, css, caret, firstId};
  }
  return Object.freeze({snippet, insert, scan});
})();
