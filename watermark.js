(function () {
  var canvas = document.getElementById("rhizome-watermark");
  if (!canvas) return;

  var MAX_SEG = 28;
  var nodes = [];
  var clock = 0;
  var nextId = 1;
  var baseAngle = Math.random() * Math.PI * 2;
  var pointerX = 99;
  var pointerY = 99;
  var pointerHeat = 0;

  function addNode(opts) {
    var n = {
      id: nextId++,
      parent: opts.parent || null,
      strand: opts.strand,
      bx: opts.x,
      by: opts.y,
      x: opts.x,
      y: opts.y,
      ang: opts.ang,
      rBase: opts.rBase,
      rTip: opts.rTip,
      grow: opts.grow !== undefined ? opts.grow : 0.001,
      growRate: opts.growRate || 0.26 + Math.random() * 0.14,
      age: opts.age || 0,
      maxAge: opts.maxAge || 16 + Math.random() * 14,
      retracting: false,
      phase: Math.random() * Math.PI * 2,
      children: 0
    };
    if (n.parent) n.parent.children++;
    nodes.push(n);
    return n;
  }

  /* Seed 3 separate interlocking rhizome roots */
  var roots = [];
  for (var s = 0; s < 3; s++) {
    var a = baseAngle + (s * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.28;
    var dist = 0.21 + Math.random() * 0.05;
    var root = addNode({
      parent: null,
      strand: s,
      x: Math.cos(a) * dist,
      y: Math.sin(a) * dist,
      ang: a + (Math.random() - 0.5) * 0.5,
      rBase: 0.068,
      rTip: 0.072,
      grow: 1,
      age: 2,
      maxAge: 9999
    });
    roots.push(root);
  }

  function distToSegment(px, py, ax, ay, bx, by) {
    var vx = bx - ax;
    var vy = by - ay;
    var wx = px - ax;
    var wy = py - ay;
    var l2 = vx * vx + vy * vy;
    var t = l2 > 1e-6 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / l2)) : 0;
    var dx = px - (ax + t * vx);
    var dy = py - (ay + t * vy);
    return Math.hypot(dx, dy);
  }

  function candidateClear(candX, candY, parent, strand) {
    var r = Math.hypot(candX, candY);
    if (r > 0.78) return -999;

    var minScore = 999;
    for (var i = 0; i < nodes.length; i++) {
      var o = nodes[i];
      if (o === parent) continue;
      var dNode = Math.hypot(candX - o.bx, candY - o.by);
      var need = o.strand === strand ? 0.132 : 0.195;
      if (dNode < need) return -999;
      minScore = Math.min(minScore, dNode - need);

      if (o.parent) {
        var dSeg = distToSegment(candX, candY, o.parent.bx, o.parent.by, o.bx, o.by);
        var segNeed = o.strand === strand ? 0.118 : 0.178;
        if (o.parent === parent && o.strand === strand) segNeed = 0.108;
        if (dSeg < segNeed) return -999;
        minScore = Math.min(minScore, dSeg - segNeed);

        var dMid = distToSegment(
          (parent.bx + candX) * 0.5,
          (parent.by + candY) * 0.5,
          o.parent.bx,
          o.parent.by,
          o.bx,
          o.by
        );
        var midNeed = o.strand === strand ? 0.075 : 0.162;
        if (o.parent !== parent && dMid < midNeed) return -999;
      }
    }

    var centerBias = -Math.abs(r - 0.44) * 0.12;
    var tropism = 0;
    if (pointerHeat > 0.05) {
      var dp = Math.hypot(candX - pointerX, candY - pointerY);
      tropism = Math.max(0, 0.35 - dp * 0.35) * pointerHeat;
    }
    return minScore + centerBias + tropism + Math.random() * 0.08;
  }

  function trySprout(initialFull) {
    var segCount = nodes.length - roots.length;
    if (segCount >= MAX_SEG - 3) return false;

    /* Balance growth across the 3 strands */
    var counts = [0, 0, 0];
    for (var i = 0; i < nodes.length; i++) counts[nodes[i].strand]++;

    var pool = nodes.filter(function (n) {
      return !n.retracting && n.grow > 0.72 && n.children < 3;
    });
    if (!pool.length) return false;

    pool.sort(function (a, b) {
      return counts[a.strand] - counts[b.strand] + (Math.random() - 0.5) * 1.6;
    });

    for (var p = 0; p < Math.min(pool.length, 7); p++) {
      var parent = pool[p];
      var best = null;
      var bestScore = -999;
      for (var attempt = 0; attempt < 14; attempt++) {
        var turn =
          parent.children === 0
            ? (Math.random() - 0.5) * 1.35
            : (Math.random() < 0.5 ? -1 : 1) * (0.65 + Math.random() * 0.85);
        var ang = parent.ang + turn;
        var len = 0.18 + Math.random() * 0.085;
        var cx = parent.bx + Math.cos(ang) * len;
        var cy = parent.by + Math.sin(ang) * len;
        var sc = candidateClear(cx, cy, parent, parent.strand);
        if (sc > bestScore) {
          bestScore = sc;
          best = { x: cx, y: cy, ang: ang };
        }
      }
      if (best && bestScore > -100) {
        var depthScale = parent.parent ? 0.92 : 1.0;
        addNode({
          parent: parent,
          strand: parent.strand,
          x: best.x,
          y: best.y,
          ang: best.ang,
          rBase: Math.max(0.044, parent.rTip * 0.78),
          rTip: (0.058 + Math.random() * 0.017) * depthScale,
          grow: initialFull ? 0.65 + Math.random() * 0.35 : 0.001,
          age: initialFull ? Math.random() * 8 : 0
        });
        return true;
      }
    }
    return false;
  }

  var reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var initialTargets = reducedMotion ? 21 : 14;
  for (var k = 0; k < initialTargets; k++) trySprout(true);

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  var sproutTimer = 0;
  function updateGraph(dt) {
    clock += dt;
    pointerHeat *= Math.pow(0.55, dt);
    sproutTimer += dt;

    if (sproutTimer > 0.55) {
      sproutTimer = 0;
      trySprout(false);
    }

    var activeSegs = nodes.length - roots.length;
    for (var i = nodes.length - 1; i >= 0; i--) {
      var n = nodes[i];
      n.age += dt;

      if (n.parent) {
        if (!n.retracting) {
          n.grow = Math.min(1, n.grow + dt * n.growRate);
          if (n.age > n.maxAge && n.children === 0 && activeSegs > 13) {
            n.retracting = true;
          }
        } else {
          n.grow -= dt * 0.22;
          if (n.grow <= 0.001) {
            n.parent.children = Math.max(0, n.parent.children - 1);
            nodes.splice(i, 1);
            activeSegs--;
            continue;
          }
        }
      }

      /* Gentle botanical sway + subtle cursor tropism */
      var swayAmp = n.parent ? 0.022 : 0.011;
      var ox = Math.sin(clock * 0.62 + n.phase + n.by * 2.4) * swayAmp;
      var oy = Math.cos(clock * 0.53 + n.phase * 1.3 - n.bx * 2.4) * swayAmp;
      if (pointerHeat > 0.02 && n.parent) {
        var dxp = pointerX - n.bx;
        var dyp = pointerY - n.by;
        var dp = Math.hypot(dxp, dyp);
        if (dp < 0.65 && dp > 0.02) {
          var pull = (1 - dp / 0.65) * 0.032 * pointerHeat;
          ox += (dxp / dp) * pull;
          oy += (dyp / dp) * pull;
        }
      }
      n.x = n.bx + ox;
      n.y = n.by + oy;
    }
  }

  updateGraph(0.016);

  /* WebGL1 Smooth-SDF 3-Strand Renderer */
  var gl =
    canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true }) ||
    canvas.getContext("experimental-webgl", { alpha: true, antialias: false, premultipliedAlpha: true });

  var segA = new Float32Array(MAX_SEG * 4);
  var segB = new Float32Array(MAX_SEG * 4);
  var renderFrame;

  if (gl) {
    var vsSrc =
      "attribute vec2 a_pos;" +
      "varying vec2 v_p;" +
      "void main() {" +
      "  v_p = vec2(a_pos.x, -a_pos.y);" +
      "  gl_Position = vec4(a_pos, 0.0, 1.0);" +
      "}";

    var fsSrc =
      "precision highp float;" +
      "varying vec2 v_p;" +
      "uniform vec4 u_segA[" + MAX_SEG + "];" +
      "uniform vec4 u_segB[" + MAX_SEG + "];" +
      "uniform float u_px;" +
      "float smin(float a, float b, float k) {" +
      "  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);" +
      "  return mix(b, a, h) - k * h * (1.0 - h);" +
      "}" +
      "float sdLobe(vec2 p, vec2 a, vec2 b, float rA, float rB) {" +
      "  vec2 pa = p - a;" +
      "  vec2 ba = b - a;" +
      "  float l2 = dot(ba, ba);" +
      "  float h = l2 > 0.000001 ? clamp(dot(pa, ba) / l2, 0.0, 1.0) : 0.0;" +
      "  float neck = 1.0 - 0.24 * sin(h * 3.14159265);" +
      "  float s = h * h * (3.0 - 2.0 * h);" +
      "  float rad = mix(rA, rB, s) * (l2 > 0.0001 ? neck : 1.0);" +
      "  return length(pa - ba * h) - rad;" +
      "}" +
      "void main() {" +
      "  float d0 = 9.0;" +
      "  float d1 = 9.0;" +
      "  float d2 = 9.0;" +
      "  float kSmooth = 0.068;" +
      "  for (int i = 0; i < " + MAX_SEG + "; i++) {" +
      "    vec4 info = u_segB[i];" +
      "    if (info.w > 0.5) {" +
      "      vec4 pts = u_segA[i];" +
      "      float d = sdLobe(v_p, pts.xy, pts.zw, info.x, info.y);" +
      "      if (info.z < 0.5) d0 = smin(d0, d, kSmooth);" +
      "      else if (info.z < 1.5) d1 = smin(d1, d, kSmooth);" +
      "      else d2 = smin(d2, d, kSmooth);" +
      "    }" +
      "  }" +
      "  float d = min(d0, min(d1, d2));" +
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

    var uSegA = gl.getUniformLocation(prog, "u_segA[0]");
    var uSegB = gl.getUniformLocation(prog, "u_segB[0]");
    var uPx = gl.getUniformLocation(prog, "u_px");

    renderFrame = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      segA.fill(0);
      segB.fill(0);
      var slot = 0;
      for (var i = 0; i < nodes.length && slot < MAX_SEG; i++) {
        var n = nodes[i];
        var o = slot * 4;
        if (!n.parent) {
          segA[o] = n.x;
          segA[o + 1] = n.y;
          segA[o + 2] = n.x;
          segA[o + 3] = n.y;
          segB[o] = n.rBase;
          segB[o + 1] = n.rTip;
          segB[o + 2] = n.strand;
          segB[o + 3] = 1;
          slot++;
        } else {
          var g = easeInOut(Math.max(0, Math.min(1, n.grow)));
          var tx = n.parent.x + (n.x - n.parent.x) * g;
          var ty = n.parent.y + (n.y - n.parent.y) * g;
          segA[o] = n.parent.x;
          segA[o + 1] = n.parent.y;
          segA[o + 2] = tx;
          segA[o + 3] = ty;
          segB[o] = n.rBase * (0.45 + 0.55 * g);
          segB[o + 1] = n.rTip * (0.3 + 0.7 * g);
          segB[o + 2] = n.strand;
          segB[o + 3] = 1;
          slot++;
        }
      }

      gl.viewport(0, 0, w, h);
      gl.uniform4fv(uSegA, segA);
      gl.uniform4fv(uSegB, segB);
      gl.uniform1f(uPx, 2.2 / w);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
  } else {
    renderFrame = function () {};
  }

  renderFrame();
  if (reducedMotion) return;

  var introEl = canvas.parentElement;
  if (introEl) {
    introEl.addEventListener(
      "pointermove",
      function (ev) {
        var rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        var ny = ((ev.clientY - rect.top) / rect.height) * 2 - 1;
        if (Math.abs(nx) < 1.3 && Math.abs(ny) < 1.3) {
          pointerX = nx;
          pointerY = ny;
          pointerHeat = 1.0;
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

  var last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible || document.hidden) {
      last = now;
      return;
    }
    var dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    updateGraph(dt);
    renderFrame();
  }
  requestAnimationFrame(loop);
})();
