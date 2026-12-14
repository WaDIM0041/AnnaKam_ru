// The wave and the hanging fibers share the coordinates of the original artwork.
(() => {
  const section = document.querySelector('.studio-home #services');
  if (!section) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-width: 700px)');
  const directory = new URL('.', document.currentScript.src);
  const canvas = document.createElement('canvas');
  canvas.className = 'services-motion';
  canvas.setAttribute('aria-hidden', 'true');

  const common = `#version 300 es
    precision highp float;
    uniform float time;
    uniform vec2 view;
    uniform vec2 pointer;
    uniform bool mobile;

    vec2 center() {
      return vec2(.5 + (1. - view.x) * (mobile ? .085 : .105), .52);
    }

    float crest(float x) {
      return mobile ? .87 - .28 * pow(x, 2.) : .91 - .49 * pow(x, 2.7);
    }

    float swell(float x, float depth) {
      return .021 * sin(10. * x - time * 1.12 + depth * 3.2)
           + .011 * sin(18. * x + time * .84 - depth * 4.);
    }
  `;

  const backdrop = `
    uniform sampler2D artwork;
    in vec2 uv;
    out vec4 color;
    void main() {
      vec2 p = center() + (uv - .5) * view;
      float water = smoothstep(-.27, .02, p.y - crest(p.x));
      float depth = (p.y - crest(p.x)) * 3.;
      p -= pointer * (.2 + water * .55);
      p.y -= water * swell(p.x, depth) * (1. - smoothstep(.92, 1., p.y));
      p.x += water * .005 * sin(19. * p.y + time * .8);
      p.y += (1. - water) * .009 * sin(p.x * 34. - time);
      vec3 light = texture(artwork, p).rgb;
      float ripple = sin(25. * p.x + 16. * p.y - time * 2.);
      float pulse = sin(12. * p.y - time * 3. + 24. * p.x);
      light *= 1. + .23 * mix(pulse, ripple, water);
      color = vec4(light, 1.);
    }`;

  const particles = `
    uniform float pixelRatio;
    out vec4 tint;
    out float trail;
    float random(float n) {
      return fract(sin(n * 7.31 + 3.) * 14461.7);
    }
    void main() {
      float id = float(gl_VertexID);
      float seed = random(id);
      float depth = random(id + 53.) - .5;
      float size = 1. / (1. - depth * .85);
      float x, y, intensity;
      vec3 hue = seed > .87 ? vec3(1., .76, .4) : mix(vec3(.04,.79,1.), vec3(.7,1.,.98),seed);
      if (id < 100.) {
        // Pulses travel down individual strands, fading at the surface.
        float progress = fract(random(id + 16.) + time * (.09 + seed * .16));
        x = mobile ? .415 + .52 * random(id + 29.) : .586 + .225 * random(id + 29.);
        y = progress * (crest(x) + .04);
        intensity = smoothstep(0., .07, progress) * (1. - smoothstep(.82, 1., progress));
        trail = .85;
        gl_PointSize = pixelRatio * (14. + 23. * seed) * size;
      } else {
        // A bank of ribbons at different depths rolls across the lower edge.
        float row = mod(id, 16.);
        depth = row / 15. - .5;
        size = 1. / (1. - depth * .85);
        x = fract(random(id + 7.) + time * (.016 + .013 * size));
        y = crest(x) + depth * .125 + swell(x, depth) - .018
            + .016 * sin(13. * x - time + row * 1.71) + (seed - .5) * .009;
        intensity = (.64 + .45 * sin(time * 1.9 + seed * 22. + x * 10.)) * size;
        trail = 0.;
        gl_PointSize = pixelRatio * (2.6 + 4.8 * pow(seed, 6.)) * size;
      }
      vec2 position = (vec2(x,y) - center() + pointer * (size - .32)) / view;
      gl_Position = vec4(position * vec2(2.,-2.), 0., 1.);
      tint = vec4(hue, intensity);
    }`;

  const glow = `
    in vec4 tint;
    in float trail;
    out vec4 color;
    void main() {
      vec2 p = gl_PointCoord * 2. - 1.;
      float light;
      if (trail > 0.) {
        p.y -= .72;
        float d = length(p * 8.);
        light = exp(-d * d) + .23 * exp(-d * .65)
              + .45 * exp(-abs(p.x) * 38.) * smoothstep(-1.72, 0., p.y) * step(p.y,0.);
      } else {
        float d = dot(p,p);
        light = exp(-d * 6.) + .18 * (1. - smoothstep(.1,1.,d));
      }
      color = vec4(tint.rgb * tint.a * light, 1.);
    }`;

  function program(gl, vertex, fragment) {
    const pass = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, common + source);
      gl.compileShader(shader);
      gl.attachShader(pass, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(pass);
    if (!gl.getProgramParameter(pass, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pass));
    const uniform = name => gl.getUniformLocation(pass, name);
    return {
      pass, time: uniform('time'), view: uniform('view'), mobile: uniform('mobile'),
      pointer: uniform('pointer'), pixelRatio: uniform('pixelRatio')
    };
  }

  let gl, surface, sparks, image;
  let visible = false;
  const motionSpeed = 0.75;
  let frame = 0, last = 0, elapsed = 0;
  let targetX = 0, targetY = 0, tiltX = 0, tiltY = 0;
  let viewX, viewY, pixelRatio;

  function resize() {
    if (!image) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    pixelRatio = Math.min(devicePixelRatio, 1.5, Math.sqrt(1800000 / (width * height)));
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const ratio = width / height / (image.width / image.height);
    // Keep the waterfall and the crest in view on tall tablets and wide monitors.
    viewX = Math.max(portrait.matches ? .37 : .44, Math.min(1, ratio)) * .97;
    viewY = Math.max(.86, Math.min(1, 1 / ratio)) * .93;
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 1000 / 30 - 1) return;
    const delta = Math.min(.08, (now - last) / 1000) * motionSpeed;
    elapsed += delta;
    last = now;
    const ease = 1 - Math.exp(-delta * 4);
    tiltX += (targetX - tiltX) * ease;
    tiltY += (targetY - tiltY) * ease;
    for (const layer of [surface, sparks]) {
      gl.useProgram(layer.pass);
      gl.uniform1f(layer.time, elapsed);
      gl.uniform2f(layer.view, viewX, viewY);
      gl.uniform2f(layer.pointer, tiltX, tiltY);
      gl.uniform1i(layer.mobile, portrait.matches);
      if (layer === surface) {
        gl.disable(gl.BLEND);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else {
        gl.enable(gl.BLEND);
        gl.uniform1f(layer.pixelRatio, pixelRatio);
        gl.drawArrays(gl.POINTS, 0, portrait.matches ? 1100 : 2600);
      }
    }
    if (!canvas.classList.contains('is-ready')) canvas.classList.add('is-ready');
  }

  function loadArt() {
    const next = new Image();
    next.onload = () => {
      if (next.src !== artURL() || gl.isContextLost()) return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, next);
      image = next;
      resize();
      sync();
    };
    next.src = artURL();
  }

  function artURL() {
    return new URL(portrait.matches ? 'services-fibers-mobile.webp' : 'services-fibers.webp', directory).href;
  }

  function init() {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;
    surface = program(gl, `
      out vec2 uv;
      void main() {
        vec2 pos = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
        uv = vec2(pos.x, 1. - pos.y);
        gl_Position = vec4(pos * 2. - 1., 0., 1.);
      }`, backdrop);
    sparks = program(gl, particles, glow);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    section.prepend(canvas);
    new ResizeObserver(resize).observe(canvas);
    portrait.addEventListener('change', loadArt);
    loadArt();
  }

  function sync() {
    if (!visible || document.hidden || reduced.matches || gl?.isContextLost()) {
      cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    if (!gl) {
      try {
        init();
      } catch (error) {
        console.warn('Фон услуг перешёл в статичный режим', error);
        return;
      }
    }
    if (image && !frame) frame = requestAnimationFrame(draw);
  }

  canvas.addEventListener('webglcontextlost', () => {
    canvas.classList.remove('is-ready');
    sync();
  });
  section.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !frame) return;
    const rect = section.getBoundingClientRect();
    targetX = ((event.clientX - rect.left) / rect.width - .5) * .024;
    targetY = ((event.clientY - rect.top) / rect.height - .5) * .036;
  });
  section.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(section);
})();
