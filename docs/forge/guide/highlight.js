// A small source lexer for the offline guide. Never parse the user's markup as DOM.
(() => {
  'use strict';

  function html(source, paint) {
    const text = /<!--[\s\S]*?(?:-->|$)|<!doctype\b[^>]*>?|<\/?[a-z][\w:.-]*|&(?:#(?:x[\da-f]+|\d+)|\w+);/gi;
    const tag = /\/?>|=|"[^"]*"?|'[^']*'?|(?:[^\s"<>'=/]|\/(?!>))+/g;
    let inside = false, value = false, cursor = 0;
    while (cursor < source.length) {
      const pattern = inside ? tag : text;
      pattern.lastIndex = cursor;
      const match = pattern.exec(source);
      if (!match) break;
      cursor = pattern.lastIndex;
      const word = match[0];
      let kind;
      if (!inside) {
        if (word.startsWith('<!--')) kind = 'comment';
        else if (word.startsWith('<!')) kind = 'keyword';
        else if (word.startsWith('&')) kind = 'number';
        else { inside = true; kind = 'name'; }
      } else if (word === '=') {
        value = true;
        continue;
      } else if (word === '>' || word === '/>') {
        inside = false;
        kind = 'name';
      } else {
        kind = value || /^["']/.test(word) ? 'string' : 'attr';
      }
      value = false;
      if (!paint(match.index, cursor, kind)) break;
    }
  }

  function css(source, paint) {
    const pattern = /\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\])*"?|'(?:\\[\s\S]|[^'\\])*'?|[{};:]|!important\b|@[a-z-]+|[+-]?(?:\d*\.)?\d+(?:[a-z]+|%)?|#[\w-]+|\.?[-a-z_][\w-]*/gi;
    let inRule = false, value = false;
    for (const {0: word, index} of source.matchAll(pattern)) {
      const end = index + word.length;
      let kind;
      if (word === '{' || word === '}') { inRule = word === '{'; value = false; continue; }
      if (word === ';' || word === ':') { value = inRule && word === ':'; continue; }
      if (word.startsWith('/*')) kind = 'comment';
      else if (/^["']/.test(word)) kind = 'string';
      else if (/^[@!]/.test(word)) kind = 'keyword';
      else if (/^[+-]?\.?\d/.test(word) || (value && word.startsWith('#'))) kind = 'number';
      else if (!inRule) kind = /^[.#]/.test(word) ? 'type' : 'name';
      else if (!value) kind = 'attr';
      else kind = source[end] === '(' ? 'name' : 'string';
      if (!paint(index, end, kind)) break;
    }
  }

  const keywords = new Set(('as async await break const continue crate dyn else enum extern false fn for if impl in ' +
    'let loop match mod move mut pub ref return self static struct super trait true type unsafe use where while yield').split(' '));
  const types = /^(?:[A-Z]|(?:[iu](?:8|16|32|64|128|size)|f32|f64|bool|char|str)$)/;
  function rust(source, paint) {
    // Match a raw string's closing delimiter with exactly the opening hash count.
    const pattern = /\/\/[^\r\n]*|\/\*|[bc]?r(#{0,255})"[\s\S]*?(?:"\1|$)|[bc]?"(?:\\[\s\S]|[^"\\])*"?|b?'(?:\\(?:u\{[\da-fA-F_]+\}|x[\da-fA-F]{2}|.)|[^'\\\r\n])'|'\w+|#!?\[[\w:]+|(?:0x[\da-fA-F_]+|0b[01_]+|0o[0-7_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d[\d_]*)?)(?:[iu](?:8|16|32|64|128|size)|f32|f64)?|(?:r#)?[a-zA-Z_]\w*(?:!(?!=))?/gu;
    let match;
    while ((match = pattern.exec(source))) {
      const word = match[0];
      let kind;
      if (word === '/*') {
        // Rust permits nested block comments.
        const edge = /\/\*|\*\//g;
        edge.lastIndex = pattern.lastIndex;
        let depth = 1, marker;
        while (depth && (marker = edge.exec(source))) depth += marker[0] === '/*' ? 1 : -1;
        pattern.lastIndex = depth ? source.length : edge.lastIndex;
        kind = 'comment';
      } else if (word.startsWith('//')) kind = 'comment';
      else if (word.includes('"') || word.endsWith("'")) kind = 'string';
      else if (word[0] === "'" || word[0] === '#') kind = 'attr';
      else if (/^\d/.test(word)) kind = 'number';
      else if (word.endsWith('!')) kind = 'macro';
      else if (keywords.has(word)) kind = 'keyword';
      else if (types.test(word)) kind = 'type';
      else if (source[pattern.lastIndex] === '(' || source.startsWith('::', pattern.lastIndex) ||
               source.startsWith('fn ', match.index - 3)) kind = 'name';
      else continue;
      if (!paint(match.index, pattern.lastIndex, kind)) break;
    }
  }

  function javascript(source, paint) {
    const tokens = /\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|\b(?:const|let|function|return|new|if|else|true|false|undefined)\b|[A-Za-z_$][\w$]*(?=\()|\b[A-Z][\w$]*|\b\d+\b/g;
    for (const {0: word, index} of source.matchAll(tokens)) {
      const kind = word.startsWith('//') ? 'comment' : /^['"]/.test(word) ? 'string' :
        /^\d/.test(word) ? 'number' : /^[A-Z]/.test(word) ? 'type' :
        source[index + word.length] === '(' ? 'name' : 'keyword';
      if (!paint(index, index + word.length, kind)) break;
    }
  }

  function command(source, paint, lang) {
    const pattern = lang === 'toml'
      ? /#[^\r\n]*|"(?:\\.|[^"\\\r\n])*"?|'[^'\r\n]*'?|\[[\w.-]+\]|[\w.-]+(?=\s*=)|\b(?:true|false|\d+)\b/g
      : /#[^\r\n]*|"(?:\\.|[^"\\\r\n])*"?|'[^'\r\n]*'?|(?:^|(?<=\s))--?[\w-]*|^[a-z][\w.-]*/gim;
    for (const {0: word, index} of source.matchAll(pattern)) {
      const kind = word[0] === '#' ? 'comment' : /^["']/.test(word) ? 'string' :
        word[0] === '-' ? 'attr' : /^\d/.test(word) ? 'number' : 'name';
      if (!paint(index, index + word.length, kind)) break;
    }
  }

  const lexers = {html, css, rust, javascript, toml:command, shell:command};
  window.forgeHighlight = (code, source = code.textContent) => {
    const lang = code.dataset.lang;
    if (!Object.hasOwn(lexers, lang)) {
      code.textContent = source;
      return;
    }
    const fragment = document.createDocumentFragment();
    let last = 0, count = 0;
    lexers[lang](source, (start, end, kind) => {
      if (start > last) fragment.append(source.slice(last, start));
      const span = document.createElement('span');
      span.className = kind;
      span.textContent = source.slice(start, end);
      fragment.append(span);
      last = end;
      // Generated Rust can be many times larger than the input. Keep the rest copyable.
      return ++count < 20000;
    }, lang);
    if (last < source.length) fragment.append(source.slice(last));
    code.replaceChildren(fragment);
  };
})();
