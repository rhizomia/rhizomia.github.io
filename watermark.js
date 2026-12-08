(function () {
  var canvas = document.getElementById("rhizome-watermark");
  if (!canvas) return;

  var G = 15;
  var TEX = 16;
  var CELLS = G * G;

  var curr = new Uint8Array(CELLS);
  var prev = new Uint8Array(CELLS);
  var next = new Uint8Array(CELLS);

  /* Deterministic organic jitter per lattice site so patterns feel botanical, not graph-paper stiff */
  var jitX = new Float32Array(CELLS);
  var jitY = new Float32Array(CELLS);
  var rimFade = new Float32Array(CELLS);
  var seedPhase = Math.random() * 100;

  for (var y = 0; y < G; y++) {
    for (var x = 0; x < G; x++) {
      var i = y * G + x;
      var jx = 0.19 * Math.sin(x * 2.17 + y * 1.31 + seedPhase);
      var jy = 0.19 * Math.cos(x * 1.43 - y * 2.09 - seedPhase);
      jitX[i] = jx;
      jitY[i] = jy;
      var dx = x + 0.5 + jx - G * 0.5;
      var dy = y + 0.5 + jy - G * 0.5;
      var r = Math.hypot(dx, dy) / (G * 0.435);
      var t = Math.max(0, Math.min(1, (1.0 - r) / 0.28));
      rimFade[i] = t * t * (3 - 2 * t);
    }
  }

  function idx(x, y) {
    var wx = ((x % G) + G) % G;
    var wy = ((y % G) + G) % G;
    return wy * G + wx;
  }

  /* Classic lively multi-cluster Conway seeds (R-pentomino, Acorn, Toad, Beacon, Gliders) */
  var PATTERNS = [
    /* R-pentomino + glider + toad oscillator */
    [
      [0, -1], [1, -1], [-1, 0], [0, 0], [0, 1],
      [-4, -3], [-3, -2], [-5, -1], [-4, -1], [-3, -1],
      [2, 3], [3, 3], [4, 3], [1, 4], [2, 4], [3, 4]
    ],
    /* Pi-heptomino + blinker + glider */
    [
      [-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1],
      [3, -3], [3, -2], [3, -1],
      [-4, 2], [-3, 2], [-2, 2], [-2, 1], [-3, 0]
    ],
    /* Acorn + beacon oscillator + blinker */
    [
      [-2, -1], [0, 0], [-3, 1], [-2, 1], [1, 1], [2, 1], [3, 1],
      [2, -4], [3, -4], [2, -3], [4, -1], [5, -1], [5, -2],
      [-4, -3], [-3, -3], [-2, -3]
    ],
    /* Bunnies methuselah + toad */
    [
      [-3, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [2, 1], [-2, 2], [0, 2],
      [-2, -4], [-1, -4], [0, -4], [-3, -3], [-2, -3], [-1, -3]
    ]
  ];

  var patternCursor = Math.floor(Math.random() * PATTERNS.length);

  function injectSeed(keepExisting) {
    if (!keepExisting) curr.fill(0);
    var pat = PATTERNS[patternCursor % PATTERNS.length];
    patternCursor++;
    var rot = Math.floor(Math.random() * 4);
    var cx = Math.floor(G * 0.5) + (Math.random() < 0.5 ? 0 : -1);
    var cy = Math.floor(G * 0.5) + (Math.random() < 0.5 ? 0 : 1);
    for (var k = 0; k < pat.length; k++) {
      var px = pat[k][0];
      var py = pat[k][1];
      for (var r = 0; r < rot; r++) {
        var tmp = px;
        px = -py;
        py = tmp;
      }
      curr[idx(cx + px, cy + py)] = 1;
    }
  }

  injectSeed(false);
  /* Pre-advance 3 generations so the opening pattern is already an organic multi-cluster */
  var histHashes = [0, 0, 0, 0];
  var stallTicks = 0;

  function hashGrid(arr) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < CELLS; i++) {
      if (arr[i] && rimFade[i] > 0.15) {
        h ^= i + 17;
        h = Math.imul(h, 16777619) >>> 0;
      }
    }
    return h;
  }

  function stepConway() {
    prev.set(curr);
    var visibleAlive = 0;
    for (var y = 0; y < G; y++) {
      for (var x = 0; x < G; x++) {
        var n =
          curr[idx(x - 1, y - 1)] +
          curr[idx(x, y - 1)] +
          curr[idx(x + 1, y - 1)] +
          curr[idx(x - 1, y)] +
          curr[idx(x + 1, y)] +
          curr[idx(x - 1, y + 1)] +
          curr[idx(x, y + 1)] +
          curr[idx(x + 1, y + 1)];
        var i = y * G + x;
        var alive = curr[i] ? (n === 2 || n === 3 ? 1 : 0) : n === 3 ? 1 : 0;
        next[i] = alive;
        if (alive && rimFade[i] > 0.2) visibleAlive++;
      }
    }
    curr.set(next);

    var h = hashGrid(curr);
    if (h === histHashes[0] || h === histHashes[1] || h === histHashes[2]) {
      stallTicks++;
    } else {
      stallTicks = Math.max(0, stallTicks - 1);
    }
    histHashes.pop();
    histHashes.unshift(h);

    /* Re-nucleate a fresh methuselah/glider seed if the dish goes sparse or locks into static still-lifes */
    if (visibleAlive < 10 || stallTicks >= 5) {
      stallTicks = 0;
      injectSeed(visibleAlive >= 5);
    }
  }

  stepConway();
  stepConway();
  prev.set(curr);

  /* Track sprout/retract anchor neighbor per cell so births bud out of a neighbor and deaths retract into one */
  var anchorDX = new Int8Array(CELLS);
  var anchorDY = new Int8Array(CELLS);
  var DIRS = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [-1, 1], [1, -1], [-1, -1]
  ];

  function computeAnchors() {
    for (var y = 0; y < G; y++) {
      for (var x = 0; x < G; x++) {
        var i = y * G + x;
        anchorDX[i] = 0;
        anchorDY[i] = 0;
        if (curr[i] !== prev[i]) {
          /* Prefer a neighbor that stays alive across both generations */
          var found = false;
          for (var pass = 0; pass < 2 && !found; pass++) {
            for (var d = 0; d < 8; d++) {
              var nx = x + DIRS[d][0];
              var ny = y + DIRS[d][1];
              if (nx < 0 || nx >= G || ny < 0 || ny >= G) continue;
              var ni = ny * G + nx;
              var ok = pass === 0 ? curr[ni] && prev[ni] : curr[i] ? prev[ni] : curr[ni];
              if (ok) {
                anchorDX[i] = DIRS[d][0];
                anchorDY[i] = DIRS[d][1];
                found = true;
                break;
              }
            }
          }
        }
      }
    }
  }
  computeAnchors();

  var reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* WebGL1 Smooth-Lobe Cellular Renderer */
  var gl =
    canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true }) ||
    canvas.getContext("experimental-webgl", { alpha: true, antialias: false, premultipliedAlpha: true });

  var texBuf = new Uint8Array(TEX * TEX * 4);
  var cellW = new Float32Array(CELLS);

  function easeMorph(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  var renderFrame;

  if (gl) {
    var vsSrc =
      "attribute vec2 a_pos;" +
      "varying vec2 v_gp;" +
      "void main() {" +
      "  vec2 uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);" +
      "  v_gp = uv * 11.6 + 1.7;" +
      "  gl_Position = vec4(a_pos, 0.0, 1.0);" +
      "}";

    var fsSrc =
      "precision highp float;" +
      "varying vec2 v_gp;" +
      "uniform sampler2D u_cells;" +
      "uniform float u_px;" +
      "float smin(float a, float b, float k) {" +
      "  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);" +
      "  return mix(b, a, h) - k * h * (1.0 - h);" +
      "}" +
      "vec4 readCell(int x, int y) {" +
      "  if (x < 0 || x >= 15 || y < 0 || y >= 15) return vec4(0.0, 0.0, 0.5, 0.5);" +
      "  return texture2D(u_cells, (vec2(float(x), float(y)) + 0.5) / 16.0);" +
      "}" +
      "vec2 cellPos(int x, int y, vec4 c) {" +
      "  return vec2(float(x) + 0.5, float(y) + 0.5) + (c.ba - 0.5) * 1.4;" +
      "}" +
      "bool hasBit(float maskByte, float bitVal) {" +
      "  return mod(floor(maskByte / bitVal + 0.01), 2.0) >= 0.5;" +
      "}" +
      "float sdLobe(vec2 p, vec2 a, vec2 b, float rA, float rB) {" +
      "  vec2 pa = p - a;" +
      "  vec2 ba = b - a;" +
      "  float l2 = dot(ba, ba);" +
      "  float h = l2 > 0.0001 ? clamp(dot(pa, ba) / l2, 0.0, 1.0) : 0.0;" +
      "  float neck = 1.0 - 0.30 * sin(h * 3.14159265);" +
      "  float s = h * h * (3.0 - 2.0 * h);" +
      "  float rad = mix(rA, rB, s) * (l2 > 0.001 ? neck : 1.0);" +
      "  return length(pa - ba * h) - rad;" +
      "}" +
      "void main() {" +
      "  int bx = int(floor(v_gp.x)) - 1;" +
      "  int by = int(floor(v_gp.y)) - 1;" +
      "  float d = 99.0;" +
      "  float kSmooth = 0.22;" +
      "  for (int dy = 0; dy < 4; dy++) {" +
      "    for (int dx = 0; dx < 4; dx++) {" +
      "      int cx = bx + dx;" +
      "      int cy = by + dy;" +
      "      vec4 c = readCell(cx, cy);" +
      "      float w = c.r;" +
      "      if (w > 0.015) {" +
      "        vec2 pA = cellPos(cx, cy, c);" +
      "        float rA = 0.305 * w;" +
      "        d = smin(d, length(v_gp - pA) - rA, kSmooth);" +
      "        float flags = floor(c.g * 255.0 + 0.5);" +
      "        if (hasBit(flags, 1.0)) {" +
      "          vec4 cE = readCell(cx + 1, cy);" +
      "          if (cE.r > 0.015) {" +
      "            float wb = min(w, cE.r);" +
      "            d = smin(d, sdLobe(v_gp, pA, cellPos(cx + 1, cy, cE), 0.295 * wb, 0.295 * wb), kSmooth);" +
      "          }" +
      "        }" +
      "        if (hasBit(flags, 2.0)) {" +
      "          vec4 cS = readCell(cx, cy + 1);" +
      "          if (cS.r > 0.015) {" +
      "            float wb = min(w, cS.r);" +
      "            d = smin(d, sdLobe(v_gp, pA, cellPos(cx, cy + 1, cS), 0.295 * wb, 0.295 * wb), kSmooth);" +
      "          }" +
      "        }" +
      "        if (hasBit(flags, 4.0)) {" +
      "          vec4 cSE = readCell(cx + 1, cy + 1);" +
      "          if (cSE.r > 0.015) {" +
      "            float wb = min(w, cSE.r);" +
      "            d = smin(d, sdLobe(v_gp, pA, cellPos(cx + 1, cy + 1, cSE), 0.275 * wb, 0.275 * wb), kSmooth);" +
      "          }" +
      "        }" +
      "        if (hasBit(flags, 8.0)) {" +
      "          vec4 cSW = readCell(cx - 1, cy + 1);" +
      "          if (cSW.r > 0.015) {" +
      "            float wb = min(w, cSW.r);" +
      "            d = smin(d, sdLobe(v_gp, pA, cellPos(cx - 1, cy + 1, cSW), 0.275 * wb, 0.275 * wb), kSmooth);" +
      "          }" +
      "        }" +
      "      }" +
      "    }" +
      "  }" +
      "  float mask = smoothstep(u_px, -u_px, d);" +
      "  vec3 col = vec3(0.914, 0.865, 0.849);" +
      "  gl_FragColor = vec4(col * mask, mask);" +
      "}";

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    }

    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    var aPos = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    var uCells = gl.getUniformLocation(prog, "u_cells");
    var uPx = gl.getUniformLocation(prog, "u_px");
    gl.uniform1i(uCells, 0);

    renderFrame = function (morphPhase, elapsedSec) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      var m = easeMorph(Math.max(0, Math.min(1, morphPhase)));
      texBuf.fill(0);

      for (var y = 0; y < G; y++) {
        for (var x = 0; x < G; x++) {
          var i = y * G + x;
          var pVal = prev[i];
          var cVal = curr[i];
          var rawW = pVal + (cVal - pVal) * m;
          cellW[i] = rawW * rimFade[i];
        }
      }

      for (var y2 = 0; y2 < G; y2++) {
        for (var x2 = 0; x2 < G; x2++) {
          var ii = y2 * G + x2;
          var cw = cellW[ii];
          var eOn = x2 + 1 < G && cw > 0.02 && cellW[ii + 1] > 0.02;
          var sOn = y2 + 1 < G && cw > 0.02 && cellW[ii + G] > 0.02;
          var seFull =
            x2 + 1 < G &&
            y2 + 1 < G &&
            cw > 0.02 &&
            cellW[ii + 1] > 0.02 &&
            cellW[ii + G] > 0.02 &&
            cellW[ii + G + 1] > 0.02;

          /* Open 1 edge of 2x2 blocks so Conway still-lifes curl into C/U rhizome hooks instead of square pillows */
          if (seFull) {
            if (((x2 + y2) & 1) === 0) eOn = false;
            else sOn = false;
          }

          var seOn =
            x2 + 1 < G &&
            y2 + 1 < G &&
            cw > 0.02 &&
            cellW[ii + G + 1] > 0.02 &&
            cellW[ii + 1] <= 0.08 &&
            cellW[ii + G] <= 0.08;

          var swOn =
            x2 > 0 &&
            y2 + 1 < G &&
            cw > 0.02 &&
            cellW[ii + G - 1] > 0.02 &&
            cellW[ii - 1] <= 0.08 &&
            cellW[ii + G] <= 0.08 &&
            !(cellW[ii - 1] > 0.08 && cellW[ii + G] > 0.08);

          var flags = (eOn ? 1 : 0) | (sOn ? 2 : 0) | (seOn ? 4 : 0) | (swOn ? 8 : 0);

          /* Sprout outward from anchor on birth, retract toward anchor on death, plus subtle sway */
          var pull = 0;
          if (curr[ii] && !prev[ii]) pull = (1 - m) * 0.48;
          else if (!curr[ii] && prev[ii]) pull = m * 0.48;

          var swayX = Math.sin(elapsedSec * 1.1 + x2 * 0.9 + y2 * 0.7) * 0.028;
          var swayY = Math.cos(elapsedSec * 0.95 - x2 * 0.7 + y2 * 1.1) * 0.028;
          var offX = jitX[ii] + anchorDX[ii] * pull + swayX;
          var offY = jitY[ii] + anchorDY[ii] * pull + swayY;

          var tp = (y2 * TEX + x2) * 4;
          texBuf[tp] = Math.max(0, Math.min(255, Math.round(cw * 255)));
          texBuf[tp + 1] = flags;
          texBuf[tp + 2] = Math.max(0, Math.min(255, Math.round((offX / 1.4 + 0.5) * 255)));
          texBuf[tp + 3] = Math.max(0, Math.min(255, Math.round((offY / 1.4 + 0.5) * 255)));
        }
      }

      gl.viewport(0, 0, w, h);
      gl.uniform1f(uPx, (11.6 / w) * 1.15);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TEX, TEX, 0, gl.RGBA, gl.UNSIGNED_BYTE, texBuf);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
  } else {
    renderFrame = function () {};
  }

  renderFrame(1, 0);
  if (reducedMotion) return;

  /* Cursor interaction: brushing across the watermark nucleates live Conway buds */
  var introEl = canvas.parentElement;
  var lastPaintCell = -1;
  if (introEl) {
    introEl.addEventListener(
      "pointermove",
      function (ev) {
        var rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var ux = (ev.clientX - rect.left) / rect.width;
        var uy = (ev.clientY - rect.top) / rect.height;
        var gx = Math.floor(ux * 11.6 + 1.7);
        var gy = Math.floor(uy * 11.6 + 1.7);
        if (gx >= 2 && gx < G - 2 && gy >= 2 && gy < G - 2) {
          var ci = gy * G + gx;
          if (ci !== lastPaintCell && rimFade[ci] > 0.25) {
            lastPaintCell = ci;
            curr[ci] = 1;
          }
        }
      },
      { passive: true }
    );
  }

  var visible = true;
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      visible = entries[0] ? entries[0].isIntersecting : true;
    });
    io.observe(canvas);
  }

  var TICK_SEC = 1.18;
  var MORPH_FRAC = 0.58;
  var tickAcc = TICK_SEC * 0.65;
  var totalSec = 0;
  var last = performance.now();

  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible || document.hidden) {
      last = now;
      return;
    }
    var dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    totalSec += dt;
    tickAcc += dt;

    if (tickAcc >= TICK_SEC) {
      tickAcc -= TICK_SEC;
      stepConway();
      computeAnchors();
    }

    var morphPhase = Math.min(1, tickAcc / (TICK_SEC * MORPH_FRAC));
    renderFrame(morphPhase, totalSec);
  }
  requestAnimationFrame(loop);
})();
