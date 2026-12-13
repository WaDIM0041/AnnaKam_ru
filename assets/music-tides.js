(() => {
  const panel = document.querySelector('#music .studio-music');
  if (!panel) return;

  const background = document.createElement('div');
  background.className = 'music-tides';
  background.setAttribute('aria-hidden', 'true');
  panel.prepend(background);

  function draw(layer) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const width = canvas.width = 1440;
    const height = canvas.height = 800;
    const gradient = ctx.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, '#8077ff');
    gradient.addColorStop(.48, layer ? '#db93ff' : '#7a8bff');
    gradient.addColorStop(.78, layer ? '#afaaff' : '#47fff1');
    gradient.addColorStop(1, layer ? '#70dbff' : '#65a7ff');
    ctx.strokeStyle = gradient;

    // Project successive strands of the ribbon at different depths.
    for (let row = 0; row < 40; row++) {
      const depth = row / 39;
      const scale = 1 / (1 + depth * .65);
      ctx.globalAlpha = (.12 + .43 * (1 - depth)) * (layer ? .8 : 1);
      ctx.lineWidth = (row % 10 === 0 ? 2 : 1.1) * scale;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 4) {
        const phase = x / width * 8.6 + depth * 1.95 + layer * 2.45;
        const wave = 155 * Math.sin(phase) + 49 * Math.sin(phase * 1.8 + depth);
        const y = height * (layer ? .34 : .59) + scale * wave + depth * 138;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    background.appendChild(canvas);
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !background.childElementCount) {
      draw(0);
      draw(1);
    }
    background.classList.toggle('in-view', entry.isIntersecting);
  });
  observer.observe(panel);
})();
