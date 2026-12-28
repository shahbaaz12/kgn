// Data and command previews use the same small models as the Rust examples.
function previewData(host, name, os) {
  if (
    ![
      'ListView',
      'TreeView',
      'TableView',
      'MenuBar',
      'ContextMenu',
      'Toolbar',
      'StatusBar',
      'Tooltip',
    ].includes(name)
  )
    return false;
  const feedback = '<output class="data-feedback" aria-live="polite"></output>';
  const finish = (html) => {
    host.innerHTML = html + feedback;
    return host.firstElementChild;
  };
  const report = (text) => {
    host.querySelector('output').textContent = text;
  };
  const wireSelection = (root, selector, initial) => {
    const rows = [...root.querySelectorAll(selector)];
    const select = (row, focus = true) => {
      rows.forEach((item) => {
        item.setAttribute('aria-selected', String(item === row));
        item.tabIndex = item === row ? 0 : -1;
      });
      if (focus) row.focus();
      report(row.dataset.label + ' selected');
    };
    rows.forEach((row) => {
      row.onclick = () => select(row);
      row.onkeydown = (e) => {
        const visible = rows.filter((item) => !item.closest('[hidden]'));
        const index = visible.indexOf(row);
        let next;
        if (e.key === 'ArrowDown') next = visible[Math.min(index + 1, visible.length - 1)];
        if (e.key === 'ArrowUp') next = visible[Math.max(index - 1, 0)];
        if (e.key === 'Home') next = visible[0];
        if (e.key === 'End') next = visible[visible.length - 1];
        if (e.key === ' ' || e.key === 'Enter') next = row;
        if (next) {
          e.preventDefault();
          select(next);
        }
      };
    });
    if (initial != null) {
      rows.forEach((row, i) => {
        row.setAttribute('aria-selected', String(i === initial));
        row.tabIndex = i === initial ? 0 : -1;
      });
    }
    return select;
  };
  if (name === 'ListView') {
    const root = finish(
      '<div class="subject data-list" role="listbox" aria-label="Files">' +
        ['Notes', 'Tasks', 'Drafts']
          .map(
            (label) => '<div class="data-row" role="option" data-label="' + label + '">' + label + '</div>',
          )
          .join('') +
        '</div>',
    );
    wireSelection(root, '[role=option]', 0);
  }
  if (name === 'TreeView') {
    const root = finish(
      '<div class="subject data-tree" role="tree" aria-label="Projects"><div class="data-tree-header" aria-hidden="true"></div><div class="data-tree-parent" role="treeitem" aria-expanded="true" aria-selected="false" tabindex="0" data-label="Projects"><span class="data-disclosure-hit" aria-hidden="true"><span class="data-disclosure"></span></span><span class="data-tree-label">Projects</span></div><div class="data-tree-children" role="group">' +
        ['Design', 'Development']
          .map(
            (label) =>
              '<div class="data-tree-child" role="treeitem" aria-selected="false" tabindex="-1" data-label="' +
              label +
              '"><span class="data-tree-label">' +
              label +
              '</span></div>',
          )
          .join('') +
        '</div></div>',
    );
    const parent = root.querySelector('.data-tree-parent');
    const children = root.querySelector('[role=group]');
    const select = wireSelection(root, '[role=treeitem]');
    const expand = (value) => {
      if (!value && children.querySelector('[aria-selected=true]')) {
        select(parent, children.contains(document.activeElement));
      }
      parent.setAttribute('aria-expanded', String(value));
      children.hidden = !value;
      report('Projects ' + (value ? 'expanded' : 'collapsed'));
    };
    root.querySelector('.data-disclosure-hit').onclick = (e) => {
      e.stopPropagation();
      expand(children.hidden);
      parent.focus();
    };
    parent.ondblclick = () => expand(children.hidden);
    const nav = parent.onkeydown;
    parent.onkeydown = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        if (e.key === 'ArrowRight' && !children.hidden) select(children.firstElementChild);
        else expand(e.key === 'ArrowRight');
      } else nav(e);
    };
    children.querySelectorAll('[role=treeitem]').forEach((row) => {
      const nav = row.onkeydown;
      row.onkeydown = (e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          select(parent);
        } else nav(e);
      };
    });
  }
  if (name === 'TableView') {
    const root = finish(
      '<div class="subject data-table" role="grid" aria-label="Files"><div class="data-table-header" role="row"><span role="columnheader">Name</span><span role="columnheader">Type</span></div><div class="data-table-body">' +
        [
          ['Notes', 'Text'],
          ['Cover', 'Image'],
        ]
          .map(
            ([label, type], i) =>
              '<div class="data-table-row" role="row" aria-selected="false" tabindex="' +
              (i ? -1 : 0) +
              '" data-label="' +
              label +
              '"><span role="gridcell">' +
              label +
              '</span><span role="gridcell">' +
              type +
              '</span></div>',
          )
          .join('') +
        '</div></div>',
    );
    wireSelection(root, '.data-table-row');
  }
  if (name === 'Toolbar') {
    const root = finish(
      '<div class="subject data-toolbar" role="toolbar" aria-label="File actions">' +
        ['New', 'Open', 'Save']
          .map((label) => '<button class="native-button" type="button">' + label + '</button>')
          .join('') +
        '</div>',
    );
    host.querySelector('output').textContent = 'Ready';
    const buttons = [...root.querySelectorAll('button')];
    buttons.forEach((button, i) => {
      button.onclick = () => report(button.textContent + ' selected');
      button.onkeydown = (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          buttons[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3].focus();
        }
      };
    });
  }
  if (name === 'StatusBar')
    finish('<div class="subject data-status" role="status"><span>Ready</span><span>Line 1</span></div>');
  if (name === 'Tooltip') {
    finish(
      '<div class="subject data-tip"><button class="native-button" type="button" aria-describedby="native-save-tip">Save</button><span class="data-tip-label" role="tooltip" id="native-save-tip">Save changes</span></div>',
    );
    host.querySelector('button').onclick = () => report('Save selected');
  }
  if (name === 'MenuBar' || name === 'ContextMenu') {
    const context = name === 'ContextMenu';
    const root = finish(
      '<div class="subject data-menu-demo ' +
        (context ? 'data-context' : 'data-menubar') +
        '"><div ' +
        (context ? '' : 'role="menubar"') +
        '><button class="' +
        (context ? 'native-button' : 'data-menu-trigger') +
        '" type="button" ' +
        (context ? '' : 'role="menuitem" ') +
        'aria-haspopup="menu" aria-expanded="false">' +
        (context ? 'Show menu' : 'File') +
        '</button></div><div class="data-popup" role="menu" aria-label="' +
        (context ? 'Context menu' : 'File') +
        '" hidden>' +
        (context ? ['Copy', 'Paste'] : ['New', 'Open'])
          .map((label) => '<button type="button" role="menuitem" tabindex="-1">' + label + '</button>')
          .join('') +
        '</div></div>',
    );
    const trigger = root.querySelector('button');
    const popup = root.querySelector('[role=menu]');
    const items = [...popup.querySelectorAll('button')];
    const close = (focus = true) => {
      popup.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (focus) trigger.focus();
    };
    const open = (last = false, point) => {
      popup.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      // Bound to the visible demo, including when the subject is translated by the inspector.
      const demo = host.getBoundingClientRect();
      const bounds = {
        left: Math.max(0, demo.left + host.clientLeft) + 4,
        top: Math.max(0, demo.top + host.clientTop) + 4,
        right: Math.min(innerWidth, demo.left + host.clientLeft + host.clientWidth) - 4,
        bottom: Math.min(innerHeight, demo.top + host.clientTop + host.clientHeight) - 4,
      };
      const width = Math.max(1, bounds.right - bounds.left);
      const height = Math.max(1, bounds.bottom - bounds.top);
      popup.style.minWidth = Math.min(146, width) + 'px';
      popup.style.maxWidth = width + 'px';
      popup.style.maxHeight = height + 'px';
      popup.style.left = '0px';
      popup.style.top = '0px';
      const origin = popup.getBoundingClientRect();
      const anchor = trigger.getBoundingClientRect();
      const x = point ? point.x : anchor.left;
      const y = point ? point.y : anchor.bottom;
      popup.style.left = Math.max(bounds.left, Math.min(x, bounds.right - origin.width)) - origin.left + 'px';
      popup.style.top = Math.max(bounds.top, Math.min(y, bounds.bottom - origin.height)) - origin.top + 'px';
      items[last ? items.length - 1 : 0].focus({ preventScroll: true });
    };
    trigger.onclick = () => {
      if (popup.hidden) open();
      else close();
    };
    trigger.onkeydown = (e) => {
      if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        open(e.key === 'ArrowUp');
      }
    };
    items.forEach((item, i) => {
      item.onclick = () => {
        report(item.textContent + ' selected');
        close();
      };
      item.onkeydown = (e) => {
        let index;
        if (e.key === 'ArrowDown') index = (i + 1) % items.length;
        if (e.key === 'ArrowUp') index = (i + items.length - 1) % items.length;
        if (e.key === 'Home') index = 0;
        if (e.key === 'End') index = items.length - 1;
        if (index != null) {
          e.preventDefault();
          items[index].focus();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          close();
        } else if (e.key === 'Tab') close(false);
        else if (e.key.length === 1) {
          const match = items.find((button) =>
            button.textContent.toLowerCase().startsWith(e.key.toLowerCase()),
          );
          if (match) {
            e.preventDefault();
            match.focus();
          }
        }
      };
    });
    root.onfocusout = (e) => {
      if (!root.contains(e.relatedTarget)) close(false);
    };
    if (context) {
      host.oncontextmenu = (e) => {
        e.preventDefault();
        open(false, { x: e.clientX, y: e.clientY });
      };
      root.onkeydown = (e) => {
        if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
          e.preventDefault();
          open();
        }
      };
    }
  }
  return true;
}
