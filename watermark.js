(function () {
  var canvas = document.getElementById("rhizome-watermark");
  if (!canvas) return;

  /*
   * Analytic 7-source Huygens spherical-wave self-interference field (quasicrystalline
   * Chladni nodal network). Near topological saddle points (grad -> 0), the algebraic
   * nodal band naturally swells into delicate Plateau-border junctions while thinning
   * into fine calligraphic membranes between interference cells.
   */
  var gl =
    canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true }) ||
    canvas.getContext("experimental-webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return;

  var rot0 = Math.random() * Math.PI * 2.0;
  var basePhases = new Float32Array(7);
  /* Golden-ratio detuned slow angular velocities (rad/sec) so motion never loops */
  var omegas = [0.145, -0.112, 0.089, -0.163, 0.104, -0.078, 0.129];
  for (var i = 0; i < 7; i++) {
    basePhases[i] = Math.random() * Math.PI * 2.0;
  }

  var vsSrc =
    "attribute vec2 a_pos;" +
    "varying vec2 v_p;" +
    "void main() {" +
    "  v_p = vec2(a_pos.x, -a_pos.y) * 1.12;" +
    "  gl_Position = vec4(a_pos, 0.0, 1.0);" +
    "}";

  var fsSrc =
    "precision highp float;" +
    "varying vec2 v_p;" +
    "uniform vec3 u_src[7];" +
    "uniform vec4 u_ptr;" +
    "void main() {" +
    "  float r = length(v_p);" +
    "  float env = smoothstep(1.06, 0.28, r);" +
    "  if (env <= 0.001) {" +
    "    gl_FragColor = vec4(0.0);" +
    "    return;" +
    "  }" +
    "  float k = 22.8;" +
    "  float s = 0.0;" +
    "  for (int i = 0; i < 7; i++) {" +
    "    float d = length(v_p - u_src[i].xy);" +
    "    s += cos(k * d + u_src[i].z);" +
    "  }" +
    "  if (u_ptr.z > 0.002) {" +
    "    float dp = length(v_p - u_ptr.xy);" +
    "    s += u_ptr.z * exp(-1.6 * dp * dp) * cos(k * dp - u_ptr.w);" +
    "  }" +
    "  s *= 0.2857143;" +
    "  float val = abs(s - 0.07);" +
    "  float mask = (1.0 - smoothstep(0.042, 0.114, val)) * env;" +
    "  vec3 col = vec3(0.896, 0.834, 0.815);" +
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

  var uSrc = gl.getUniformLocation(prog, "u_src[0]");
  var uPtr = gl.getUniformLocation(prog, "u_ptr");
  var srcData = new Float32Array(21);

  var ptrX = 0;
  var ptrY = 0;
  var targetPtrX = 0;
  var targetPtrY = 0;
  var ptrAmp = 0;
  var targetPtrAmp = 0;

  function renderAt(tSec) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    for (var i = 0; i < 7; i++) {
      var ang = rot0 + (i * Math.PI * 2.0) / 7.0 + 0.04 * Math.sin(tSec * 0.07 + i * 1.7);
      var rad = 1.66 + 0.07 * Math.cos(tSec * 0.09 + i * 2.1);
      var o = i * 3;
      srcData[o] = Math.cos(ang) * rad;
      srcData[o + 1] = Math.sin(ang) * rad;
      srcData[o + 2] = basePhases[i] + tSec * omegas[i];
    }

    gl.viewport(0, 0, w, h);
    gl.uniform3fv(uSrc, srcData);
    gl.uniform4f(uPtr, ptrX, ptrY, ptrAmp, tSec * 0.85);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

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
        var nx = (((ev.clientX - rect.left) / rect.width) * 2 - 1) * 1.12;
        var ny = (((ev.clientY - rect.top) / rect.height) * 2 - 1) * 1.12;
        if (nx * nx + ny * ny < 1.35) {
          targetPtrX = nx;
          targetPtrY = ny;
          targetPtrAmp = 1.15;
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

  var tSec = 0;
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

    ptrX += (targetPtrX - ptrX) * Math.min(1, dt * 5.0);
    ptrY += (targetPtrY - ptrY) * Math.min(1, dt * 5.0);
    ptrAmp += (targetPtrAmp - ptrAmp) * Math.min(1, dt * 3.5);
    targetPtrAmp *= Math.pow(0.45, dt);

    renderAt(tSec);
  }
  requestAnimationFrame(loop);
})();
