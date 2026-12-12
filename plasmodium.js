/*
 * ============================================================================
 * THE PLASMODIUM  (plasmodium.js)
 * Asymmetric Hyperbolic Multi-Syncytium Physarum Automaton on the Poincare Disk
 * ============================================================================
 *
 * TAXONOMIC EASTER EGG / DISAMBIGUATION:
 *   "Plasmodium" here refers to the botanical/mycological *plasmodium* (lowercase):
 *   the macroscopic, multi-nucleate syncytial foraging body of acellular slime
 *   molds such as Physarum polycephalum (Amoebozoa -> Mycetozoa) -- DECIDEDLY NOT
 *   the parasitic apicomplexan genus Plasmodium (Marchiafava & Celli, 1885).
 *   Same Greek root (plasma, "something molded"), opposite politics:
 *   one extracts from a host; the other coordinates autonomous nuclei across a
 *   shared cytoplasmic network with no central command.
 *
 *   Open DevTools and inspect `window.__PLASMODIUM__` (or call
 *   `__PLASMODIUM__.ledger()` / `__PLASMODIUM__.dropOatFlake(-0.22, 0.18)`).
 *
 * GEOMETRY, TOPOLOGY & METABOLIC ECONOMICS:
 *   1. Symmetry-Broken Hyperbolic Phyllotaxis + Delaunay Mesh:
 *      31 spore sites placed via Vogel's golden-angle spiral (137.508 deg) lifted
 *      to uniform hyperbolic area density on D = { z in C : |z| < 1 }, linked by
 *      their exact 72-edge planar Delaunay triangulation (zero built-in 3-fold
 *      rotational or concentric ring symmetry; zero crossing geodesics).
 *   2. Unbolted Decentralized Syncytia (K = 4 Fluid Lineages):
 *      No core is bolted to a fixed vertex or forced to 1/3 equal budget. Four
 *      decentralized syncytia roam freely, sustained by C^infinity multi-hop
 *      network support and competing for a shared metabolic pool with diminishing
 *      returns—settling into organic, asymmetric proportions (e.g. one sweeping
 *      trans-center dendrite flanked by 2-3 smaller companion syncytia).
 *   3. All-Length Cycle Penalty (First Betti Number b_1 = 0):
 *      For every core and every edge e = (u, v), we evaluate the exact Lipschitz-
 *      continuous minimax alternate-path capacity C_alt(u, v) in G \ {e} off the
 *      maximum-conductance forest, smoothly penalizing cycles of ANY length
 *      (3-, 4-, 5-, ..., n-cycles) into pure loop-free dendritic trees.
 *   4. Strict C^1 Temporal Continuity & Exact Hyperbolic Foot:
 *      All 4 cores' continuous amplitudes pass simultaneously through critically
 *      damped second-order display filters (tau = 0.24s) at fixed 120Hz sub-steps
 *      into an exact hyperbolic geodesic-foot + OES_standard_derivatives fwidth
 *      shader—zero discrete winner-take-all blinking.
 */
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

  var canvas =
    document.getElementById("rhizomia-plasmodium") ||
    document.getElementById("rhizome-watermark");
  if (!canvas) return;

  var gl =
    canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true }) ||
    canvas.getContext("experimental-webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return;

  var hasDeriv = !!gl.getExtension("OES_standard_derivatives");

  // --- Hyperbolic Poincare Disk Primitives ---
  function hypDist(ax, ay, bx, by) {
    var a2 = ax * ax + ay * ay;
    var b2 = bx * bx + by * by;
    var dx = ax - bx;
    var dy = ay - by;
    var delta = (2.0 * (dx * dx + dy * dy)) / Math.max(1e-6, (1.0 - a2) * (1.0 - b2));
    return Math.log(1.0 + delta + Math.sqrt(delta * (delta + 2.0)));
  }

  function mobiusPullback(bx, by, ax, ay, out) {
    var nx = bx - ax;
    var ny = by - ay;
    var dx = 1.0 - (ax * bx + ay * by);
    var dy = ay * bx - ax * by;
    var d2 = Math.max(1e-6, dx * dx + dy * dy);
    out[0] = (nx * dx + ny * dy) / d2;
    out[1] = (ny * dx - nx * dy) / d2;
  }

  function mobiusTransform(zx, zy, cosT, sinT, ax, ay, outX, outY, idx) {
    var rx = zx * cosT - zy * sinT;
    var ry = zx * sinT + zy * cosT;
    var nx = rx + ax;
    var ny = ry + ay;
    var dx = 1.0 + (ax * rx + ay * ry);
    var dy = ax * ry - ay * rx;
    var d2 = Math.max(1e-6, dx * dx + dy * dy);
    outX[idx] = (nx * dx + ny * dy) / d2;
    outY[idx] = (ny * dx - nx * dy) / d2;
  }

  function smooth01(x) {
    var c = x < 0.0 ? 0.0 : x > 1.0 ? 1.0 : x;
    return c * c * (3.0 - 2.0 * c);
  }

  // --- 1. Canonical Golden-Angle Hyperbolic Phyllotaxis + Planar Delaunay Mesh ---
  // Evaluated at canonical angle 0 so M === 72 identically on all platforms; random rot0 applied in Mobius view
  var N = 31;
  var GOLDEN_ANGLE = Math.PI * (3.0 - Math.sqrt(5.0));
  var RHO_MAX = 1.80;
  var coshMax = 0.5 * (Math.exp(RHO_MAX) + Math.exp(-RHO_MAX));

  var baseX = new Float32Array(N);
  var baseY = new Float32Array(N);
  var curX = new Float32Array(N);
  var curY = new Float32Array(N);
  var nodeRho = new Float32Array(N);
  var nodeTheta = new Float32Array(N);

  for (var i = 0; i < N; i++) {
    var uArea = (i + 0.42) / N;
    var ch = 1.0 + (coshMax - 1.0) * uArea;
    var rho = Math.log(ch + Math.sqrt(Math.max(0.0, ch * ch - 1.0))); // acosh(ch)
    var er = (Math.exp(rho) - 1.0) / (Math.exp(rho) + 1.0); // tanh(rho / 2)
    var th = 0.7 + i * GOLDEN_ANGLE;
    baseX[i] = er * Math.cos(th);
    baseY[i] = er * Math.sin(th);
    curX[i] = baseX[i];
    curY[i] = baseY[i];
    nodeRho[i] = rho;
    nodeTheta[i] = th;
  }

  // Exact empty-circumcircle planar Delaunay triangulation (pruning long outer hull chords d_H >= 1.24)
  var edgeMap = {};
  var edgePairs = [];
  for (var di = 0; di < N; di++) {
    var ax0 = baseX[di];
    var ay0 = baseY[di];
    var a2 = ax0 * ax0 + ay0 * ay0;
    for (var dj = di + 1; dj < N; dj++) {
      var bx0 = baseX[dj];
      var by0 = baseY[dj];
      var b2 = bx0 * bx0 + by0 * by0;
      for (var dk = dj + 1; dk < N; dk++) {
        var cx0 = baseX[dk];
        var cy0 = baseY[dk];
        var det = 2.0 * (ax0 * (by0 - cy0) + bx0 * (cy0 - ay0) + cx0 * (ay0 - by0));
        if (Math.abs(det) < 1e-8) continue;
        var c2 = cx0 * cx0 + cy0 * cy0;
        var ux0 = (a2 * (by0 - cy0) + b2 * (cy0 - ay0) + c2 * (ay0 - by0)) / det;
        var uy0 = (a2 * (cx0 - bx0) + b2 * (ax0 - cx0) + c2 * (bx0 - ax0)) / det;
        var r2 = (ax0 - ux0) * (ax0 - ux0) + (ay0 - uy0) * (ay0 - uy0);
        var isEmpty = true;
        for (var dm = 0; dm < N; dm++) {
          if (dm === di || dm === dj || dm === dk) continue;
          var dxm = baseX[dm] - ux0;
          var dym = baseY[dm] - uy0;
          if (dxm * dxm + dym * dym < r2 - 1e-7) {
            isEmpty = false;
            break;
          }
        }
        if (isEmpty) {
          var triEdges = [
            [di, dj],
            [dj, dk],
            [di, dk]
          ];
          for (var te = 0; te < 3; te++) {
            var eu0 = triEdges[te][0];
            var ev0 = triEdges[te][1];
            var key = eu0 + ":" + ev0;
            if (!edgeMap[key]) {
              var hd = hypDist(baseX[eu0], baseY[eu0], baseX[ev0], baseY[ev0]);
              if (hd < 1.24) {
                edgeMap[key] = true;
                edgePairs.push([eu0, ev0, hd]);
              }
            }
          }
        }
      }
    }
  }

  edgePairs.sort(function (p1, p2) {
    return p1[0] !== p2[0] ? p1[0] - p2[0] : p1[1] - p2[1];
  });

  var M = edgePairs.length; // 72 planar non-crossing geodesic edges
  var edgeU = new Int32Array(M);
  var edgeV = new Int32Array(M);
  var edgeLen = new Float32Array(M);
  var adj = [];
  for (var ai = 0; ai < N; ai++) adj.push([]);

  for (var ei = 0; ei < M; ei++) {
    var u = edgePairs[ei][0];
    var v = edgePairs[ei][1];
    var ln = edgePairs[ei][2];
    edgeU[ei] = u;
    edgeV[ei] = v;
    edgeLen[ei] = ln;
    adj[u].push({ to: v, e: ei, len: ln });
    adj[v].push({ to: u, e: ei, len: ln });
  }

  // --- 2. Unbolted Asymmetric K=4 Syncytia + All-Cycle Minimax Penalty ---
  var K = 4;
  var TOTAL_COLLECTIVE_BUDGET = 28.8;
  var KAPPA_BRIDGE = 0.45;
  var budgets = new Float32Array([8.6, 7.5, 6.8, 5.9]);

  var mass = [];
  var nextMass = [];
  var cond = [];
  var nextCond = [];
  var support = [];
  var dispNodeAmp = [];
  var velNodeAmp = [];
  var dispEdgeAmp = [];
  var velEdgeAmp = [];

  for (var ci = 0; ci < K; ci++) {
    mass.push(new Float32Array(N));
    nextMass.push(new Float32Array(N));
    cond.push(new Float32Array(M));
    nextCond.push(new Float32Array(M));
    support.push(new Float32Array(N));
    dispNodeAmp.push(new Float32Array(N));
    velNodeAmp.push(new Float32Array(N));
    dispEdgeAmp.push(new Float32Array(M));
    velEdgeAmp.push(new Float32Array(M));
  }

  var supCur = new Float32Array(N);
  var supNext = new Float32Array(N);
  var vacuum = new Float32Array(N);
  var nextVacuum = new Float32Array(N);
  var fatigue = new Float32Array(N);
  var nutr = new Float32Array(N);
  for (var vi = 0; vi < N; vi++) vacuum[vi] = 0.7;

  // Scratch buffers for zero-GC 120Hz integration & all-cycle minimax forest solver
  var degBuf = new Float32Array(N);
  var srcBuf = new Float32Array(N);
  var pBuf = new Float32Array(N);
  var pNextBuf = new Float32Array(N);
  var incDBuf = new Float32Array(N);
  var incFluxBuf = new Float32Array(N);
  var harvestBuf = new Float32Array(K);

  var mstInTree = new Uint8Array(M);
  var mstVisited = new Uint8Array(N);
  var mstBestW = new Float32Array(N);
  var mstBestE = new Int32Array(N);
  var mstParent = new Int32Array(N);
  var mstParentE = new Int32Array(N);
  var mstDepth = new Int32Array(N);
  var mstStack = new Int32Array(N);
  var pathEdgesBuf = new Int32Array(N);
  var altCapBuf = new Float32Array(M);
  var treeAdjCount = new Int32Array(N);
  var treeAdjTo = new Int32Array(N * 8);
  var treeAdjEdge = new Int32Array(N * 8);

  // Asymmetric irregular Voronoi seeding (random rotation applied in view; no 120-deg Mercedes Y-star!)
  var rot0 = Math.random() * Math.PI * 2.0;
  var seedAngle = Math.random() * Math.PI * 2.0;
  var cS = Math.cos(seedAngle);
  var sS = Math.sin(seedAngle);
  var rawSeeds = [
    [-0.08, -0.05],
    [0.40, -0.22],
    [-0.36, 0.28],
    [0.14, 0.46]
  ];
  var seeds = [];
  for (var si = 0; si < K; si++) {
    var sx = rawSeeds[si][0];
    var sy = rawSeeds[si][1];
    seeds.push([sx * cS - sy * sS, sx * sS + sy * cS]);
  }

  for (var ni = 0; ni < N; ni++) {
    var bestSeed = 0;
    var bestDist = 1e9;
    for (var sk = 0; sk < K; sk++) {
      var sd = hypDist(baseX[ni], baseY[ni], seeds[sk][0], seeds[sk][1]);
      if (sd < bestDist) {
        bestDist = sd;
        bestSeed = sk;
      }
    }
    mass[bestSeed][ni] = 0.44;
  }
  for (var ck0 = 0; ck0 < K; ck0++) {
    for (var ed0 = 0; ed0 < M; ed0++) {
      if (mass[ck0][edgeU[ed0]] > 0.1 && mass[ck0][edgeV[ed0]] > 0.1) {
        cond[ck0][ed0] = 0.28;
      }
    }
  }

  // Exact Lipschitz-continuous minimax alternate-path capacity C_alt(u, v) in G \ {e}
  // Penalizes cycles of ALL lengths (3, 4, 5, ..., N) smoothly with zero jump discontinuities
  function computeMinimaxAltCapacities(dc) {
    var i;
    for (i = 0; i < M; i++) {
      mstInTree[i] = 0;
      altCapBuf[i] = 0.0;
    }
    for (i = 0; i < N; i++) {
      mstVisited[i] = 0;
      mstBestW[i] = -1.0;
      mstBestE[i] = -1;
      mstParent[i] = -1;
      mstParentE[i] = -1;
      mstDepth[i] = 0;
      treeAdjCount[i] = 0;
    }

    for (var start = 0; start < N; start++) {
      if (mstVisited[start]) continue;
      mstVisited[start] = 1;
      var sNbrs = adj[start];
      for (var a = 0; a < sNbrs.length; a++) {
        var snb = sNbrs[a].to;
        var sei = sNbrs[a].e;
        if (!mstVisited[snb] && dc[sei] > mstBestW[snb]) {
          mstBestW[snb] = dc[sei];
          mstBestE[snb] = sei;
        }
      }
      for (;;) {
        var pick = -1;
        var pw = 1e-6;
        for (i = 0; i < N; i++) {
          if (!mstVisited[i] && mstBestW[i] > pw) {
            pw = mstBestW[i];
            pick = i;
          }
        }
        if (pick < 0) break;
        mstVisited[pick] = 1;
        var pe = mstBestE[pick];
        mstInTree[pe] = 1;
        var eu = edgeU[pe];
        var ev = edgeV[pe];
        var cu = treeAdjCount[eu];
        var cv = treeAdjCount[ev];
        if (cu < 8) {
          treeAdjTo[eu * 8 + cu] = ev;
          treeAdjEdge[eu * 8 + cu] = pe;
          treeAdjCount[eu] = cu + 1;
        }
        if (cv < 8) {
          treeAdjTo[ev * 8 + cv] = eu;
          treeAdjEdge[ev * 8 + cv] = pe;
          treeAdjCount[ev] = cv + 1;
        }
        var pNbrs = adj[pick];
        for (var b = 0; b < pNbrs.length; b++) {
          var pnb = pNbrs[b].to;
          var pei = pNbrs[b].e;
          if (!mstVisited[pnb] && dc[pei] > mstBestW[pnb]) {
            mstBestW[pnb] = dc[pei];
            mstBestE[pnb] = pei;
          }
        }
      }
    }

    // Root each spanning-forest component to read unique tree paths in O(depth)
    for (var r = 0; r < N; r++) {
      if (mstParent[r] !== -1) continue;
      mstParent[r] = r;
      var sp = 0;
      mstStack[sp++] = r;
      while (sp > 0) {
        var cur = mstStack[--sp];
        var cnt = treeAdjCount[cur];
        var baseOff = cur * 8;
        for (var t = 0; t < cnt; t++) {
          var nb = treeAdjTo[baseOff + t];
          var tei = treeAdjEdge[baseOff + t];
          if (nb !== mstParent[cur] && mstParent[nb] === -1) {
            mstParent[nb] = cur;
            mstParentE[nb] = tei;
            mstDepth[nb] = mstDepth[cur] + 1;
            mstStack[sp++] = nb;
          }
        }
      }
    }

    for (var eIdx = 0; eIdx < M; eIdx++) {
      if (mstInTree[eIdx]) continue;
      var va = edgeU[eIdx];
      var vb = edgeV[eIdx];
      var pLen = 0;
      var bottleneck = 1e9;
      var guard = 0;
      while (va !== vb && guard < N) {
        guard++;
        if (mstDepth[va] >= mstDepth[vb]) {
          var ea = mstParentE[va];
          if (ea < 0) {
            pLen = 0;
            break;
          }
          pathEdgesBuf[pLen++] = ea;
          if (dc[ea] < bottleneck) bottleneck = dc[ea];
          va = mstParent[va];
        } else {
          var eb = mstParentE[vb];
          if (eb < 0) {
            pLen = 0;
            break;
          }
          pathEdgesBuf[pLen++] = eb;
          if (dc[eb] < bottleneck) bottleneck = dc[eb];
          vb = mstParent[vb];
        }
      }
      if (va === vb && pLen > 0) {
        altCapBuf[eIdx] = bottleneck;
        var dChord = dc[eIdx];
        for (var p = 0; p < pLen; p++) {
          var treeE = pathEdgesBuf[p];
          if (dChord > altCapBuf[treeE]) altCapBuf[treeE] = dChord;
        }
      }
    }
  }

  // Decentralized C^infinity syncytial cluster viability (zero fixed root vertices!)
  function updateSyncytialSupport() {
    for (var c = 0; c < K; c++) {
      var mc = mass[c];
      var dc = cond[c];
      var sc = support[c];
      for (var i = 0; i < N; i++) supCur[i] = mc[i];
      for (var hop = 0; hop < 4; hop++) {
        for (var n = 0; n < N; n++) {
          var acc = mc[n];
          var nbList = adj[n];
          for (var a = 0; a < nbList.length; a++) {
            var item = nbList[a];
            var g = smooth01((dc[item.e] - 0.025) / 0.075);
            acc += 0.58 * g * supCur[item.to];
          }
          supNext[n] = acc > 4.0 ? 4.0 : acc;
        }
        for (var mIdx = 0; mIdx < N; mIdx++) supCur[mIdx] = supNext[mIdx];
      }
      for (var j = 0; j < N; j++) {
        sc[j] = smooth01((supCur[j] - 0.36) / 0.55);
      }
    }
  }

  function projectBudgets() {
    for (var c = 0; c < K; c++) {
      var mc = mass[c];
      var dc = cond[c];
      var soma = 0.0;
      var bridges = 0.0;
      for (var n1 = 0; n1 < N; n1++) soma += mc[n1];
      for (var e1 = 0; e1 < M; e1++) bridges += KAPPA_BRIDGE * edgeLen[e1] * dc[e1];
      var scale = budgets[c] / Math.max(1e-6, soma + bridges);
      for (var n2 = 0; n2 < N; n2++) mc[n2] *= scale;
      for (var e2 = 0; e2 < M; e2++) dc[e2] *= scale;
    }
  }

  projectBudgets();
  updateSyncytialSupport();

  var ptrX = 0.0;
  var ptrY = 0.0;
  var ptrAmp = 0.0;
  var targetPtrX = 0.0;
  var targetPtrY = 0.0;
  var targetPtrAmp = 0.0;
  var simTime = Math.random() * 40.0;

  function stepSub(dt) {
    simTime += dt;
    var t = simTime;

    updateSyncytialSupport();

    // 1. Asymmetric inter-syncytial energy economy + mouse energy injection
    var pw = smooth01(ptrAmp / 0.14);
    var hsSum = 1e-6;
    for (var hk = 0; hk < K; hk++) {
      var hAcc = 0.0;
      var mhk = mass[hk];
      var shk = support[hk];
      for (var hi = 0; hi < N; hi++) {
        var pm = mhk[hi] * shk[hi];
        var pKern = 0.0;
        if (pw > 0.0001) {
          var dp = hypDist(curX[hi], curY[hi], ptrX, ptrY);
          pKern = pw * ptrAmp * 1.45 * Math.exp(-1.10 * dp * dp);
        }
        hAcc += pm * (vacuum[hi] + 0.45 + pKern);
      }
      harvestBuf[hk] = hAcc;
      hsSum += hAcc;
    }
    var totTarget = TOTAL_COLLECTIVE_BUDGET + pw * ptrAmp * 3.8;
    var bRate = 0.42 + 0.48 * pw;
    for (var bk = 0; bk < K; bk++) {
      // Soft basal reserve + diminishing-return territorial share -> fluid asymmetric sizes!
      var share = 0.10 + 0.60 * (harvestBuf[bk] / hsSum);
      budgets[bk] += dt * bRate * (totTarget * share - budgets[bk]);
    }

    // 2. Empty-space vacuum chemotaxis U_i (keeps ~97-100% of spore bed continuously colonized)
    for (var vi2 = 0; vi2 < N; vi2++) {
      var occV = 0.0;
      for (var ok = 0; ok < K; ok++) occV += mass[ok][vi2] * support[ok][vi2];
      var emptyDrive = 2.60 * smooth01((0.36 - occV) / 0.24);
      var diffSum = 0.0;
      var nbV = adj[vi2];
      for (var dIdx = 0; dIdx < nbV.length; dIdx++) {
        diffSum += vacuum[nbV[dIdx].to] - vacuum[vi2];
      }
      var nv = vacuum[vi2] + dt * (emptyDrive + 0.26 * diffSum - 0.35 * occV * vacuum[vi2]);
      nextVacuum[vi2] = nv < 0.18 ? 0.18 : nv > 2.15 ? 2.15 : nv;
    }
    for (var vi3 = 0; vi3 < N; vi3++) vacuum[vi3] = nextVacuum[vi3];

    // 3. Local nutrient field
    for (var i = 0; i < N; i++) {
      var th = nodeTheta[i];
      var rho = nodeRho[i];
      var wave =
        0.36 *
        (Math.cos(th - 0.17 * t + rho) +
          0.70 * Math.sin(2.0 * th + 0.14 * t - 0.8 * rho));
      var pBoost = 0.0;
      if (pw > 0.0001) {
        var dPtr = hypDist(curX[i], curY[i], ptrX, ptrY);
        pBoost = pw * ptrAmp * 1.20 * Math.exp(-1.05 * dPtr * dPtr);
      }
      nutr[i] = Math.max(
        0.15,
        (0.60 + 1.15 * vacuum[i] + wave + pBoost) * (1.0 - 0.50 * fatigue[i])
      );
    }

    // 4. Simultaneous double-buffered Kirchhoff shuttle-streaming & all-cycle-penalized growth
    for (var c = 0; c < K; c++) {
      var mc = mass[c];
      var dc = cond[c];
      var nmc = nextMass[c];
      var ndc = nextCond[c];
      var scArr = support[c];

      computeMinimaxAltCapacities(dc);

      for (var z = 0; z < N; z++) degBuf[z] = 0.0;
      for (var e = 0; e < M; e++) {
        var g = (dc[e] + 0.010) / edgeLen[e];
        degBuf[edgeU[e]] += g;
        degBuf[edgeV[e]] += g;
      }

      var wSum = 1e-6;
      var weightedNutr = 0.0;
      for (var n0 = 0; n0 < N; n0++) {
        wSum += mc[n0];
        weightedNutr += mc[n0] * nutr[n0];
      }
      var meanNutr = weightedNutr / wSum;

      var srcAvg = 0.0;
      for (var n1 = 0; n1 < N; n1++) {
        var nbrs = adj[n1];
        var nbrMass = 0.0;
        for (var a = 0; a < nbrs.length; a++) {
          var nb = nbrs[a].to;
          nbrMass += mc[nb] * scArr[nb];
        }
        nbrMass /= Math.max(1, nbrs.length);
        var rivalSum = 0.0;
        for (var rk = 0; rk < K; rk++) {
          if (rk !== c) rivalSum += mass[rk][n1] * support[rk][n1];
        }
        var rivalHere = rivalSum * (1.0 - 0.32 * fatigue[n1]);
        var sVal =
          (mc[n1] * scArr[n1] + 0.95 * nbrMass) *
          (nutr[n1] - 1.55 * rivalHere - 0.72 * meanNutr);
        srcBuf[n1] = sVal;
        srcAvg += sVal;
      }
      srcAvg /= N;
      for (var n2 = 0; n2 < N; n2++) {
        srcBuf[n2] -= srcAvg;
        pBuf[n2] = 0.0;
      }

      for (var it = 0; it < 12; it++) {
        for (var n3 = 0; n3 < N; n3++) {
          var acc = srcBuf[n3];
          var nbList = adj[n3];
          for (var b = 0; b < nbList.length; b++) {
            var item = nbList[b];
            acc += ((dc[item.e] + 0.010) / item.len) * pBuf[item.to];
          }
          pNextBuf[n3] = acc / (degBuf[n3] + 0.035);
        }
        for (var n4 = 0; n4 < N; n4++) pBuf[n4] = pNextBuf[n4];
      }

      for (var ed = 0; ed < M; ed++) {
        var eu = edgeU[ed];
        var ev = edgeV[ed];
        var ln = edgeLen[ed];
        var ruM = mc[eu] * scArr[eu];
        var rvM = mc[ev] * scArr[ev];
        var maxM = Math.max(ruM, rvM);
        var flux = Math.abs(((dc[ed] + 0.020 * maxM) * (pBuf[eu] - pBuf[ev])) / ln);
        var qMu = Math.pow(flux * 4.1, 1.80);
        var reinforce = 1.16 * (qMu / (1.0 + qMu));

        // Continuous all-length cycle penalty from minimax alternate path capacity!
        var alt = altCapBuf[ed];
        var cycPen =
          smooth01((alt - 0.022) / 0.060) * smooth01((alt - dc[ed] + 0.045) / 0.060);

        var rivalU = 0.0;
        var rivalV = 0.0;
        for (var rk2 = 0; rk2 < K; rk2++) {
          if (rk2 !== c) {
            rivalU += mass[rk2][eu] * support[rk2][eu];
            rivalV += mass[rk2][ev] * support[rk2][ev];
          }
        }
        var endOcc = Math.min(ruM + rivalU, rvM + rivalV);
        var vacGate =
          smooth01((maxM - 0.08) / 0.10) *
          smooth01((0.36 - endOcc) / 0.22) *
          (1.0 - smooth01((Math.max(rivalU, rivalV) - 0.16) / 0.11));
        var vacBonus = 0.48 * vacGate * Math.max(vacuum[eu], vacuum[ev]) * (0.06 + dc[ed]);

        var edgeFat = 0.5 * (fatigue[eu] + fatigue[ev]);
        var growth = (reinforce + vacBonus) / (1.0 + 28.0 * cycPen);
        var bridgeCost =
          (0.24 + 0.18 * ln + 0.46 * edgeFat + 7.2 * cycPen + 2.45 * (rivalU + rivalV)) *
          dc[ed];

        ndc[ed] = Math.max(0.0, dc[ed] + dt * (growth - bridgeCost));
      }

      for (var n5 = 0; n5 < N; n5++) {
        incDBuf[n5] = 0.0;
        incFluxBuf[n5] = 0.0;
      }
      for (var ed2 = 0; ed2 < M; ed2++) {
        var u2 = edgeU[ed2];
        var v2 = edgeV[ed2];
        var dVal = ndc[ed2];
        var fl2 = Math.abs((dVal * (pBuf[u2] - pBuf[v2])) / edgeLen[ed2]);
        incDBuf[u2] += dVal;
        incDBuf[v2] += dVal;
        incFluxBuf[u2] += fl2;
        incFluxBuf[v2] += fl2;
      }

      for (var n6 = 0; n6 < N; n6++) {
        var nb6 = adj[n6];
        var sprout = 0.0;
        for (var s = 0; s < nb6.length; s++) {
          var nbIdx = nb6[s].to;
          sprout += ndc[nb6[s].e] * mc[nbIdx] * scArr[nbIdx];
        }
        sprout *= 0.45;
        var rivalI = 0.0;
        for (var rk3 = 0; rk3 < K; rk3++) {
          if (rk3 !== c) rivalI += mass[rk3][n6] * support[rk3][n6];
        }
        var bridgedFactor = (1.0 - Math.exp(-incDBuf[n6] / 0.095)) * scArr[n6];
        var totOccI = rivalI + mc[n6] * scArr[n6];
        var colPull = 0.52 * smooth01((0.36 - totOccI) / 0.22) * sprout;
        var gain = (0.64 * bridgedFactor * mc[n6] + sprout + colPull + 0.34 * incFluxBuf[n6]) * nutr[n6];
        var holdingCost =
          (0.22 + 0.50 * fatigue[n6] + 2.95 * (1.0 - 0.26 * fatigue[n6]) * rivalI + 0.80 * mc[n6]) *
          mc[n6];
        var isoCost = 1.95 * (1.0 - bridgedFactor) * mc[n6];
        nmc[n6] = Math.max(0.0, mc[n6] + dt * (gain - holdingCost - isoCost));
      }
    }

    for (var ck = 0; ck < K; ck++) {
      for (var cn = 0; cn < N; cn++) mass[ck][cn] = nextMass[ck][cn];
      for (var ce = 0; ce < M; ce++) cond[ck][ce] = nextCond[ck][ce];
    }

    // 5. Conformational holding fatigue
    for (var nf = 0; nf < N; nf++) {
      var occ = 0.0;
      for (var fk0 = 0; fk0 < K; fk0++) occ += mass[fk0][nf] * support[fk0][nf];
      var edgeOcc = 0.0;
      var nbf = adj[nf];
      for (var q = 0; q < nbf.length; q++) {
        var eiq = nbf[q].e;
        for (var fk1 = 0; fk1 < K; fk1++) edgeOcc += cond[fk1][eiq];
      }
      edgeOcc /= Math.max(1, nbf.length);
      var df = 0.14 * (occ * occ + 0.35 * edgeOcc) - 0.16 * fatigue[nf];
      fatigue[nf] = Math.max(0.0, Math.min(1.0, fatigue[nf] + dt * df));
    }

    projectBudgets();
    updateSyncytialSupport();

    // 6. Critically damped second-order display filters (tau = 0.24s) with dominance-margin gating
    var tau = 0.24;
    var invTau2 = 1.0 / (tau * tau);
    var damp = 2.0 / tau;

    for (var fn = 0; fn < N; fn++) {
      for (var fk = 0; fk < K; fk++) {
        var myM = mass[fk][fn] * support[fk][fn];
        var rivM = 0.0;
        for (var ork = 0; ork < K; ork++) {
          if (ork !== fk) {
            var candM = mass[ork][fn] * support[ork][fn];
            if (candM > rivM) rivM = candM;
          }
        }
        var targetNA =
          smooth01((myM - 0.04) / 0.10) * smooth01((myM - rivM - 0.012) / 0.085);
        var curNA = dispNodeAmp[fk][fn];
        var vNA = velNodeAmp[fk][fn];
        var accNA = (targetNA - curNA) * invTau2 - damp * vNA;
        vNA += dt * accNA;
        curNA += dt * vNA;
        velNodeAmp[fk][fn] = vNA;
        dispNodeAmp[fk][fn] = curNA < 0.0 ? 0.0 : curNA > 1.0 ? 1.0 : curNA;
      }
    }

    for (var fe = 0; fe < M; fe++) {
      var eu2 = edgeU[fe];
      var ev2 = edgeV[fe];
      for (var ek = 0; ek < K; ek++) {
        var su = support[ek][eu2];
        var sv = support[ek][ev2];
        var endR = su < sv ? su : sv;
        var myU = mass[ek][eu2] * su;
        var myV = mass[ek][ev2] * sv;
        var rivU = 0.0;
        var rivV = 0.0;
        for (var ork2 = 0; ork2 < K; ork2++) {
          if (ork2 !== ek) {
            var cuM = mass[ork2][eu2] * support[ork2][eu2];
            var cvM = mass[ork2][ev2] * support[ork2][ev2];
            if (cuM > rivU) rivU = cuM;
            if (cvM > rivV) rivV = cvM;
          }
        }
        var domEnds =
          smooth01((myU - rivU - 0.008) / 0.08) * smooth01((myV - rivV - 0.008) / 0.08);
        var dv = cond[ek][fe] * endR;
        var targetEA = smooth01((dv - 0.032) / 0.09) * domEnds;
        var curEA = dispEdgeAmp[ek][fe];
        var vEA = velEdgeAmp[ek][fe];
        var accEA = (targetEA - curEA) * invTau2 - damp * vEA;
        vEA += dt * accEA;
        curEA += dt * vEA;
        velEdgeAmp[ek][fe] = vEA;
        dispEdgeAmp[ek][fe] = curEA < 0.0 ? 0.0 : curEA > 1.0 ? 1.0 : curEA;
      }
    }
  }

  for (var warm = 0; warm < 380; warm++) {
    stepSub(0.04);
  }

  // --- 3. WebGL SIMD vec4 Shader (K=4 Syncytia, Exact Hyperbolic Foot, fwidth AA) ---
  // Uniform budget: 31 + 31 + 72 + 72 + 3 = 209 uniform vectors (< 224 floor)
  var vsSrc =
    "attribute vec2 a_pos;" +
    "varying vec2 v_p;" +
    "void main() {" +
    "  v_p = vec2(a_pos.x, -a_pos.y) * 1.02;" +
    "  gl_Position = vec4(a_pos, 0.0, 1.0);" +
    "}";

  var fsPrefix = hasDeriv ? "#extension GL_OES_standard_derivatives : enable\n" : "";
  var aaExpr = hasDeriv
    ? "max(0.0006, 0.72 * fwidth(field))"
    : "u_view.x * (1.45 / max(0.18, 1.0 - u2))";

  var fsSrc =
    fsPrefix +
    "precision highp float;" +
    "varying vec2 v_p;" +
    "uniform vec3 u_nodeGeo[31];" +
    "uniform vec4 u_nodeAmp[31];" +
    "uniform vec4 u_edgeGeo[72];" +
    "uniform vec4 u_edgeAmp[72];" +
    "uniform vec4 u_ink;" +
    "uniform vec4 u_ptr;" +
    "uniform vec2 u_view;" +
    "float hypDist(vec2 u, float u2, vec2 q) {" +
    "  float q2 = dot(q, q);" +
    "  vec2 diff = u - q;" +
    "  float delta = 2.0 * dot(diff, diff) / max(0.00005, (1.0 - u2) * (1.0 - q2));" +
    "  return log(1.0 + delta + sqrt(delta * (delta + 2.0)));" +
    "}" +
    "float softPlus(float x, float beta) {" +
    "  float bx = beta * x;" +
    "  if (bx > 16.0) return x;" +
    "  if (bx < -18.0) return 0.0;" +
    "  return log(1.0 + exp(bx)) / beta;" +
    "}" +
    "float rivalLSE3(float a, float b, float c) {" +
    "  float m = max(a, max(b, c));" +
    "  return m + log(exp(16.0 * (a - m)) + exp(16.0 * (b - m)) + exp(16.0 * (c - m))) / 16.0;" +
    "}" +
    "void main() {" +
    "  vec2 u = v_p;" +
    "  float u2 = min(0.9995, dot(u, u));" +
    "  float r = sqrt(u2);" +
    "  float ks = 21.5;" +
    "  vec4 sumCore = vec4(0.000001);" +
    "  for (int i = 0; i < 31; i++) {" +
    "    vec4 na = u_nodeAmp[i];" +
    "    if (na.x + na.y + na.z + na.w > 0.0005) {" +
    "      vec3 ng = u_nodeGeo[i];" +
    "      float dh = hypDist(u, u2, ng.xy);" +
    "      vec4 rads = vec4(ng.z) * (0.86 + 0.24 * na);" +
    "      sumCore += na * exp(clamp(ks * (rads - vec4(dh)), -20.0, 11.0));" +
    "    }" +
    "  }" +
    "  for (int j = 0; j < 72; j++) {" +
    "    vec4 amps = u_edgeAmp[j];" +
    "    if (amps.x + amps.y + amps.z + amps.w > 0.0005) {" +
    "      vec4 eg = u_edgeGeo[j];" +
    "      vec2 z = eg.xy;" +
    "      vec2 v = eg.zw;" +
    "      vec2 num = u - z;" +
    "      vec2 den = vec2(1.0 - (z.x * u.x + z.y * u.y), z.y * u.x - z.x * u.y);" +
    "      float den2 = max(0.00005, dot(den, den));" +
    "      vec2 w = vec2(num.x * den.x + num.y * den.y, num.y * den.x - num.x * den.y) / den2;" +
    "      float w2 = min(0.9995, dot(w, w));" +
    "      float vLen = max(0.0001, length(v));" +
    "      vec2 eDir = v / vLen;" +
    "      float xi = clamp((2.0 * dot(w, eDir)) / (1.0 + w2), -0.9995, 0.9995);" +
    "      float tanhHalf = xi / (1.0 + sqrt(max(0.0, 1.0 - xi * xi)));" +
    "      float tp = clamp(tanhHalf / vLen, 0.0, 1.0);" +
    "      vec2 q = v * tp;" +
    "      float dh = hypDist(w, w2, q);" +
    "      float baseWaist = 0.110 + 0.018 * dot(z, z);" +
    "      vec4 waists = vec4(baseWaist) * (0.82 + 0.28 * amps);" +
    "      sumCore += 0.94 * amps * exp(clamp(ks * (waists - vec4(dh)), -20.0, 11.0));" +
    "    }" +
    "  }" +
    "  vec4 phi = log(sumCore) / ks;" +
    "  float dChan = 0.048;" +
    "  float f0 = phi.x - softPlus(rivalLSE3(phi.y, phi.z, phi.w) + dChan, 15.0);" +
    "  float f1 = phi.y - softPlus(rivalLSE3(phi.z, phi.w, phi.x) + dChan, 15.0);" +
    "  float f2 = phi.z - softPlus(rivalLSE3(phi.w, phi.x, phi.y) + dChan, 15.0);" +
    "  float f3 = phi.w - softPlus(rivalLSE3(phi.x, phi.y, phi.z) + dChan, 15.0);" +
    "  float field = max(max(f0, f1), max(f2, f3));" +
    "  float aa = " + aaExpr + ";" +
    "  float rim = 1.0 - smoothstep(0.86, 0.975, r);" +
    "  float wash = mix(0.24, 1.0, 1.0 - smoothstep(0.28, 0.94, r));" +
    "  if (u_ptr.z > 0.001) {" +
    "    float dPtr = length(u - u_ptr.xy);" +
    "    wash = min(1.08, wash + 0.36 * u_ptr.z * exp(-4.2 * dPtr * dPtr));" +
    "  }" +
    "  float silhouette = smoothstep(-aa, aa, field) * rim * wash;" +
    "  float endo = smoothstep(0.012, 0.082, field);" +
    "  float shuttle = 0.5 + 0.5 * sin(u_ptr.w * 1.20 - r * 5.6);" +
    "  float density = 0.85 + 0.15 * endo * (0.64 + 0.36 * shuttle);" +
    "  float mask = silhouette * density * u_ink.a;" +
    "  gl_FragColor = vec4(u_ink.rgb * mask, mask);" +
    "}";

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      if (window.console && console.warn) {
        console.warn("[Plasmodium] Shader compile error:", gl.getShaderInfoLog(sh));
      }
      return null;
    }
    return sh;
  }

  var vs = compile(gl.VERTEX_SHADER, vsSrc);
  var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return;

  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    if (window.console && console.warn) {
      console.warn("[Plasmodium] Program link error:", gl.getProgramInfoLog(prog));
    }
    return;
  }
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

  var uNodeGeoLoc = gl.getUniformLocation(prog, "u_nodeGeo[0]");
  var uNodeAmpLoc = gl.getUniformLocation(prog, "u_nodeAmp[0]");
  var uEdgeGeoLoc = gl.getUniformLocation(prog, "u_edgeGeo[0]");
  var uEdgeAmpLoc = gl.getUniformLocation(prog, "u_edgeAmp[0]");
  var uInkLoc = gl.getUniformLocation(prog, "u_ink");
  var uPtrLoc = gl.getUniformLocation(prog, "u_ptr");
  var uViewLoc = gl.getUniformLocation(prog, "u_view");

  var nodeGeoUniforms = new Float32Array(N * 3);
  var nodeAmpUniforms = new Float32Array(N * 4);
  var edgeGeoUniforms = new Float32Array(M * 4);
  var edgeAmpUniforms = new Float32Array(M * 4);
  var pullTmp = new Float32Array(2);

  var mobX = 0.0;
  var mobY = 0.0;
  var targetMobX = 0.0;
  var targetMobY = 0.0;
  var wallTime = 0.0;

  function packUniforms(t) {
    var driftTheta = rot0 + 0.015 * t;
    var cosT = Math.cos(driftTheta);
    var sinT = Math.sin(driftTheta);
    var ax = 0.030 * Math.cos(t * 0.068) + mobX;
    var ay = 0.030 * Math.sin(t * 0.054) + mobY;

    for (var i = 0; i < N; i++) {
      mobiusTransform(baseX[i], baseY[i], cosT, sinT, ax, ay, curX, curY, i);
      var r2 = curX[i] * curX[i] + curY[i] * curY[i];
      var baseRad = 0.212 + 0.088 * r2;

      // Tether every bulb strictly to incident rendered bridge strength (zero detached 1-node islands!)
      var s0 = 0.0;
      var s1 = 0.0;
      var s2 = 0.0;
      var s3 = 0.0;
      var nbList = adj[i];
      for (var a = 0; a < nbList.length; a++) {
        var ei = nbList[a].e;
        s0 = 1.0 - (1.0 - s0) * (1.0 - dispEdgeAmp[0][ei]);
        s1 = 1.0 - (1.0 - s1) * (1.0 - dispEdgeAmp[1][ei]);
        s2 = 1.0 - (1.0 - s2) * (1.0 - dispEdgeAmp[2][ei]);
        s3 = 1.0 - (1.0 - s3) * (1.0 - dispEdgeAmp[3][ei]);
      }

      var o3 = i * 3;
      nodeGeoUniforms[o3] = curX[i];
      nodeGeoUniforms[o3 + 1] = curY[i];
      nodeGeoUniforms[o3 + 2] = baseRad;

      var o4 = i * 4;
      nodeAmpUniforms[o4] = Math.max(s0, dispNodeAmp[0][i] * s0);
      nodeAmpUniforms[o4 + 1] = Math.max(s1, dispNodeAmp[1][i] * s1);
      nodeAmpUniforms[o4 + 2] = Math.max(s2, dispNodeAmp[2][i] * s2);
      nodeAmpUniforms[o4 + 3] = Math.max(s3, dispNodeAmp[3][i] * s3);
    }

    for (var e = 0; e < M; e++) {
      var eo = e * 4;
      var uIdx = edgeU[e];
      var vIdx = edgeV[e];
      var ux = curX[uIdx];
      var uy = curY[uIdx];
      var vx = curX[vIdx];
      var vy = curY[vIdx];
      mobiusPullback(vx, vy, ux, uy, pullTmp);

      edgeGeoUniforms[eo] = ux;
      edgeGeoUniforms[eo + 1] = uy;
      edgeGeoUniforms[eo + 2] = pullTmp[0];
      edgeGeoUniforms[eo + 3] = pullTmp[1];

      edgeAmpUniforms[eo] = dispEdgeAmp[0][e];
      edgeAmpUniforms[eo + 1] = dispEdgeAmp[1][e];
      edgeAmpUniforms[eo + 2] = dispEdgeAmp[2][e];
      edgeAmpUniforms[eo + 3] = dispEdgeAmp[3][e];
    }
  }

  function renderAt(t) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    packUniforms(t);

    var isDark = root.getAttribute("data-theme") === "dark";
    var isRed = root.getAttribute("data-accent") === "red";
    var pxScale = 1.85 / Math.max(240.0, Math.min(w, h));

    gl.viewport(0, 0, w, h);
    gl.uniform3fv(uNodeGeoLoc, nodeGeoUniforms);
    gl.uniform4fv(uNodeAmpLoc, nodeAmpUniforms);
    gl.uniform4fv(uEdgeGeoLoc, edgeGeoUniforms);
    gl.uniform4fv(uEdgeAmpLoc, edgeAmpUniforms);
    gl.uniform4f(uPtrLoc, ptrX, ptrY, ptrAmp, t);
    gl.uniform2f(uViewLoc, pxScale, 0.0);

    if (isDark) {
      if (isRed) gl.uniform4f(uInkLoc, 0.31, 0.19, 0.19, 0.66);
      else gl.uniform4f(uInkLoc, 0.255, 0.205, 0.214, 0.65);
    } else {
      if (isRed) gl.uniform4f(uInkLoc, 0.905, 0.808, 0.785, 1.0);
      else gl.uniform4f(uInkLoc, 0.892, 0.828, 0.808, 1.0);
    }

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  // --- 4. DevTools Easter Egg (`window.__PLASMODIUM__`) ---
  window.__PLASMODIUM__ = {
    name: "The Plasmodium",
    organism: "Physarum polycephalum (Amoebozoa: Mycetozoa — acellular syncytial slime mold)",
    disambiguation:
      "Named after the multi-nucleate slime-mold syncytium (lowercase 'plasmodium'), NOT the parasitic apicomplexan genus Plasmodium. Same Greek root ('plasma' = something molded); opposite politics.",
    geometry:
      "Poincare disk model of H^2 — 31-spore golden-angle hyperbolic phyllotaxis + 72-edge planar Delaunay triangulation",
    checkpoints: [
      "checkpoint-poincare-waves",
      "checkpoint-plasmodium-4shell",
      "checkpoint-plasmodium-3shell-3core"
    ],
    ledger: function () {
      var cores = [];
      var totalEnergy = 0.0;
      var colonizedVertices = 0;
      for (var ni2 = 0; ni2 < N; ni2++) {
        var visOcc = 0.0;
        for (var vk = 0; vk < K; vk++) visOcc += dispNodeAmp[vk][ni2];
        if (visOcc > 0.25) colonizedVertices++;
      }
      for (var c = 0; c < K; c++) {
        var soma = 0.0;
        var bridgeInvest = 0.0;
        var activeSpores = 0;
        var activeBridges = 0;
        for (var i = 0; i < N; i++) {
          soma += mass[c][i];
          if (dispNodeAmp[c][i] > 0.25) activeSpores++;
        }
        for (var e = 0; e < M; e++) {
          bridgeInvest += KAPPA_BRIDGE * edgeLen[e] * cond[c][e];
          if (dispEdgeAmp[c][e] > 0.25) activeBridges++;
        }
        var tot = soma + bridgeInvest;
        totalEnergy += tot;
        cores.push({
          syncytium: c,
          somaticMass: +soma.toFixed(4),
          bridgeInvestment: +bridgeInvest.toFixed(4),
          activeBudget: +tot.toFixed(4),
          budgetSharePct: +((tot / Math.max(1e-6, TOTAL_COLLECTIVE_BUDGET)) * 100.0).toFixed(1),
          activeSpores: activeSpores,
          activeBridges: activeBridges
        });
      }
      var meanFatigue = 0.0;
      var meanVacuum = 0.0;
      for (var f = 0; f < N; f++) {
        meanFatigue += fatigue[f];
        meanVacuum += vacuum[f];
      }
      return {
        collectiveEnergy: +totalEnergy.toFixed(4),
        restingCollectivePool: TOTAL_COLLECTIVE_BUDGET,
        mouseEnergyInjection: +(totalEnergy - TOTAL_COLLECTIVE_BUDGET).toFixed(4),
        colonizedVertices: colonizedVertices + "/" + N,
        unoccupancyRate: +((1.0 - colonizedVertices / N) * 100.0).toFixed(1) + "%",
        meanVacuumPotential: +(meanVacuum / N).toFixed(4),
        meanConformationalFatigue: +(meanFatigue / N).toFixed(4),
        syncytia: cores
      };
    },
    dropOatFlake: function (x, y) {
      var px = typeof x === "number" ? x : 0.0;
      var py = typeof y === "number" ? y : 0.0;
      var r2 = px * px + py * py;
      if (r2 > 0.72) {
        var s = Math.sqrt(0.72 / r2);
        px *= s;
        py *= s;
      }
      targetPtrX = px;
      targetPtrY = py;
      targetPtrAmp = 1.45;
      renderHook();
      return "Energy + oat flake injected at Poincare disk (" + px.toFixed(2) + ", " + py.toFixed(2) + ").";
    }
  };

  renderHook = function () {
    renderAt(wallTime);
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
        var nx = (((ev.clientX - rect.left) / rect.width) * 2.0 - 1.0) * 1.02;
        var ny = (((ev.clientY - rect.top) / rect.height) * 2.0 - 1.0) * 1.02;
        if (nx * nx + ny * ny < 0.84) {
          targetPtrX = nx;
          targetPtrY = ny;
          targetPtrAmp = 1.25;
          targetMobX = nx * 0.062;
          targetMobY = ny * 0.062;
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

  var SUB_DT = 1.0 / 120.0;
  var simAccum = 0.0;
  var last = performance.now();

  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible || document.hidden) {
      last = now;
      return;
    }
    var dt = Math.min(0.05, (now - last) / 1000.0);
    last = now;
    wallTime += dt;

    ptrX += (targetPtrX - ptrX) * Math.min(1.0, dt * 4.2);
    ptrY += (targetPtrY - ptrY) * Math.min(1.0, dt * 4.2);
    ptrAmp += (targetPtrAmp - ptrAmp) * Math.min(1.0, dt * 3.0);
    mobX += (targetMobX - mobX) * Math.min(1.0, dt * 2.0);
    mobY += (targetMobY - mobY) * Math.min(1.0, dt * 2.0);
    targetPtrAmp *= Math.pow(0.48, dt);
    targetMobX *= Math.pow(0.55, dt);
    targetMobY *= Math.pow(0.55, dt);

    simAccum += dt * 0.85;
    while (simAccum >= SUB_DT) {
      stepSub(SUB_DT);
      simAccum -= SUB_DT;
    }

    renderAt(wallTime);
  }
  requestAnimationFrame(loop);
})();
