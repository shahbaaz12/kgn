// Tokenize the guide's small, local examples. Keep the source intact for selection and copying.
const keywords = new Set(('as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self static struct super trait true type unsafe use where while').split(' '));
function highlight(code, source = code.textContent) {
  const language = code.dataset.lang || 'rust';
  const pattern = language === 'shell'
    ? /#[^\n]*|"(?:\\.|[^"\\])*"|'[^']*'|--?[\w-]+|[\w./:]+|[^\s]/g
    : language === 'toml'
    ? /#[^\n]*|"(?:\\.|[^"\\])*"|'[^']*'|[\w.-]+|[^\s]/g
    : /\/\/[^\n]*|\/\*[\s\S]*?\*\/|r(#+)"[\s\S]*?"\1|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])'|0x[\da-fA-F_]+|\b\d[\d_]*(?:\.\d+)?|[a-zA-Z_]\w*!?|::|->|=>|[^\s]/g;
  const fragment = document.createDocumentFragment();
  let cursor = 0;
  for (const {0: token, index} of source.matchAll(pattern)) {
    if (index > cursor) fragment.append(source.slice(cursor, index));
    cursor = index + token.length;
    let kind;
    if (token.startsWith('//') || token.startsWith('/*') || (language !== 'rust' && token.startsWith('#'))) kind = 'comment';
    else if (/^(?:r#*"|"|'.+')/.test(token)) kind = 'string';
    else if (/^\d/.test(token)) kind = 'number';
    else if (language === 'shell') kind = token.startsWith('-') ? 'keyword' :
      (index===0 || source[index-1]==='\n') ? 'function' : 'name';
    else if (language === 'toml' && /^\w/.test(token)) kind = 'function';
    else if (keywords.has(token)) kind = 'keyword';
    else if (token.endsWith('!')) kind = 'macro';
    else if (/^[A-Z]/.test(token)) kind = 'type';
    else if (/^\w/.test(token)) kind = source[cursor] === '(' || source[cursor] === '<' ? 'function' : 'name';
    else kind = 'operator';
    const span = document.createElement('span');
    span.className = 'tok-' + kind;
    span.textContent = token;
    fragment.append(span);
  }
  fragment.append(source.slice(cursor));
  code.replaceChildren(fragment);
  return code;
}

function bindCopy(button, code) {
  const label = button.textContent;
  let timer;
  button.onclick = async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      window.getSelection().selectAllChildren(code);
      button.textContent = 'Selected';
    }
    timer = setTimeout(() => button.textContent = label, 1500);
  };
}

function addSnippetCopy(pre, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy';
  button.textContent = 'Copy';
  button.setAttribute('aria-label', 'Copy ' + label);
  bindCopy(button, pre.querySelector('code'));
  pre.after(button);
}

// Highlight the static usage hints and attach the Cargo dependency copy action.
for (const code of document.querySelectorAll('code')) {
  highlight(code);
  const pre = code.closest('pre');
  if (!pre || !pre.parentElement.classList.contains('snippet')) continue;
  addSnippetCopy(pre, code.id === 'feature' ? 'Cargo dependency' : 'example');
}
