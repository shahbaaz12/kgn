// Pointer/keyboard resize gestures edit source only once, on completion.
const StudioResize = (() => {
  const managed = new Set(['TabView','SplitView','ScrollView']);
  const excluded = new Set(['Tooltip','MenuBar','Menu','ContextMenu','Toolbar','StatusBar','OpenFile','SaveFile','ColorDialog','FontDialog','MessageBox']);
  const clamp = value => Math.min(32767,Math.max(1,Math.round(value)));
  function install({stage,entry,enabled,commit}) {
    let overlay, label, selection, gesture, sheet, observer;
    function available(value) {
      return value?.node && value.view?.isConnected && enabled() &&
        !managed.has(value.parent?.kind) && !excluded.has(value.node.kind);
    }
    function geometry(value) {
      const rect=value.view.getBoundingClientRect(), box=sheet.getBoundingClientRect();
      const local=StudioViewport.point(value.view,rect.right,rect.bottom);
      const scale=local.x ? rect.width/local.x : 1;
      const window=value.node.kind==='Window';
      return {left:rect.left-box.left,top:rect.top-box.top,screenWidth:rect.width,screenHeight:rect.height,scale,
        width:window ? (value.node.style.width?.Px ?? 800) : (value.node.style.width?.Px ?? local.x),
        height:window ? (value.node.style.height?.Px ?? 560) : (value.node.style.height?.Px ?? local.y),
        sourceLeft:value.node.style.x,sourceTop:value.node.style.y};
    }
    function paint(bounds,width=bounds.width,height=bounds.height) {
      Object.assign(overlay.style,{left:(bounds.left+(gesture?.left!==undefined ? gesture.left-bounds.sourceLeft : 0)*bounds.scale)+'px',top:(bounds.top+(gesture?.top!==undefined ? gesture.top-bounds.sourceTop : 0)*bounds.scale)+'px',
        width:Math.max(1,bounds.screenWidth+(width-bounds.width)*bounds.scale)+'px',
        height:Math.max(1,bounds.screenHeight+(height-bounds.height)*bounds.scale)+'px'});
      label.textContent=Math.round(width)+' × '+Math.round(height);
      for(const handle of overlay.querySelectorAll('[data-resize]')) handle.setAttribute('aria-valuetext',label.textContent+' pixels');
    }
    function cancel() {
      const active=gesture;gesture=null;
      if(active?.pointer !== undefined && overlay?.hasPointerCapture(active.pointer)) overlay.releasePointerCapture(active.pointer);
      overlay?.classList.remove('resizing');
      if(active && overlay?.isConnected) paint(active.bounds);
    }
    function finish() {
      const active=gesture;
      if(!active) return;
      const current=entry();
      const valid=available(current) && current.node.id===active.node.id && current.view===active.view;
      const patch={};
      if(/[ew]/.test(active.direction) && active.width!==Math.round(active.bounds.width)) patch.width=active.width;
      if(/[ns]/.test(active.direction) && active.height!==Math.round(active.bounds.height)) patch.height=active.height;
      if(active.left!==undefined && active.left!==active.bounds.sourceLeft)patch.left=active.left;
      if(active.top!==undefined && active.top!==active.bounds.sourceTop)patch.top=active.top;
      cancel();
      if(valid && Object.keys(patch).length) {
        try {commit(active.node,patch);} finally {refresh();}
        // A source commit replaces the sheet and its handles. Keep the same
        // keyboard target so the next arrow continues the current resize.
        if(active.pointer === undefined && !overlay?.hidden) {
          overlay?.querySelector('[data-resize="'+active.direction+'"]')?.focus({preventScroll:true});
        }
      }
    }
    function begin(direction,pointer) {
      const current=entry();
      if(!available(current)) return null;
      cancel();
      const bounds=geometry(current);
      gesture={node:current.node,view:current.view,direction,bounds,width:clamp(bounds.width),height:clamp(bounds.height),pointer};
      if(direction.includes('w'))gesture.left=bounds.sourceLeft;
      if(direction.includes('n'))gesture.top=bounds.sourceTop;
      overlay.classList.add('resizing');
      return gesture;
    }
    function create() {
      overlay=document.createElement('div');overlay.className='resize-overlay';
      overlay.setAttribute('aria-label','Resize selected element');
      label=document.createElement('output');label.className='resize-size';overlay.append(label);
      for(const [direction,name] of [['e','width'],['s','height'],['se','width and height'],['w','left edge'],['n','top edge'],['nw','top left corner'],['ne','top right corner'],['sw','bottom left corner']]) {
        const handle=document.createElement('button');
        handle.type='button';handle.dataset.resize=direction;handle.className='resize-handle';
        handle.setAttribute('aria-label','Resize '+name+' with arrow keys');
        handle.title='Resize '+name+' · Arrow keys: 1 px · Shift: 10 px · Escape: cancel';
        overlay.append(handle);
      }
      overlay.addEventListener('pointerdown',event=>{
        const handle=event.target.closest('[data-resize]');
        if(!handle || event.button!==0) return;
        const active=begin(handle.dataset.resize,event.pointerId);
        if(!active) return;
        event.preventDefault();event.stopPropagation();handle.focus({preventScroll:true});
        active.start=StudioViewport.point(active.view,event.clientX,event.clientY);
        overlay.setPointerCapture(event.pointerId);
      });
      overlay.addEventListener('pointermove',event=>{
        if(gesture?.pointer!==event.pointerId) return;
        if(!enabled()) {cancel();return;}
        const point=StudioViewport.point(gesture.view,event.clientX,event.clientY);
        if(gesture.direction.includes('e')) gesture.width=clamp(gesture.bounds.width+point.x-gesture.start.x);
        if(gesture.direction.includes('s')) gesture.height=clamp(gesture.bounds.height+point.y-gesture.start.y);
        if(gesture.direction.includes('w')) {gesture.width=clamp(gesture.bounds.width-point.x+gesture.start.x);gesture.left=gesture.bounds.sourceLeft+Math.round(gesture.bounds.width)-gesture.width;}
        if(gesture.direction.includes('n')) {gesture.height=clamp(gesture.bounds.height-point.y+gesture.start.y);gesture.top=gesture.bounds.sourceTop+Math.round(gesture.bounds.height)-gesture.height;}
        paint(gesture.bounds,gesture.width,gesture.height);
        event.preventDefault();event.stopPropagation();
      });
      overlay.addEventListener('pointerup',event=>{if(gesture?.pointer===event.pointerId){event.preventDefault();event.stopPropagation();finish();}});
      overlay.addEventListener('pointercancel',cancel);
      overlay.addEventListener('lostpointercapture',event=>{if(gesture?.pointer===event.pointerId)cancel();});
      overlay.addEventListener('keydown',event=>{
        const handle=event.target.closest('[data-resize]');
        if(!handle) return;
        if(event.key==='Escape') {event.preventDefault();event.stopPropagation();cancel();return;}
        const direction=handle.dataset.resize;
        const horizontal=['ArrowLeft','ArrowRight'].includes(event.key) && /[ew]/.test(direction);
        const vertical=['ArrowUp','ArrowDown'].includes(event.key) && /[ns]/.test(direction);
        if(!horizontal && !vertical) return;
        event.preventDefault();event.stopPropagation();
        if(!gesture && !begin(direction,undefined)) return;
        if(gesture.pointer!==undefined) return;
        const delta=(event.shiftKey?10:1)*(['ArrowLeft','ArrowUp'].includes(event.key)?-1:1);
        if(horizontal)gesture.width=clamp(gesture.width+delta*(direction.includes('w')?-1:1));
        if(vertical)gesture.height=clamp(gesture.height+delta*(direction.includes('n')?-1:1));
        if(direction.includes('w'))gesture.left=gesture.bounds.sourceLeft+Math.round(gesture.bounds.width)-gesture.width;
        if(direction.includes('n'))gesture.top=gesture.bounds.sourceTop+Math.round(gesture.bounds.height)-gesture.height;
        paint(gesture.bounds,gesture.width,gesture.height);
      });
      overlay.addEventListener('keyup',event=>{
        if(gesture?.pointer===undefined && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
          event.preventDefault();event.stopPropagation();finish();
        }
      });
      overlay.addEventListener('focusout',event=>{if(gesture?.pointer===undefined && !overlay.contains(event.relatedTarget))cancel();});
      overlay.addEventListener('click',event=>event.stopPropagation());
    }
    function refresh() {
      const current=entry(),nextSheet=stage.querySelector('.sheet');
      if(gesture && (!available(current) || current.node.id!==gesture.node.id || current.view!==gesture.view || nextSheet!==sheet))cancel();
      if(nextSheet!==sheet) {
        observer?.disconnect();overlay?.remove();sheet=nextSheet;
        if(sheet) {create();sheet.append(overlay);observer=new ResizeObserver(()=>{if(!gesture)refresh();});observer.observe(sheet);}
      }
      selection=current;
      if(!overlay)return;
      overlay.hidden=!sheet || !available(selection);
      for(const handle of overlay.querySelectorAll('[data-resize]')) {
        const direction=handle.dataset.resize;
        handle.hidden=(direction.includes('w') && (current?.node?.kind==='Window' || current?.node?.style?.x==null)) ||
          (direction.includes('n') && (current?.node?.kind==='Window' || current?.node?.style?.y==null));
      }
      if(!overlay.hidden && !gesture)paint(geometry(selection));
    }
    document.addEventListener('keydown',event=>{if(event.key==='Escape' && gesture){event.preventDefault();event.stopPropagation();cancel();}},true);
    window.addEventListener('blur',cancel);
    stage.addEventListener('scroll',()=>{if(!gesture)refresh();},{passive:true});
    refresh();
    return refresh;
  }
  return Object.freeze({install});
})();
