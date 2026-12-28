/* Local workspace state. This file makes no network requests. */
const StudioHistory = (() => {
  const KEY = 'kgn-studio.project.v1';
  const PREVIOUS_KEY = 'kgn-studio.resizable-panes.v1';
  const validDocument = value => value && typeof value.html === 'string' && typeof value.css === 'string';
  const copy = value => ({ html: value.html, css: value.css });
  const same = (a, b) => a.html === b.html && a.css === b.css;

  function create(initial, optionalStore) {
    if (!validDocument(initial)) throw new TypeError('A workspace needs html and css strings.');
    let current = copy(initial);
    let past = [];
    let future = [];
    let store;
    let storedRaw = null;
    let saved = false;
    let conflict = false;
    let lastGroup = null;
    let lastTime = 0;

    // Accessing localStorage itself can throw (for example in a private or
    // sandboxed browser). A null optional store deliberately disables saving.
    try {
      store = optionalStore === undefined ? globalThis.localStorage : optionalStore;
      if (!store || typeof store.getItem !== 'function' || typeof store.setItem !== 'function') store = null;
    } catch (_) {
      store = null;
    }

    function persist() {
      saved = false;
      if (!store) return;
      try {
        // Do not silently replace a workspace another tab saved after our last
        // read. The caller can show saved=false while this draft stays usable.
        conflict = store.getItem(KEY) !== storedRaw;
        if (conflict) return;
        const raw = JSON.stringify({ version: 1, current });
        store.setItem(KEY, raw);
        // Verify writes too: some storage substitutes silently ignore setItem.
        if (store.getItem(KEY) === raw) {
          storedRaw = raw;
          saved = true;
        }
      } catch (_) {
        // Editing and history remain available when persistence fails.
      }
    }

    try {
      if (store) {
        storedRaw = store.getItem(KEY);
        if (storedRaw !== null) {
          const draft = JSON.parse(storedRaw);
          if (!draft || draft.version !== 1 || !validDocument(draft.current)) {
            throw new Error('Invalid saved workspace');
          }
          current = copy(draft.current);
          saved = true;
        } else {
          persist();
        }
      }
    } catch (_) {
      // Keep the supplied initial workspace and leave malformed saved data
      // untouched until an explicit edit. Never erase it during startup.
      saved = false;
    }

    function boundary() {
      lastGroup = null;
      lastTime = 0;
    }

    // Recovery is explicit. Never write to or automatically open the old draft.
    function previousDraft() {
      try {
        const draft = JSON.parse(store?.getItem(PREVIOUS_KEY) || 'null');
        return draft?.version === 1 && validDocument(draft.current) ? copy(draft.current) : null;
      } catch (_) { return null; }
    }

    return {
      get current() { return copy(current); },
      get previousDraft() { return previousDraft(); },
      get canUndo() { return past.length > 0; },
      get canRedo() { return future.length > 0; },
      get conflict() {
        if (!store) return conflict;
        try { conflict = store.getItem(KEY) !== storedRaw; } catch (_) { /* Storage unavailable. */ }
        return conflict;
      },
      get saved() {
        if (!saved || !store) return false;
        try { return store.getItem(KEY) === storedRaw; } catch (_) { return false; }
      },
      update(next, group) {
        if (!validDocument(next)) throw new TypeError('A workspace needs html and css strings.');
        const typingGroup = group === 'html' || group === 'css' ? group : null;
        if (same(next, current)) {
          if (!typingGroup) boundary();
          persist();
          return copy(current);
        }
        const now = Date.now();
        const merge = typingGroup && typingGroup === lastGroup &&
          now >= lastTime && now - lastTime <= 600 && future.length === 0;
        // Keep the history bounded for long sessions with large source files.
        if (!merge) {
          past.push(copy(current));
          if (past.length > 100) past.shift();
        }
        current = copy(next);
        future = [];
        lastGroup = typingGroup;
        lastTime = now;
        persist();
        return copy(current);
      },
      undo() {
        boundary();
        if (past.length) {
          future.push(copy(current));
          current = past.pop();
          persist();
        }
        return copy(current);
      },
      redo() {
        boundary();
        if (future.length) {
          past.push(copy(current));
          current = future.pop();
          persist();
        }
        return copy(current);
      },
    };
  }

  return Object.freeze({ create });
})();
