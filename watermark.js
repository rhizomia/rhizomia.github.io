(function () {
  var root = document.documentElement;
  var toggleBtn = document.getElementById("theme-toggle");
  var metaTheme = document.getElementById("meta-theme-color");
  var mqDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function getSavedTheme() {
    try {
      var v = localStorage.getItem("rhizomia-theme");
      return v === "dark" || v === "light" ? v : null;
    } catch (e) {
      return null;
    }
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (metaTheme) metaTheme.setAttribute("content", theme === "dark" ? "#131619" : "#f6f3eb");
    if (toggleBtn) {
      var label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
      toggleBtn.setAttribute("aria-label", label);
      toggleBtn.setAttribute("title", label);
    }
  }

  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");

  var renderHook = function () {};

  if (toggleBtn) {
    toggleBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      var sysTheme = mqDark && mqDark.matches ? "dark" : "light";
      try {
        if (next === sysTheme) localStorage.removeItem("rhizomia-theme");
        else localStorage.setItem("rhizomia-theme", next);
      } catch (e) {}
      applyTheme(next);
      renderHook();
    });
  }

  if (mqDark && mqDark.addEventListener) {
    mqDark.addEventListener("change", function (ev) {
      if (!getSavedTheme()) {
        applyTheme(ev.matches ? "dark" : "light");
        renderHook();
      }
    });
  }

  var canvas = document.getElementById("rhizome-watermark");
  if (!canvas) return;

  /*
   * Hyperbolic 7-source Huygens wave self-interference in the Poincare disk model
   * of H^2 (R_H = 1.15), with gentle Mobius disk automorphisms and conformal
   * Plateau-border nodal contours.
   */
  var gl =
    canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true }) ||
    canvas.getContext("experimental-webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return;

  var rot0 = Math.random() * Math.PI * 2.0;
  var basePhases = new Float32Array(7);
  var omegas = [0.135, -0.104, 0.083, -0.151, 0.097, -0.072, 0.119];
  for (var i = 0; i < 7; i++) {
    basePhases[i] = Math.random() * Math.PI * 2.0;
  }

  var vsSrc =
    "attribute vec2 a_pos;" +
    "varying vec2 v_p;" +
    "void main() {" +
    "  v_p = vec2(a_pos.x, -a_pos.y) * 1.04;" +
    "  gl_Position = vec4(a_pos, 0.0, 1.0);" +
    "}";

  var fsSrc =
    "precision highp float;" +
    "varying vec2 v_p;" +
    "uniform vec3 u_src[7];" +
    "uniform vec2 u_mobius;" +
    "uniform vec4 u_ptr;" +
    "uniform vec4 u_ink;" +
    "float hypDist(vec2 u, float u2, vec2 q) {" +
    "  float q2 = dot(q, q);" +
    "  vec2 diff = u - q;" +
    "  float delta = 2.0 * dot(diff, diff) / max(0.0001, (1.0 - u2) * (1.0 - q2));" +
    "  return log(1.0 + delta + sqrt(delta * (delta + 2.0)));" +
    "}" +
    "void main() {" +
    "  float r = length(v_p);" +
    "  float env = smoothstep(1.03, 0.32, r);" +
    "  if (env <= 0.001) {" +
    "    gl_FragColor = vec4(0.0);" +
    "    return;" +
    "  }" +
    "  vec2 u0 = v_p / 1.15;" +
    "  vec2 a = u_mobius;" +
    "  vec2 denom = vec2(1.0 - (a.x * u0.x + a.y * u0.y), -(a.x * u0.y - a.y * u0.x));" +
    "  vec2 num = u0 - a;" +
    "  float d2 = max(0.0001, dot(denom, denom));" +
    "  vec2 u = vec2(num.x * denom.x + num.y * denom.y, num.y * denom.x - num.x * denom.y) / d2;" +
    "  float u2 = min(0.965, dot(u, u));" +
    "  float k = 11.4;" +
    "  float s = 0.0;" +
    "  for (int i = 0; i < 7; i++) {" +
    "    float dh = hypDist(u, u2, u_src[i].xy);" +
    "    s += cos(k * dh + u_src[i].z);" +
    "  }" +
    "  if (u_ptr.z > 0.002) {" +
    "    float dp = hypDist(u, u2, u_ptr.xy);" +
    "    s += u_ptr.z * exp(-0.85 * dp * dp) * cos(k * dp - u_ptr.w);" +
    "  }" +
    "  s *= 0.2857143;" +
    "  float val = abs(s - 0.07);" +
    "  float conf = clamp((1.0 - u2) / 0.85, 0.0, 1.0);" +
    "  float wIn = 0.036 + 0.016 * (1.0 - conf);" +
    "  float wOut = 0.098 + 0.038 * (1.0 - conf);" +
    "  float mask = (1.0 - smoothstep(wIn, wOut, val)) * env * u_ink.a;" +
    "  gl_FragColor = vec4(u_ink.rgb * mask, mask);" +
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

  var uSrc = gl.getUniformLocation(prog, "u_src[0]");
  var uMobius = gl.getUniformLocation(prog, "u_mobius");
  var uPtr = gl.getUniformLocation(prog, "u_ptr");
  var uInk = gl.getUniformLocation(prog, "u_ink");
  var srcData = new Float32Array(21);

  var ptrX = 0;
  var ptrY = 0;
  var targetPtrX = 0;
  var targetPtrY = 0;
  var ptrAmp = 0;
  var targetPtrAmp = 0;
  var mobX = 0;
  var mobY = 0;
  var targetMobX = 0;
  var targetMobY = 0;
  var tSec = 0;

  function renderAt(t) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    for (var i = 0; i < 7; i++) {
      var ang = rot0 + (i * Math.PI * 2.0) / 7.0 + 0.035 * Math.sin(t * 0.06 + i * 1.7);
      var rad = 0.895 + 0.022 * Math.cos(t * 0.08 + i * 2.1);
      var o = i * 3;
      srcData[o] = Math.cos(ang) * rad;
      srcData[o + 1] = Math.sin(ang) * rad;
      srcData[o + 2] = basePhases[i] + t * omegas[i];
    }

    var ambX = 0.032 * Math.cos(t * 0.075);
    var ambY = 0.032 * Math.sin(t * 0.058);
    var isDark = root.getAttribute("data-theme") === "dark";

    gl.viewport(0, 0, w, h);
    gl.uniform3fv(uSrc, srcData);
    gl.uniform2f(uMobius, ambX + mobX, ambY + mobY);
    gl.uniform4f(uPtr, ptrX, ptrY, ptrAmp, t * 0.85);
    if (isDark) {
      gl.uniform4f(uInk, 0.255, 0.205, 0.214, 0.64);
    } else {
      gl.uniform4f(uInk, 0.896, 0.834, 0.815, 1.0);
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  renderHook = function () {
    renderAt(tSec);
  };
  renderAt(0);

  var reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;

  var introEl = canvas.parentElement;
  if (introEl) {
    introEl.addEventListener(
      "pointermove",
      function (ev) {
        var rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var nx = (((ev.clientX - rect.left) / rect.width) * 2 - 1) * (1.04 / 1.15);
        var ny = (((ev.clientY - rect.top) / rect.height) * 2 - 1) * (1.04 / 1.15);
        var nr2 = nx * nx + ny * ny;
        if (nr2 < 0.82) {
          targetPtrX = nx;
          targetPtrY = ny;
          targetPtrAmp = 1.05;
          targetMobX = nx * 0.095;
          targetMobY = ny * 0.095;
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
    tSec += dt;

    ptrX += (targetPtrX - ptrX) * Math.min(1, dt * 4.5);
    ptrY += (targetPtrY - ptrY) * Math.min(1, dt * 4.5);
    ptrAmp += (targetPtrAmp - ptrAmp) * Math.min(1, dt * 3.2);
    mobX += (targetMobX - mobX) * Math.min(1, dt * 2.4);
    mobY += (targetMobY - mobY) * Math.min(1, dt * 2.4);
    targetPtrAmp *= Math.pow(0.45, dt);
    targetMobX *= Math.pow(0.55, dt);
    targetMobY *= Math.pow(0.55, dt);

    renderAt(tSec);
  }
  requestAnimationFrame(loop);
})();
