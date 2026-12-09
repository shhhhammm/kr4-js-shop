// Небольшие уведомления с анимацией на requestAnimationFrame, без библиотек.
(() => {
  const lifetime = 5000;
  const duration = 250;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stacks = new WeakMap();

  function stackFor(parent) {
    let stack = stacks.get(parent);
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'notification-stack';
      stack.setAttribute('aria-label', 'Уведомления');
      parent.append(stack);
      stacks.set(parent, stack);
    }
    return stack;
  }

  function animate(node, from, to, done) {
    if (node.animationFrame) cancelAnimationFrame(node.animationFrame);
    if (reducedMotion.matches) {
      node.style.opacity = String(to);
      node.style.transform = 'none';
      done?.();
      return;
    }
    let start;
    function frame(time) {
      if (start === undefined) start = time;
      const progress = Math.min((time - start) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      const value = from + (to - from) * eased;
      node.style.opacity = String(value);
      node.style.transform = `translateX(${(1 - value) * 32}px)`;
      if (progress < 1) node.animationFrame = requestAnimationFrame(frame);
      else done?.();
    }
    node.animationFrame = requestAnimationFrame(frame);
  }

  window.shopNotify = (message, type = 'success') => {
    const parent = document.querySelector('dialog:modal') || document.body;
    const stack = stackFor(parent);
    const notice = document.createElement('div');
    notice.className = `notification notification--${type === 'error' ? 'error' : 'success'}`;
    notice.style.opacity = '0';
    notice.setAttribute('role', type === 'error' ? 'alert' : 'status');
    const text = document.createElement('span');
    text.textContent = message;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'notification__close';
    close.setAttribute('aria-label', 'Закрыть уведомление');
    close.textContent = '×';
    notice.append(text, close);
    let closing = false;
    let timer;
    function dismiss(immediate = false) {
      if (closing && !immediate) return;
      closing = true;
      clearTimeout(timer);
      if (immediate) {
        cancelAnimationFrame(notice.animationFrame);
        notice.remove();
      } else animate(notice, Number(notice.style.opacity), 0, () => notice.remove());
    }
    close.addEventListener('click', () => dismiss());
    notice.dismiss = dismiss;
    while (stack.children.length >= 4) stack.firstElementChild.dismiss(true);
    stack.append(notice);
    animate(notice, 0, 1);
    timer = setTimeout(dismiss, lifetime);
  };
})();
