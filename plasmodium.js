/*
 * ============================================================================
 * THE PLASMODIUM  (plasmodium.js)
 * Space-Filling 4-Shell (60-Node) Hyperbolic Physarum Automaton — Zero-Blink C^1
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
 * GEOMETRY, METABOLIC ECONOMICS & ZERO-BLINK C^1 CONTINUITY:
 *   1. Fine 4-Shell Hyperbolic Lattice: Precomputed 60-vertex, 162-edge quasi-{3,7}
 *      Poincare disk patch across 4 concentric hyperbolic shells (3 + 9 + 18 + 30
 *      spores at rho = {0.34, 0.86, 1.38, 1.90}), drifting under exact Mobius
 *      automorphisms of D = { z in C : |z| < 1 }.
 *   2. Four Coupled Economic Forces:
 *      - Empty-space penalty (vacuum chemotaxis U_i): unoccupied lattice pockets
 *        rapidly accumulate free-energy potential U_i and diffuse outward,
 *        penalizing dead space so the three syncytial trees expand and interlock
 *        tightly across ~95-100% of the disk.
 *      - Bridging & all-cycle chord cost: maintaining conductance D_{e,k} costs
 *        protoplasmic budget proportional to hyperbolic geodesic length l_e plus
 *        a Lipschitz-continuous minimax cycle-chord penalty; paired with
 *        Tero-Nakagaki flux reinforcement (mu = 1.85 > 1), closed cycles prune
 *        smoothly into dendritic trees without boolean MST jumps.
 *      - Unbridged isolation cost: evaluated via globally 1-Lipschitz widest-path
 *        connected biomass (zero rootIdx argmax or parent-swap discontinuities).
 *      - Conformational holding cost: holding any static branch accrues local
 *        metabolic fatigue h_i(t), driving continuous border remodeling.
 *   3. Zero-Blink C^1 Display Pipeline:
 *      All 60 nodes and all 162 edges occupy permanent columns in a 256x8 RGBA
 *      data texture carrying all 3 cores simultaneously through critically damped
 *      second-order filters (tau = 0.20s) at fixed 120Hz sub-steps—zero discrete
 *      argmax owner swaps, zero top-K sort cutoffs, and silky fwidth contours.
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
    var delta = (2.0 * (dx * dx + dy * dy)) / Math.max(1e-5, (1.0 - a2) * (1.0 - b2));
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

  // --- 1. Exact 4-Shell Hyperbolic {3,7}-Patch Lattice (60 nodes, 162 edges) ---
  var rot0 = Math.random() * Math.PI * 2.0;
  var ringSpecs = [
    { count: 3, rho: 0.34, twist: 0.0 },
    { count: 9, rho: 0.86, twist: Math.PI / 9.0 },
    { count: 18, rho: 1.38, twist: Math.PI / 18.0 },
    { count: 30, rho: 1.90, twist: Math.PI / 30.0 }
  ];

  var N = 60;
  var baseX = new Float32Array(N);
  var baseY = new Float32Array(N);
  var curX = new Float32Array(N);
  var curY = new Float32Array(N);
  var nodeRing = new Uint8Array(N);
  var nodeTheta = new Float32Array(N);

  var idx = 0;
  for (var r = 0; r < ringSpecs.length; r++) {
    var spec = ringSpecs[r];
    var er = (Math.exp(spec.rho) - 1.0) / (Math.exp(spec.rho) + 1.0);
    for (var j = 0; j < spec.count; j++) {
      var th = rot0 + spec.twist + (j * 2.0 * Math.PI) / spec.count;
      baseX[idx] = er * Math.cos(th);
      baseY[idx] = er * Math.sin(th);
      curX[idx] = baseX[idx];
      curY[idx] = baseY[idx];
      nodeRing[idx] = r;
      nodeTheta[idx] = th;
      idx++;
    }
  }

  var edgeU = [];
  var edgeV = [];
  var edgeLen = [];
  var adj = [];
  for (var i = 0; i < N; i++) adj.push([]);

  for (var u = 0; u < N; u++) {
    for (var v = u + 1; v < N; v++) {
      var d = hypDist(baseX[u], baseY[u], baseX[v], baseY[v]);
      if (d < 0.92) {
        var ei = edgeU.length;
        edgeU.push(u);
        edgeV.push(v);
        edgeLen.push(d);
        adj[u].push({ to: v, e: ei, len: d });
        adj[v].push({ to: u, e: ei, len: d });
      }
    }
  }

  var M = edgeU.length; // 162 geodesic edges

  // --- 2. Space-Filling & Mouse-Energized Multi-Core Physarum Dynamics (Zero-Blink C^1) ---
  var K = 3;
  var BASE_BUDGET = 13.4;
  var KAPPA_BRIDGE = 0.48;
  var budgets = new Float32Array([BASE_BUDGET, BASE_BUDGET, BASE_BUDGET]);

  var mass = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var nextMass = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var cond = [new Float32Array(M), new Float32Array(M), new Float32Array(M)];
  var nextCond = [new Float32Array(M), new Float32Array(M), new Float32Array(M)];
  var vacuum = new Float32Array(N);
  var nextVacuum = new Float32Array(N);
  var fatigue = new Float32Array(N);
  var nutr = new Float32Array(N);

  for (var vi = 0; vi < N; vi++) vacuum[vi] = 1.0;

  // Critically damped second-order C^1 display filters (tau = 0.20s)
  var dispNodeAmp = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var velNodeAmp = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var dispNodeMass = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var velNodeMass = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var dispEdgeAmp = [new Float32Array(M), new Float32Array(M), new Float32Array(M)];
  var velEdgeAmp = [new Float32Array(M), new Float32Array(M), new Float32Array(M)];
  var dispEdgeVal = [new Float32Array(M), new Float32Array(M), new Float32Array(M)];
  var velEdgeVal = [new Float32Array(M), new Float32Array(M), new Float32Array(M)];

  // Scratch buffers for zero-GC 120Hz integration & Lipschitz widest-path MSF solver
  var degBuf = new Float32Array(N);
  var srcBuf = new Float32Array(N);
  var pBuf = new Float32Array(N);
  var pNextBuf = new Float32Array(N);
  var incDBuf = new Float32Array(N);
  var incFluxBuf = new Float32Array(N);
  var reachBuf = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var altCapAll = [new Float32Array(M), new Float32Array(M), new Float32Array(M)];
  var tipRadFloor = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var corePtrShare = new Float32Array(K);

  var mstInTree = new Uint8Array(M);
  var mstVisited = new Uint8Array(N);
  var mstBestW = new Float32Array(N);
  var mstBestE = new Int32Array(N);
  var mstParent = new Int32Array(N);
  var mstParentE = new Int32Array(N);
  var mstDepth = new Int32Array(N);
  var mstStack = new Int32Array(N);
  var bfsCap = new Float32Array(N);
  var bfsVis = new Uint8Array(N);
  var edgeGateBuf = new Float32Array(M);
  var pathEdgesBuf = new Int32Array(N);
  var treeAdjCount = new Int32Array(N);
  var treeAdjTo = new Int32Array(N * 10);
  var treeAdjEdge = new Int32Array(N * 10);

  for (var k = 0; k < K; k++) {
    var sector = rot0 + (k * 2.0 * Math.PI) / K;
    for (var ni = 0; ni < N; ni++) {
      var diff = (nodeTheta[ni] - sector + Math.PI) % (2.0 * Math.PI);
      if (diff < 0) diff += 2.0 * Math.PI;
      var angDist = Math.abs(diff - Math.PI);
      if (angDist < Math.PI / 3.05) {
        mass[k][ni] = nodeRing[ni] < 3 ? 0.45 : 0.32;
      }
    }
    for (var ed = 0; ed < M; ed++) {
      var u0 = edgeU[ed];
      var v0 = edgeV[ed];
      if (mass[k][u0] > 0.1 && mass[k][v0] > 0.1 && nodeRing[u0] !== nodeRing[v0]) {
        cond[k][ed] = 0.35;
      }
    }
  }

  function projectBudgets() {
    for (var c = 0; c < K; c++) {
      var soma = 0.0;
      var bridges = 0.0;
      var mc = mass[c];
      var dc = cond[c];
      for (var n1 = 0; n1 < N; n1++) soma += mc[n1];
      for (var e1 = 0; e1 < M; e1++) bridges += KAPPA_BRIDGE * edgeLen[e1] * dc[e1];
      var scale = budgets[c] / Math.max(1e-6, soma + bridges);
      for (var n2 = 0; n2 < N; n2++) mc[n2] *= scale;
      for (var e2 = 0; e2 < M; e2++) dc[e2] *= scale;
    }
  }

  projectBudgets();

  // Globally 1-Lipschitz continuous Maximum Spanning Forest solver:
  // Computes both all-pairs widest-path connected biomass reach (zero rootIdx or parent-swap jumps!)
  // and exact minimax alternate-path cycle capacity C_alt(u, v) in G \ {e} (zero boolean isChord jumps!)
  function computeContinuousForestMetrics() {
    for (var kc = 0; kc < K; kc++) {
      var mc = mass[kc];
      var dc = cond[kc];
      var rArr = reachBuf[kc];
      var altArr = altCapAll[kc];
      var i;

      for (i = 0; i < M; i++) {
        mstInTree[i] = 0;
        altArr[i] = 0.0;
        edgeGateBuf[i] = smooth01((dc[i] - 0.025) / 0.08);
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

      // Undirected Maximum Spanning Forest (tie-invariant minimax path capacities)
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
          if (cu < 10) {
            treeAdjTo[eu * 10 + cu] = ev;
            treeAdjEdge[eu * 10 + cu] = pe;
            treeAdjCount[eu] = cu + 1;
          }
          if (cv < 10) {
            treeAdjTo[ev * 10 + cv] = eu;
            treeAdjEdge[ev * 10 + cv] = pe;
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

      // Root each MSF tree component for O(depth) fundamental-cycle queries
      for (var r = 0; r < N; r++) {
        if (mstParent[r] !== -1) continue;
        mstParent[r] = r;
        var sp = 0;
        mstStack[sp++] = r;
        while (sp > 0) {
          var cur = mstStack[--sp];
          var cnt = treeAdjCount[cur];
          var baseOff = cur * 10;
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
          altArr[eIdx] = bottleneck;
          var dChord = dc[eIdx];
          for (var p = 0; p < pLen; p++) {
            var treeE = pathEdgesBuf[p];
            if (dChord > altArr[treeE]) altArr[treeE] = dChord;
          }
        }
      }

      // Exact widest-path connected biomass W_i = sum_j m_j * widestGate(i ~> j)
      for (var src = 0; src < N; src++) {
        for (var clr = 0; clr < N; clr++) bfsVis[clr] = 0;
        bfsVis[src] = 1;
        bfsCap[src] = 1.0;
        var wMass = mc[src];
        var bsp = 0;
        mstStack[bsp++] = src;
        while (bsp > 0) {
          var uNode = mstStack[--bsp];
          var uCap = bfsCap[uNode];
          var uCnt = treeAdjCount[uNode];
          var uOff = uNode * 10;
          for (var nbI = 0; nbI < uCnt; nbI++) {
            var vNode = treeAdjTo[uOff + nbI];
            if (!bfsVis[vNode]) {
              bfsVis[vNode] = 1;
              var eg = edgeGateBuf[treeAdjEdge[uOff + nbI]];
              var nCap = uCap < eg ? uCap : eg;
              if (nCap > 0.001) {
                bfsCap[vNode] = nCap;
                wMass += mc[vNode] * nCap;
                mstStack[bsp++] = vNode;
              }
            }
          }
        }
        rArr[src] = smooth01((wMass - 0.45) / 0.85);
      }
    }
  }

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

    // 1. Smooth pointer energy injection & inter-core energy balance shift (no discrete step threshold)
    var pw = smooth01(ptrAmp / 0.12);
    if (pw > 0.0001) {
      corePtrShare[0] = 0.0;
      corePtrShare[1] = 0.0;
      corePtrShare[2] = 0.0;
      for (var pi = 0; pi < N; pi++) {
        var dp = hypDist(curX[pi], curY[pi], ptrX, ptrY);
        var kern = Math.exp(-1.15 * dp * dp);
        corePtrShare[0] += (mass[0][pi] + 0.08) * kern;
        corePtrShare[1] += (mass[1][pi] + 0.08) * kern;
        corePtrShare[2] += (mass[2][pi] + 0.08) * kern;
      }
      var shareSum = corePtrShare[0] + corePtrShare[1] + corePtrShare[2] + 1e-6;
      for (var bk = 0; bk < K; bk++) {
        var share = corePtrShare[bk] / shareSum;
        var activeTarget = BASE_BUDGET * 0.92 + ptrAmp * (4.6 * share + 0.35);
        var targetB = BASE_BUDGET + pw * (activeTarget - BASE_BUDGET);
        budgets[bk] += dt * (0.50 + 0.60 * pw) * (targetB - budgets[bk]);
      }
    } else {
      for (var hk = 0; hk < K; hk++) {
        budgets[hk] += dt * 0.50 * (BASE_BUDGET - budgets[hk]);
      }
    }

    computeContinuousForestMetrics();

    // 2. Empty-space penalty field U_i over visible reachable occupancy
    for (var vi2 = 0; vi2 < N; vi2++) {
      var occV =
        mass[0][vi2] * reachBuf[0][vi2] +
        mass[1][vi2] * reachBuf[1][vi2] +
        mass[2][vi2] * reachBuf[2][vi2];
      var emptyDrive = 1.55 * Math.max(0.0, 1.0 - occV / 0.26);
      var diffSum = 0.0;
      var nbV = adj[vi2];
      for (var dIdx = 0; dIdx < nbV.length; dIdx++) {
        diffSum += vacuum[nbV[dIdx].to] - vacuum[vi2];
      }
      var harvest = 0.40 * occV * vacuum[vi2];
      var nv = vacuum[vi2] + dt * (emptyDrive + 0.24 * diffSum - harvest);
      nextVacuum[vi2] = nv < 0.15 ? 0.15 : nv > 1.95 ? 1.95 : nv;
    }
    for (var vi3 = 0; vi3 < N; vi3++) vacuum[vi3] = nextVacuum[vi3];

    // 3. Local nutrient field
    for (var i = 0; i < N; i++) {
      var th = nodeTheta[i];
      var rg = nodeRing[i];
      var wave =
        0.34 *
        (Math.cos(2.0 * th - 0.22 * t) +
          0.75 * Math.sin(3.0 * th + 0.17 * t + rg * 0.9));
      var pBoost = 0.0;
      if (pw > 0.0001) {
        var dPtr = hypDist(curX[i], curY[i], ptrX, ptrY);
        pBoost = pw * ptrAmp * 1.15 * Math.exp(-1.1 * dPtr * dPtr);
      }
      nutr[i] = Math.max(
        0.10,
        (0.52 + 1.02 * vacuum[i] + wave + pBoost) * (1.0 - 0.56 * fatigue[i])
      );
    }

    // 4. Simultaneous double-buffered Kirchhoff shuttle-streaming & dendritic adaptation
    for (var c = 0; c < K; c++) {
      var mc = mass[c];
      var dc = cond[c];
      var nmc = nextMass[c];
      var ndc = nextCond[c];
      var rcArr = reachBuf[c];
      var altC = altCapAll[c];
      var r1Idx = (c + 1) % 3;
      var r2Idx = (c + 2) % 3;
      var r1 = mass[r1Idx];
      var r2 = mass[r2Idx];
      var rr1 = reachBuf[r1Idx];
      var rr2 = reachBuf[r2Idx];

      for (var z = 0; z < N; z++) degBuf[z] = 0.0;
      for (var e = 0; e < M; e++) {
        var g = (dc[e] + 0.008) / edgeLen[e];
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
        var rivalNbr = 0.0;
        for (var a = 0; a < nbrs.length; a++) {
          var nb = nbrs[a].to;
          nbrMass += mc[nb] * rcArr[nb];
          rivalNbr += r1[nb] * rr1[nb] + r2[nb] * rr2[nb];
        }
        var rival =
          (r1[n1] * rr1[n1] + r2[n1] * rr2[n1] + 0.24 * rivalNbr) *
          (1.0 - 0.32 * fatigue[n1]);
        var sVal =
          (mc[n1] * rcArr[n1] + 0.30 * nbrMass) *
          (nutr[n1] - 1.38 * rival - 0.76 * meanNutr);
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
            acc += ((dc[item.e] + 0.008) / item.len) * pBuf[item.to];
          }
          pNextBuf[n3] = acc / (degBuf[n3] + 0.035);
        }
        for (var n4 = 0; n4 < N; n4++) pBuf[n4] = pNextBuf[n4];
      }

      for (var ed = 0; ed < M; ed++) {
        var eu = edgeU[ed];
        var ev = edgeV[ed];
        var ln = edgeLen[ed];
        var ruM = mc[eu] * rcArr[eu];
        var rvM = mc[ev] * rcArr[ev];
        var maxM = Math.max(ruM, rvM);
        var cEff = dc[ed] + 0.016 * Math.min(ruM, rvM + 0.26 * maxM);
        var flux = Math.abs((cEff * (pBuf[eu] - pBuf[ev])) / ln);
        var qMu = Math.pow(flux * 4.2, 1.85);
        var reinforce = 1.12 * (qMu / (1.0 + qMu));

        // Continuous replacement for boolean isChord (identical asymptotes, zero step discontinuity)
        var alt = altC[ed];
        var isChordSmooth =
          smooth01((alt - 0.025) / 0.055) * smooth01((alt - dc[ed] + 0.035) / 0.055);
        var edgeFat = 0.5 * (fatigue[eu] + fatigue[ev]);
        var rivalEdge =
          r1[eu] * rr1[eu] + r1[ev] * rr1[ev] + r2[eu] * rr2[eu] + r2[ev] * rr2[ev];
        var vacGate =
          smooth01((maxM - 0.10) / 0.05) * (1.0 - smooth01((rivalEdge - 0.13) / 0.07));
        var vacBonus = 0.28 * vacGate * Math.max(vacuum[eu], vacuum[ev]) * (0.045 + dc[ed]);

        var growth = (reinforce + vacBonus) * (1.0 - 0.84 * isChordSmooth);
        var bridgeCost =
          (0.27 + 0.21 * ln + 0.54 * edgeFat + 2.95 * isChordSmooth + 1.65 * rivalEdge) * dc[ed];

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
        var rivalN = 0.0;
        var sprout = 0.0;
        for (var s = 0; s < nb6.length; s++) {
          var nbIdx = nb6[s].to;
          rivalN += r1[nbIdx] * rr1[nbIdx] + r2[nbIdx] * rr2[nbIdx];
          sprout += ndc[nb6[s].e] * mc[nbIdx] * rcArr[nbIdx];
        }
        var rivalTot =
          (r1[n6] * rr1[n6] + r2[n6] * rr2[n6] + 0.22 * rivalN) *
          (1.0 - 0.30 * fatigue[n6]);
        var bridgedFactor = (1.0 - Math.exp(-incDBuf[n6] / 0.12)) * rcArr[n6];
        var isolationCost = 2.40 * (1.0 - bridgedFactor) * mc[n6];
        var gain = (0.58 * bridgedFactor * mc[n6] + 0.35 * sprout + 0.35 * incFluxBuf[n6]) * nutr[n6];
        var holdingCost = (0.24 + 0.60 * fatigue[n6] + 2.10 * rivalTot + 0.90 * mc[n6]) * mc[n6];
        nmc[n6] = Math.max(0.0, mc[n6] + dt * (gain - holdingCost - isolationCost));
      }
    }

    for (var ck = 0; ck < K; ck++) {
      for (var cn = 0; cn < N; cn++) mass[ck][cn] = nextMass[ck][cn];
      for (var ce = 0; ce < M; ce++) cond[ck][ce] = nextCond[ck][ce];
    }

    // 5. Conformational holding fatigue h_i(t)
    for (var nf = 0; nf < N; nf++) {
      var occ =
        mass[0][nf] * reachBuf[0][nf] +
        mass[1][nf] * reachBuf[1][nf] +
        mass[2][nf] * reachBuf[2][nf];
      var edgeOcc = 0.0;
      var nbf = adj[nf];
      for (var q = 0; q < nbf.length; q++) {
        var eiq = nbf[q].e;
        edgeOcc += cond[0][eiq] + cond[1][eiq] + cond[2][eiq];
      }
      var df = 0.16 * (occ * occ + 0.20 * edgeOcc) - 0.13 * fatigue[nf];
      fatigue[nf] = Math.max(0.0, Math.min(1.0, fatigue[nf] + dt * df));
    }

    projectBudgets();
    computeContinuousForestMetrics();

    // 6. Critically damped second-order C^1 display filters (tau = 0.20s)
    var tau = 0.20;
    var invTau2 = 1.0 / (tau * tau);
    var damp = 2.0 / tau;

    for (var fn = 0; fn < N; fn++) {
      var m0 = mass[0][fn] * reachBuf[0][fn];
      var m1 = mass[1][fn] * reachBuf[1][fn];
      var m2 = mass[2][fn] * reachBuf[2][fn];
      for (var fk = 0; fk < K; fk++) {
        var myM = fk === 0 ? m0 : fk === 1 ? m1 : m2;
        var rivM = fk === 0 ? Math.max(m1, m2) : fk === 1 ? Math.max(m0, m2) : Math.max(m0, m1);
        var dom = smooth01((myM - rivM - 0.008) / 0.075);
        var targetNA = smooth01((mass[fk][fn] - 0.05) / 0.13) * reachBuf[fk][fn] * dom;

        var curNA = dispNodeAmp[fk][fn];
        var vNA = velNodeAmp[fk][fn];
        vNA += dt * ((targetNA - curNA) * invTau2 - damp * vNA);
        curNA += dt * vNA;
        velNodeAmp[fk][fn] = vNA;
        dispNodeAmp[fk][fn] = curNA < 0.0 ? 0.0 : curNA > 1.0 ? 1.0 : curNA;

        var curNM = dispNodeMass[fk][fn];
        var vNM = velNodeMass[fk][fn];
        vNM += dt * ((mass[fk][fn] - curNM) * invTau2 - damp * vNM);
        curNM += dt * vNM;
        velNodeMass[fk][fn] = vNM;
        dispNodeMass[fk][fn] = curNM < 0.0 ? 0.0 : curNM;
      }
    }

    for (var fe = 0; fe < M; fe++) {
      var eu2 = edgeU[fe];
      var ev2 = edgeV[fe];
      var s0 =
        cond[0][fe] *
        smooth01((Math.max(mass[0][eu2], mass[0][ev2]) - 0.075) / 0.12) *
        Math.max(reachBuf[0][eu2], reachBuf[0][ev2]);
      var s1 =
        cond[1][fe] *
        smooth01((Math.max(mass[1][eu2], mass[1][ev2]) - 0.075) / 0.12) *
        Math.max(reachBuf[1][eu2], reachBuf[1][ev2]);
      var s2 =
        cond[2][fe] *
        smooth01((Math.max(mass[2][eu2], mass[2][ev2]) - 0.075) / 0.12) *
        Math.max(reachBuf[2][eu2], reachBuf[2][ev2]);

      for (var ek = 0; ek < K; ek++) {
        var myS = ek === 0 ? s0 : ek === 1 ? s1 : s2;
        var rivS = ek === 0 ? Math.max(s1, s2) : ek === 1 ? Math.max(s0, s2) : Math.max(s0, s1);
        var domE = smooth01((myS - rivS - 0.004) / 0.055);
        var targetEA = smooth01((myS - 0.045) / 0.11) * domE;

        var curEA = dispEdgeAmp[ek][fe];
        var vEA = velEdgeAmp[ek][fe];
        vEA += dt * ((targetEA - curEA) * invTau2 - damp * vEA);
        curEA += dt * vEA;
        velEdgeAmp[ek][fe] = vEA;
        dispEdgeAmp[ek][fe] = curEA < 0.0 ? 0.0 : curEA > 1.0 ? 1.0 : curEA;

        var curEV = dispEdgeVal[ek][fe];
        var vEV = velEdgeVal[ek][fe];
        vEV += dt * ((myS - curEV) * invTau2 - damp * vEV);
        curEV += dt * vEV;
        velEdgeVal[ek][fe] = vEV;
        dispEdgeVal[ek][fe] = curEV < 0.0 ? 0.0 : curEV;
      }
    }
  }

  for (var warm = 0; warm < 360; warm++) {
    stepSub(0.042);
  }

  // --- 3. 256x8 RGBA Data-Texture WebGL 1 Shader (All 60 Nodes + All 162 Bridges, All 3 Cores) ---
  var TEX_W = 256;
  var TEX_H = 8;
  var texBytes = new Uint8Array(TEX_W * TEX_H * 4);
  var dataTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, dataTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  var vsSrc =
    "attribute vec2 a_pos;" +
    "varying vec2 v_p;" +
    "void main() {" +
    "  v_p = vec2(a_pos.x, -a_pos.y) * 1.03;" +
    "  gl_Position = vec4(a_pos, 0.0, 1.0);" +
    "}";

  var fsPrefix = hasDeriv ? "#extension GL_OES_standard_derivatives : enable\n" : "";
  var aaExpr = hasDeriv
    ? "max(0.0005, 0.70 * fwidth(field))"
    : "u_view.x * (2.2 / max(0.16, 1.0 - u2))";

  var fsSrc =
    fsPrefix +
    "precision highp float;" +
    "varying vec2 v_p;" +
    "uniform sampler2D u_data;" +
    "uniform vec4 u_ink;" +
    "uniform vec4 u_ptr;" +
    "uniform vec2 u_view;" +
    "float decode16(vec2 hl) {" +
    "  return ((hl.x * 65280.0 + hl.y * 255.0) / 65535.0) * 2.0 - 1.0;" +
    "}" +
    "float hypDist(vec2 u, float u2, vec2 q) {" +
    "  float q2 = dot(q, q);" +
    "  vec2 diff = u - q;" +
    "  float delta = 2.0 * dot(diff, diff) / max(0.0001, (1.0 - u2) * (1.0 - q2));" +
    "  return log(1.0 + delta + sqrt(delta * (delta + 2.0)));" +
    "}" +
    "float rivalLSE(float a, float b) {" +
    "  float m = max(a, b);" +
    "  return m + log(exp(24.0 * (a - m)) + exp(24.0 * (b - m))) / 24.0;" +
    "}" +
    "float softPlus28(float x) {" +
    "  float bx = 28.0 * x;" +
    "  if (bx > 16.0) return x;" +
    "  if (bx < -18.0) return 0.0;" +
    "  return log(1.0 + exp(bx)) / 28.0;" +
    "}" +
    "void main() {" +
    "  vec2 u = v_p;" +
    "  float u2 = min(0.999, dot(u, u));" +
    "  float r = sqrt(u2);" +
    "  float ks = 24.5;" +
    "  vec3 sumCore = vec3(0.000001);" +
    "  if (u2 < 0.965) {" +
    "    for (int i = 0; i < 60; i++) {" +
    "      float tx = (float(i) + 0.5) / 256.0;" +
    "      vec4 nAmp = texture2D(u_data, vec2(tx, 1.5 / 8.0));" +
    "      if (nAmp.a > 0.002) {" +
    "        vec4 nPos = texture2D(u_data, vec2(tx, 0.5 / 8.0));" +
    "        vec4 nRad = texture2D(u_data, vec2(tx, 2.5 / 8.0));" +
    "        vec2 qn = vec2(decode16(nPos.rg), decode16(nPos.ba));" +
    "        float dh = hypDist(u, u2, qn);" +
    "        vec3 rads = nRad.rgb * 0.35;" +
    "        sumCore += nAmp.rgb * exp(clamp(ks * (rads - vec3(dh)), -20.0, 11.0));" +
    "      }" +
    "    }" +
    "    for (int j = 0; j < 162; j++) {" +
    "      float ex = (float(j) + 0.5) / 256.0;" +
    "      vec4 eAmp = texture2D(u_data, vec2(ex, 3.5 / 8.0));" +
    "      if (eAmp.a > 0.002) {" +
    "        vec4 ePos = texture2D(u_data, vec2(ex, 4.5 / 8.0));" +
    "        vec4 eVec = texture2D(u_data, vec2(ex, 5.5 / 8.0));" +
    "        vec4 eWst = texture2D(u_data, vec2(ex, 6.5 / 8.0));" +
    "        vec2 z = vec2(decode16(ePos.rg), decode16(ePos.ba));" +
    "        vec2 v = vec2(decode16(eVec.rg), decode16(eVec.ba));" +
    "        vec2 num = u - z;" +
    "        vec2 den = vec2(1.0 - (z.x * u.x + z.y * u.y), z.y * u.x - z.x * u.y);" +
    "        float den2 = max(0.0001, dot(den, den));" +
    "        vec2 w = vec2(num.x * den.x + num.y * den.y, num.y * den.x - num.x * den.y) / den2;" +
    "        float w2 = min(0.999, dot(w, w));" +
    "        float vLen = max(0.0001, length(v));" +
    "        vec2 eDir = v / vLen;" +
    "        float xi = clamp((2.0 * dot(w, eDir)) / (1.0 + w2), -0.9995, 0.9995);" +
    "        float tanhHalf = xi / (1.0 + sqrt(max(0.0, 1.0 - xi * xi)));" +
    "        float tp = clamp(tanhHalf / vLen, 0.0, 1.0);" +
    "        vec2 q = v * tp;" +
    "        float dh = hypDist(w, w2, q);" +
    "        vec3 waists = eWst.rgb * 0.22;" +
    "        sumCore += 0.94 * eAmp.rgb * exp(clamp(ks * (waists - vec3(dh)), -20.0, 11.0));" +
    "      }" +
    "    }" +
    "  }" +
    "  vec3 phi = log(sumCore) / ks;" +
    "  float dChan = 0.072;" +
    "  float f0 = phi.x - softPlus28(rivalLSE(phi.y, phi.z) + dChan);" +
    "  float f1 = phi.y - softPlus28(rivalLSE(phi.z, phi.x) + dChan);" +
    "  float f2 = phi.z - softPlus28(rivalLSE(phi.x, phi.y) + dChan);" +
    "  float field = max(f0, max(f1, f2));" +
    "  float aa = " + aaExpr + ";" +
    "  float rim = 1.0 - smoothstep(0.87, 0.975, r);" +
    "  float wash = mix(0.24, 1.0, 1.0 - smoothstep(0.28, 0.94, r));" +
    "  if (u_ptr.z > 0.002) {" +
    "    float dPtr = length(u - u_ptr.xy);" +
    "    wash = min(1.08, wash + 0.38 * u_ptr.z * exp(-4.5 * dPtr * dPtr));" +
    "  }" +
    "  float silhouette = smoothstep(-aa, aa, field) * rim * wash;" +
    "  float endo = smoothstep(0.010, 0.068, field);" +
    "  float shuttle = 0.5 + 0.5 * sin(u_ptr.w * 1.25 - r * 6.0);" +
    "  float density = 0.84 + 0.16 * endo * (0.62 + 0.38 * shuttle);" +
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

  var uDataLoc = gl.getUniformLocation(prog, "u_data");
  var uInkLoc = gl.getUniformLocation(prog, "u_ink");
  var uPtrLoc = gl.getUniformLocation(prog, "u_ptr");
  var uViewLoc = gl.getUniformLocation(prog, "u_view");

  var pullTmp = new Float32Array(2);
  var mobX = 0.0;
  var mobY = 0.0;
  var targetMobX = 0.0;
  var targetMobY = 0.0;
  var wallTime = 0.0;

  function pack16Pair(vx, vy, row, col) {
    var off = (row * TEX_W + col) * 4;
    var cx = vx < -1.0 ? -1.0 : vx > 1.0 ? 1.0 : vx;
    var cy = vy < -1.0 ? -1.0 : vy > 1.0 ? 1.0 : vy;
    var qx = Math.round((cx * 0.5 + 0.5) * 65535.0);
    var qy = Math.round((cy * 0.5 + 0.5) * 65535.0);
    texBytes[off] = (qx >> 8) & 255;
    texBytes[off + 1] = qx & 255;
    texBytes[off + 2] = (qy >> 8) & 255;
    texBytes[off + 3] = qy & 255;
  }

  function byte01(v) {
    var c = v < 0.0 ? 0.0 : v > 1.0 ? 1.0 : v;
    return Math.round(c * 255.0);
  }

  function packDataTexture(t) {
    var driftTheta = 0.016 * t;
    var cosT = Math.cos(driftTheta);
    var sinT = Math.sin(driftTheta);
    var ax = 0.032 * Math.cos(t * 0.070) + mobX;
    var ay = 0.032 * Math.sin(t * 0.055) + mobY;

    for (var i = 0; i < N; i++) {
      mobiusTransform(baseX[i], baseY[i], cosT, sinT, ax, ay, curX, curY, i);
      tipRadFloor[0][i] = 0.0;
      tipRadFloor[1][i] = 0.0;
      tipRadFloor[2][i] = 0.0;
    }

    // Pack all 162 edges (rows 3, 4, 5, 6) & accumulate smooth per-core hyaline tip-cap radii
    for (var e = 0; e < M; e++) {
      var ea0 = dispEdgeAmp[0][e];
      var ea1 = dispEdgeAmp[1][e];
      var ea2 = dispEdgeAmp[2][e];
      var maxEA = ea0 > ea1 ? (ea0 > ea2 ? ea0 : ea2) : ea1 > ea2 ? ea1 : ea2;
      var off3 = (3 * TEX_W + e) * 4;
      texBytes[off3] = byte01(ea0);
      texBytes[off3 + 1] = byte01(ea1);
      texBytes[off3 + 2] = byte01(ea2);
      texBytes[off3 + 3] = byte01(maxEA);

      if (maxEA > 0.002) {
        var uIdx = edgeU[e];
        var vIdx = edgeV[e];
        var ux = curX[uIdx];
        var uy = curY[uIdx];
        var vx = curX[vIdx];
        var vy = curY[vIdx];
        mobiusPullback(vx, vy, ux, uy, pullTmp);

        pack16Pair(ux, uy, 4, e);
        pack16Pair(pullTmp[0], pullTmp[1], 5, e);

        var rMid2 = 0.25 * ((ux + vx) * (ux + vx) + (uy + vy) * (uy + vy));
        var multMid = 1.0 + 0.34 * rMid2;
        var w0 = (0.058 + 0.038 * Math.min(1.15, dispEdgeVal[0][e])) * multMid;
        var w1 = (0.058 + 0.038 * Math.min(1.15, dispEdgeVal[1][e])) * multMid;
        var w2 = (0.058 + 0.038 * Math.min(1.15, dispEdgeVal[2][e])) * multMid;

        var off6 = (6 * TEX_W + e) * 4;
        texBytes[off6] = byte01(w0 / 0.22);
        texBytes[off6 + 1] = byte01(w1 / 0.22);
        texBytes[off6 + 2] = byte01(w2 / 0.22);
        texBytes[off6 + 3] = 255;

        if (ea0 > 0.002) {
          var c0 = w0 * 1.28;
          if (c0 > tipRadFloor[0][uIdx]) tipRadFloor[0][uIdx] = c0;
          if (c0 > tipRadFloor[0][vIdx]) tipRadFloor[0][vIdx] = c0;
        }
        if (ea1 > 0.002) {
          var c1 = w1 * 1.28;
          if (c1 > tipRadFloor[1][uIdx]) tipRadFloor[1][uIdx] = c1;
          if (c1 > tipRadFloor[1][vIdx]) tipRadFloor[1][vIdx] = c1;
        }
        if (ea2 > 0.002) {
          var c2 = w2 * 1.28;
          if (c2 > tipRadFloor[2][uIdx]) tipRadFloor[2][uIdx] = c2;
          if (c2 > tipRadFloor[2][vIdx]) tipRadFloor[2][vIdx] = c2;
        }
      }
    }

    // Pack all 60 nodes (rows 0, 1, 2) tethered smoothly to incident rendered bridges (zero detached dots)
    for (var n = 0; n < N; n++) {
      pack16Pair(curX[n], curY[n], 0, n);

      var s0 = 0.0;
      var s1 = 0.0;
      var s2 = 0.0;
      var nbList = adj[n];
      for (var a = 0; a < nbList.length; a++) {
        var ei2 = nbList[a].e;
        s0 = 1.0 - (1.0 - s0) * (1.0 - dispEdgeAmp[0][ei2]);
        s1 = 1.0 - (1.0 - s1) * (1.0 - dispEdgeAmp[1][ei2]);
        s2 = 1.0 - (1.0 - s2) * (1.0 - dispEdgeAmp[2][ei2]);
      }

      var na0 = s0 * s0;
      var na1 = s1 * s1;
      var na2 = s2 * s2;
      var maxNA = na0 > na1 ? (na0 > na2 ? na0 : na2) : na1 > na2 ? na1 : na2;

      var off1 = (1 * TEX_W + n) * 4;
      texBytes[off1] = byte01(na0);
      texBytes[off1 + 1] = byte01(na1);
      texBytes[off1 + 2] = byte01(na2);
      texBytes[off1 + 3] = byte01(maxNA);

      var r2 = curX[n] * curX[n] + curY[n] * curY[n];
      var multN = 1.0 + 0.36 * r2;
      var nr0 = Math.max((0.112 + 0.054 * Math.min(1.15, dispNodeMass[0][n])) * multN, tipRadFloor[0][n]);
      var nr1 = Math.max((0.112 + 0.054 * Math.min(1.15, dispNodeMass[1][n])) * multN, tipRadFloor[1][n]);
      var nr2 = Math.max((0.112 + 0.054 * Math.min(1.15, dispNodeMass[2][n])) * multN, tipRadFloor[2][n]);

      var off2 = (2 * TEX_W + n) * 4;
      texBytes[off2] = byte01(nr0 / 0.35);
      texBytes[off2 + 1] = byte01(nr1 / 0.35);
      texBytes[off2 + 2] = byte01(nr2 / 0.35);
      texBytes[off2 + 3] = 255;
    }

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, dataTex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      TEX_W,
      TEX_H,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      texBytes
    );
  }

  function renderAt(t) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    packDataTexture(t);

    var isDark = root.getAttribute("data-theme") === "dark";
    var isRed = root.getAttribute("data-accent") === "red";
    var pxScale = 1.85 / Math.max(240.0, Math.min(w, h));

    gl.viewport(0, 0, w, h);
    gl.uniform1i(uDataLoc, 0);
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
      "Poincare disk model of H^2 — 60-vertex, 162-edge 4-shell quasi-{3,7} hyperbolic lattice (C^1 zero-blink data-texture pipeline)",
    ledger: function () {
      var cores = [];
      var totalEnergy = 0.0;
      var occupiedTotal = 0;
      for (var ni2 = 0; ni2 < N; ni2++) {
        if (Math.max(mass[0][ni2], mass[1][ni2], mass[2][ni2]) > 0.10) occupiedTotal++;
      }
      for (var c = 0; c < K; c++) {
        var soma = 0.0;
        var bridgeInvest = 0.0;
        var activeSpores = 0;
        var activeBridges = 0;
        for (var i = 0; i < N; i++) {
          soma += mass[c][i];
          if (mass[c][i] > 0.10) activeSpores++;
        }
        for (var e = 0; e < M; e++) {
          bridgeInvest += KAPPA_BRIDGE * edgeLen[e] * cond[c][e];
          if (cond[c][e] > 0.08) activeBridges++;
        }
        var tot = soma + bridgeInvest;
        totalEnergy += tot;
        cores.push({
          core: c,
          somaticMass: +soma.toFixed(4),
          bridgeInvestment: +bridgeInvest.toFixed(4),
          activeBudget: +tot.toFixed(4),
          restingBudget: BASE_BUDGET,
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
        restingEquilibriumEnergy: +(K * BASE_BUDGET).toFixed(4),
        mouseEnergyInjection: +(totalEnergy - K * BASE_BUDGET).toFixed(4),
        spaceOccupancy: occupiedTotal + "/" + N,
        meanVacuumPotential: +(meanVacuum / N).toFixed(4),
        meanConformationalFatigue: +(meanFatigue / N).toFixed(4),
        cores: cores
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
        var nx = (((ev.clientX - rect.left) / rect.width) * 2.0 - 1.0) * 1.03;
        var ny = (((ev.clientY - rect.top) / rect.height) * 2.0 - 1.0) * 1.03;
        if (nx * nx + ny * ny < 0.84) {
          targetPtrX = nx;
          targetPtrY = ny;
          targetPtrAmp = 1.25;
          targetMobX = nx * 0.068;
          targetMobY = ny * 0.068;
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
    var dt = Math.min(0.06, (now - last) / 1000.0);
    last = now;
    wallTime += dt;

    ptrX += (targetPtrX - ptrX) * Math.min(1.0, dt * 4.2);
    ptrY += (targetPtrY - ptrY) * Math.min(1.0, dt * 4.2);
    ptrAmp += (targetPtrAmp - ptrAmp) * Math.min(1.0, dt * 3.0);
    mobX += (targetMobX - mobX) * Math.min(1.0, dt * 2.1);
    mobY += (targetMobY - mobY) * Math.min(1.0, dt * 2.1);
    targetPtrAmp *= Math.pow(0.48, dt);
    targetMobX *= Math.pow(0.55, dt);
    targetMobY *= Math.pow(0.55, dt);

    simAccum += dt * 0.88;
    while (simAccum >= SUB_DT) {
      stepSub(SUB_DT);
      simAccum -= SUB_DT;
    }
    renderAt(wallTime);
  }
  requestAnimationFrame(loop);
})();
