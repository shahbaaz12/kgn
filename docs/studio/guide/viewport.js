'use strict';
// The sheet participates in scrolling at its scaled size. The frame keeps the
// original client area in application pixels, plus the platform title bar.
const StudioViewport = (() => {
  const stage = $('stage'), zoom = $('zoom');
  let frame, sheet, scale = 1, fit = true;
  let hand = false, space = false, drag = null;
  function measure() {
    if (!frame) return;
    const padding = parseFloat(getComputedStyle(stage).paddingLeft) * 2;
    const width = frame.offsetWidth, height = frame.offsetHeight;
    if (fit) {
      // Use the containing canvas, which has no scrollbars, when refitting.
      const canvas = stage.parentElement;
      scale = Math.max(.001, Math.min(1, (canvas.clientWidth-padding)/width, (canvas.clientHeight-padding)/height));
    }
    sheet.style.width = width * scale + 'px';
    sheet.style.height = height * scale + 'px';
    frame.style.transform = 'scale(' + scale + ')';
    sheet.style.setProperty('--stroke', Math.min(6,1.5 / scale) + 'px');
    zoom.options[0].text = (scale < .01 ? '<1' : Math.round(scale * 100)) + '%';
    zoom.value = fit ? 'fit' : String(Math.round(scale * 100));
    $('fit').setAttribute('aria-pressed', String(fit));
    $('zoom-out').disabled = scale <= .25;
    $('zoom-in').disabled = scale >= 2;
  }
  function setZoom(value) {
    if (!frame) return;
    const box = stage.getBoundingClientRect();
    const center = point(frame,box.left + stage.clientWidth/2,box.top + stage.clientHeight/2);
    fit = value === 'fit';
    if (!fit) scale = Math.min(2,Math.max(.25,Number(value) / 100));
    measure();
    const next = frame.getBoundingClientRect();
    stage.scrollBy(next.left + center.x * scale - box.left - stage.clientWidth/2,
      next.top + center.y * scale - box.top - stage.clientHeight/2);
  }
  function mount(view, size) {
    frame = view;
    frame.style.width = size.width + 'px';
    frame.querySelector('.body').style.height = size.height + 'px';
    sheet = el('div',undefined,'sheet');
    sheet.append(frame);
    stage.replaceChildren(sheet);
    measure();
  }
  // Rectangles already account for both the scroll offset and OS chrome.
  function point(node, clientX, clientY) {
    const rect = node.getBoundingClientRect();
    return {x:(clientX - rect.left) / scale, y:(clientY - rect.top) / scale};
  }
  function step(direction) {
    const percent = Math.round(scale * 100);
    setZoom((direction > 0 ? Math.floor(percent / 25) + 1 : Math.ceil(percent / 25) - 1) * 25);
  }
  $('fit').onclick = () => setZoom('fit');
  $('actual').onclick = () => setZoom(100);
  $('zoom-in').onclick = () => step(1);
  $('zoom-out').onclick = () => step(-1);
  zoom.onchange = () => setZoom(zoom.value);
  new ResizeObserver(measure).observe(stage.parentElement);

  function cursor() {
    stage.classList.toggle('pan',hand || space);
    stage.classList.toggle('panning',!!drag);
    $('pan').setAttribute('aria-pressed',String(hand));
    stage.dispatchEvent(new Event('panchange'));
  }
  $('pan').onclick = () => { hand = !hand; cursor(); };
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape') {
      if (drag) stage.releasePointerCapture(drag.id);
      hand = space = false;
      cursor();
    }
    if (event.code !== 'Space' || event.target.closest('input,select,textarea,button,summary,dialog,[contenteditable]')) return;
    space = true;
    event.preventDefault();
    cursor();
  });
  document.addEventListener('keyup',event => {
    if (event.code === 'Space') { space = false; cursor(); }
  });
  window.addEventListener('blur',() => { space = false; drag = null; cursor(); });
  stage.addEventListener('pointerdown',event => {
    if (drag || !(event.button === 1 || (event.button === 0 && (hand || space)))) return;
    event.preventDefault();
    stage.setPointerCapture(event.pointerId);
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, left:stage.scrollLeft, top:stage.scrollTop};
    cursor();
  });
  stage.addEventListener('pointermove',event => {
    if (drag?.id !== event.pointerId) return;
    stage.scrollTo(drag.left + drag.x - event.clientX,drag.top + drag.y - event.clientY);
  });
  stage.addEventListener('lostpointercapture',event => {
    if (drag?.id === event.pointerId) { drag = null; cursor(); }
  });
  return {mount, point, fit:() => setZoom('fit'), get scale() { return scale; }, get panning() { return hand || space || !!drag; }};
})();
