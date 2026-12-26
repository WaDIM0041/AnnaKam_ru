(() => {
  const hero = document.querySelector('.studio-hero');
  if (!hero) return;

  const services = document.getElementById("services");
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);
  let frame = null;
  let previousTime;
  let progress = 0;
  let distance;
  let delay = 0;
  const scrollProgress = () => clamp((window.scrollY - delay) / distance);

  function paint() {
    const retreat = ease(clamp(progress / .85));
    const fade = ease(clamp((progress - .12) / .88));
    hero.style.setProperty('--hero-photo-scale', 1 - retreat * .24);
    hero.style.setProperty('--hero-photo-opacity', 1 - fade);
    if (services) {
      const viewport = document.documentElement.clientHeight;
      const bounds = services.getBoundingClientRect();
      const visibleDepth = (viewport - bounds.top) / Math.min(bounds.height || 1, viewport);
      const entrance = ease(clamp((visibleDepth - .24) / .66));
      const travel = clamp((viewport - bounds.top) / (bounds.height + viewport));
      const departure = ease(clamp((viewport * .8 - bounds.bottom) / (viewport * .8)));
      services.style.setProperty('--services-reveal', entrance * (1 - departure));
      services.style.setProperty('--services-scale', 1.09 - departure * .23);
      services.style.setProperty('--services-near-shift', (1 - travel * 2) * 34 + 'px');
      services.style.setProperty('--services-shift', ((1 - entrance) * 74 - departure * 24) + 'px');
    }
  }

  function render(time) {
    frame = null;
    const target = scrollProgress();
    const elapsed = previousTime === undefined ? 16.7 : Math.min(time - previousTime, 50);
    progress += (target - progress) * (1 - Math.exp(-elapsed / 95));
    if (Math.abs(target - progress) < .002) progress = target;
    paint();

    previousTime = time;
    if (progress !== target) queueRender();
    else previousTime = undefined;
  }

  function queueRender() {
    if (!motion.matches && frame === null) frame = window.requestAnimationFrame(render);
  }

  function measure() {
    const bounds = hero.getBoundingClientRect();
    const viewport = document.documentElement.clientHeight;
    const top = bounds.top + window.scrollY;
    hero.style.setProperty('--hero-photo-top', top + 'px');
    hero.style.setProperty('--hero-photo-height', bounds.height + 'px');
    distance = Math.max(220, Math.min(450, (viewport - top) * .62));
    delay = 0;
    if (matchMedia('(max-width: 700px)').matches) {
      const copy = hero.querySelector('.hero-copy');
      const photoHeight = copy.getBoundingClientRect().top - bounds.top;
      delay = photoHeight * .55;
      distance = photoHeight * .85;
    }
  }

  function sync() {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
    previousTime = undefined;
    measure();
    hero.classList.toggle('is-photo-pinned', !motion.matches);
    progress = motion.matches ? 0 : scrollProgress();
    paint();
  }

  window.addEventListener('scroll', queueRender, { passive: true });
  window.addEventListener('resize', sync);
  window.addEventListener('pageshow', sync);
  motion.addEventListener('change', sync);
  new ResizeObserver(measure).observe(hero);
  sync();
})();
