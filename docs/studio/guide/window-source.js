// Source-only window edits. Call with the current compiler root and preflight
// the returned pair before committing it to history. No DOM or network access.
const StudioWindow = (() => {
  const fail = message => { throw new Error(message + ' Open the HTML/CSS source to resolve it.'); };
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  function read(root) {
    if (!root || root.kind !== 'Window') fail('Compile a valid window before editing');
    const size = axis => {
      const length = root.style?.[axis];
      if (length == null) return axis === 'width' ? 800 : 560;
      if (!Number.isInteger(length.Px)) fail('The window needs a pixel ' + axis);
      return length.Px;
    };
    return {title: root.text, width: size('width'), height: size('height'),
      defaultWidth: root.style?.width == null, defaultHeight: root.style?.height == null};
  }

  // Retain offsets in the original text; never reserialize authored markup.
  function scan(html) {
    const nodes = [], stack = [];
    const voids = new Set(['input','img','hr','br','meta','link','base','area','embed','wbr','source']);
    let position = 0;
    while (position < html.length) {
      const start = html.indexOf('<', position);
      if (start < 0) break;
      if (html.startsWith('<!--', start)) {
        const close = html.indexOf('-->', start + 4);
        if (close < 0) fail('Finish the HTML comment before editing');
        position = close + 3; continue;
      }
      let end = start + 1, quote = '';
      for (; end < html.length; end++) {
        const c = html[end];
        if (quote) { if (c === quote) quote = ''; }
        else if (c === '"' || c === "'") quote = c;
        else if (c === '>') break;
      }
      if (end === html.length) fail('Finish the HTML tag before editing');
      position = end + 1;
      const raw = html.slice(start, position);
      if (/^<!doctype\b/i.test(raw)) continue;
      const tag = raw.match(/^<\s*(\/?)\s*([\w-]+)/);
      if (!tag) fail('The HTML source location is ambiguous');
      const name = tag[2].toLowerCase();
      if (tag[1]) {
        if (stack.pop()?.tag !== name) fail('Close HTML tags in order before editing');
        continue;
      }
      const attrs = {};
      const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
      pattern.lastIndex = tag[0].length;
      for (let match; (match = pattern.exec(raw));) {
        const key = match[1].toLowerCase();
        if (own(attrs, key)) fail('Remove the duplicate ' + key + ' attribute before editing');
        attrs[key] = {value: match[2] ?? match[3] ?? match[4] ?? '',
          start: start + match.index, end: start + pattern.lastIndex};
      }
      const node = {tag: name, start, end: position, attrs, parent: stack.at(-1)};
      nodes.push(node);
      if (['style','script','title','textarea'].includes(name)) {
        const close = new RegExp('</' + name + '\\s*>', 'ig');
        close.lastIndex = position;
        const found = close.exec(html);
        if (!found) fail('Close the ' + name + ' element before editing');
        node.content = html.slice(position, found.index);
        position = close.lastIndex;
      } else if (!voids.has(name) && !/\/\s*>$/.test(raw)) stack.push(node);
    }
    if (stack.length) fail('Close HTML tags before editing');
    return nodes;
  }

  // Mask comments and strings while preserving offsets. Reject constructs whose
  // cascade cannot be reasoned about using the shipped compiler's selector set.
  function mask(css) {
    let result = '', quote = '', comment = false;
    for (let i = 0; i < css.length; i++) {
      const c = css[i], next = css[i + 1];
      if (comment) {
        if (c === '*' && next === '/') { result += '  '; i++; comment = false; }
        else result += ' ';
      } else if (quote) {
        if (c === '\\') { result += '  '; i++; }
        else { result += ' '; if (c === quote) quote = ''; }
      } else if (c === '/' && next === '*') { result += '  '; i++; comment = true; }
      else if (c === '"' || c === "'") { quote = c; result += ' '; }
      else result += c;
    }
    if (quote || comment) fail('Finish the CSS string or comment before editing');
    return result;
  }
  function rules(css) {
    const clean = mask(css), result = [];
    let position = 0;
    while (position < clean.length) {
      if (!clean.slice(position).trim()) break;
      const open = clean.indexOf('{', position), close = clean.indexOf('}', open + 1);
      if (open < 0 || close < 0 || clean.slice(open + 1, close).includes('{')) fail('Simplify the nested or unfinished CSS rule before resizing');
      const selector = clean.slice(position, open).trim();
      if (!selector || /[^\w\s#.*>,\-]/.test(selector)) fail('Simplify the unsupported or escaped CSS selector before resizing');
      result.push({selector, body: clean.slice(open + 1, close), start:open + 1, end:close});
      position = close + 1;
    }
    return result;
  }
  function edit(source, root, patch) {
    if (!source || typeof source.html !== 'string' || typeof source.css !== 'string') throw new TypeError('Window source needs HTML and CSS strings.');
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new TypeError('Window patch needs title, width or height.');
    for (const key of Object.keys(patch)) {
      if (!['title','width','height'].includes(key)) throw new TypeError('Unknown window property: ' + key);
      if (key === 'title') {
        if (typeof patch.title !== 'string' || /[\u0000\r]/.test(patch.title)) throw new TypeError('Use a text title without NUL or carriage returns.');
      } else if (!Number.isInteger(patch[key]) || patch[key] < 1 || patch[key] > 32767) {
        throw new RangeError('Window ' + key + ' must be a whole number from 1 to 32767.');
      }
    }
    const current = read(root);
    const changes = Object.keys(patch).filter(key => patch[key] !== current[key]);
    if (!changes.length) return {html: source.html, css: source.css};
    const nodes = scan(source.html), windows = nodes.filter(node => node.tag === 'native-window');
    if (windows.length > 1) fail('Choose a document with exactly one root native-window');
    let node = windows[0], html = source.html, css = source.css;
    const dimensions = changes.filter(key => key !== 'title');
    const sheets = nodes.filter(item => item.tag === 'style').map(item => item.content).concat(css);
    let parsed = dimensions.length ? nodes.filter(item => item.tag === 'style').flatMap(item =>
      rules(item.content).map(rule => ({...rule, source:'html', offset:item.end})))
      .concat(rules(css).map(rule => ({...rule,source:'css',offset:0}))) : [];
    if (!node) {
      if (nodes.some(item => ['html','body','head'].includes(item.tag))) fail('Add an explicit native-window inside the document before editing its properties');
      if (sheets.some(sheet => /native-window|\*/i.test(mask(sheet).replace(/\{[^{}]*\}/g, '')))) fail('Add an explicit native-window and review window/universal selectors before wrapping this fragment');
      const newline = html.includes('\r\n') ? '\r\n' : '\n';
      // The existing fragment stays byte-for-byte inside its new window.
      html = '<native-window title="' + escape(current.title) + '">' + newline + html + newline + '</native-window>';
      node = scan(html)[0];
      parsed = dimensions.length ? scan(html).filter(item => item.tag === 'style').flatMap(item =>
        rules(item.content).map(rule => ({...rule,source:'html',offset:item.end})))
        .concat(rules(css).map(rule => ({...rule,source:'css',offset:0}))) : [];
    } else {
      if (node.parent && !['html','body'].includes(node.parent.tag)) fail('Move native-window to the document root before editing');
      // A stale compiler result must not accidentally select another source node.
      const line = source.html.slice(0, node.start).split('\n').length;
      if (line !== root.line || (root.attrs?.id ?? '') !== (node.attrs.id?.value ?? '')) fail('Compile the current source again before editing this window');
    }
    if (changes.includes('title') && own(node.attrs, 'value')) fail('Remove the window value attribute so title controls its caption');
    for (const axis of dimensions) {
      if (node.attrs.style && new RegExp('(?:^|;)\\s*' + axis + '\\s*:', 'i').test(mask(root.attrs?.style ?? node.attrs.style.value))) {
        fail('Edit the inline ' + axis + ' declaration directly, or move it to a stylesheet before resizing');
      }
    }
    const edits = [], cssEdits = [];
    function attribute(key, value) {
      const old = node.attrs[key];
      if (old) edits.push({start: old.start, end: old.end, text: key + '="' + escape(value) + '"'});
      else edits.push({start: node.end - (html[node.end - 2] === '/' ? 2 : 1),
        end: node.end - (html[node.end - 2] === '/' ? 2 : 1), text: ' ' + key + '="' + escape(value) + '"'});
    }
    if (changes.includes('title')) attribute('title', patch.title);
    if (dimensions.length) {
      const allNodes = scan(html);
      if (allNodes.some(item => ['id','class'].some(key => /&/.test(item.attrs[key]?.value || '')))) {
        fail('Use literal ID and class names before resizing the window');
      }
      if (parsed.some(rule => rule.body.includes('\\'))) fail('Simplify escaped CSS declarations before resizing');
      function selectors(rule) {
        return rule.selector.split(',').map(selector => {
          selector = selector.trim();
          if (!/^(?:[a-zA-Z_][\w-]*|\*)?(?:[.#][a-zA-Z_][\w-]*)*$/.test(selector) || !selector) {
            // Unrelated complex rules remain intact; a dimension declaration
            // could affect the root through ancestors, so require a source edit.
            if (/(?:^|;)\s*(?:width|height)\s*:/i.test(rule.body)) fail('Simplify complex sizing selectors before resizing the window');
            return null;
          }
          const tag = selector.match(/^[\w-]+/)?.[0]?.toLowerCase();
          const ids = [...selector.matchAll(/#([\w-]+)/g)].map(match => match[1]);
          const classes = [...selector.matchAll(/\.([\w-]+)/g)].map(match => match[1]);
          return {rank:[ids.length,classes.length,tag ? 1 : 0], matches:item =>
            (!tag || item.tag === tag) && ids.every(id => item.attrs.id?.value === id) &&
            classes.every(name => (item.attrs.class?.value || '').split(/\s+/).includes(name))};
        }).filter(Boolean);
      }
      const rankCompare = (a,b) => { for (let i=0;i<a.length;i++) if (a[i] !== b[i]) return a[i]-b[i]; return 0; };
      const matching = parsed.map(rule => {
        const groups = selectors(rule), hits = groups.filter(group => group.matches(node));
        return {...rule, rank:hits.map(group => group.rank).sort(rankCompare).at(-1),
          shared:allNodes.some(item => item.start !== node.start && groups.some(group => group.matches(item)))};
      }).filter(rule => rule.rank);
      const additions = new Map(), scoped = [];
      function change(rule, start, end, text) {
        (rule.source === 'html' ? edits : cssEdits).push({start:rule.offset + start,end:rule.offset + end,text});
      }
      for (const axis of dimensions) {
        let winner;
        for (const rule of matching) {
          const declarations = new RegExp('(?:^|;)\\s*' + axis + '\\s*:\\s*([^;]+)', 'gi');
          for (let match; (match = declarations.exec(rule.body));) {
            const value = match[1], important = /!\s*important\s*$/i.test(value);
            const rank = [important ? 1 : 0,...rule.rank];
            const candidate = {rule,value,rank,start:rule.start + match.index + match[0].length - value.length};
            if (!winner || rankCompare(rank,winner.rank) >= 0) winner = candidate;
          }
        }
        if (winner && !winner.rule.shared) {
          // Keep comments, whitespace and !important around the numeric token.
          const value = winner.value.match(/^([+]?\d+)(?:px)?\b/i);
          if (!value) fail('Use a literal pixel ' + axis + ' before resizing');
          change(winner.rule,winner.start,winner.start + value[0].length,patch[axis] + (value[0].endsWith('px') ? 'px' : ''));
        } else if (winner) {
          // A single ID scope can beat type/class styles. Higher specificity
          // authored shared rules require an explicit source decision.
          if (winner.rank[1] > 0) fail('Split the shared ID sizing rule into a unique window rule before resizing');
          scoped.push({axis,important:!!winner.rank[0]});
        } else if (node.attrs[axis]) attribute(axis,String(patch[axis]));
        else {
          const safe = matching.filter(rule => !rule.shared).at(-1);
          if (safe) {
            if (!additions.has(safe)) additions.set(safe,[]);
            additions.get(safe).push(axis + ': ' + patch[axis] + 'px;');
          } else if (!matching.length) attribute(axis,String(patch[axis]));
          else scoped.push({axis,important:false});
        }
      }
      const newline = html.includes('\r\n') ? '\r\n' : '\n';
      for (const [rule,declarations] of additions) {
        const body = (rule.source === 'html' ? html : css).slice(rule.offset + rule.start,rule.offset + rule.end);
        const trailing = body.match(/\s*$/)[0];
        const point = rule.end - trailing.length;
        const separator = body.trim() && !body.trimEnd().endsWith(';') ? ';' : '';
        const indent = body.match(/(?:\r?\n)([\t ]+)\S/)?.[1] || '  ';
        change(rule,point,point,separator + (body.includes('\n') ? newline + indent + declarations.join(newline + indent) : ' ' + declarations.join(' ')));
      }
      if (scoped.length) {
        let id = node.attrs.id?.value;
        if (id && (!/^[a-zA-Z_][\w-]*$/.test(id) || allNodes.filter(item => item.attrs.id?.value === id).length !== 1)) fail('Give the window a plain unique ID before resizing');
        if (!id) {
          const occupied = html + '\n' + sheets.join('\n');
          let index = 1;
          do { id = 'studio-window-' + index++; } while (occupied.includes(id) || occupied.includes(id.replaceAll('-', '_')));
          attribute('id',id);
        }
        const text = (css ? newline + newline : '') + '#' + id + ' {' + newline + scoped.map(({axis,important}) =>
          '  ' + axis + ': ' + patch[axis] + 'px' + (important ? ' !important' : '') + ';').join(newline) + newline + '}';
        cssEdits.push({start:css.length,end:css.length,text});
      }
    }
    for (const change of cssEdits.sort((a,b) => b.start-a.start)) css = css.slice(0,change.start) + change.text + css.slice(change.end);
    for (const change of edits.sort((a, b) => b.start - a.start)) html = html.slice(0, change.start) + change.text + html.slice(change.end);
    return {html, css};
  }
  return Object.freeze({read, edit});
})();
