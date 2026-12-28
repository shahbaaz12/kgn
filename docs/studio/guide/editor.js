'use strict';
const $ = id => document.getElementById(id);
const icons = {
  design:'M4 4l6 16 2-7 7-2zM14 14l6 6',
  preview:'M6 4v16l13-8z',
  layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  fit:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M8 8h8v8H8z',
  pan:'M6 12V6a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-5a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1c-2 0-3-1-5-3l-4-5q-1-3 2-2l2 2z',
  minus:'M5 12h14',
  widget:'M4 5h16v14H4zM8 9h8',
  text:'M5 8V5h14v3M12 5v14M9 19h6',
  layout:'M3 4h18v16H3zM3 10h18M10 10v10',
  sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
  expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  restore:'M10 4v6H4m16 0h-6V4m0 16v-6h6M4 14h6v6',
  undo:'M9 4 3 10l6 6M3 10h11a6 6 0 0 1 6 6v3',
  redo:'M15 4l6 6-6 6m6-6H10a6 6 0 0 0-6 6v3',
  plus:'M5 12h14M12 5v14',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  book:'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1zm0 0v14',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6',
  copy:'M9 8h11v13H9zM5 16H3V3h11v2',
  drag:'M5 3l15 9-7 1 4 7-3 1-4-7-5 5z',
  back:'M20 12H4m7-7-7 7 7 7',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',
  monitor:'M3 4h18v13H3zM12 17v4m-5 0h10',
  code:'m7 6-5 6 5 6m10-12 5 6-5 6M14 4l-4 16',
  tree:'M3 3h6v6H3zM14 9h7v5h-7zm0 9h7v4h-7zM6 9v11h8m-8-9h8',
  down:'m5 9 7 7 7-7',close:'m6 6 12 12M18 6 6 18',table:'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
  check:'m5 12 4 4L19 6',warning:'M12 3 2 21h20zM12 9v5m0 3v.5'
};
function symbol(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg'), path = document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',icons[name]);
  svg.append(path);
  return svg;
}
for (const item of document.querySelectorAll('[data-icon]')) item.prepend(symbol(item.dataset.icon));

// The native textarea owns selection, input and clipboard. Only the mirror is colored.
function highlight(view, text, mode, ranges = []) {
  view.replaceChildren();
  const append = (parent, part) => {
    if (!part) return;
    if (text.length > 65536) parent.append(part);
    else appendTokens(parent, part, mode);
  };
  let offset = 0;
  for (const {start, end} of ranges) {
    append(view, text.slice(offset, start));
    const mark = el('mark', undefined, 'layer-match');
    append(mark, text.slice(start, end));
    view.append(mark);
    offset = end;
  }
  append(view, text.slice(offset));
}

