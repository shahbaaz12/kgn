// Complete guide edits are assembled from the published baseline and section snippets.
function guideSectionCode(root, headingId) {
  const heading = root.querySelector('[id="' + headingId + '"]');
  if (!heading) throw new Error('Missing guide heading: ' + headingId);
  const codes = [];
  for (let node = heading.nextElementSibling; node && !/^H[12]$/.test(node.tagName); node = node.nextElementSibling) {
    if (!node.matches('.guide-source')) codes.push(...node.querySelectorAll('pre code[data-lang="rust"]'));
  }
  if (codes.length !== 1) throw new Error('Expected one Rust snippet after ' + headingId + ', found ' + codes.length);
  return codes[0];
}

function guideProgramSources(pageId) {
  const variants = {
    state: ['state-shared'], events: ['events-replace'],
    layout: ['layout-resize', 'layout-split'], styling: ['styling-control'],
    dialogs: ['dialogs-confirm'], accessibility: ['accessibility-labels']
  };
  if (!variants[pageId]) return [];
  const chapterRoot = id => {
    const chapter = chapters.find(item => item.id === id);
    if (!chapter) throw new Error('Missing guide chapter: ' + id);
    const template = document.createElement('template');
    template.innerHTML = chapter.html;
    return template.content;
  };
  const replaceOnce = (source, before, after) => {
    if (!before || source.split(before).length !== 2) throw new Error('Guide baseline changed near: ' + before.slice(0, 80));
    return source.replace(before, () => after);
  };
  const range = (source, from, until) => {
    if (source.split(from).length !== 2 || source.split(until).length !== 2) throw new Error('Guide baseline markers changed');
    const begin = source.indexOf(from), end = source.indexOf(until);
    if (end <= begin) throw new Error('Guide baseline markers out of order');
    return source.slice(begin, end);
  };
  const indented = source => source.split('\n').map(line => line ? '    ' + line : '').join('\n') + '\n';
  const splitImports = snippet => {
    const lines = snippet.split('\n'), imports = [];
    while (lines[0]?.startsWith('use ')) imports.push(lines.shift());
    while (lines[0] === '') lines.shift();
    return { imports: imports.join('\n'), body: lines.join('\n') };
  };
  const baseline = guideSectionCode(chapterRoot(pageId === 'dialogs' ? 'dialogs' : 'features'),
    pageId === 'dialogs' ? 'dialogs-result' : 'features-counter').textContent;
  const root = chapterRoot(pageId);
  return variants[pageId].map(headingId => {
    const snippet = splitImports(guideSectionCode(root, headingId).textContent);
    let source = baseline;
    let features = ['button', 'label', 'horizontal'];
    if (headingId === 'dialogs-confirm') {
      source = replaceOnce(source, 'use native_ui::dialogs::OpenFile;', snippet.imports);
      source = replaceOnce(source, range(source, '    match ui.factory::<OpenFile>', '    window.run()'), indented(snippet.body));
      features = ['confirm'];
    } else {
      if (snippet.imports) source = snippet.imports + '\n' + source;
      if (headingId === 'state-shared' || headingId === 'events-replace') {
        source = replaceOnce(source, range(source, '    let display =', '    let row ='), indented(snippet.body));
      } else if (headingId === 'layout-resize' || headingId === 'layout-split') {
        source = replaceOnce(source, range(source, '    let row =', '    window.run()'), indented(snippet.body));
        if (headingId === 'layout-split') {
          source = replaceOnce(source, 'use native_ui::layouts::{Layout, horizontal::Horizontal};\n', '');
          features = ['button', 'label', 'split-view'];
        }
      } else {
        source = replaceOnce(source, '    let display =', indented(snippet.body) + '    let display =');
      }
    }
    return { headingId, source, previousSource: baseline, features };
  });
}

function buildGuidePrograms(page, article) {
  if (article.querySelector('.guide-source')) return;
  for (const program of guideProgramSources(page.id)) {
    const snippet = guideSectionCode(article, program.headingId);
    const details = document.createElement('details');
    details.className = 'guide-source';
    details.innerHTML = '<summary>Full program after this change</summary>' +
      '<p>Replace <code>src/main.rs</code> with this program. These are its minimal features. Merge them into your existing dependency and keep your local path.</p>' +
      block('native-ui = { path = "../kgn-ui", features = [' + program.features.map(feature => '"' + feature + '"').join(', ') + '] }', 'toml') +
      '<div class="guide-full">' + block(program.source) + '</div>';
    (snippet.closest('.snippet') || snippet.closest('pre')).after(details);
    prepareContent(details);
    markTutorialLines(details.querySelector('.guide-full code'), program.source, program.previousSource);
  }
}
