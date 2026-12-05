(() => {
  const services = document.getElementById("services");
  if (!services) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);
  let frame = null;

  function paint() {
    frame = null;
    const viewport = document.documentElement.clientHeight;
    const bounds = services.getBoundingClientRect();
    const entrance = clamp((viewport - bounds.top) / Math.min(bounds.height || 1, viewport * .82));
    const travel = clamp((viewport - bounds.top) / (bounds.height + viewport));
    const departure = ease(clamp((viewport * .8 - bounds.bottom) / (viewport * .8)));
    services.style.setProperty('--services-reveal', ease(entrance) * (1 - departure));
    services.style.setProperty('--services-scale', 1.09 - departure * .23);
    services.style.setProperty('--services-near-shift', (1 - travel * 2) * 34 + 'px');
    services.style.setProperty('--services-shift', (travel * 2 - 1) * 22 + 'px');
  }

  function queueRender() {
    if (!motion.matches && frame === null) frame = requestAnimationFrame(paint);
  }

  window.addEventListener('scroll', queueRender, { passive: true });
  window.addEventListener('resize', queueRender);
  window.addEventListener('pageshow', queueRender);
  motion.addEventListener('change', queueRender);
  queueRender();
})();
