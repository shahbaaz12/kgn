// Inert source lookup. Offsets refer to the original JavaScript (UTF-16) strings.
const StudioLayerSource = (() => {
  const invalid = () => { throw new Error('Ambiguous or unsupported source'); };
  const space = char => /[\t\n\f\r ]/.test(char || '');
  function decoded(value) {
    if (!value.includes('&')) return value;
    // Decode the browser's complete character-reference set as text only.
    // A sentinel keeps leading whitespace, and no literal tag can reach the parser.
    const text = 'x' + value.replaceAll('<', '&lt;');
    return new DOMParser().parseFromString(text, 'text/html').body.textContent.slice(1);
  }
  // CSS can change a div's layout kind. All three kinds still follow source order.
  const family = kind => ['Horizontal','Vertical','Grid'].includes(kind) ? 'Layout' : kind;
  const aliases = {
    button:'Button', textarea:'TextArea', select:'ComboBox', progress:'ProgressBar', img:'Image',
    canvas:'Canvas', table:'TableView', ul:'ListView', ol:'ListView', fieldset:'Panel', hr:'Separator',
    'native-webview':'WebView', 'native-open-file-dialog':'OpenFile', 'native-save-file-dialog':'SaveFile'
  };
  function kind({tag, attrs}) {
    if (Object.hasOwn(aliases, tag)) return aliases[tag];
    if (tag.startsWith('native-')) {
      return family(tag.slice(7).replace(/(^|-)(\w)/g, (_, dash, letter) => letter.toUpperCase()));
    }
    if (tag === 'input') {
      const type = attrs.type?.toLowerCase();
      if (type === 'checkbox') return attrs.role === 'switch' ? 'Toggle' : 'Checkbox';
      return ({password:'PasswordBox', radio:'RadioButton', range:'Slider', date:'DatePicker',
        color:'ColorPicker', button:'Button', submit:'Button', reset:'Button'})[type] || 'TextBox';
    }
    if (/^(p|label|span|h[1-6]|output|small)$/.test(tag)) return 'Label';
    if (tag === 'div' && 'contenteditable' in attrs) return 'RichTextEditor';
    if (/^(body|div|section|article|main|footer|header|form|nav|aside)$/.test(tag)) return 'Layout';
  }

  function locate(html, root, node, nodes) {
    const tree = [];
    function visit(item) {
      tree.push(item);
      item.children.forEach(visit);
    }
    visit(root);
    if (!node || !tree.includes(node)) return null;
    if (node === root) return nodes.find(item => item.tag === 'native-window');
    if (node.attrs.id) {
      const matches = nodes.filter(item => decoded(item.attrs.id || '') === node.attrs.id);
      return matches.length === 1 ? matches[0] : null;
    }

    // Without an authored ID, require a one-to-one match on the compiler's line.
    const type = family(node.kind);
    let start = 0;
    for (let line = 1; line < node.line; line++) {
      start = html.indexOf('\n', start) + 1;
      if (!start) return null;
    }
    const end = html.indexOf('\n', start);
    const candidates = nodes.filter(item => item.start >= start && (end < 0 || item.start < end)
      && !('id' in item.attrs) && !('hidden' in item.attrs) && kind(item) === type);
    const peers = tree.filter(item => !item.attrs.id && item.line === node.line && family(item.kind) === type);
    if (!candidates.length || candidates.length !== peers.length) return null;
    const selected = candidates[peers.indexOf(node)];
    if (['Label','Button','TextArea'].includes(node.kind)) {
      let content = html.slice(selected.openEnd, selected.closeStart);
      if (selected.tag !== 'textarea') content = content.replace(/<!--[\s\S]*?-->/g, '');
      const text = 'value' in selected.attrs ? decoded(selected.attrs.value) : decoded(content).trim();
      if (text !== node.text) return null;
    }
    return selected;
  }
  function canChangeDirection(html, root, node) {
    try {
      const {nodes} = StudioInsert.scan(html, {lookup:true});
      const selected = locate(html, root, node, nodes);
      // Explicit native-horizontal/vertical tags fix the layout direction.
      return !!selected && !selected.tag.startsWith('native-') && kind(selected) === 'Layout';
    } catch (_) { return false; }
  }
  function attributeRanges(html, selected) {
    const opening = html.slice(selected.start, selected.openEnd), attrs = new Map();
    const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g;
    pattern.lastIndex = opening.match(/^<\s*[\w-]+/)[0].length;
    for (const match of opening.matchAll(pattern)) {
      const name = match[1].toLowerCase();
      if (attrs.has(name)) invalid();
      const start = selected.start + match.index;
      attrs.set(name, {start, end:start + match[0].length});
    }
    return attrs;
  }
  function commentEnd(text, index) {
    const end = text.indexOf('*/',index+2); if (end < 0) invalid(); return end+2;
  }
  // Guard Forge's selector subset; the browser handles matching on a detached,
  // inert chain containing only authored tag/id/class (no markup, URLs or text).
  const ident = '[a-zA-Z_\\u0080-\\uffff-][\\w\\u0080-\\uffff-]*';
  const compound = `(?:(?:${ident}|\\*)(?:[.#]${ident})*|(?:[.#]${ident})+)`;
  const selectorList = new RegExp(`^${compound}(?:(?:\\s*>\\s*|\\s+)${compound})*(?:\\s*,\\s*${compound}(?:(?:\\s*>\\s*|\\s+)${compound})*)*$`);
  function chain(selected) {
    const document = globalThis.document.implementation.createHTMLDocument(''), ancestors = [];
    for (let item = selected; item?.tag; item = item.parent) ancestors.push(item);
    let element;
    for (const item of ancestors.reverse()) {
      if (!/^[a-z][\w-]*$/i.test(item.tag)) invalid();
      const child = document.createElement(item.tag);
      if (item.attrs.id) child.id = decoded(item.attrs.id);
      if (item.attrs.class) child.className = decoded(item.attrs.class);
      if (element) element.appendChild(child);
      element = child;
    }
    return element;
  }
  function blocks(text, offset, element) {
    const ranges = []; let position = 0;
    while (position < text.length) {
      while (space(text[position]) || text.startsWith('/*',position)) position = text.startsWith('/*',position) ? commentEnd(text,position) : position+1;
      if (position === text.length) break;
      const start = position; let quote = '', depth = 0, open = -1;
      for (; position < text.length; position++) {
        const char = text[position];
        if (quote) {if (char === '\\') position++; else if (char === quote) quote = ''; continue;}
        if (text.startsWith('/*',position)) {position = commentEnd(text,position)-1; continue;}
        if (char === '"' || char === "'") {quote = char; continue;}
        if (char === '\\') {position++; continue;}
        if (char === '{') {if (!depth) open = position; depth++;}
        else if (char === '}') {if (!depth) invalid(); if (!--depth) break;}
        else if (char === ';' && !depth && text[start] === '@') break;
      }
      if (position === text.length || quote || depth) invalid();
      if (open >= 0 && text[start] !== '@') {
        const selector = text.slice(start,open), clean = selector.replace(/\/\*[\s\S]*?\*\//g,'')
          .replace(/\\(?:[\da-f]{1,6}(?:\r\n|[ \t\r\n\f])?|[^\r\n\f\da-f])/gi,'a').trim();
        let match = false;
        try {match = clean.length <= 4096 && selectorList.test(clean) && element.matches(selector);} catch (_) {}
        if (match) ranges.push({start:offset+start,end:offset+position+1, individual:/^#[\w-]+$/.test(clean)});
      }
      position++;
    }
    return ranges;
  }
  function ranges(language, source, root, node) {
    try {
      if (!['html','css','embedded'].includes(language) || typeof source?.html !== 'string' || typeof source.css !== 'string') return [];
      const {nodes} = StudioInsert.scan(source.html, {lookup:true});
      const selected = locate(source.html, root, node, nodes);
      if (!selected) return [];
      const attrs = attributeRanges(source.html, selected);
      if (language === 'html') return [{start:selected.start,end:selected.end}];
      const element = chain(selected);
      const result = language === 'css' ? blocks(source.css,0,element) : nodes
        .filter(item => item.tag === 'style')
        .flatMap(item => blocks(source.html.slice(item.openEnd,item.closeStart),item.openEnd,element));
      if (language === 'embedded' && attrs.has('style')) {
        result.push({...attrs.get('style'), individual:true});
        result.sort((a,b) => a.start-b.start);
      }
      const primary = result.filter(item => item.individual).at(-1) || result[0];
      return result.map(({start,end}) => ({start,end,...(start === primary?.start ? {primary:true} : {})}));
    } catch (_) {return [];}
  }
  return Object.freeze({ranges,canChangeDirection});
})();
