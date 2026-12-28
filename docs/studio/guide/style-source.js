// Source-only property edits. The caller must compile and verify before commit.
const StudioStyle = (() => {
  const fail = message => { throw new Error(message + ' Open the HTML/CSS source to resolve it.'); };
  const canonical = id => id.replaceAll('-', '_');
  function mask(text, keepStrings = false) {
    let result = '', quote = '', comment = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i], next = text[i + 1];
      if (comment) {
        if (c === '*' && next === '/') { result += '  '; i++; comment = false; }
        else result += ' ';
      } else if (quote) {
        if (c === '\\') { result += keepStrings ? c + next : '  '; i++; }
        else { result += keepStrings ? c : ' '; if (c === quote) quote = ''; }
      } else if (c === '/' && next === '*') { result += '  '; i++; comment = true; }
      else if (c === '"' || c === "'") { quote = c; result += keepStrings ? c : ' '; }
      else result += c;
    }
    if (quote || comment) fail('Finish the CSS comment or string before editing');
    return result;
  }
  function declarations(body, offset = 0) {
    const clean = mask(body), list = [];
    let start = 0;
    for (let end = 0; end <= clean.length; end++) {
      if (end !== clean.length && clean[end] !== ';') continue;
      const part = clean.slice(start, end);
      if (part.trim()) {
        const match = part.match(/^\s*([a-zA-Z-]+)\s*:/);
        if (!match) fail('Simplify the CSS declaration before editing');
        const valueStart = start + match[0].length;
        list.push({property: match[1].toLowerCase(), start: offset + valueStart, end: offset + end,
          important: /!\s*important\s*$/i.test(part), raw: body.slice(valueStart, end)});
      }
      start = end + 1;
    }
    return list;
  }
  function rules(text, location, offset = 0) {
    const clean = mask(text), list = [];
    let position = 0;
    while (clean.slice(position).trim()) {
      const open = clean.indexOf('{', position), close = clean.indexOf('}', open + 1);
      if (open < 0 || close < 0 || clean.slice(open + 1, close).includes('{')) fail('Simplify nested or unfinished CSS before editing');
      const selector = clean.slice(position, open).trim();
      if (!selector || selector.includes('@')) fail('Move conditional CSS into simple rules before editing');
      list.push({selector, location, start: offset + open + 1, end: offset + close,
        body: text.slice(open + 1, close), declarations: declarations(text.slice(open + 1, close), offset + open + 1)});
      position = close + 1;
    }
    return list;
  }
  function validate(property, value, isRoot) {
    if (typeof value !== 'string' || !value.trim() || /[;{}!\\\u0000-\u001f]/.test(value)) fail('Use a literal CSS value for ' + property);
    const px = /^\d+px$/.test(value) && parseFloat(value) <= 32767;
    let valid;
    switch (property) {
      case 'width': case 'height':
        if (isRoot) fail('Use window size controls for the root dimensions');
        valid = px || value === 'auto' || (/^\d+(?:\.\d+)?%$/.test(value) && parseFloat(value) <= 100); break;
      case 'padding': case 'margin': case 'gap': valid = px || value === '0'; break;
      case 'left': case 'top': valid = /^-?\d+px$/.test(value) && Math.abs(parseInt(value, 10)) <= 32767; break;
      case 'color': valid = /^#[0-9a-fA-F]{6}$/.test(value); break;
      case 'font-size': valid = px && parseFloat(value) > 0; break;
      case 'font-family': valid = /^[a-zA-Z0-9 ,"'-]+$/.test(value) && !/["']/.test(mask(value).trim()); mask(value); break;
      case 'font-weight': valid = /^(normal|bold|[1-9]00)$/.test(value); break;
      case 'display': valid = /^(flex|grid)$/.test(value); break;
      case 'flex-direction': valid = /^(row|column)$/.test(value); break;
      case 'grid-template-columns': valid = /^repeat\([1-9]\d*,\s*1fr\)$/.test(value); break;
      default: fail('Use a supported property instead of ' + property);
    }
    if (!valid) fail('Use a supported literal value for ' + property);
  }
  function edit(source, root, node, patch) {
    if (!source || typeof source.html !== 'string' || typeof source.css !== 'string') throw new TypeError('Style source needs HTML and CSS strings.');
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new TypeError('Style patch needs CSS property names and values.');
    const tree = [];
    function visit(item) { if (item) { tree.push(item); (item.children || []).forEach(visit); } }
    visit(root);
    if (!node || !tree.includes(node)) fail('Select a node from the current compiled document before editing');
    for (const property of Object.keys(patch)) validate(property, patch[property], node === root);
    if (!Object.keys(patch).length) return {html: source.html, css: source.css};
    const parsed = StudioInsert.scan(source.html), line = item => source.html.slice(0, item.start).split('\n').length;
    const authored = parsed.nodes.filter(item => !['html', 'head', 'body', 'style', 'script', 'title'].includes(item.tag));
    const rawId = node.attrs?.id;
    const matches = authored.filter(item => rawId ? item.attrs.id === rawId : line(item) === node.line);
    if (matches.length !== 1 || line(matches[0]) !== node.line || (!rawId && matches[0].attrs.id)) fail('Give the selected element a unique ID, then compile again before editing');
    const selected = matches[0];
    if (node === root && selected.tag !== 'native-window') fail('Add an explicit native-window before editing root spacing');
    const rawTag = source.html.slice(selected.start, selected.openEnd);
    const names = [...rawTag.replace(/^<\s*[\w-]+/, '').matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g)].map(match => match[1].toLowerCase());
    if (new Set(names).size !== names.length) fail('Remove duplicate HTML attributes before editing');
    if (/[&\\]/.test((selected.attrs.id || '') + (selected.attrs.class || ''))) fail('Use literal ID and class names before editing');
    if (selected.attrs.style) {
      const inline = declarations(selected.attrs.style);
      if (inline.some(decl => Object.hasOwn(patch, decl.property))) fail('Move the selected inline declaration into a stylesheet before editing');
    }
    let id = rawId;
    if (id && (!/^[a-zA-Z_][\w-]*$/.test(id) || parsed.nodes.filter(item => canonical(item.attrs.id || '') === canonical(id)).length !== 1)) fail('Give the selected element a plain unique ID before editing');
    let html = source.html, css = source.css;
    const sheets = parsed.nodes.filter(item => item.tag === 'style');
    const existing = html + '\n' + css;
    if (!id) {
      let suffix = 1;
      const occupied = new Set((existing.match(/[a-zA-Z_][\w-]*/g) || []).map(canonical));
      do { id = 'studio-style-' + suffix++; } while (occupied.has(canonical(id)));
    }
    const allRules = sheets.flatMap(sheet => rules(source.html.slice(sheet.openEnd, sheet.closeStart), 'html', sheet.openEnd))
      .concat(rules(css, 'css'));
    let target;
    const idRules = [];
    for (const rule of allRules) {
      const relevant = rule.declarations.filter(decl => Object.hasOwn(patch, decl.property));
      for (const selector of rule.selector.split(',')) {
        const simple = selector.trim();
        if (!/^(?:[a-zA-Z_][\w-]*|\*)?(?:[.#][a-zA-Z_][\w-]*)*$/.test(simple) || !simple) {
          if (relevant.length) fail('Simplify complex or escaped property selectors before editing');
          continue;
        }
        const tag = simple.match(/^[\w-]+/)?.[0]?.toLowerCase();
        const ids = [...simple.matchAll(/#([\w-]+)/g)].map(match => match[1]);
        const classes = [...simple.matchAll(/\.([\w-]+)/g)].map(match => match[1]);
        const matches = (!tag || selected.tag === tag) && ids.every(value => selected.attrs.id === value) &&
          classes.every(value => (selected.attrs.class || '').split(/\s+/).includes(value));
        if (matches && relevant.some(decl => decl.important)) fail('Remove !important from the selected property before editing');
        if (matches && relevant.length && (ids.length > 1 || (ids.length && (tag || classes.length)))) fail('Simplify the higher-specificity property selector before editing');
        if (matches && relevant.length && ids.length) idRules.push(rule);
      }
      if (rule.selector === '#' + id) target = rule;
    }
    if (target && idRules.some(rule => allRules.indexOf(rule) > allRules.indexOf(target))) {
      fail('Move the unique ID property rule after later shared ID rules before editing');
    }
    const changes = [], additions = [];
    for (const [property, value] of Object.entries(patch)) {
      const declaration = target?.declarations.filter(item => item.property === property).at(-1);
      if (declaration) {
        if (declaration.raw.trim() !== value) {
          // Retain surrounding whitespace and comments; change only the value.
          const clean = mask(declaration.raw, true), first = clean.search(/\S/), last = clean.search(/\s*$/);
          if (first < 0) fail('Supply a literal stylesheet value before editing');
          changes.push({location: target.location, start: declaration.start + first, end: declaration.start + last, text: value});
        }
      } else additions.push(property + ': ' + value + ';');
    }
    const newline = css.includes('\r\n') || html.includes('\r\n') ? '\r\n' : '\n';
    if (additions.length) {
      if (target) {
        const trailing = target.body.match(/\s*$/)[0].length;
        const point = target.end - trailing;
        const separator = target.body.trim() && !mask(target.body).trimEnd().endsWith(';') ? ';' : '';
        changes.push({location: target.location, start: point, end: point, text: separator + ' ' + additions.join(' ')});
      } else changes.push({location: 'css', start: css.length, end: css.length,
        text: (css ? newline : '') + '#' + id + ' { ' + additions.join(' ') + ' }'});
    }
    if (!rawId) {
      const point = selected.openEnd - (/\/\s*>$/.test(rawTag) ? rawTag.length - rawTag.lastIndexOf('/') : 1);
      changes.push({location: 'html', start: point, end: point, text: ' id="' + id + '"'});
    }
    for (const location of ['html', 'css']) {
      let text = location === 'html' ? html : css;
      for (const change of changes.filter(item => item.location === location).sort((a, b) => b.start - a.start)) {
        text = text.slice(0, change.start) + change.text + text.slice(change.end);
      }
      if (location === 'html') html = text; else css = text;
    }
    return {html, css};
  }
  return Object.freeze({edit});
})();
