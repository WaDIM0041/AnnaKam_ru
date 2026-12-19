(() => {
  const link = document.querySelector('#novel .about-project > a');
  if (!link) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.setAttribute('aria-hidden', 'true');
  link.append(canvas);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const stars = Array.from({length: 400}, () => ({
    x: Math.random(), y: Math.random(), z: Math.random(), phase: Math.random() * tau
  }));

  function halo(context, x, y, radius, color) {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'transparent');
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  // Cache the spiral arms once. Their inclination is applied after rotation.
  function galaxyTexture() {
    const disk = document.createElement('canvas');
    disk.width = disk.height = 640;
    const g = disk.getContext('2d');
    g.translate(320, 320);
    g.globalCompositeOperation = 'lighter';
    halo(g, 0, 0, 308, '#4368ae72');
    for (let i = 0; i < 14500; i++) {
      const r = Math.random();
      const angle = i % 3 * tau / 3 + 6 * r + (Math.random() - .5) * (i % 4 ? .55 : 4);
      const x = Math.cos(angle) * r * 290 + Math.random() * 12 - 6;
      const y = Math.sin(angle) * r * 290 + Math.random() * 12 - 6;
      const size = .6 + Math.random() * 2;
      g.globalAlpha = (1 - r) * .85;
      g.fillStyle = i % 5 ? '#93cdff' : '#ffceae';
      g.fillRect(x, y, size, size);
      if (i % 13 === 0) halo(g, x, y, 18, '#6997ff48');
    }
    g.globalAlpha = 1;
    halo(g, 0, 0, 95, '#83aaff');
    halo(g, 0, 0, 46, '#fff0cb');
    return disk;
  }

  let disk, width, height, time = 0, last = 0, frame = 0, visible = false;
  let dx = 0, dy = 0, aimX = 0, aimY = 0;

  function spiral(x, y, size, tilt, speed) {
    ctx.save();
    ctx.translate(x + dx * 6, y + dy * 6);
    ctx.rotate(tilt);
    ctx.scale(1, .43 + .03 * dy);
    ctx.rotate(time * speed);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(disk, -size, -size, size * 2, size * 2);
    ctx.restore();
  }

  function cube(unit) {
    ctx.save();
    ctx.translate(width * .67 + dx * 16, height * .64 + 7 * Math.sin(time * .7) + dy * 12);
    ctx.rotate(-.14 + .05 * Math.sin(time * .39));
    halo(ctx, 0, 0, unit * .48, '#795dcb80');
    halo(ctx, -unit * .09, -unit * .08, unit * .3, '#62dcff99');
    const yaw = .49 + .21 * Math.sin(time * .43) + dx * .17;
    const pitch = .31 + .09 * Math.cos(time * .59) - dy * .09;
    function project(x, y, z) {
      const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
      const scale = unit * .103 / (1 - .09 * (depth * Math.cos(pitch) + y * Math.sin(pitch)));
      return [(x * Math.cos(yaw) + z * Math.sin(yaw)) * scale,
              (y * Math.cos(pitch) - depth * Math.sin(pitch)) * scale];
    }
    const corners = Array.from({length:8}, (_, i) => project(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1));
    function face(indices, top, bottom) {
      const fill = ctx.createLinearGradient(0, -unit * .14, 0, unit * .15);
      fill.addColorStop(0, top);
      fill.addColorStop(1, bottom);
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#9fdcff80';
      ctx.lineWidth = .8;
      ctx.beginPath();
      for (const index of indices) ctx.lineTo(...corners[index]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    face([0, 4, 6, 2], '#304766', '#030719');
    face([2, 6, 7, 3], '#060912', '#564889');
    face([4, 5, 7, 6], '#101929', '#010208');
    for (const x of [-.18, .18]) {
      const [u,v] = project(x, -.08, 1);
      halo(ctx,u,v,unit * .026,'#32aaffbb');
      halo(ctx,u,v,2.5,'#fff');
    }
    ctx.restore();
  }

  function paint() {
    disk ??= galaxyTexture();
    const unit = Math.min(width, height * 1.35);
    ctx.clearRect(0, 0, width, height);
    spiral(width * .31, height * .34, unit * .31, -.43, .105);
    spiral(width * .79, height * .2, unit * .115, -.72, -.15);
    for (const star of stars) {
      const depth = (star.z + time * .032) % 1;
      const zoom = .6 + depth * depth * 1.65;
      const x = width * (.47 + (star.x - .47) * zoom) + dx * 22 * depth;
      const y = height * (.45 + (star.y - .45) * zoom) + dy * 18 * depth;
      const size = .6 + depth * depth * 1.6;
      ctx.globalAlpha = Math.sin(depth * Math.PI) * (.72 + .28 * Math.sin(star.phase + time * 1.6));
      if (star.phase < .5) halo(ctx, x, y, size * 5, '#73baffbb');
      ctx.fillStyle = star.phase < 1 ? '#ffe6be' : '#d3eeff';
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;
    cube(unit / 1.5);
    link.classList.add('sky-ready');
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - last < 32) return;
    const step = Math.min(.08, (now - last) / 1000);
    last = now;
    time += step;
    dx += (aimX - dx) * step * 4;
    dy += (aimY - dy) * step * 4;
    paint();
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    width = link.clientWidth;
    height = link.clientHeight;
    const scale = Math.min(2, devicePixelRatio);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    paint();
    if (!reduced.matches) frame = requestAnimationFrame(animate);
  }

  link.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const rect = link.getBoundingClientRect();
    aimX = (event.clientX - rect.left) / width * 2 - 1;
    aimY = (event.clientY - rect.top) / height * 2 - 1;
  });
  link.addEventListener('pointerleave', () => { aimX = aimY = 0; });
  new ResizeObserver(sync).observe(link);
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(link);
})();
