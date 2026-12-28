// Edit only the chosen split's opening tag; authored children and CSS stay intact.
const StudioSplitSource = (() => {
  const numbers = ['divider','min-first','max-first','min-second','max-second'];
  const booleans = ['vertical','remember','disabled'];
  const fail = text => { throw new Error(text + ' Open the HTML source to resolve it.'); };
  const bool = (attrs,name) => Object.hasOwn(attrs,name) && !['false','0'].includes(String(attrs[name]).toLowerCase());
  function read(node) {
    if (node?.kind !== 'SplitView') fail('Select a split view');
    const attrs = node.attrs || {}, result = Object.fromEntries(booleans.map(name=>[name,bool(attrs,name)]));
    for (const name of numbers) {
      const value = attrs[name];
      result[name] = value === undefined ? (name === 'divider' ? 110 : null) : Number(String(value).replace(/px$/i,''));
    }
    return result;
  }
  function allocation(axis,preferred,settings) {
    axis = Math.max(0,Math.floor(axis));
    const gap = Math.min(6,axis), available = axis-gap;
    const a = settings['min-first'] ?? 0, b = settings['min-second'] ?? 0;
    const A = settings['max-first'] ?? Infinity, B = settings['max-second'] ?? Infinity;
    let first,second,min,max;
    if (available < a+b) {
      first = Math.floor(available*a/(a+b)); second = available-first; min = max = first;
    } else if (available > A+B) {
      min = a; max = A;
      first = Math.round(Math.max(min,Math.min(max,preferred))); second = Math.min(available-first,B);
    } else {
      min = Math.max(a,available-B,0); max = Math.min(A,available-b,available);
      first = Math.round(Math.max(min,Math.min(max,preferred))); second = available-first;
    }
    return {first,second,gap,min,max};
  }
  function edit(source,root,node,patch) {
    if (!source || typeof source.html !== 'string' || typeof source.css !== 'string') throw new TypeError('Split source needs HTML and CSS strings.');
    const compiled = [];
    (function visit(item){if(item){compiled.push(item);item.children.forEach(visit);}})(root);
    if (!compiled.includes(node)) fail('Compile and select the current split again');
    const old = read(node), next = {...old,...patch};
    for (const [name,value] of Object.entries(patch)) {
      if (booleans.includes(name)) { if (typeof value !== 'boolean') fail('Use a boolean for ' + name); }
      else if (numbers.includes(name)) {
        if (value === null && name !== 'divider') continue;
        if (!Number.isInteger(value) || value < 0 || value > 32767) fail('Use a whole pixel value from 0 to 32767 for ' + name);
      } else fail('Unknown split property ' + name);
    }
    for (const pane of ['first','second']) {
      if ((next['min-'+pane] ?? 0) > (next['max-'+pane] ?? Infinity)) fail('Minimum ' + pane + ' size must not exceed its maximum');
    }
    const parsed = StudioInsert.scan(source.html);
    const hits = parsed.nodes.filter(item => item.tag === 'native-split-view' &&
      (node.attrs.id ? item.attrs.id === node.attrs.id : source.html.slice(0,item.start).split('\n').length === node.line));
    if (hits.length !== 1 || source.html.slice(0,hits[0].start).split('\n').length !== node.line) fail('Give this split a unique ID before editing');
    const selected = hits[0], opening = source.html.slice(selected.start,selected.openEnd);
    const tokens = new Map(), pattern = /([^\s=/>]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g;
    pattern.lastIndex = opening.match(/^<\s*[\w-]+/)[0].length;
    for (let match;(match=pattern.exec(opening));) {
      const name = match[1].toLowerCase();
      if (tokens.has(name)) fail('Remove duplicate ' + name + ' attributes before editing');
      tokens.set(name,{start:match.index,end:pattern.lastIndex});
    }
    const changes = [], added = [];
    for (const [name,value] of Object.entries(patch)) {
      if (value === old[name]) continue;
      const text = value === null || value === false ? '' : value === true ? name : name + '="' + value + '"';
      const token = tokens.get(name);
      if (token) changes.push({...token,text});
      else if (text) added.push(text);
    }
    if (added.length) {
      const end = opening.search(/\/?\s*>$/);
      changes.push({start:end,end,text:' ' + added.join(' ')});
    }
    let text = opening;
    for (const change of changes.sort((a,b)=>b.start-a.start)) text = text.slice(0,change.start)+change.text+text.slice(change.end);
    return {html:source.html.slice(0,selected.start)+text+source.html.slice(selected.openEnd),css:source.css};
  }
  return Object.freeze({read,edit,allocation});
})();
