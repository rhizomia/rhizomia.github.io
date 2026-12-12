/*
 * ============================================================================
 * THE PLASMODIUM  (plasmodium.js)
 * 3-Shell Maximal-Planar Hyperbolic Physarum Automaton on the Poincare Disk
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
 *   `__PLASMODIUM__.ledger()` / `__PLASMODIUM__.dropOatFlake(-0.25, 0.2)`).
 *
 * GEOMETRY, CONTINUITY & METABOLIC ECONOMICS:
 *   1. Maximal-Planar 3-Shell Hyperbolic Triangulation:
 *      30 vertices (shells of 3 + 9 + 18 spores at rho = {0.42, 1.04, 1.72} with
 *      pi/9 middle-shell stagger) and all 69 non-crossing Poincaré geodesic edges
 *      (Euler-maximal planar triangulation: 3*30 - 3 - 18 = 69 edges, 40 faces).
 *   2. Strict C^1 Temporal Continuity (Zero Blinking / Zero Owner-Flip Jumps):
 *      - Permanent inner nuclei (nodes 0, 1, 2) + symmetric C^infinity soft-OR
 *        reachability (no argmax root jumps or discrete MST parent switches).
 *      - All 3 syncytia's continuous amplitudes are passed simultaneously for all
 *        30 vertices and all 69 bridges through critically damped second-order
 *        filters (tau = 0.22s), eliminating discrete winner-take-all slot flips.
 *      - Fixed 1/120s double-buffered ODE sub-stepping eliminates core-order bias.
 *   3. Full Colonization & Open-System Mouse Energy Balance:
 *      - Unoccupied space rapidly builds vacuum chemotactic pull U_i without
 *        boundary dead-zones, sustaining ~95-100% lattice colonization separated
 *        only by narrow winding channels and open outer bays.
 *      - Pointer motion injects free metabolic energy and tilts active budgets
 *        B_k(t) toward nearby cores before relaxing homeostatically.
 */