function appendTokens(view, text, mode) {
  const tokens = mode === 'html'
    ? /<!--[\s\S]*?-->|<\/?[\w-]+|\/?>|"[^"]*"|'[^']*'|[\w-]+(?=\s*=)/g
    : /\/\*[\s\S]*?\*\/|[#.]?[\w-]+(?=\s*[,>:{])|(?:\d+\.?\d*)(?:px|%|fr)?|#[\da-f]+|"[^"]*"|'[^']*'/gi;
  let pos = 0;
  for (const match of text.matchAll(tokens)) {
    const word = match[0];
    let color = 'word';
    if (word.startsWith('<!--') || word.startsWith('/*')) color = 'comment';
    else if (/^["']/.test(word)) color = 'literal';
    else if (mode === 'html') color = /^[<>/]/.test(word) ? 'word' : 'property';
    else if (/^\d/.test(word)) color = 'value';
    else if (/^\s*:/.test(text.slice(match.index + word.length,match.index + word.length + 15))) color = 'property';
    view.append(text.slice(pos,match.index),el('span',word,color));
    pos = match.index + word.length;
  }
  view.append(text.slice(pos));
}

function syncScroll(editor) {
  const mirror = editor.previousElementSibling;
  mirror.scrollTop = mirror.previousElementSibling.scrollTop = editor.scrollTop;
  mirror.scrollLeft = editor.scrollLeft;
}

let sourceMatch = null;
function paint(editor) {
  const mirror = editor.previousElementSibling;
  const count = editor.value.split('\n').length;
  mirror.previousElementSibling.textContent = Array.from({length:count},(_,i)=>i+1).join('\n');
  highlight(mirror, editor.value + '\n', editor.id, sourceMatch?.editor === editor ? sourceMatch.ranges : []);
  mirror.style.width = editor.clientWidth + 'px';
  mirror.style.height = editor.clientHeight + 'px';
  syncScroll(editor);
}

function clearSourceMatch(repainting) {
  if (!sourceMatch) return;
  const {editor} = sourceMatch;
  sourceMatch = null;
  if (editor !== repainting) paint(editor);
}

function markSource(editor, ranges, reveal, focus) {
  if (sourceMatch?.editor !== editor) clearSourceMatch();
  sourceMatch = ranges.length ? {editor, ranges} : null;
  paint(editor);
  const index = Math.max(0, ranges.findIndex(range => range.primary));
  if (focus) {
    editor.focus();
    const offset = ranges[index]?.start ?? editor.selectionEnd;
    editor.setSelectionRange(offset, offset);
    // Focusing a previously hidden textarea can scroll it to the old caret.
    syncScroll(editor);
  }
  if (!reveal || !ranges.length) return;

  // Measure the first fragment, since a tag or selector can start mid-line.
  // Scroll only the editor, leaving focus and the page in place on layer clicks.
  const mirror = editor.previousElementSibling;
  const mark = mirror.querySelectorAll('mark')[index];
  const first = mark.getClientRects()[0];
  if (!first) return;
  const bounds = mirror.getBoundingClientRect();
  const bottom = Math.min(mark.getBoundingClientRect().bottom, first.top + editor.clientHeight - 24);
  if (first.top < bounds.top + 4 || bottom > bounds.bottom - 4) {
    editor.scrollTop += first.top - bounds.top - 12;
  }
  const right = Math.min(first.right, first.left + editor.clientWidth - 20);
  if (first.left < bounds.left + 4 || right > bounds.right - 4) {
    editor.scrollLeft += first.left - bounds.left - 10;
  }
  syncScroll(editor);
}

function revealCaret(editor, caret) {
  editor.setSelectionRange(caret,caret);
  const line = editor.value.slice(0,caret).split('\n').length - 1;
  const y = line * parseFloat(getComputedStyle(editor).lineHeight);
  if (y < editor.scrollTop || y + 48 > editor.scrollTop + editor.clientHeight) {
    editor.scrollTop = Math.max(0,y - editor.clientHeight * .6);
  }
  editor.scrollLeft = 0;
  syncScroll(editor);
}

function notify(message, failed=false) {
  const notice = $('notice');
  clearTimeout(notice.timer);
  notice.hidden = false;
  notice.classList.toggle('error',failed);
  notice.replaceChildren(symbol(failed ? 'warning' : 'check'),message);
  notice.timer = setTimeout(() => { notice.hidden = true; }, failed ? 5400 : 2600);
}

for (const button of document.querySelectorAll('[data-copy]')) {
  button.prepend(symbol('copy'));
  button.onclick = async () => {
    const source = $(button.dataset.copy);
    const value = source.value ?? source.textContent;
    try {
      await navigator.clipboard.writeText(value);
      notify(button.dataset.copy.includes('html') ? 'HTML copied' :
        button.dataset.copy.includes('css') ? 'CSS copied' : 'Rust copied');
    } catch {
      if (source.select) { source.focus(); source.select(); }
      else window.getSelection().selectAllChildren(source);
      notify('Code selected. Use your keyboard to copy.');
    }
  };
}

function rustCode(source) {
  const pre = $('rust');
  pre.replaceChildren();
  const tokens = /\/\/[^\n]*|"(?:[^"\\]|\\.)*"|\b(?:use|as|pub|struct|impl|fn|let|move|self|mut|return|if|else|for|in|true|false)\b|\b[A-Z]\w*/g;
  let end = 0;
  for (const match of source.matchAll(tokens)) {
    const token = match[0];
    pre.append(source.slice(end,match.index),el('span',token,
      token.startsWith('/') ? 'comment' : token.startsWith('"') ? 'literal' : /^[A-Z]/.test(token) ? 'type' : 'word'));
    end = match.index + token.length;
  }
  pre.append(source.slice(end));
}
