// Pure local structure edits; callers compile the pair before committing history.
const StudioStructure = (() => {
  const fail = message => { throw new Error(message + ' Check the HTML/CSS source.'); };
  const normalize = id => id.replaceAll('-', '_');
  const containers = new Set(['Window','Horizontal','Vertical','Grid','Panel','TabView','ScrollView','SplitView']);
  const references = new Set(['for','aria-labelledby','aria-describedby','aria-controls']);
  const reserved = new Set(('as break const continue crate else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while async await dyn abstract become box do final macro override priv typeof unsized virtual yield try gen union _ ui app AppUi NativeAction Some None Ok Err window').split(' '));
  const escaped = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  function apply(text, edits) {
    for (const edit of edits.sort((a,b) => b.start-a.start)) text = text.slice(0,edit.start) + edit.text + text.slice(edit.end);
    return text;
  }
  function model(source, root) {
    if (!source || typeof source.html !== 'string' || typeof source.css !== 'string' || root?.kind !== 'Window') fail('Compile the current document before changing its structure');
    const parsed = StudioInsert.scan(source.html), compiled = [];
    (function visit(item,parent) { compiled.push({item,parent}); for (const child of item.children) visit(child,item); })(root,null);
    const windows = parsed.nodes.filter(node => node.tag === 'native-window');
    if (windows.length !== 1) fail('Add exactly one explicit native-window before changing structure');
    const mapping = new Map(), used = new Set();
    mapping.set(root,windows[0]); used.add(windows[0]);
    const kindTags = {Horizontal:['native-horizontal'],Vertical:['native-vertical'],Grid:['native-grid'],Panel:['native-panel','fieldset'],Button:['native-button','button','input'],Label:['native-label','label','p','span','h1','h2','h3','h4','h5','h6','output','small'],TextBox:['input'],Checkbox:['native-checkbox','input']};
    for (const {item} of compiled.slice(1)) {
      let found;
      if (item.attrs.id) {
        const hits = parsed.nodes.filter(node => node.attrs.id && normalize(node.attrs.id) === item.id);
        if (hits.length === 1) found = hits[0];
      } else {
        const hits = parsed.nodes.filter(node => !used.has(node) && !node.attrs.id &&
          source.html.slice(0,node.start).split('\n').length === item.line &&
          (node.tag === 'native-' + item.kind.replace(/[A-Z]/g,(c,i) => (i ? '-' : '') + c.toLowerCase()) ||
            kindTags[item.kind]?.includes(node.tag) || (['Horizontal','Vertical','Grid'].includes(item.kind) && ['div','main','section','article','form','aside','nav','header','footer','body'].includes(node.tag))));
        if (hits.length === 1) found = hits[0];
      }
      if (found) { mapping.set(item,found); used.add(found); }
    }
    function get(key) {
      const matches = key === 'window' ? [{item:root,parent:null}] : compiled.filter(value => value.item.id === key);
      if (matches.length !== 1 || !mapping.has(matches[0].item)) fail('Choose an element with a unique ID or source location');
      return {...matches[0], node:mapping.get(matches[0].item)};
    }
    return {parsed,compiled,mapping,get,root};
  }
  function validateId(id) {
    if (typeof id !== 'string' || !/^[a-zA-Z_][\w-]*$/.test(id) || id.startsWith('__') || reserved.has(normalize(id))) fail('Choose a nonreserved ID using letters, numbers, underscores or hyphens');
  }
  function unique(source, base = 'studio-group') {
    let index = 1, id;
    const occupied = (source.html + '\n' + source.css).replaceAll('-','_');
    do { id = base + '-' + index++; } while (occupied.includes(normalize(id)));
    return id;
  }
  function setId(html,node,id) {
    const opening = html.slice(node.start,node.openEnd);
    const range = attributeRange(opening,'id');
    const replacement = range ? opening.slice(0,range.start)+'id="'+escaped(id)+'"'+opening.slice(range.end) : opening.replace(/\s*\/?\s*>$/,ending => ' id="' + escaped(id) + '"' + ending);
    return {start:node.start,end:node.openEnd,text:replacement};
  }
  function attributeRange(opening,key) {
    const pattern=/([^\s=/>]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g;
    pattern.lastIndex=opening.match(/^<\s*[\w-]+/)[0].length;
    let result=null;
    for(let match;(match=pattern.exec(opening));) if(match[1].toLowerCase()===key) {
      if(result)fail('Remove the duplicate '+key+' attribute before editing');
      result={start:match.index,end:pattern.lastIndex};
    }
    return result;
  }
  function cssIds(css, mapping) {
    // Rewrite selector tokens only, never comments, strings, colors or values.
    let output = '', position = 0, selector = true, quote = '', comment = false;
    while (position < css.length) {
      const c = css[position], next = css[position+1];
      if (comment) { output += c; position++; if (c === '*' && next === '/') {output += '/';position++;comment=false;} continue; }
      if (quote) {output += c;position++;if (c === '\\') {output += css[position++] || '';} else if(c === quote) quote='';continue;}
      if (c === '/' && next === '*') {output += '/*';position+=2;comment=true;continue;}
      if (c === '"' || c === "'") {quote=c;output+=c;position++;continue;}
      if (c === '{') selector=false;
      if (c === '}') selector=true;
      if (selector && c === '#') {
        const token = css.slice(position+1).match(/^[\w-]+/)?.[0];
        if (token) {output += '#' + (mapping.get(token) ?? token);position += token.length+1;continue;}
      }
      output+=c;position++;
    }
    if (comment || quote || /\\/.test(css.replace(/\/\*[\s\S]*?\*\//g,''))) fail('Simplify escaped or unfinished CSS before remapping IDs');
    return output;
  }
  function rewrite(html, mapping, ids = true) {
    const nodes = StudioInsert.scan(html).nodes, edits = [];
    for (const node of nodes) {
      if (ids && mapping.has(node.attrs.id)) edits.push(setId(html,node,mapping.get(node.attrs.id)));
      for (const key of references) {
        if (!node.attrs[key]) continue;
        const next = node.attrs[key].replace(/\S+/g,value => {
          if(mapping.has(value))return mapping.get(value);
          const entry=[...mapping].find(([old])=>normalize(old)===normalize(value));
          return entry ? normalize(entry[1]) : value;
        });
        if (next === node.attrs[key]) continue;
        const opening = html.slice(node.start,node.openEnd);
        const match = attributeRange(opening,key);
        if (!match) fail('The reference attribute is ambiguous');
        edits.push({start:node.start+match.start,end:node.start+match.end,text:key + '="' + escaped(next) + '"'});
      }
      if (node.tag === 'style') edits.push({start:node.openEnd,end:node.closeStart,text:cssIds(html.slice(node.openEnd,node.closeStart),mapping)});
    }
    // ID and reference edits share an opening tag: combine them before applying.
    // Rewriting refs separately avoids overlapping full-tag edits.
    const idEdits = edits.filter(edit => nodes.some(node => edit.start === node.start && edit.end === node.openEnd));
    if (idEdits.length && edits.some(edit => idEdits.some(id => edit !== id && edit.start >= id.start && edit.end <= id.end))) {
      const idOnly = apply(html,idEdits);
      return rewrite(idOnly,mapping,false);
    }
    return apply(html,edits);
  }
  function rename(source,root,key,newId) {
    validateId(newId);
    const context=model(source,root), target=context.get(key), old=target.node.attrs.id;
    if (old === newId) return {html:source.html,css:source.css};
    if (context.parsed.nodes.some(node => node !== target.node && node.attrs.id && normalize(node.attrs.id) === normalize(newId))) fail('That ID is already in use');
    if (!old) return {html:apply(source.html,[setId(source.html,target.node,newId)]),css:source.css,firstId:newId};
    const mapping=new Map([[old,newId]]);
    if(normalize(old)!==old) mapping.set(normalize(old),normalize(newId));
    const html=rewrite(source.html,mapping);
    return {html,css:cssIds(source.css,new Map([[old,newId]])),firstId:newId};
  }
  function destination(context,key,index,removing=[]) {
    const parent=context.get(key);
    if (!containers.has(parent.item.kind) || parent.node.end === parent.node.openEnd || 'contenteditable' in parent.node.attrs) fail('Choose an expanded window or layout container');
    const children=parent.item.children.filter(child => !removing.includes(child));
    const at=index === undefined ? children.length : index;
    if (!Number.isInteger(at) || at<0 || at>children.length) fail('Choose a child index inside the destination');
    const before=at<children.length ? context.mapping.get(children[at]) : null;
    if (at<children.length && !before) fail('Give the destination child a unique ID');
    return {parent,children,at,point:before ? before.start : parent.node.closeStart};
  }
  function guardParent(parent,children,added) {
    const kind=parent.item.kind, count=children.length+added.length;
    if (kind === 'SplitView' && ![0,2].includes(count)) fail('A split view must keep exactly two panes');
    if (kind === 'ScrollView' && count>1) fail('A scroll view accepts at most one widget');
    const nonwidgets=new Set(['Window','Horizontal','Vertical','Grid','MenuBar','ContextMenu','Tooltip','OpenFile','SaveFile','ColorDialog','FontDialog','MessageBox']);
    if (kind === 'SplitView' && added.some(item => nonwidgets.has(item.kind) && !['Horizontal','Vertical','Grid'].includes(item.kind))) fail('Choose a layout group or a visible widget for the pane');
    if (['TabView','ScrollView'].includes(kind) && added.some(item => nonwidgets.has(item.kind) || (containers.has(item.kind) && item.children?.length))) fail('This native parent needs individual widgets as children');
  }
  function move(source,root,key,parentKey,index) {
    const context=model(source,root), target=context.get(key);
    if (target.item === root) fail('The root window cannot move');
    const place=destination(context,parentKey,index,target.parent === context.get(parentKey).item ? [target.item] : []);
    for(let node=place.parent.node;node;node=node.parent) if(node === target.node) fail('An element cannot move inside itself or its descendants');
    guardParent(place.parent,place.children,[target.item]);
    if(target.parent !== place.parent.item) guardParent(context.get(target.parent.id),target.parent.children.filter(child=>child!==target.item),[]);
    const siblings=target.parent.children;
    if(target.parent===place.parent.item && siblings.indexOf(target.item)===place.at) return {html:source.html,css:source.css};
    const text=source.html.slice(target.node.start,target.node.end);
    return {html:apply(source.html,[{start:target.node.start,end:target.node.end,text:''},{start:place.point,end:place.point,text}]),css:source.css,firstId:target.node.attrs.id};
  }
  function rulesForClone(css,mapping) {
    let masked='',quote='',comment=false;
    for(let index=0;index<css.length;index++) {
      const c=css[index],next=css[index+1];
      if(comment) {if(c==='*' && next==='/'){masked+='  ';index++;comment=false;}else masked+=' ';}
      else if(quote) {if(c==='\\'){masked+='  ';index++;}else {masked+=' ';if(c===quote)quote='';}}
      else if(c==='/' && next==='*'){masked+='  ';index++;comment=true;}
      else if(c==='"' || c==="'"){quote=c;masked+=' ';}
      else masked+=c;
    }
    if(quote || comment) fail('Finish CSS strings or comments before duplicating');
    let result='',position=0;
    while(masked.slice(position).trim()) {
      const open=masked.indexOf('{',position),close=masked.indexOf('}',open+1);
      if(open<0 || close<0 || masked.slice(open+1,close).includes('{') || masked.slice(position,open).includes('@')) fail('Simplify nested or unfinished styles before duplicating');
      const selectors=[];let start=position;
      for(let end=position;end<=open;end++) if(end===open || masked[end]===',') {
        if([...mapping.keys()].some(id=>new RegExp('#'+id+'(?![\\w-])').test(masked.slice(start,end)))) selectors.push(css.slice(start,end));
        start=end+1;
      }
      if(selectors.length) result+=(result?'\n':'')+cssIds(selectors.join(',')+css.slice(open,close+1),mapping);
      position=close+1;
    }
    return result;
  }
  function duplicate(source,root,key) {
    const context=model(source,root), target=context.get(key);
    if(target.item === root) fail('The root window cannot be duplicated');
    guardParent(context.get(target.parent.id),target.parent.children,[target.item]);
    let text=source.html.slice(target.node.start,target.node.end), nodes=StudioInsert.scan(text).nodes;
    let firstId;
    if(!nodes[0].attrs.id) {
      firstId=unique(source,'studio-copy');
      text=apply(text,[setId(text,nodes[0],firstId)]);
      nodes=StudioInsert.scan(text).nodes;
    }
    const mapping=new Map(); let occupied={...source};
    if(firstId)occupied.html+=' id="'+firstId+'"';
    for(const node of nodes) if(node.attrs.id && node.attrs.id!==firstId) {
      const id=unique(occupied,node.attrs.id+'-copy');mapping.set(node.attrs.id,id);occupied.html+=' id="'+id+'"';
    }
    const fragment=rewrite(text,mapping);
    // Match Forge's cascade order. Rules inside the copied subtree already
    // travel with its HTML, and the CSS editor follows the embedded sheets.
    const sheets=context.parsed.nodes
      .filter(node=>node.tag==='style' && !(node.start>=target.node.start && node.end<=target.node.end))
      .map(node=>source.html.slice(node.openEnd,node.closeStart));
    const extra=[...sheets,source.css].map(css=>rulesForClone(css,mapping)).filter(Boolean).join('\n');
    return {html:apply(source.html,[{start:target.node.end,end:target.node.end,text:fragment}]),css:source.css+(extra?'\n\n'+extra:''),firstId:firstId || mapping.get(nodes[0].attrs.id)};
  }
  function remove(source,root,key,confirmed=false) {
    const context=model(source,root), target=context.get(key);
    if(target.item===root) fail('The root window cannot be deleted');
    guardParent(context.get(target.parent.id),target.parent.children.filter(child=>child!==target.item),[]);
    const ids=new Set(context.parsed.nodes.filter(node=>node.start>=target.node.start && node.end<=target.node.end).flatMap(node=>node.attrs.id?[node.attrs.id,normalize(node.attrs.id)]:[]));
    const dependents=context.parsed.nodes.filter(node=>!(node.start>=target.node.start && node.end<=target.node.end) && [...references].some(key=>node.attrs[key]?.split(/\s+/).some(id=>ids.has(id))));
    const cssReference=[source.css,...context.parsed.nodes.filter(node=>node.tag==='style').map(node=>source.html.slice(node.openEnd,node.closeStart))].some(css=>[...ids].some(id=>new RegExp('#'+id+'(?![\\w-])').test(css)));
    if(!confirmed && (dependents.length || cssReference)) {const error=new Error('This deletion affects ID references or scoped CSS. Confirm deletion to remove dependent tooltips and retain authored CSS.');error.needsConfirmation=true;throw error;}
    if(confirmed && dependents.some(node=>node.tag!=='native-tooltip')) fail('Update the external references before deleting');
    const edits=[target.node,...dependents].map(node=>({start:node.start,end:node.end,text:''}));
    return {html:apply(source.html,edits),css:source.css};
  }
  function wrap(source,root,key,layout,throughKey=key,renderedSize) {
    if(!['Row','Column','Split'].includes(layout)) fail('Choose Row, Column or Split');
    const context=model(source,root), first=context.get(key), last=context.get(throughKey);
    if(first.item===root || first.parent!==last.parent) fail('Choose siblings inside one layout');
    const siblings=first.parent.children,a=siblings.indexOf(first.item),b=siblings.indexOf(last.item);
    if(a<0 || b<a) fail('Choose a contiguous range in source order');
    if(first.parent.kind==='SplitView' && a!==b) fail('Keep exactly two panes when wrapping a split');
    if(['TabView','ScrollView'].includes(first.parent.kind)) fail('Wrap children inside a normal flow layout');
    const split=layout==='Split';
    let attrs='';
    if(split) {
      if (b!==a+1) fail('Choose two adjacent layers for a split');
      const stacked=first.parent.kind!=='Horizontal';
      const authored=first.item.style[stacked?'height':'width']?.Px;
      const initial=authored ?? (renderedSize || 110);
      const divider=Math.max(0,Math.min(32767,Math.round(initial)));
      attrs=(stacked?' vertical':'')+' divider="'+divider+'"';
    }
    const id=unique(source,split?'studio-split':'studio-group');
    const tag=split?'native-split-view':layout==='Row'?'native-horizontal':'native-vertical';
    const text='<'+tag+' id="'+id+'"'+attrs+'>'+source.html.slice(first.node.start,last.node.end)+'</'+tag+'>';
    return {html:apply(source.html,[{start:first.node.start,end:last.node.end,text}]),css:source.css,firstId:id};
  }
  function insert(source,root,html,css,parentKey,index) {
    if(typeof html!=='string' || typeof css!=='string') fail('Insert needs HTML and CSS strings');
    const context=model(source,root), fragment=StudioInsert.scan(html);
    if(fragment.nodes.some(node=>['native-window','html','head','body'].includes(node.tag))) fail('Insert components inside the existing window');
    const occupied=new Set(context.parsed.nodes.filter(node=>node.attrs.id).map(node=>normalize(node.attrs.id)));
    for(const node of fragment.nodes) if(node.attrs.id) {validateId(node.attrs.id);if(occupied.has(normalize(node.attrs.id))) fail('The inserted fragment has a duplicate ID');occupied.add(normalize(node.attrs.id));}
    const place=destination(context,parentKey,index);
    if(place.parent.item.kind==='SplitView') fail('Insert into one of the two pane layouts');
    if(['TabView','ScrollView'].includes(place.parent.item.kind)) fail('Use source for insertion into native tabs or scroll parents');
    if(!fragment.nodes.length && !html.trim()) return {html:source.html,css:source.css+(css?(source.css?'\n\n':'')+css:'')};
    const newline=source.html.includes('\r\n')?'\r\n':'\n';
    const lineStart=source.html.lastIndexOf('\n',place.point-1)+1;
    const leading=source.html.slice(lineStart,place.point);
    const parentLine=source.html.lastIndexOf('\n',place.parent.node.start-1)+1;
    const parentIndent=source.html.slice(parentLine,place.parent.node.start).match(/^[\t ]*/)[0];
    const indent=parentIndent+'  ';
    const text=html.trim().replace(/\r?\n/g,newline+indent);
    const addition=/^[\t ]*$/.test(leading)
      ? indent.slice(leading.length)+text+newline+leading
      : newline+indent+text+newline+(place.point===place.parent.node.closeStart?parentIndent:indent);
    return {html:apply(source.html,[{start:place.point,end:place.point,text:addition}]),css:source.css+(css?(source.css?newline+newline:'')+css:''),firstId:fragment.nodes.find(node=>node.attrs.id)?.attrs.id};
  }
  return Object.freeze({rename,move,duplicate,remove,wrap,insert});
})();
