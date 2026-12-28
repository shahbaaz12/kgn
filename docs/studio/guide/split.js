// Native split preview gestures. Preview positions are local; Design commits once.
const StudioSplitView = (() => {
  const instances = new Set();
  const same = (a,b) => a.html === b.html && a.css === b.css;
  function install(view,node,handles) {
    // Legacy empty splits have no panes to size and no accessible separator.
    if (node.children.length !== 2) return view;
    const settings = StudioSplitSource.read(node), vertical = settings.vertical;
    const panes = [...view.children], bar = el('button',undefined,'split-divider');
    bar.type = 'button'; bar.dataset.splitDivider = node.id;
    bar.setAttribute('role','separator');
    bar.setAttribute('aria-orientation',vertical ? 'horizontal' : 'vertical');
    bar.setAttribute('aria-label',(node.attrs.id || 'Split view') + (vertical ? ' first pane height' : ' first pane width'));
    bar.title = 'Drag or use arrow keys · Shift for 1 px · Home/End for limits · Escape to cancel · Double-click to reset in Preview';
    panes.forEach(pane=>pane.classList.add('split-pane'));
    view.insertBefore(bar,panes[1] || null);
    view.classList.add('split-layout'); view.classList.toggle('split-stacked',vertical);
    const tabs = node.children[0]?.kind === 'TabView' ? panes[0] : null;
    const memory = new Map();
    let preferred = settings.divider, gesture = null, computed;
    const app = () => handles.scope === 'app' && !!handles.frame.closest('#stage');
    const design = () => app() && document.body.classList.contains('design');
    const enabled = () => (!settings.disabled || design()) && (!app() || (StudioDesigner.valid && !timer && !StudioViewport.panning));
    const tab = () => settings.remember && tabs ? tabs.selectedPage || 0 : 'shared';
    function draw() {
      if (!view.isConnected) return;
      const want = gesture?.value ?? (design() ? settings.divider : memory.get(tab()) ?? preferred);
      computed = StudioSplitSource.allocation(vertical ? view.clientHeight : view.clientWidth,want,settings);
      view.style.setProperty('--split-tracks',computed.first+'px '+computed.gap+'px '+computed.second+'px');
      for (const [name,value] of Object.entries({min:computed.min,max:computed.max,now:computed.first})) bar.setAttribute('aria-value'+name,value);
      bar.setAttribute('aria-valuetext',computed.first+' pixels');
      bar.disabled = !enabled();
    }
    function cancel() {
      const old = gesture; gesture = null;
      if (old?.pointer !== undefined && bar.hasPointerCapture(old.pointer)) bar.releasePointerCapture(old.pointer);
      bar.classList.remove('split-dragging'); draw();
    }
    function begin(pointer) {
      if (!enabled() || gesture || panes.length !== 2) return false;
      draw();
      if (app() && design()) StudioDesigner.select(node.id);
      gesture = {pointer,value:computed.first,initial:computed.first,design:design(),source:app() ? workspace.current : null,tab:tab(),
        scale: view.getBoundingClientRect().width/view.offsetWidth || 1};
      bar.classList.add('split-dragging');
      return true;
    }
    function move(value) {
      if (!gesture) return;
      if (!enabled() || gesture.design !== design() || gesture.tab !== tab() || (app() && !same(gesture.source,workspace.current))) return cancel();
      const bounds = StudioSplitSource.allocation(vertical ? view.clientHeight : view.clientWidth,value,settings);
      gesture.value = bounds.first; draw();
    }
    function finish() {
      const old = gesture;
      if (!old) return;
      if (!enabled() || old.design !== design() || old.tab !== tab() || (app() && !same(old.source,workspace.current))) return cancel();
      const value = old.value; cancel();
      if (value === old.initial) return;
      if (old.design) {
        StudioInspector.split(node,{divider:value});
        [...document.querySelectorAll('[data-split-divider]')].find(item => item.dataset.splitDivider === node.id && item.closest('#stage'))?.focus({preventScroll:true});
      } else {memory.set(old.tab,value); if (!settings.remember) preferred=value; draw();}
    }
    bar.addEventListener('pointerdown',event=>{
      if (event.button !== 0 || !event.isPrimary || !begin(event.pointerId)) return;
      event.preventDefault(); event.stopPropagation(); bar.focus({preventScroll:true});
      gesture.start = vertical ? event.clientY : event.clientX;
      bar.setPointerCapture(event.pointerId);
    });
    bar.addEventListener('pointermove',event=>{
      if (gesture?.pointer !== event.pointerId) return;
      move(gesture.initial + ((vertical ? event.clientY : event.clientX)-gesture.start)/gesture.scale);
    });
    bar.addEventListener('pointerup',event=>{if(gesture?.pointer===event.pointerId){event.preventDefault();event.stopPropagation();finish();}});
    bar.addEventListener('pointercancel',cancel);
    bar.addEventListener('lostpointercapture',()=>{if(gesture?.pointer!==undefined)cancel();});
    bar.addEventListener('keydown',event=>{
      if (event.key === 'Escape' && gesture) {event.preventDefault();event.stopPropagation();cancel();return;}
      const dec = vertical ? 'ArrowUp' : 'ArrowLeft', inc = vertical ? 'ArrowDown' : 'ArrowRight';
      if (![dec,inc,'Home','End'].includes(event.key)) return;
      event.preventDefault();event.stopPropagation();
      if (!gesture && !begin(undefined)) return;
      if (gesture.pointer !== undefined) return;
      move(event.key==='Home' ? computed.min : event.key==='End' ? computed.max : gesture.value+(event.key===inc ? 1 : -1)*(event.shiftKey ? 1 : 10));
    });
    bar.addEventListener('keyup',event=>{
      if (gesture?.pointer === undefined && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) {event.preventDefault();event.stopPropagation();finish();}
    });
    bar.addEventListener('focusout',()=>{if(gesture?.pointer===undefined)cancel();});
    bar.addEventListener('dblclick',event=>{
      event.preventDefault();event.stopPropagation();
      if (!enabled() || design()) return;
      cancel(); memory.delete(tab()); preferred=settings.divider; draw();
    });
    bar.addEventListener('click',event=>event.stopPropagation());
    const tabChange = event => {if(event.target===tabs){cancel();draw();}};
    tabs?.addEventListener('split-tabchange',tabChange);
    const observer = new ResizeObserver(draw); observer.observe(view);
    const item = {view,frame:handles.frame,draw,cancel,dispose(){cancel();observer.disconnect();tabs?.removeEventListener('split-tabchange',tabChange);instances.delete(item);}};
    instances.add(item);
    return view;
  }
  new MutationObserver(()=>{for(const item of instances)if(!item.frame.isConnected)item.dispose();}).observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener('blur',()=>{for(const item of instances)item.cancel();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')for(const item of instances)item.cancel();},true);
  function refresh(stage) {for(const item of instances)if(stage.contains(item.frame)){item.cancel();item.draw();}}
  return Object.freeze({install,refresh});
})();