(function () {
  if (window.__PLASMODIUM__ && typeof window.__PLASMODIUM__.destroy === "function") {
    try { window.__PLASMODIUM__.destroy(); } catch (e) {}
  }

  /* @plasmodium-cfg-start */
  var CFG = {
    syncytia: 3,
    rho0: 0.42,
    rho1: 1.08,
    rho2: 1.79,
    midTwistDeg: 20.0,
    rad0: 0.185,
    rad1: 0.203,
    rad2: 0.233,
    waistInner: 0.114,
    waistOuter: 0.088,
    ks: 16.75,
    dChan: 0.18,
    washMin: 0.19,
    rimStart: 0.735,
    endoStrength: 0.19,
    darkAlpha: 0.63,
    lightAlpha: 1.0,
    baseBudget: 8.85,
    bridgeKappa: 1.0,
    cyclePenalty: 56.0,
    peripheryPenalty: 2.2,
    vacuumDrive: 3.4,
    simSpeed: 0.45,
    driftSpeed: 0.015,
    swayAmp: 0.04,
    smoothTau: 0.24,
    mouseGain: 1.6
  };
  /* @plasmodium-cfg-end */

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

  var onToggleClick = function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    var sysTheme = mqDark && mqDark.matches ? "dark" : "light";
    try {
      if (next === sysTheme) localStorage.removeItem("rhizomia-theme");
      else localStorage.setItem("rhizomia-theme", next);
    } catch (e) {}
    applyTheme(next);
    renderHook();
  };
  if (toggleBtn) {
    toggleBtn.addEventListener("click", onToggleClick);
  }

  var onMqChange = function (ev) {
    if (!getSavedTheme()) {
      applyTheme(ev.matches ? "dark" : "light");
      renderHook();
    }
  };
  if (mqDark && mqDark.addEventListener) {
    mqDark.addEventListener("change", onMqChange);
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

  // Exact Poincare isometry T_{-a}(b) = (b - a) / (1 - conj(a) * b)
  function mobiusPullback(bx, by, ax, ay, out) {
    var nx = bx - ax;
    var ny = by - ay;
    var dx = 1.0 - (ax * bx + ay * by);
    var dy = ay * bx - ax * by;
    var d2 = Math.max(1e-6, dx * dx + dy * dy);
    out[0] = (nx * dx + ny * dy) / d2;
    out[1] = (ny * dx - nx * dy) / d2;
  }

  // Mobius disk automorphism M_{a, theta}(z) = (e^{i*theta} z + a) / (1 + conj(a) e^{i*theta} z)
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

  // --- 1. Maximal-Planar Staggered 3-Shell Hyperbolic Lattice (30 nodes, 69 edges) ---
  var rot0 = Math.random() * Math.PI * 2.0;
  var N = 30;
  var baseX = new Float32Array(N);
  var baseY = new Float32Array(N);
  var curX = new Float32Array(N);
  var curY = new Float32Array(N);
  var nodeRing = new Uint8Array(N);
  var nodeTheta = new Float32Array(N);

  function buildShellCoords(r0, r1, r2, twistRad) {
    var specs = [
      { count: 3, rho: r0, twist: 0.0 },
      { count: 9, rho: r1, twist: twistRad },
      { count: 18, rho: r2, twist: 0.0 }
    ];
    var idx = 0;
    for (var r = 0; r < 3; r++) {
      var spec = specs[r];
      var er = (Math.exp(spec.rho) - 1.0) / (Math.exp(spec.rho) + 1.0);
      for (var j = 0; j < spec.count; j++) {
        var th = rot0 + spec.twist + (j * 2.0 * Math.PI) / spec.count;
        baseX[idx] = er * Math.cos(th);
        baseY[idx] = er * Math.sin(th);
        nodeRing[idx] = r;
        nodeTheta[idx] = th;
        idx++;
      }
    }
  }

  // Canonical 69-edge maximal-planar triangulation topology, then apply current CFG shell coords
  buildShellCoords(0.42, 1.04, 1.72, Math.PI / 9.0);
  for (var ci0 = 0; ci0 < N; ci0++) {
    curX[ci0] = baseX[ci0];
    curY[ci0] = baseY[ci0];
  }

  var edgeU = [];
  var edgeV = [];
  var edgeLen = [];
  var adj = [];
  var edgeLookup = {};
  for (var i = 0; i < N; i++) adj.push([]);

  for (var u = 0; u < N; u++) {
    for (var v = u + 1; v < N; v++) {
      var d = hypDist(baseX[u], baseY[u], baseX[v], baseY[v]);
      if (d < 1.02) {
        var ei = edgeU.length;
        edgeU.push(u);
        edgeV.push(v);
        edgeLen.push(d);
        edgeLookup[u + ":" + v] = ei;
        edgeLookup[v + ":" + u] = ei;
        adj[u].push({ to: v, e: ei, len: d });
        adj[v].push({ to: u, e: ei, len: d });
      }
    }
  }

  var M = edgeU.length; // Exactly 69 non-crossing planar edges

  function refreshShellGeometry() {
    buildShellCoords(CFG.rho0, CFG.rho1, CFG.rho2, (CFG.midTwistDeg * Math.PI) / 180.0);
    for (var eIdx0 = 0; eIdx0 < M; eIdx0++) {
      var uA = edgeU[eIdx0];
      var vA = edgeV[eIdx0];
      var dNew = Math.max(0.08, hypDist(baseX[uA], baseY[uA], baseX[vA], baseY[vA]));
      edgeLen[eIdx0] = dNew;
    }
    for (var nIdx0 = 0; nIdx0 < N; nIdx0++) {
      var list0 = adj[nIdx0];
      for (var a0 = 0; a0 < list0.length; a0++) {
        list0[a0].len = edgeLen[list0[a0].e];
      }
    }
  }
  refreshShellGeometry();

  // Exact Lipschitz-continuous minimax alternate-path capacity C_alt(u, v) in G \ {e}
  // Penalizes cycles of ALL lengths (3, 4, 5, ..., N) smoothly -> strictly acyclic (beta_1 = 0)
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

  // --- 2. Unconstrained Core-Free Full-Colonization Physarum ODE (MAX_K = 4) ---
  var MAX_K = 4;
  function activeK() {
    var v = Math.round(CFG.syncytia);
    return v < 1 ? 1 : v > MAX_K ? MAX_K : v;
  }

  var budgets = new Float32Array([CFG.baseBudget, CFG.baseBudget, CFG.baseBudget, 0.0]);
  var harvestBuf = new Float32Array(MAX_K);
  var periphDeficit = new Float32Array(MAX_K);
  var vascFeedBuf = new Float32Array(MAX_K);
  var coreShareBuf = new Float32Array(MAX_K);

  var mass = [];
  var nextMass = [];
  var cond = [];
  var nextCond = [];
  var reach = [];
  var trunkLoad = [];
  var dispNodeAmp = [];
  var velNodeAmp = [];
  var dispEdgeAmp = [];
  var velEdgeAmp = [];
  for (var ka = 0; ka < MAX_K; ka++) {
    mass.push(new Float32Array(N));
    nextMass.push(new Float32Array(N));
    cond.push(new Float32Array(M));
    nextCond.push(new Float32Array(M));
    reach.push(new Float32Array(N));
    trunkLoad.push(new Float32Array(M));
    dispNodeAmp.push(new Float32Array(N));
    velNodeAmp.push(new Float32Array(N));
    dispEdgeAmp.push(new Float32Array(M));
    velEdgeAmp.push(new Float32Array(M));
  }
  var reachTmp = new Float32Array(N);
  var connMass = new Float32Array(N);
  var subMassBuf = new Float32Array(N);
  var dfsOrder = new Int32Array(N);

  var vacuum = new Float32Array(N);
  var nextVacuum = new Float32Array(N);
  var fatigue = new Float32Array(N);
  var nutr = new Float32Array(N);

  for (var vi = 0; vi < N; vi++) vacuum[vi] = 0.6;

  var degBuf = new Float32Array(N);
  var srcBuf = new Float32Array(N);
  var pBuf = new Float32Array(N);
  var pNextBuf = new Float32Array(N);
  var incDBuf = new Float32Array(N);
  var incFluxBuf = new Float32Array(N);
  var corePtrShare = new Float32Array(MAX_K);

  // Off-center asymmetric Voronoi seeding across all 30 vertices (zero pinned center nuclei!)
  function seedUnconstrained(kCount) {
    var seedRot = Math.random() * Math.PI * 2.0;
    var cs = Math.cos(seedRot);
    var ss = Math.sin(seedRot);
    var rawSeeds = [
      [-0.14, 0.06],
      [0.44, -0.24],
      [-0.32, -0.36],
      [0.18, 0.48]
    ];
    var seeds = [];
    for (var si = 0; si < kCount; si++) {
      seeds.push([
        rawSeeds[si][0] * cs - rawSeeds[si][1] * ss,
        rawSeeds[si][0] * ss + rawSeeds[si][1] * cs
      ]);
    }
    for (var ck0 = 0; ck0 < MAX_K; ck0++) {
      budgets[ck0] = ck0 < kCount ? (3.0 * CFG.baseBudget) / kCount : 0.0;
      for (var z0 = 0; z0 < N; z0++) mass[ck0][z0] = 0.0;
      for (var z1 = 0; z1 < M; z1++) cond[ck0][z1] = 0.0;
    }
    for (var ni = 0; ni < N; ni++) {
      var bestK = 0;
      var bestD = 1e9;
      for (var sk = 0; sk < kCount; sk++) {
        var sd = hypDist(baseX[ni], baseY[ni], seeds[sk][0], seeds[sk][1]);
        if (sd < bestD) {
          bestD = sd;
          bestK = sk;
        }
      }
      mass[bestK][ni] = nodeRing[ni] === 2 ? 0.38 : 0.48;
    }
    for (var k = 0; k < kCount; k++) {
      for (var ed = 0; ed < M; ed++) {
        var u0 = edgeU[ed];
        var v0 = edgeV[ed];
        if (mass[k][u0] > 0.08 && mass[k][v0] > 0.08) {
          cond[k][ed] = 0.38 - 0.06 * edgeLen[ed] - (nodeRing[u0] === nodeRing[v0] ? 0.12 : 0.0);
        }
      }
    }
  }

  // Smoothly germinate a newly enabled syncytium slot when CFG.syncytia increases live
  function germinateSlotIfEmpty(slotIdx) {
    var totM = 0.0;
    for (var i = 0; i < N; i++) totM += mass[slotIdx][i];
    if (totM > 0.15) return;
    var bestCenter = 12;
    var bestScore = -1e9;
    for (var cand = 3; cand < N; cand++) {
      var riv = 0.0;
      for (var ok = 0; ok < MAX_K; ok++) {
        if (ok !== slotIdx) riv += mass[ok][cand];
      }
      var sc = fatigue[cand] + 0.5 * vacuum[cand] - 0.8 * riv + (nodeRing[cand] === 1 ? 0.35 : 0.0);
      if (sc > bestScore) {
        bestScore = sc;
        bestCenter = cand;
      }
    }
    mass[slotIdx][bestCenter] = 0.55;
    var nbs = adj[bestCenter];
    for (var a = 0; a < nbs.length; a++) {
      var nb = nbs[a].to;
      mass[slotIdx][nb] = 0.38;
      cond[slotIdx][nbs[a].e] = 0.34;
    }
    budgets[slotIdx] = Math.max(budgets[slotIdx], (3.0 * CFG.baseBudget) / activeK() * 0.65);
  }

  seedUnconstrained(activeK());

  // Root-free globally Lipschitz widest-path connected biomass + smooth structural trunk load
  function updateSoftReach() {
    var kAct = activeK();
    for (var c = 0; c < MAX_K; c++) {
      var mc = mass[c];
      var dc = cond[c];
      var rc = reach[c];
      var tLoad = trunkLoad[c];
      var i;
      for (i = 0; i < M; i++) {
        mstInTree[i] = 0;
        tLoad[i] = 0.0;
      }
      if (c >= kAct) {
        for (i = 0; i < N; i++) rc[i] = 0.0;
        continue;
      }
      for (i = 0; i < N; i++) {
        mstVisited[i] = 0;
        mstBestW[i] = -1.0;
        mstBestE[i] = -1;
        treeAdjCount[i] = 0;
      }
      for (var start = 0; start < N; start++) {
        if (mstVisited[start]) continue;
        mstVisited[start] = 1;
        var sNbrs = adj[start];
        for (var a = 0; a < sNbrs.length; a++) {
          var snb = sNbrs[a].to;
          var sei = sNbrs[a].e;
          var gw0 = smooth01((dc[sei] - 0.020) / 0.075);
          if (!mstVisited[snb] && gw0 > mstBestW[snb]) {
            mstBestW[snb] = gw0;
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
            var gw1 = smooth01((dc[pei] - 0.020) / 0.075);
            if (!mstVisited[pnb] && gw1 > mstBestW[pnb]) {
              mstBestW[pnb] = gw1;
              mstBestE[pnb] = pei;
            }
          }
        }
      }

      var wMax = 1e-6;
      for (var s0 = 0; s0 < N; s0++) {
        for (i = 0; i < N; i++) mstParent[i] = -1;
        mstParent[s0] = s0;
        reachTmp[s0] = 1.0;
        var sp = 0;
        mstStack[sp++] = s0;
        var wSum = mc[s0];
        while (sp > 0) {
          var cur = mstStack[--sp];
          var curG = reachTmp[cur];
          var cnt = treeAdjCount[cur];
          var baseOff = cur * 8;
          for (var t = 0; t < cnt; t++) {
            var nb = treeAdjTo[baseOff + t];
            if (mstParent[nb] === -1) {
              mstParent[nb] = cur;
              var tei = treeAdjEdge[baseOff + t];
              var eg = smooth01((dc[tei] - 0.020) / 0.075);
              var ng = curG < eg ? curG : eg;
              reachTmp[nb] = ng;
              wSum += mc[nb] * ng;
              mstStack[sp++] = nb;
            }
          }
        }
        connMass[s0] = wSum;
        if (wSum > wMax) wMax = wSum;
      }

      for (i = 0; i < N; i++) {
        rc[i] = smooth01((connMass[i] - 0.68 * wMax) / (0.24 * wMax + 1e-5));
      }

      // Smooth structural trunk cut-load L_e = 4 * M_A * M_B / M_comp^2 keeps roaming trees cohesive
      for (i = 0; i < N; i++) {
        mstParent[i] = -1;
        mstParentE[i] = -1;
      }
      for (var root = 0; root < N; root++) {
        if (mstParent[root] !== -1) continue;
        mstParent[root] = root;
        var ordLen = 0;
        var sp2 = 0;
        mstStack[sp2++] = root;
        while (sp2 > 0) {
          var u2 = mstStack[--sp2];
          dfsOrder[ordLen++] = u2;
          subMassBuf[u2] = mc[u2] * rc[u2];
          var cnt2 = treeAdjCount[u2];
          var b2 = u2 * 8;
          for (var t2 = 0; t2 < cnt2; t2++) {
            var v2 = treeAdjTo[b2 + t2];
            if (mstParent[v2] === -1) {
              mstParent[v2] = u2;
              mstParentE[v2] = treeAdjEdge[b2 + t2];
              mstStack[sp2++] = v2;
            }
          }
        }
        for (var oi = ordLen - 1; oi > 0; oi--) {
          var ch = dfsOrder[oi];
          subMassBuf[mstParent[ch]] += subMassBuf[ch];
        }
        var compTot = subMassBuf[root];
        if (compTot > 0.05) {
          for (var oi2 = 1; oi2 < ordLen; oi2++) {
            var ch2 = dfsOrder[oi2];
            var pe2 = mstParentE[ch2];
            var mA = subMassBuf[ch2];
            var mB = Math.max(0.0, compTot - mA);
            tLoad[pe2] = (4.0 * mA * mB) / (compTot * compTot + 1e-5);
          }
        }
      }
    }
  }

  function projectBudgets() {
    var kAct = activeK();
    for (var c = 0; c < MAX_K; c++) {
      var mc = mass[c];
      var dc = cond[c];
      if (c >= kAct) {
        for (var zn = 0; zn < N; zn++) mc[zn] *= 0.92;
        for (var ze = 0; ze < M; ze++) dc[ze] *= 0.92;
        continue;
      }
      var soma = 0.0;
      var bridges = 0.0;
      for (var n1 = 0; n1 < N; n1++) soma += mc[n1];
      for (var e1 = 0; e1 < M; e1++) bridges += CFG.bridgeKappa * edgeLen[e1] * dc[e1];
      var scale = budgets[c] / Math.max(1e-6, soma + bridges);
      for (var n2 = 0; n2 < N; n2++) mc[n2] *= scale;
      for (var e2 = 0; e2 < M; e2++) dc[e2] *= scale;
    }
  }

  projectBudgets();
  updateSoftReach();

  var ptrX = 0.0;
  var ptrY = 0.0;
  var ptrAmp = 0.0;
  var targetPtrX = 0.0;
  var targetPtrY = 0.0;
  var targetPtrAmp = 0.0;
  var simTime = Math.random() * 40.0;

  // Persistent visible consumable oat crumbs + active hyperbolic pseudopod extension/engulfment
  var MAX_OATS = 4;
  var oatBaseX = new Float32Array(MAX_OATS);
  var oatBaseY = new Float32Array(MAX_OATS);
  var oatCurX = new Float32Array(MAX_OATS);
  var oatCurY = new Float32Array(MAX_OATS);
  var oatMass = new Float32Array(MAX_OATS);
  var oatAge = new Float32Array(MAX_OATS);
  var oatAnchor = new Int32Array(MAX_OATS);
  var oatOwner = new Int32Array(MAX_OATS);
  var oatReach = new Float32Array(MAX_OATS);
  var oatReachVel = new Float32Array(MAX_OATS);
  var oatActive = new Float32Array(MAX_OATS);
  var oatActiveVel = new Float32Array(MAX_OATS);
  var oatEngulfByCore = new Float32Array(MAX_K);
  var oatLeanX = new Float32Array(N);
  var oatLeanY = new Float32Array(N);
  var baseCoordTmp = new Float32Array(2);
  var nextOatSlot = 0;

  function stepOatsWallClock(dtWall) {
    var kAct = activeK();
    for (var s = 0; s < MAX_OATS; s++) {
      var alive = oatMass[s] > 0.004;
      if (alive) {
        oatAge[s] += dtWall;
        // Ensure anchor vertex still belongs to an active syncytium; if stolen, hand off smoothly before reach
        var anc = oatAnchor[s];
        var own = oatOwner[s];
        if (own >= kAct) own = 0;
        if (oatReach[s] < 0.15 && dispNodeAmp[own][anc] < 0.25) {
          for (var kk = 0; kk < kAct; kk++) {
            if (dispNodeAmp[kk][anc] > dispNodeAmp[own][anc]) own = kk;
          }
          oatOwner[s] = own;
        }
      }

      var wantReach = alive && oatAge[s] > 0.14 ? 1.0 : 0.0;
      var wantAct = alive ? 1.0 : 0.0;
      var tauR = alive ? 0.42 : 0.30;
      var invT2 = 1.0 / (tauR * tauR);
      var dmp = 2.0 / tauR;

      var rCur = oatReach[s];
      var rVel = oatReachVel[s];
      rVel += dtWall * ((wantReach - rCur) * invT2 - dmp * rVel);
      rCur += dtWall * rVel;
      oatReachVel[s] = rVel;
      oatReach[s] = rCur < 0.0 ? 0.0 : rCur > 1.0 ? 1.0 : rCur;

      var aCur = oatActive[s];
      var aVel = oatActiveVel[s];
      var tauA = alive ? 0.18 : 0.34;
      var invA2 = 1.0 / (tauA * tauA);
      var dmpA = 2.0 / tauA;
      aVel += dtWall * ((wantAct - aCur) * invA2 - dmpA * aVel);
      aCur += dtWall * aVel;
      oatActiveVel[s] = aVel;
      oatActive[s] = aCur < 0.0 ? 0.0 : aCur > 1.0 ? 1.0 : aCur;

      // Digest ONLY once the advancing pseudopod physically reaches and wraps over the oat crumb!
      if (alive) {
        var engulf = smooth01((oatReach[s] - 0.84) / 0.14);
        if (engulf > 0.001) {
          oatMass[s] = Math.max(0.0, oatMass[s] - dtWall * (0.27 + 0.08 * oatMass[s]) * engulf);
          if (oatMass[s] <= 0.004) oatMass[s] = 0.0;
        }
      }
    }

    // Gentle elastic chemotactic lean of nearby spores toward active oats
    for (var ni = 0; ni < N; ni++) {
      var tx = 0.0;
      var ty = 0.0;
      for (var so = 0; so < MAX_OATS; so++) {
        if (oatActive[so] > 0.01 && oatMass[so] > 0.004) {
          var dx = oatBaseX[so] - baseX[ni];
          var dy = oatBaseY[so] - baseY[ni];
          var dH = hypDist(baseX[ni], baseY[ni], oatBaseX[so], oatBaseY[so]);
          var pull = 0.14 * oatActive[so] * (0.35 + 0.65 * oatMass[so]) * Math.exp(-1.9 * dH * dH);
          tx += dx * pull;
          ty += dy * pull;
        }
      }
      var kSpring = Math.min(1.0, dtWall * 3.2);
      oatLeanX[ni] += (tx - oatLeanX[ni]) * kSpring;
      oatLeanY[ni] += (ty - oatLeanY[ni]) * kSpring;
    }
  }

  function stepSub(dt) {
    simTime += dt;
    var t = simTime;
    var kAct = activeK();
    var totRestBudget = 3.0 * CFG.baseBudget;
    var equalShare = totRestBudget / kAct;

    updateSoftReach();

    // 1. Fast empty-space colonization drive U_i + chemotactic oat-crumb pull across all active syncytia
    for (var vi2 = 0; vi2 < N; vi2++) {
      var occV = 0.0;
      for (var ok0 = 0; ok0 < kAct; ok0++) occV += mass[ok0][vi2] * reach[ok0][vi2];
      var oatVacPull = 0.0;
      for (var oi0 = 0; oi0 < MAX_OATS; oi0++) {
        if (oatMass[oi0] > 0.003) {
          var dO0 = hypDist(curX[vi2], curY[vi2], oatCurX[oi0], oatCurY[oi0]);
          oatVacPull += 2.6 * oatMass[oi0] * Math.exp(-2.1 * dO0 * dO0);
        }
      }
      var emptyDrive = CFG.vacuumDrive * smooth01((0.37 - occV) / 0.24) + oatVacPull;
      var diffSum = 0.0;
      var nbV = adj[vi2];
      for (var dIdx = 0; dIdx < nbV.length; dIdx++) {
        diffSum += vacuum[nbV[dIdx].to] - vacuum[vi2];
      }
      var nv = vacuum[vi2] + dt * (emptyDrive + 0.26 * diffSum - 0.35 * occV * vacuum[vi2]);
      nextVacuum[vi2] = nv < 0.18 ? 0.18 : nv > 2.45 ? 2.45 : nv;
    }
    for (var vi3 = 0; vi3 < N; vi3++) vacuum[vi3] = nextVacuum[vi3];

    // 2. Nutrient field = colonization vacuum + gentle traveling foraging wave + pointer + oat crumbs
    var pw = smooth01(ptrAmp / 0.14);
    for (var ek0 = 0; ek0 < MAX_K; ek0++) oatEngulfByCore[ek0] = 0.0;

    for (var oi1 = 0; oi1 < MAX_OATS; oi1++) {
      if (oatActive[oi1] <= 0.01) continue;
      var ownC = oatOwner[oi1];
      if (ownC >= 0 && ownC < kAct) {
        var eng = smooth01((oatReach[oi1] - 0.75) / 0.22);
        oatEngulfByCore[ownC] += (0.35 + 0.95 * eng) * Math.max(0.15, oatMass[oi1]) * oatActive[oi1];
      }
    }

    for (var i = 0; i < N; i++) {
      var th = nodeTheta[i];
      var rg = nodeRing[i];
      var wave =
        0.34 *
        (Math.cos(2.0 * th - 0.19 * t) +
          0.75 * Math.sin(3.0 * th + 0.15 * t + rg * 0.9));
      var pBoost = 0.0;
      if (pw > 0.0001) {
        var dPtr = hypDist(curX[i], curY[i], ptrX, ptrY);
        pBoost = pw * ptrAmp * 1.15 * Math.exp(-1.05 * dPtr * dPtr);
      }
      var oatBoost = 0.0;
      for (var oi2 = 0; oi2 < MAX_OATS; oi2++) {
        if (oatMass[oi2] > 0.004) {
          var dO2 = hypDist(curX[i], curY[i], oatCurX[oi2], oatCurY[oi2]);
          oatBoost += 3.60 * oatMass[oi2] * Math.exp(-1.85 * dO2 * dO2);
        }
      }
      nutr[i] = Math.max(
        0.15,
        (0.60 + 1.15 * vacuum[i] + wave + pBoost + oatBoost) * (1.0 - 0.48 * fatigue[i])
      );
    }

    // 3. Measure core/interior anchorage & smooth periphery-only deficit P_c in [0, 1]
    var pPen = CFG.peripheryPenalty;
    var pActive = smooth01(pPen / 1.4);
    for (var ak = 0; ak < kAct; ak++) {
      var coreM = 0.0;
      var midM = 0.0;
      var outM = 0.0;
      for (var ai = 0; ai < N; ai++) {
        var mA = mass[ak][ai] * reach[ak][ai];
        if (nodeRing[ai] === 0) coreM += mA;
        else if (nodeRing[ai] === 1) midM += mA;
        else outM += mA;
      }
      var totA = coreM + midM + outM + 1e-5;
      var depthScore = coreM + 0.24 * midM;
      var depthFrac = (coreM + 0.30 * midM) / totA;
      var defAbs = smooth01((0.78 - depthScore) / 0.46);
      var defRel = smooth01((0.24 - depthFrac) / 0.14);
      periphDeficit[ak] = Math.max(defAbs, defRel);
      // Vascular canopy feed gates outward ring-2 sprouting so a syncytium without core depth cannot sprawl along the rim
      var rawVasc = smooth01((depthScore - 0.34) / 0.48);
      vascFeedBuf[ak] = 1.0 - pActive * (1.0 - rawVasc);
      coreShareBuf[ak] = coreM;
    }

    // Organic nutrient-harvest + pointer energy budget competition (no rigid 1:1:1 symmetry lock!)
    var harvSum = 1e-6;
    var ptrSum = 1e-6;
    for (var hk = 0; hk < kAct; hk++) {
      var hVal = 0.35;
      var pShare = 0.0;
      for (var pi = 0; pi < N; pi++) {
        var mEff = mass[hk][pi] * reach[hk][pi];
        hVal += mEff * nutr[pi];
        if (pw > 0.0001) {
          var dp = hypDist(curX[pi], curY[pi], ptrX, ptrY);
          pShare += (mEff + 0.06) * Math.exp(-1.10 * dp * dp);
        }
      }
      harvestBuf[hk] = hVal;
      corePtrShare[hk] = pShare;
      harvSum += hVal;
      ptrSum += pShare;
    }
    for (var bk = 0; bk < MAX_K; bk++) {
      if (bk >= kAct) {
        budgets[bk] += dt * 2.5 * (0.0 - budgets[bk]);
        continue;
      }
      var organicTarget = 0.68 * totRestBudget * (harvestBuf[bk] / harvSum) + 0.32 * equalShare;
      var minSurvive = 0.56 * equalShare;
      if (organicTarget < minSurvive) organicTarget = minSurvive;
      var canopyCap = equalShare * (0.34 + 0.78 * vascFeedBuf[bk]);
      if (pPen > 0.05 && organicTarget > canopyCap) organicTarget = canopyCap;
      var ptrBonus = pw > 0.0001 ? pw * ptrAmp * (2.85 * (corePtrShare[bk] / ptrSum) + 0.20) : 0.0;
      var oatFeedBonus = 2.65 * oatEngulfByCore[bk];
      var targetB = organicTarget + ptrBonus + oatFeedBonus;
      budgets[bk] += dt * (0.38 + 0.55 * pw) * (targetB - budgets[bk]);
    }

    // 4. Simultaneous double-buffered Kirchhoff shuttle-streaming & unconstrained dendritic adaptation
    for (var c = 0; c < kAct; c++) {
      var mc = mass[c];
      var dc = cond[c];
      var nmc = nextMass[c];
      var ndc = nextCond[c];
      var rcArr = reach[c];
      var tLoad = trunkLoad[c];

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
          nbrMass += mc[nb] * rcArr[nb];
        }
        nbrMass /= Math.max(1, nbrs.length);
        var rivalSum = 0.0;
        var rivalHoard = 0.0;
        for (var rk = 0; rk < kAct; rk++) {
          if (rk !== c) {
            var rm = mass[rk][n1] * reach[rk][n1];
            rivalSum += rm;
            if (nodeRing[n1] === 0) rivalHoard += rm * smooth01((coreShareBuf[rk] - 0.50) / 0.35);
          }
        }
        var pDefC = periphDeficit[c];
        var oatClaim = 0.0;
        for (var oc0 = 0; oc0 < MAX_OATS; oc0++) {
          if (oatMass[oc0] > 0.004 && oatOwner[oc0] === c) {
            var dOc = hypDist(curX[n1], curY[n1], oatCurX[oc0], oatCurY[oc0]);
            oatClaim += 0.72 * oatMass[oc0] * Math.exp(-2.2 * dOc * dOc);
          }
        }
        var rivalSoften = Math.min(0.85, (nodeRing[n1] < 2 ? 0.58 * pActive * pDefC : 0.0) + oatClaim);
        var rivalHere = Math.max(0.0, rivalSum - 0.78 * rivalHoard) * (1.0 - 0.32 * fatigue[n1]) * (1.0 - rivalSoften);
        var wCentripetal = nodeRing[n1] === 0 ? 1.0 : nodeRing[n1] === 1 ? 0.45 : -0.60;
        var inwardPull = pPen * pDefC * 0.78 * wCentripetal;
        var sVal =
          (mc[n1] * rcArr[n1] + 0.95 * nbrMass) *
          (nutr[n1] + inwardPull - 1.55 * rivalHere - 0.72 * meanNutr);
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
        var tL = tLoad[ed];
        var ln = edgeLen[ed];
        var ruM = mc[eu] * rcArr[eu];
        var rvM = mc[ev] * rcArr[ev];
        var maxM = Math.max(ruM, rvM);
        var sameRing = nodeRing[eu] === nodeRing[ev] ? 1.0 : 0.0;
        // C^1-smooth all-length cycle inhibition via minimax alternate-path capacity
        var alt = altCapBuf[ed];
        var altOpen = smooth01((alt - 0.018) / 0.045);
        var cycPen = altOpen * smooth01((alt - dc[ed] + 0.042 + 0.025 * sameRing) / 0.055);
        var seedGate = 1.0 - altOpen;
        var cEff = dc[ed] + 0.020 * maxM * (1.0 - 0.35 * sameRing) * seedGate;
        var flux = Math.abs((cEff * (pBuf[eu] - pBuf[ev])) / ln);
        var qMu = Math.pow(flux * 4.1, 1.80);
        var reinforce = 1.16 * (qMu / (1.0 + qMu));

        var rivalU = 0.0;
        var rivalV = 0.0;
        for (var rk2 = 0; rk2 < kAct; rk2++) {
          if (rk2 !== c) {
            rivalU += mass[rk2][eu] * reach[rk2][eu];
            rivalV += mass[rk2][ev] * reach[rk2][ev];
          }
        }
        var endOcc = Math.min(ruM + rivalU, rvM + rivalV);
        var vacGate =
          smooth01((maxM - 0.08) / 0.10) *
          smooth01((0.36 - endOcc) / 0.22) *
          (1.0 - smooth01((Math.max(rivalU, rivalV) - 0.16) / 0.11));
        var vacBonus = 0.48 * vacGate * Math.max(vacuum[eu], vacuum[ev]) * (0.06 + dc[ed]);

        var edgeFat = 0.5 * (fatigue[eu] + fatigue[ev]);
        var isOuterRimArc = nodeRing[eu] === 2 && nodeRing[ev] === 2 ? 1.0 : 0.0;
        var touchesOuter = nodeRing[eu] === 2 || nodeRing[ev] === 2 ? 1.0 : 0.0;
        var touchesCore = nodeRing[eu] === 0 || nodeRing[ev] === 0 ? 1.0 : 0.0;
        var vFeed = vascFeedBuf[c];
        var outGate =
          isOuterRimArc > 0.5
            ? vFeed * vFeed * 0.65
            : touchesOuter > 0.5
            ? 0.08 + 0.92 * vFeed * vFeed
            : 1.0;
        var inwardBridgeBoost =
          0.52 *
          pPen *
          periphDeficit[c] *
          (touchesCore > 0.5 ? 1.0 : (1.0 - touchesOuter) * 0.6) *
          smooth01((maxM - 0.04) / 0.10) *
          (0.08 + dc[ed]);
        var trunkBoost =
          0.52 * tL * smooth01((dc[ed] - 0.03) / 0.08) * (touchesOuter > 0.5 ? 0.25 + 0.75 * vFeed : 1.0);
        var growth =
          ((reinforce + vacBonus + trunkBoost) * outGate + inwardBridgeBoost) /
          (1.0 + CFG.cyclePenalty * cycPen);
        var periphBridgeCost = pPen * (0.45 * isOuterRimArc + 1.40 * periphDeficit[c] * touchesOuter);
        var bridgeCost =
          (0.24 +
            0.18 * ln +
            0.12 * sameRing +
            periphBridgeCost +
            0.46 * edgeFat * (1.0 - 0.55 * tL) +
            (8.5 / 36.0) * CFG.cyclePenalty * cycPen +
            2.45 * (1.0 - 0.65 * tL) * (rivalU + rivalV)) *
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
          sprout += ndc[nb6[s].e] * mc[nbIdx] * rcArr[nbIdx];
        }
        var pDefS = periphDeficit[c];
        var vFeedS = vascFeedBuf[c];
        var ring2Vasc = nodeRing[n6] === 2 ? 0.06 + 0.94 * vFeedS * vFeedS : 1.0;
        sprout *= 0.45 * ring2Vasc;
        var rivalI = 0.0;
        var rivalCoreHoard = 0.0;
        for (var rk3 = 0; rk3 < kAct; rk3++) {
          if (rk3 !== c) {
            var rm3 = mass[rk3][n6] * reach[rk3][n6];
            rivalI += rm3;
            if (nodeRing[n6] === 0) rivalCoreHoard += rm3 * smooth01((coreShareBuf[rk3] - 0.50) / 0.35);
          }
        }
        var bridgedFactor = (1.0 - Math.exp(-incDBuf[n6] / 0.095)) * rcArr[n6];
        var totOccI = rivalI + mc[n6] * rcArr[n6];
        var colPull = 0.52 * smooth01((0.36 - totOccI) / 0.22) * sprout;
        var intGainMult =
          nodeRing[n6] === 0
            ? 1.0 + 0.72 * pPen * pDefS
            : nodeRing[n6] === 1
            ? 1.0 + 0.35 * pPen * pDefS
            : ring2Vasc;
        var gain =
          (0.64 * bridgedFactor * mc[n6] + sprout + colPull + 0.34 * incFluxBuf[n6] * ring2Vasc) *
          nutr[n6] *
          intGainMult;
        var periphHoldPen = nodeRing[n6] === 2 ? pPen * (0.20 + 1.35 * pDefS) : 0.0;
        var effRivalI = Math.max(0.0, rivalI - 0.75 * rivalCoreHoard);
        var oatHoldSoft = 0.0;
        for (var oc1 = 0; oc1 < MAX_OATS; oc1++) {
          if (oatMass[oc1] > 0.004 && oatOwner[oc1] === c) {
            var dOc1 = hypDist(curX[n6], curY[n6], oatCurX[oc1], oatCurY[oc1]);
            oatHoldSoft += 0.75 * oatMass[oc1] * Math.exp(-2.2 * dOc1 * dOc1);
          }
        }
        var rivalHoldMult = Math.max(0.18, (nodeRing[n6] < 2 ? Math.max(0.32, 1.0 - 0.45 * pPen * pDefS) : 1.0) * (1.0 - Math.min(0.82, oatHoldSoft)));
        var holdingCost =
          (0.22 +
            periphHoldPen +
            0.50 * fatigue[n6] +
            2.95 * rivalHoldMult * (1.0 - 0.26 * fatigue[n6]) * effRivalI +
            0.80 * mc[n6]) *
          mc[n6];
        var isoCost = 2.10 * (1.0 - bridgedFactor) * mc[n6];
        nmc[n6] = Math.max(0.0, mc[n6] + dt * (gain - holdingCost - isoCost));
      }
    }

    // Commit simultaneous double-buffered state
    for (var ck = 0; ck < kAct; ck++) {
      for (var cn = 0; cn < N; cn++) mass[ck][cn] = nextMass[ck][cn];
      for (var ce = 0; ce < M; ce++) cond[ck][ce] = nextCond[ck][ce];
    }

    // 5. Accrue & recover conformational holding fatigue
    for (var nf = 0; nf < N; nf++) {
      var occ = 0.0;
      for (var ok1 = 0; ok1 < kAct; ok1++) occ += mass[ok1][nf] * reach[ok1][nf];
      var edgeOcc = 0.0;
      var nbf = adj[nf];
      for (var q = 0; q < nbf.length; q++) {
        var eiq = nbf[q].e;
        for (var ok2 = 0; ok2 < kAct; ok2++) edgeOcc += cond[ok2][eiq];
      }
      edgeOcc /= Math.max(1, nbf.length);
      var df = 0.14 * (occ * occ + 0.35 * edgeOcc) - 0.16 * fatigue[nf];
      fatigue[nf] = Math.max(0.0, Math.min(1.0, fatigue[nf] + dt * df));
    }

    projectBudgets();
    updateSoftReach();

    // 6. Advance critically damped second-order display filters (tau = 0.24s)
    var tau = Math.max(0.05, CFG.smoothTau);
    var invTau2 = 1.0 / (tau * tau);
    var damp = 2.0 / tau;
    for (var fn = 0; fn < N; fn++) {
      for (var fk = 0; fk < MAX_K; fk++) {
        var targetNA = 0.0;
        if (fk < kAct) {
          var myM = mass[fk][fn] * reach[fk][fn];
          var rivM = 0.0;
          for (var ork = 0; ork < kAct; ork++) {
            if (ork !== fk) {
              var cm = mass[ork][fn] * reach[ork][fn];
              if (cm > rivM) rivM = cm;
            }
          }
          var domGate = kAct === 1 ? 1.0 : smooth01((myM - rivM - 0.012) / 0.085);
          targetNA = smooth01((myM - 0.04) / 0.10) * domGate;
        }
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
      for (var ek = 0; ek < MAX_K; ek++) {
        var targetEA = 0.0;
        if (ek < kAct) {
          var endR = Math.min(reach[ek][eu2], reach[ek][ev2]);
          var myU = mass[ek][eu2] * reach[ek][eu2];
          var myV = mass[ek][ev2] * reach[ek][ev2];
          var rivU2 = 0.0;
          var rivV2 = 0.0;
          for (var ork2 = 0; ork2 < kAct; ork2++) {
            if (ork2 !== ek) {
              var cuM = mass[ork2][eu2] * reach[ork2][eu2];
              var cvM = mass[ork2][ev2] * reach[ork2][ev2];
              if (cuM > rivU2) rivU2 = cuM;
              if (cvM > rivV2) rivV2 = cvM;
            }
          }
          var domEnds =
            kAct === 1
              ? 1.0
              : smooth01((myU - rivU2 - 0.008) / 0.08) * smooth01((myV - rivV2 - 0.008) / 0.08);
          var dv = cond[ek][fe] * endR;
          targetEA = smooth01((dv - 0.032) / 0.09) * domEnds;
        }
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

  // Warm-start 360 fixed sub-steps (~14.4s simulated foraging) and initialize C^1 filters at equilibrium
  for (var warm = 0; warm < 360; warm++) {
    stepSub(0.04);
  }

  // --- 3. WebGL Shader (Exact Hyperbolic Geodesic Foot + fwidth Screen-Space AA + C^inf Channels) ---
  // Uniform budget: 30 + 30 + 69 + 69 + 3 = 201 uniform vectors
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
    "uniform vec3 u_nodeGeo[30];" +
    "uniform vec4 u_nodeAmp[30];" +
    "uniform vec4 u_edgeGeo[69];" +
    "uniform vec4 u_edgeAmp[69];" +
    "uniform vec4 u_ink;" +
    "uniform vec4 u_ptr;" +
    "uniform vec4 u_view;" +
    "uniform vec4 u_tune;" +
    "uniform vec4 u_oats[4];" +
    "uniform vec4 u_oatGeo[4];" +
    "uniform vec4 u_oatState[4];" +
    "uniform vec4 u_oatOwner[4];" +
    "uniform vec4 u_oatCol;" +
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
    "  float ks = u_view.y;" +
    "  vec4 sumCore = vec4(1e-11);" +
    "  for (int i = 0; i < 30; i++) {" +
    "    vec4 na = u_nodeAmp[i];" +
    "    if (na.x + na.y + na.z + na.w > 0.0005) {" +
    "      vec3 ng = u_nodeGeo[i];" +
    "      float dh = hypDist(u, u2, ng.xy);" +
    "      vec4 rads = vec4(ng.z) * (0.86 + 0.24 * na);" +
    "      sumCore += na * exp(clamp(ks * (rads - vec4(dh)), -25.0, 11.0));" +
    "    }" +
    "  }" +
    "  for (int j = 0; j < 69; j++) {" +
    "    vec4 amps = u_edgeAmp[j];" +
    "    if (amps.x + amps.y + amps.z + amps.w > 0.0005) {" +
    "      vec4 eg = u_edgeGeo[j];" +
    "      float isOuter = step(2.0, eg.x);" +
    "      vec2 z = vec2(eg.x - 4.0 * isOuter, eg.y);" +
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
    "      float baseW = mix(u_tune.z, u_tune.w, isOuter);" +
    "      vec4 waists = vec4(baseW) * (0.82 + 0.28 * amps);" +
    "      sumCore += 0.94 * amps * exp(clamp(ks * (waists - vec4(dh)), -25.0, 11.0));" +
    "    }" +
    "  }" +
    "  float dChan = u_view.z;" +
    "  vec4 engulfShield = vec4(0.0);" +
    "  for (int m = 0; m < 4; m++) {" +
    "    vec4 os = u_oatState[m];" +
    "    if (os.w > 0.002 && os.x > 0.004) {" +
    "      vec4 og = u_oatGeo[m];" +
    "      vec4 ow = u_oatOwner[m] * os.w;" +
    "      vec2 z = og.xy;" +
    "      vec2 v = og.zw;" +
    "      vec2 num = u - z;" +
    "      vec2 den = vec2(1.0 - (z.x * u.x + z.y * u.y), z.y * u.x - z.x * u.y);" +
    "      float den2 = max(0.00005, dot(den, den));" +
    "      vec2 w = vec2(num.x * den.x + num.y * den.y, num.y * den.x - num.x * den.y) / den2;" +
    "      float w2 = min(0.9995, dot(w, w));" +
    "      float vLen = max(0.0001, length(v));" +
    "      vec2 eDir = v / vLen;" +
    "      float xi = clamp((2.0 * dot(w, eDir)) / (1.0 + w2), -0.9995, 0.9995);" +
    "      float tanhHalf = xi / (1.0 + sqrt(max(0.0, 1.0 - xi * xi)));" +
    "      float tp = clamp(tanhHalf / vLen, 0.0, os.x);" +
    "      vec2 q = v * tp;" +
    "      float dh = hypDist(w, w2, q);" +
    "      sumCore += 0.96 * ow * exp(clamp(ks * (vec4(os.y) - vec4(dh)), -25.0, 11.0));" +
    "      vec2 qTip = v * os.x;" +
    "      float dhTip = hypDist(w, w2, qTip);" +
    "      sumCore += 1.25 * ow * exp(clamp(ks * (vec4(os.z) - vec4(dhTip)), -25.0, 11.0));" +
    "      engulfShield += ow * (0.45 * dChan * exp(-14.0 * dhTip * dhTip));" +
    "    }" +
    "  }" +
    "  vec4 phi = log(sumCore) / ks + engulfShield;" +
    "  float riv0 = rivalLSE3(phi.y, phi.z, phi.w);" +
    "  float riv1 = rivalLSE3(phi.z, phi.w, phi.x);" +
    "  float riv2 = rivalLSE3(phi.w, phi.x, phi.y);" +
    "  float riv3 = rivalLSE3(phi.x, phi.y, phi.z);" +
    "  float narrow = max(0.0, 0.20 - dChan);" +
    "  float p0 = phi.x + 1.15 * narrow * smoothstep(-0.60, -0.12, riv0) * smoothstep(-0.38, 0.04, phi.x);" +
    "  float p1 = phi.y + 1.15 * narrow * smoothstep(-0.60, -0.12, riv1) * smoothstep(-0.38, 0.04, phi.y);" +
    "  float p2 = phi.z + 1.15 * narrow * smoothstep(-0.60, -0.12, riv2) * smoothstep(-0.38, 0.04, phi.z);" +
    "  float p3 = phi.w + 1.15 * narrow * smoothstep(-0.60, -0.12, riv3) * smoothstep(-0.38, 0.04, phi.w);" +
    "  float f0 = p0 - softPlus(rivalLSE3(p1, p2, p3) + dChan - 0.015, 22.0);" +
    "  float f1 = p1 - softPlus(rivalLSE3(p2, p3, p0) + dChan - 0.015, 22.0);" +
    "  float f2 = p2 - softPlus(rivalLSE3(p3, p0, p1) + dChan - 0.015, 22.0);" +
    "  float f3 = p3 - softPlus(rivalLSE3(p0, p1, p2) + dChan - 0.015, 22.0);" +
    "  float field = max(max(f0, f1), max(f2, f3));" +
    "  float aa = " + aaExpr + ";" +
    "  float rim = 1.0 - smoothstep(u_tune.x, 0.975, r);" +
    "  float wash = mix(u_view.w, 1.0, 1.0 - smoothstep(0.28, 0.94, r));" +
    "  if (u_ptr.z > 0.001) {" +
    "    float dPtr = length(u - u_ptr.xy);" +
    "    wash = min(1.08, wash + 0.36 * u_ptr.z * exp(-4.2 * dPtr * dPtr));" +
    "  }" +
    "  float silhouette = smoothstep(-aa, aa, field) * rim * wash;" +
    "  float endo = smoothstep(0.012, 0.082, field);" +
    "  float shuttle = 0.5 + 0.5 * sin(u_ptr.w * 1.20 - r * 5.6);" +
    "  float density = (1.0 - u_tune.y) + u_tune.y * endo * (0.64 + 0.36 * shuttle);" +
    "  float mask = silhouette * density * u_ink.a;" +
    "  float oatAA = max(0.004, u_view.x * (2.1 / max(0.18, 1.0 - u2)));" +
    "  float oatA = 0.0;" +
    "  float oatKern = 0.0;" +
    "  float oatGlow = 0.0;" +
    "  for (int k = 0; k < 4; k++) {" +
    "    vec4 ob = u_oats[k];" +
    "    if (ob.z > 0.003) {" +
    "      float dO = hypDist(u, u2, ob.xy);" +
    "      float popIn = smoothstep(0.0, 0.22, ob.w);" +
    "      float rO = 0.074 * sqrt(ob.z) * popIn;" +
    "      float body = 1.0 - smoothstep(max(0.0, rO - oatAA), rO + oatAA, dO);" +
    "      float kern = 1.0 - smoothstep(0.0, max(0.004, rO * 0.58), dO);" +
    "      float ph = fract(ob.w * 0.48);" +
    "      float rRing = rO + 0.25 * ph;" +
    "      float scent = (1.0 - ph) * exp(-210.0 * (dO - rRing) * (dO - rRing)) * ob.z * popIn;" +
    "      oatA = max(oatA, min(1.0, (0.92 * body + 0.32 * scent) * rim));" +
    "      oatKern = max(oatKern, kern * body);" +
    "      oatGlow += ob.z * popIn * exp(-9.5 * dO * dO);" +
    "    }" +
    "  }" +
    "  vec3 baseRgb = u_ink.rgb;" +
    "  vec3 oatRgb = mix(u_oatCol.rgb, min(vec3(1.0), u_oatCol.rgb * 1.24 + vec3(0.10)), oatKern);" +
    "  float effOatA = oatA * (1.0 - 0.32 * silhouette);" +
    "  float absorbTint = clamp(0.28 * oatGlow * silhouette, 0.0, 0.42);" +
    "  vec3 bodyRgb = mix(baseRgb, oatRgb, absorbTint);" +
    "  float outA = mask + effOatA * (1.0 - mask);" +
    "  vec3 outRgb = bodyRgb * mask * (1.0 - effOatA) + oatRgb * effOatA;" +
    "  gl_FragColor = vec4(min(outRgb, vec3(outA)), outA);" +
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
  var uTuneLoc = gl.getUniformLocation(prog, "u_tune");
  var uOatsLoc = gl.getUniformLocation(prog, "u_oats[0]");
  var uOatGeoLoc = gl.getUniformLocation(prog, "u_oatGeo[0]");
  var uOatStateLoc = gl.getUniformLocation(prog, "u_oatState[0]");
  var uOatOwnerLoc = gl.getUniformLocation(prog, "u_oatOwner[0]");
  var uOatColLoc = gl.getUniformLocation(prog, "u_oatCol");

  var nodeGeoUniforms = new Float32Array(N * 3);
  var nodeAmpUniforms = new Float32Array(N * 4);
  var edgeGeoUniforms = new Float32Array(M * 4);
  var edgeAmpUniforms = new Float32Array(M * 4);
  var oatUniforms = new Float32Array(MAX_OATS * 4);
  var oatGeoUniforms = new Float32Array(MAX_OATS * 4);
  var oatStateUniforms = new Float32Array(MAX_OATS * 4);
  var oatOwnerUniforms = new Float32Array(MAX_OATS * 4);
  var pullTmp = new Float32Array(2);

  var mobX = 0.0;
  var mobY = 0.0;
  var targetMobX = 0.0;
  var targetMobY = 0.0;
  var wallTime = 0.0;

  function packUniforms(t) {
    var driftTheta = CFG.driftSpeed * t;
    var cosT = Math.cos(driftTheta);
    var sinT = Math.sin(driftTheta);
    var ax = CFG.swayAmp * Math.cos(t * 0.068) + mobX;
    var ay = CFG.swayAmp * Math.sin(t * 0.054) + mobY;

    for (var i = 0; i < N; i++) {
      var bxL = baseX[i] + oatLeanX[i];
      var byL = baseY[i] + oatLeanY[i];
      var rL2 = bxL * bxL + byL * byL;
      if (rL2 > 0.88) {
        var scL = Math.sqrt(0.88 / rL2);
        bxL *= scL;
        byL *= scL;
      }
      mobiusTransform(bxL, byL, cosT, sinT, ax, ay, curX, curY, i);
      var rg = nodeRing[i];
      var baseRad = rg === 0 ? CFG.rad0 : rg === 1 ? CFG.rad1 : CFG.rad2;

      // ALL 30 bulbs (including inner shell 0) are tethered strictly to incident bridges (zero pinned nuclei, zero detached dots!)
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

      var o4n = i * 4;
      nodeAmpUniforms[o4n] = Math.max(s0, dispNodeAmp[0][i] * s0);
      nodeAmpUniforms[o4n + 1] = Math.max(s1, dispNodeAmp[1][i] * s1);
      nodeAmpUniforms[o4n + 2] = Math.max(s2, dispNodeAmp[2][i] * s2);
      nodeAmpUniforms[o4n + 3] = Math.max(s3, dispNodeAmp[3][i] * s3);
    }

    for (var e = 0; e < M; e++) {
      var o4 = e * 4;
      var uIdx = edgeU[e];
      var vIdx = edgeV[e];
      var ux = curX[uIdx];
      var uy = curY[uIdx];
      var vx = curX[vIdx];
      var vy = curY[vIdx];
      mobiusPullback(vx, vy, ux, uy, pullTmp);

      var isOuter = nodeRing[uIdx] === 2 || nodeRing[vIdx] === 2;

      edgeGeoUniforms[o4] = isOuter ? ux + 4.0 : ux;
      edgeGeoUniforms[o4 + 1] = uy;
      edgeGeoUniforms[o4 + 2] = pullTmp[0];
      edgeGeoUniforms[o4 + 3] = pullTmp[1];

      edgeAmpUniforms[o4] = dispEdgeAmp[0][e];
      edgeAmpUniforms[o4 + 1] = dispEdgeAmp[1][e];
      edgeAmpUniforms[o4 + 2] = dispEdgeAmp[2][e];
      edgeAmpUniforms[o4 + 3] = dispEdgeAmp[3][e];
    }

    for (var oi3 = 0; oi3 < MAX_OATS; oi3++) {
      var oOff = oi3 * 4;
      if (oatMass[oi3] > 0.003 || oatActive[oi3] > 0.003) {
        mobiusTransform(oatBaseX[oi3], oatBaseY[oi3], cosT, sinT, ax, ay, oatCurX, oatCurY, oi3);
        oatUniforms[oOff] = oatCurX[oi3];
        oatUniforms[oOff + 1] = oatCurY[oi3];
        oatUniforms[oOff + 2] = oatMass[oi3];
        oatUniforms[oOff + 3] = oatAge[oi3];

        var ancIdx = oatAnchor[oi3];
        var ancX = curX[ancIdx];
        var ancY = curY[ancIdx];
        mobiusPullback(oatCurX[oi3], oatCurY[oi3], ancX, ancY, pullTmp);
        oatGeoUniforms[oOff] = ancX;
        oatGeoUniforms[oOff + 1] = ancY;
        oatGeoUniforms[oOff + 2] = pullTmp[0];
        oatGeoUniforms[oOff + 3] = pullTmp[1];

        var rch = oatReach[oi3];
        var engCup = smooth01((rch - 0.78) / 0.20);
        var pWaist = CFG.waistOuter * 0.94;
        var pCupRad = 0.098 + 0.064 * engCup * (0.35 + 0.65 * oatMass[oi3]);
        oatStateUniforms[oOff] = rch;
        oatStateUniforms[oOff + 1] = pWaist;
        oatStateUniforms[oOff + 2] = pCupRad;
        oatStateUniforms[oOff + 3] = oatActive[oi3];

        var ownIdx = oatOwner[oi3];
        var ancAmp = Math.max(0.65, dispNodeAmp[ownIdx][ancIdx]);
        oatOwnerUniforms[oOff] = ownIdx === 0 ? ancAmp : 0.0;
        oatOwnerUniforms[oOff + 1] = ownIdx === 1 ? ancAmp : 0.0;
        oatOwnerUniforms[oOff + 2] = ownIdx === 2 ? ancAmp : 0.0;
        oatOwnerUniforms[oOff + 3] = ownIdx === 3 ? ancAmp : 0.0;
      } else {
        oatUniforms[oOff + 2] = 0.0;
        oatUniforms[oOff + 3] = 0.0;
        oatStateUniforms[oOff] = 0.0;
        oatStateUniforms[oOff + 3] = 0.0;
      }
    }
  }

  function viewToBaseCoords(vx, vy, outArr) {
    var driftTheta = CFG.driftSpeed * wallTime;
    var cosT = Math.cos(driftTheta);
    var sinT = Math.sin(driftTheta);
    var ax = CFG.swayAmp * Math.cos(wallTime * 0.068) + mobX;
    var ay = CFG.swayAmp * Math.sin(wallTime * 0.054) + mobY;
    mobiusPullback(vx, vy, ax, ay, pullTmp);
    outArr[0] = pullTmp[0] * cosT + pullTmp[1] * sinT;
    outArr[1] = -pullTmp[0] * sinT + pullTmp[1] * cosT;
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
    gl.uniform4f(uViewLoc, pxScale, CFG.ks, CFG.dChan, CFG.washMin);
    gl.uniform4f(uTuneLoc, CFG.rimStart, CFG.endoStrength, CFG.waistInner, CFG.waistOuter);
    gl.uniform4fv(uOatsLoc, oatUniforms);
    gl.uniform4fv(uOatGeoLoc, oatGeoUniforms);
    gl.uniform4fv(uOatStateLoc, oatStateUniforms);
    gl.uniform4fv(uOatOwnerLoc, oatOwnerUniforms);

    if (isDark) {
      gl.uniform4f(uOatColLoc, 0.86, 0.65, 0.35, 1.0);
      if (isRed) gl.uniform4f(uInkLoc, 0.31, 0.19, 0.19, Math.min(1.0, CFG.darkAlpha + 0.01));
      else gl.uniform4f(uInkLoc, 0.255, 0.205, 0.214, CFG.darkAlpha);
    } else {
      gl.uniform4f(uOatColLoc, 0.78, 0.43, 0.20, 1.0);
      if (isRed) gl.uniform4f(uInkLoc, 0.905, 0.808, 0.785, CFG.lightAlpha);
      else gl.uniform4f(uInkLoc, 0.892, 0.828, 0.808, CFG.lightAlpha);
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
      "Poincare disk model of H^2 — 30-vertex, 69-edge maximal-planar 3-shell staggered {3,7} triangulation",
    checkpoint4ShellTag: "checkpoint-plasmodium-4shell",
    ledger: function () {
      var cores = [];
      var totalEnergy = 0.0;
      var colonizedVertices = 0;
      var kActL = activeK();
      for (var ni2 = 0; ni2 < N; ni2++) {
        var visOcc =
          dispNodeAmp[0][ni2] +
          dispNodeAmp[1][ni2] +
          dispNodeAmp[2][ni2] +
          dispNodeAmp[3][ni2];
        if (visOcc > 0.25) colonizedVertices++;
      }
      var totalBetti1 = 0;
      for (var c = 0; c < kActL; c++) {
        var par = [];
        for (var pi0 = 0; pi0 < N; pi0++) par[pi0] = pi0;
        var cycCnt = 0;
        var soma = 0.0;
        var bridgeInvest = 0.0;
        var activeSpores = 0;
        var activeBridges = 0;
        for (var i = 0; i < N; i++) {
          soma += mass[c][i];
          if (dispNodeAmp[c][i] > 0.25) activeSpores++;
        }
        for (var e = 0; e < M; e++) {
          bridgeInvest += CFG.bridgeKappa * edgeLen[e] * cond[c][e];
          if (dispEdgeAmp[c][e] > 0.15) {
            if (dispEdgeAmp[c][e] > 0.25) activeBridges++;
            var ra = edgeU[e];
            var rb = edgeV[e];
            while (par[ra] !== ra) { par[ra] = par[par[ra]]; ra = par[ra]; }
            while (par[rb] !== rb) { par[rb] = par[par[rb]]; rb = par[rb]; }
            if (ra === rb) cycCnt++;
            else par[ra] = rb;
          }
        }
        totalBetti1 += cycCnt;
        var tot = soma + bridgeInvest;
        totalEnergy += tot;
        cores.push({
          syncytium: c,
          somaticMass: +soma.toFixed(4),
          bridgeInvestment: +bridgeInvest.toFixed(4),
          activeBudget: +tot.toFixed(4),
          restingEqualShare: +((3.0 * CFG.baseBudget) / kActL).toFixed(4),
          activeSpores: activeSpores,
          activeBridges: activeBridges,
          peripheryDeficit: +periphDeficit[c].toFixed(3),
          betti1Cycles: cycCnt
        });
      }
      var meanFatigue = 0.0;
      var meanVacuum = 0.0;
      for (var f = 0; f < N; f++) {
        meanFatigue += fatigue[f];
        meanVacuum += vacuum[f];
      }
      return {
        activeSyncytia: kActL,
        collectiveEnergy: +totalEnergy.toFixed(4),
        restingEquilibriumEnergy: +(3.0 * CFG.baseBudget).toFixed(4),
        mouseEnergyInjection: +(totalEnergy - 3.0 * CFG.baseBudget).toFixed(4),
        colonizedVertices: colonizedVertices + "/" + N,
        unoccupancyRate: +((1.0 - colonizedVertices / N) * 100.0).toFixed(1) + "%",
        firstBettiNumber: totalBetti1,
        meanVacuumPotential: +(meanVacuum / N).toFixed(4),
        meanConformationalFatigue: +(meanFatigue / N).toFixed(4),
        cores: cores
      };
    },
    dropOatFlake: function (x, y) {
      var px;
      var py;
      if (typeof x === "number" && typeof y === "number" && isFinite(x) && isFinite(y)) {
        px = x;
        py = y;
      } else {
        // Pick a clear negative-space bay or wide channel at moderate distance (0.34..0.72) from an active branch
        var bestScore = -1e9;
        px = 0.28;
        py = -0.18;
        for (var cand = 0; cand < 18; cand++) {
          var ang = Math.random() * Math.PI * 2.0;
          var rad = 0.20 + 0.46 * Math.random();
          var cx = rad * Math.cos(ang);
          var cy = rad * Math.sin(ang);
          var minBulbD = 1e9;
          var nearBulbs = 0.0;
          for (var ni3 = 0; ni3 < N; ni3++) {
            var nOcc =
              dispNodeAmp[0][ni3] +
              dispNodeAmp[1][ni3] +
              dispNodeAmp[2][ni3] +
              dispNodeAmp[3][ni3];
            if (nOcc > 0.25) {
              var dn = hypDist(cx, cy, curX[ni3], curY[ni3]);
              if (dn < minBulbD) minBulbD = dn;
              nearBulbs += nOcc * Math.exp(-4.5 * dn * dn);
            }
          }
          var oatCrowding = 0.0;
          for (var eo = 0; eo < MAX_OATS; eo++) {
            if (oatMass[eo] > 0.04 || oatActive[eo] > 0.08) {
              var dPrev = hypDist(cx, cy, oatCurX[eo], oatCurY[eo]);
              oatCrowding += Math.exp(-3.2 * dPrev * dPrev);
            }
          }
          // Ideal spot: visibly outside existing bulbs (minBulbD ~ 0.34..0.68) so the pseudopod crawl is unmistakable!
          var distSweet = -Math.abs(minBulbD - 0.44) * 2.2;
          var sc = distSweet - 0.7 * nearBulbs - 3.0 * oatCrowding - 0.25 * rad;
          if (sc > bestScore) {
            bestScore = sc;
            px = cx;
            py = cy;
          }
        }
      }
      var r2 = px * px + py * py;
      if (r2 > 0.72) {
        var s = Math.sqrt(0.72 / r2);
        px *= s;
        py *= s;
      }
      // Pick empty/inactive slot first, otherwise overwrite oldest
      var slot = -1;
      for (var sl = 0; sl < MAX_OATS; sl++) {
        if (oatMass[sl] <= 0.01 && oatActive[sl] <= 0.03) {
          slot = sl;
          break;
        }
      }
      if (slot < 0) {
        slot = nextOatSlot;
        nextOatSlot = (nextOatSlot + 1) % MAX_OATS;
      }
      viewToBaseCoords(px, py, baseCoordTmp);
      oatBaseX[slot] = baseCoordTmp[0];
      oatBaseY[slot] = baseCoordTmp[1];
      oatCurX[slot] = px;
      oatCurY[slot] = py;
      oatMass[slot] = 1.0;
      oatAge[slot] = 0.0;
      oatReach[slot] = 0.0;
      oatReachVel[slot] = 0.0;
      oatActive[slot] = 0.0;
      oatActiveVel[slot] = 0.0;

      // Lock onto the closest colonized lattice spore to sprout the chemotactic pseudopod
      var kActDrop = activeK();
      var bestNode = 0;
      var bestCore = 0;
      var bestH = 1e9;
      for (var un = 0; un < N; un++) {
        var dhU = hypDist(px, py, curX[un], curY[un]);
        for (var kc = 0; kc < kActDrop; kc++) {
          if (dispNodeAmp[kc][un] > 0.35) {
            var effD = dhU - 0.12 * dispNodeAmp[kc][un];
            if (effD < bestH) {
              bestH = effD;
              bestNode = un;
              bestCore = kc;
            }
          }
        }
      }
      oatAnchor[slot] = bestNode;
      oatOwner[slot] = bestCore;

      targetPtrX = px;
      targetPtrY = py;
      targetPtrAmp = 0.95;
      renderHook();
      return "Dropped visible oat crumb at Poincare disk (" + px.toFixed(2) + ", " + py.toFixed(2) + ").";
    },
    getConfig: function () {
      var out = {};
      for (var k0 in CFG) {
        if (Object.prototype.hasOwnProperty.call(CFG, k0)) out[k0] = CFG[k0];
      }
      return out;
    },
    setConfig: function (patch) {
      if (!patch || typeof patch !== "object") return this.getConfig();
      var prevK = activeK();
      var geoDirty = false;
      for (var k1 in patch) {
        if (Object.prototype.hasOwnProperty.call(CFG, k1) && typeof patch[k1] === "number" && isFinite(patch[k1])) {
          if (CFG[k1] !== patch[k1]) {
            CFG[k1] = k1 === "syncytia" ? Math.max(1, Math.min(MAX_K, Math.round(patch[k1]))) : patch[k1];
            if (k1 === "rho0" || k1 === "rho1" || k1 === "rho2" || k1 === "midTwistDeg") geoDirty = true;
          }
        }
      }
      if (geoDirty) refreshShellGeometry();
      var newK = activeK();
      if (newK > prevK) {
        for (var gs = prevK; gs < newK; gs++) germinateSlotIfEmpty(gs);
      }
      renderHook();
      return this.getConfig();
    },
    destroy: function () {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (tunerTimer) clearInterval(tunerTimer);
      if (io) io.disconnect();
      if (onPtrMove) document.removeEventListener("pointermove", onPtrMove);
      if (onPtrDown) document.removeEventListener("pointerdown", onPtrDown);
      if (onIntroClick) document.removeEventListener("click", onIntroClick);
      if (toggleBtn) toggleBtn.removeEventListener("click", onToggleClick);
      if (tunerBtn && onTunerToggle) tunerBtn.removeEventListener("click", onTunerToggle);
      if (onTunerKey) window.removeEventListener("keydown", onTunerKey);
      if (tunerPanel && tunerPanel.parentNode) tunerPanel.parentNode.removeChild(tunerPanel);
      if (mqDark && mqDark.removeEventListener) mqDark.removeEventListener("change", onMqChange);
    }
  };

  var destroyed = false;
  var rafId = 0;
  var io = null;
  var onPtrMove = null;
  var onPtrDown = null;
  var onIntroClick = null;
  var tunerBtn = document.getElementById("plasmodium-toggle");
  var tunerPanel = null;
  var tunerTimer = 0;
  var onTunerToggle = null;
  var onTunerKey = null;

  var DEFAULT_CFG = {};
  for (var dk in CFG) {
    if (Object.prototype.hasOwnProperty.call(CFG, dk)) DEFAULT_CFG[dk] = CFG[dk];
  }

  var TUNER_GROUPS = [
    {
      title: "Proportions & Channels",
      items: [
        { key: "syncytia", label: "Syncytia (K)", min: 1, max: 4, step: 1, digits: 0 },
        { key: "ks", label: "Sharpness (ks)", min: 10.0, max: 40.0, step: 0.25, digits: 2 },
        { key: "dChan", label: "Channel Gap", min: 0.015, max: 0.55, step: 0.005, digits: 3 },
        { key: "rad0", label: "Inner Bulb r₀", min: 0.08, max: 0.36, step: 0.003, digits: 3 },
        { key: "rad1", label: "Middle Bulb r₁", min: 0.08, max: 0.36, step: 0.003, digits: 3 },
        { key: "rad2", label: "Outer Bulb r₂", min: 0.08, max: 0.38, step: 0.003, digits: 3 },
        { key: "waistInner", label: "Inner Waist", min: 0.04, max: 0.22, step: 0.002, digits: 3 },
        { key: "waistOuter", label: "Outer Waist", min: 0.04, max: 0.22, step: 0.002, digits: 3 }
      ]
    },
    {
      title: "3-Shell Hyperbolic Lattice",
      items: [
        { key: "rho0", label: "Shell 0 ρ₀", min: 0.18, max: 0.80, step: 0.01, digits: 2 },
        { key: "rho1", label: "Shell 1 ρ₁", min: 0.65, max: 1.45, step: 0.01, digits: 2 },
        { key: "rho2", label: "Shell 2 ρ₂", min: 1.20, max: 2.25, step: 0.01, digits: 2 },
        { key: "midTwistDeg", label: "Mid Stagger (°)", min: -30.0, max: 60.0, step: 0.5, digits: 1 }
      ]
    },
    {
      title: "Ink, Taper & Cytoplasm",
      items: [
        { key: "darkAlpha", label: "Dark Opacity", min: 0.15, max: 1.0, step: 0.01, digits: 2 },
        { key: "lightAlpha", label: "Light Opacity", min: 0.20, max: 1.0, step: 0.01, digits: 2 },
        { key: "washMin", label: "Outer Wash Min", min: 0.0, max: 0.90, step: 0.01, digits: 2 },
        { key: "rimStart", label: "Rim Fade Start", min: 0.65, max: 0.97, step: 0.005, digits: 3 },
        { key: "endoStrength", label: "Endoplasm Pulse", min: 0.0, max: 0.45, step: 0.01, digits: 2 }
      ]
    },
    {
      title: "Metabolism, Acyclicity & Motion",
      items: [
        { key: "baseBudget", label: "Core Budget", min: 4.0, max: 15.0, step: 0.05, digits: 2 },
        { key: "bridgeKappa", label: "Bridge Cost κ", min: 0.10, max: 1.20, step: 0.01, digits: 2 },
        { key: "cyclePenalty", label: "Cycle Penalty", min: 0.0, max: 80.0, step: 1.0, digits: 0 },
        { key: "peripheryPenalty", label: "Periphery Pen.", min: 0.0, max: 5.0, step: 0.1, digits: 1 },
        { key: "vacuumDrive", label: "Vacuum Pull", min: 0.4, max: 5.0, step: 0.05, digits: 2 },
        { key: "simSpeed", label: "Foraging Speed", min: 0.0, max: 2.5, step: 0.05, digits: 2 },
        { key: "driftSpeed", label: "Rotation Drift", min: -0.06, max: 0.06, step: 0.001, digits: 3 },
        { key: "swayAmp", label: "Möbius Sway", min: 0.0, max: 0.10, step: 0.002, digits: 3 },
        { key: "smoothTau", label: "C¹ Filter τ (s)", min: 0.06, max: 0.60, step: 0.01, digits: 2 },
        { key: "mouseGain", label: "Mouse Energy", min: 0.0, max: 2.5, step: 0.05, digits: 2 }
      ]
    }
  ];

  function ensureTunerMounted() {
    if (tunerPanel) return tunerPanel;
    tunerPanel = document.createElement("aside");
    tunerPanel.className = "plasmodium-tuner";
    tunerPanel.id = "plasmodium-tuner";
    tunerPanel.setAttribute("aria-label", "The Plasmodium live parameters");
    tunerPanel.hidden = true;

    var head = document.createElement("div");
    head.className = "pt-head";
    var title = document.createElement("span");
    title.className = "pt-title";
    title.textContent = "The Plasmodium · H²";
    var actions = document.createElement("div");
    actions.className = "pt-actions";

    var oatBtn = document.createElement("button");
    oatBtn.type = "button";
    oatBtn.className = "pt-btn";
    oatBtn.textContent = "Drop Oat";
    oatBtn.title = "Drop an oat flake on the Poincaré disk";

    var rstBtn = document.createElement("button");
    rstBtn.type = "button";
    rstBtn.className = "pt-btn";
    rstBtn.textContent = "↺ Reset";
    rstBtn.title = "Reset all parameters to default";

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "pt-btn";
    closeBtn.textContent = "✕";
    closeBtn.setAttribute("aria-label", "Close Plasmodium tuner");

    actions.appendChild(oatBtn);
    actions.appendChild(rstBtn);
    actions.appendChild(closeBtn);
    head.appendChild(title);
    head.appendChild(actions);

    var sub = document.createElement("div");
    sub.className = "pt-sub";
    sub.textContent =
      "Physarum polycephalum (acellular syncytial slime mold, not the parasite) foraging on H². Click anywhere on the disk (or press Drop Oat) to feed.";

    var body = document.createElement("div");
    body.className = "pt-body";
    var controls = [];

    for (var g = 0; g < TUNER_GROUPS.length; g++) {
      var grp = TUNER_GROUPS[g];
      var gEl = document.createElement("div");
      gEl.className = "pt-group";
      var gTitle = document.createElement("div");
      gTitle.className = "pt-group-title";
      gTitle.textContent = grp.title;
      gEl.appendChild(gTitle);

      for (var s = 0; s < grp.items.length; s++) {
        (function (spec) {
          var row = document.createElement("div");
          row.className = "pt-row";
          var lbl = document.createElement("label");
          lbl.textContent = spec.label;
          var rng = document.createElement("input");
          rng.type = "range";
          rng.min = String(spec.min);
          rng.max = String(spec.max);
          rng.step = String(spec.step);
          rng.value = String(CFG[spec.key]);
          var valEl = document.createElement("span");
          valEl.className = "pt-val";
          valEl.textContent = Number(CFG[spec.key]).toFixed(spec.digits);

          rng.addEventListener("input", function () {
            var v = parseFloat(rng.value);
            if (!isFinite(v)) return;
            var patch = {};
            patch[spec.key] = v;
            window.__PLASMODIUM__.setConfig(patch);
            valEl.textContent = Number(CFG[spec.key]).toFixed(spec.digits);
          });
          row.appendChild(lbl);
          row.appendChild(rng);
          row.appendChild(valEl);
          gEl.appendChild(row);
          controls.push({ spec: spec, rng: rng, valEl: valEl });
        })(grp.items[s]);
      }
      body.appendChild(gEl);
    }

    var foot = document.createElement("div");
    foot.className = "pt-foot";
    var statEl = document.createElement("span");
    statEl.textContent = "β₁ = 0 · 30/30 spores";
    var hintEl = document.createElement("span");
    hintEl.textContent = "__PLASMODIUM__";
    foot.appendChild(statEl);
    foot.appendChild(hintEl);

    tunerPanel.appendChild(head);
    tunerPanel.appendChild(sub);
    tunerPanel.appendChild(body);
    tunerPanel.appendChild(foot);
    document.body.appendChild(tunerPanel);

    function updateTelemetry() {
      if (tunerPanel.hidden || !window.__PLASMODIUM__) return;
      var L = window.__PLASMODIUM__.ledger();
      statEl.textContent =
        "β₁ = " + L.firstBettiNumber + " · " + L.colonizedVertices + " spores · E = " + L.collectiveEnergy.toFixed(2);
    }
    tunerTimer = setInterval(updateTelemetry, 500);

    oatBtn.addEventListener("click", function () {
      window.__PLASMODIUM__.dropOatFlake();
    });

    rstBtn.addEventListener("click", function () {
      window.__PLASMODIUM__.setConfig(DEFAULT_CFG);
      for (var c = 0; c < controls.length; c++) {
        var item = controls[c];
        item.rng.value = String(CFG[item.spec.key]);
        item.valEl.textContent = Number(CFG[item.spec.key]).toFixed(item.spec.digits);
      }
      updateTelemetry();
    });

    closeBtn.addEventListener("click", function () {
      tunerPanel.hidden = true;
      if (tunerBtn) tunerBtn.setAttribute("aria-expanded", "false");
    });

    return tunerPanel;
  }

  if (tunerBtn) {
    onTunerToggle = function () {
      var panelEl = ensureTunerMounted();
      var nextOpen = panelEl.hidden;
      panelEl.hidden = !nextOpen;
      tunerBtn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
    };
    tunerBtn.addEventListener("click", onTunerToggle);

    onTunerKey = function (ev) {
      if (ev.key === "Escape" && tunerPanel && !tunerPanel.hidden) {
        tunerPanel.hidden = true;
        tunerBtn.setAttribute("aria-expanded", "false");
      }
    };
    window.addEventListener("keydown", onTunerKey);
  }

  renderHook = function () {
    if (!destroyed) renderAt(wallTime);
  };
  renderAt(0);

  var reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;

  var downClientX = -1e9;
  var downClientY = -1e9;
  onPtrMove = function (ev) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var nx = (((ev.clientX - rect.left) / rect.width) * 2.0 - 1.0) * 1.02;
    var ny = (((ev.clientY - rect.top) / rect.height) * 2.0 - 1.0) * 1.02;
    if (nx * nx + ny * ny < 0.90) {
      targetPtrX = nx;
      targetPtrY = ny;
      targetPtrAmp = CFG.mouseGain;
      targetMobX = nx * 0.062;
      targetMobY = ny * 0.062;
    }
  };
  onPtrDown = function (ev) {
    downClientX = ev.clientX;
    downClientY = ev.clientY;
  };
  onIntroClick = function (ev) {
    if (
      ev.target &&
      ev.target.closest &&
      ev.target.closest("a, button, input, select, textarea, label, summary, .plasmodium-tuner")
    ) {
      return;
    }
    var dxClick = ev.clientX - downClientX;
    var dyClick = ev.clientY - downClientY;
    if (downClientX > -1e8 && dxClick * dxClick + dyClick * dyClick > 49) return;
    var sel = window.getSelection ? window.getSelection() : null;
    if (sel && !sel.isCollapsed && String(sel).trim().length > 0) return;
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var nx = (((ev.clientX - rect.left) / rect.width) * 2.0 - 1.0) * 1.02;
    var ny = (((ev.clientY - rect.top) / rect.height) * 2.0 - 1.0) * 1.02;
    if (nx * nx + ny * ny < 0.90) {
      window.__PLASMODIUM__.dropOatFlake(nx, ny);
    }
  };
  document.addEventListener("pointermove", onPtrMove, { passive: true });
  document.addEventListener("pointerdown", onPtrDown, { passive: true });
  document.addEventListener("click", onIntroClick);

  var visible = true;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      visible = entries[0] ? entries[0].isIntersecting : true;
    });
    io.observe(canvas);
  }

  // Fixed-step 120Hz ODE accumulator for frame-rate-independent C^1 smoothness
  var SUB_DT = 1.0 / 120.0;
  var simAccum = 0.0;
  var last = performance.now();

  function loop(now) {
    if (destroyed) return;
    rafId = requestAnimationFrame(loop);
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

    stepOatsWallClock(dt);

    var oatDriveSpeed = 0.0;
    for (var os0 = 0; os0 < MAX_OATS; os0++) {
      if (oatMass[os0] > 0.02) oatDriveSpeed = 0.55;
    }
    simAccum += dt * (CFG.simSpeed + oatDriveSpeed);
    while (simAccum >= SUB_DT) {
      stepSub(SUB_DT);
      simAccum -= SUB_DT;
    }

    renderAt(wallTime);
  }
  rafId = requestAnimationFrame(loop);
})();
