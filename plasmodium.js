/*
 * ============================================================================
 * THE PLASMODIUM  (plasmodium.js)
 * Space-Filling Hyperbolic Multi-Core Physarum Automaton on the Poincare Disk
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
 * GEOMETRY & METABOLIC ECONOMICS:
 *   1. Fine Hyperbolic Lattice: Precomputed 60-vertex, 162-edge quasi-{3,7}
 *      Poincare disk patch across 4 concentric hyperbolic shells (3 + 9 + 18 + 30
 *      spores at rho = {0.34, 0.86, 1.38, 1.90}), drifting under exact Mobius
 *      automorphisms of D = { z in C : |z| < 1 }.
 *   2. Four Coupled Economic Forces:
 *      - Empty-space penalty (vacuum chemotaxis U_i): unoccupied lattice pockets
 *        rapidly accumulate free-energy potential U_i and diffuse outward,
 *        penalizing dead space so the three syncytial trees expand and interlock
 *        tightly across ~95-100% of the disk (just like rhizomia.svg).
 *      - Bridging & loop-redundancy cost: maintaining conductance D_{e,k} costs
 *        protoplasmic budget proportional to hyperbolic geodesic length l_e plus
 *        a triangle-chord redundancy penalty; paired with Tero-Nakagaki flux
 *        reinforcement (mu = 1.85 > 1), closed cycles prune into dendritic trees.
 *      - Unbridged isolation cost: disconnected protoplasm starves exponentially.
 *      - Conformational holding cost: holding any static branch accrues local
 *        metabolic fatigue h_i(t), driving continuous border remodeling.
 *   3. Open-System Mouse Energy & Balance Shift:
 *      Resting cores relax homeostatically toward equal protoplasmic budgets
 *      B_k -> B_base. Sweeping the pointer over the disk injects free metabolic
 *      energy and tilts the energy balance B_k(t) toward whichever syncytial
 *      core reaches into the cursor's hyperbolic neighborhood—allowing energized
 *      branches to swell and push river-channel boundaries into rival territory.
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

  // --- Hyperbolic Poincare Disk Primitives ---
  function hypDist(ax, ay, bx, by) {
    var a2 = ax * ax + ay * ay;
    var b2 = bx * bx + by * by;
    var dx = ax - bx;
    var dy = ay - by;
    var delta = (2.0 * (dx * dx + dy * dy)) / Math.max(1e-5, (1.0 - a2) * (1.0 - b2));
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

  // --- 1. Precomputed 4-Shell Hyperbolic {3,7}-Patch Lattice (60 nodes, 162 edges) ---
  var rot0 = Math.random() * Math.PI * 2.0;
  var ringSpecs = [
    { count: 3, rho: 0.34, twist: 0.0 },
    { count: 9, rho: 0.86, twist: Math.PI / 9.0 },
    { count: 18, rho: 1.38, twist: Math.PI / 18.0 },
    { count: 30, rho: 1.90, twist: Math.PI / 30.0 }
  ];

  var N = 60;
  var MAX_BRIDGES = 78;
  var baseX = new Float32Array(N);
  var baseY = new Float32Array(N);
  var curX = new Float32Array(N);
  var curY = new Float32Array(N);
  var nodeRing = new Uint8Array(N);
  var nodeTheta = new Float32Array(N);

  var idx = 0;
  for (var r = 0; r < ringSpecs.length; r++) {
    var spec = ringSpecs[r];
    var er = (Math.exp(spec.rho) - 1.0) / (Math.exp(spec.rho) + 1.0); // tanh(rho / 2)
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

  // Precompute triangle-chord witnesses so redundant 3-cycles pay an explicit loop cost
  var triWitnesses = [];
  for (var e = 0; e < M; e++) {
    var eu = edgeU[e];
    var ev = edgeV[e];
    var mapU = {};
    for (var a = 0; a < adj[eu].length; a++) {
      mapU[adj[eu][a].to] = adj[eu][a].e;
    }
    var wits = [];
    for (var b = 0; b < adj[ev].length; b++) {
      var nb = adj[ev][b].to;
      if (mapU[nb] !== undefined) {
        wits.push([mapU[nb], adj[ev][b].e]);
      }
    }
    triWitnesses.push(wits);
  }

  // --- 2. Space-Filling & Mouse-Energized Multi-Core Physarum Dynamics ---
  var K = 3;
  var BASE_BUDGET = 13.4;
  var KAPPA_BRIDGE = 0.48;
  var budgets = new Float32Array([BASE_BUDGET, BASE_BUDGET, BASE_BUDGET]);

  var mass = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var cond = [new Float32Array(M), new Float32Array(M), new Float32Array(M)];
  var vacuum = new Float32Array(N); // Unclaimed-space potential (penalizes empty space!)
  var nextVacuum = new Float32Array(N);
  var fatigue = new Float32Array(N);
  var nutr = new Float32Array(N);

  for (var vi = 0; vi < N; vi++) vacuum[vi] = 1.0;

  // Scratch buffers for zero-GC 60fps integration
  var degBuf = new Float32Array(N);
  var srcBuf = new Float32Array(N);
  var pBuf = new Float32Array(N);
  var pNextBuf = new Float32Array(N);
  var nextCondBuf = new Float32Array(M);
  var incDBuf = new Float32Array(N);
  var incFluxBuf = new Float32Array(N);
  var reachBuf = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var inMstBuf = [new Uint8Array(M), new Uint8Array(M), new Uint8Array(M)];
  var mstVisited = new Uint8Array(N);
  var mstBestW = new Float32Array(N);
  var mstBestE = new Int32Array(N);
  var mstBestFrom = new Int32Array(N);
  var tipAmpFloor = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var tipRadFloor = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  var coreRoots = new Int32Array(K);
  var corePtrShare = new Float32Array(K);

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

  // Pointer / console energy injection state
  var ptrX = 0.0;
  var ptrY = 0.0;
  var ptrAmp = 0.0;
  var targetPtrX = 0.0;
  var targetPtrY = 0.0;
  var targetPtrAmp = 0.0;

  var simTime = Math.random() * 40.0;

  // Prim's maximum-conductance spanning tree per syncytial core:
  // keeps every island a loop-free dendritic tree (pruning 3-, 4-, and n-cycles smoothly)
  function computeReachability() {
    for (var kc = 0; kc < K; kc++) {
      var rArr = reachBuf[kc];
      var mstArr = inMstBuf[kc];
      var mc = mass[kc];
      var dc = cond[kc];
      for (var z = 0; z < N; z++) {
        rArr[z] = 0.0;
        mstVisited[z] = 0;
        mstBestW[z] = -1.0;
        mstBestE[z] = -1;
        mstBestFrom[z] = -1;
      }
      for (var ze = 0; ze < M; ze++) mstArr[ze] = 0;

      var rootIdx = 0;
      var rootMass = -1.0;
      for (var rn = 0; rn < N; rn++) {
        if (mc[rn] > rootMass) {
          rootMass = mc[rn];
          rootIdx = rn;
        }
      }
      coreRoots[kc] = rootIdx;
      mstVisited[rootIdx] = 1;
      rArr[rootIdx] = smooth01((rootMass - 0.05) / 0.10);

      var rootNbrs = adj[rootIdx];
      for (var a = 0; a < rootNbrs.length; a++) {
        var rnb = rootNbrs[a].to;
        var rei = rootNbrs[a].e;
        mstBestW[rnb] = dc[rei] + 0.04 * mc[rnb];
        mstBestE[rnb] = rei;
        mstBestFrom[rnb] = rootIdx;
      }

      for (var step = 0; step < N - 1; step++) {
        var pick = -1;
        var bestW = 0.004;
        for (var i = 0; i < N; i++) {
          if (!mstVisited[i] && mstBestW[i] > bestW) {
            bestW = mstBestW[i];
            pick = i;
          }
        }
        if (pick < 0) break;
        mstVisited[pick] = 1;
        var pe = mstBestE[pick];
        var pfrom = mstBestFrom[pick];
        mstArr[pe] = 1;
        var bg = smooth01((dc[pe] - 0.025) / 0.08);
        rArr[pick] = Math.min(rArr[pfrom], bg);

        var pNbrs = adj[pick];
        for (var b = 0; b < pNbrs.length; b++) {
          var nb = pNbrs[b].to;
          if (!mstVisited[nb]) {
            var ei2 = pNbrs[b].e;
            var candW = dc[ei2] + 0.04 * mc[nb];
            if (candW > mstBestW[nb]) {
              mstBestW[nb] = candW;
              mstBestE[nb] = ei2;
              mstBestFrom[nb] = pick;
            }
          }
        }
      }
    }
  }

  function stepDynamics(dt) {
    simTime += dt;
    var t = simTime;

    // 1. Open-system mouse energy injection & inter-core energy balance shift
    if (ptrAmp > 0.01) {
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
        var targetB = BASE_BUDGET * 0.92 + ptrAmp * (4.6 * share + 0.35);
        budgets[bk] += dt * 1.10 * (targetB - budgets[bk]);
      }
    } else {
      for (var hk = 0; hk < K; hk++) {
        budgets[hk] += dt * 0.50 * (BASE_BUDGET - budgets[hk]);
      }
    }

    computeReachability();

    // 2. Empty-space penalty field U_i over visible reachable occupancy (eliminates dark-matter voids)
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

    // 3. Local nutrient field = vacuum pull + slow foraging wave + mouse energy hotspot, discounted by fatigue
    for (var i = 0; i < N; i++) {
      var th = nodeTheta[i];
      var rg = nodeRing[i];
      var wave =
        0.34 *
        (Math.cos(2.0 * th - 0.22 * t) +
          0.75 * Math.sin(3.0 * th + 0.17 * t + rg * 0.9));
      var pBoost = 0.0;
      if (ptrAmp > 0.01) {
        var dPtr = hypDist(curX[i], curY[i], ptrX, ptrY);
        pBoost = ptrAmp * 1.15 * Math.exp(-1.1 * dPtr * dPtr);
      }
      nutr[i] = Math.max(
        0.10,
        (0.52 + 1.02 * vacuum[i] + wave + pBoost) * (1.0 - 0.56 * fatigue[i])
      );
    }

    // 4. Per-core Kirchhoff shuttle-streaming & Tero-Nakagaki dendritic adaptation
    for (var c = 0; c < K; c++) {
      var mc = mass[c];
      var dc = cond[c];
      var rcArr = reachBuf[c];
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

      // 12 Jacobi sweeps on 60x60 SPD Kirchhoff Laplacian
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

      // Update geodesic bridge conductances (non-MST cycle chords smoothly resorb so 3-, 4-, and n-cycles never form holes)
      var mstC = inMstBuf[c];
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

        var isChord = mstC[ed] ? 0.0 : 1.0;
        var edgeFat = 0.5 * (fatigue[eu] + fatigue[ev]);
        var rivalEdge =
          r1[eu] * rr1[eu] + r1[ev] * rr1[ev] + r2[eu] * rr2[eu] + r2[ev] * rr2[ev];
        var vacBonus =
          maxM > 0.12 && rivalEdge < 0.16
            ? 0.28 * Math.max(vacuum[eu], vacuum[ev]) * (0.045 + dc[ed])
            : 0.0;
        var growth = (reinforce + vacBonus) * (1.0 - 0.84 * isChord);
        var bridgeCost =
          (0.27 + 0.21 * ln + 0.54 * edgeFat + 2.95 * isChord + 1.65 * rivalEdge) * dc[ed];

        nextCondBuf[ed] = Math.max(0.0, dc[ed] + dt * (growth - bridgeCost));
      }

      for (var n5 = 0; n5 < N; n5++) {
        incDBuf[n5] = 0.0;
        incFluxBuf[n5] = 0.0;
      }
      for (var ed2 = 0; ed2 < M; ed2++) {
        dc[ed2] = nextCondBuf[ed2];
        var u2 = edgeU[ed2];
        var v2 = edgeV[ed2];
        var fl2 = Math.abs((dc[ed2] * (pBuf[u2] - pBuf[v2])) / edgeLen[ed2]);
        incDBuf[u2] += dc[ed2];
        incDBuf[v2] += dc[ed2];
        incFluxBuf[u2] += fl2;
        incFluxBuf[v2] += fl2;
      }

      // Update somatic spore masses (disconnected pockets rapidly resorb into the connected tree)
      for (var n6 = 0; n6 < N; n6++) {
        var nb6 = adj[n6];
        var rivalN = 0.0;
        var sprout = 0.0;
        for (var s = 0; s < nb6.length; s++) {
          var nbIdx = nb6[s].to;
          rivalN += r1[nbIdx] * rr1[nbIdx] + r2[nbIdx] * rr2[nbIdx];
          sprout += dc[nb6[s].e] * mc[nbIdx] * rcArr[nbIdx];
        }
        var rivalTot =
          (r1[n6] * rr1[n6] + r2[n6] * rr2[n6] + 0.22 * rivalN) *
          (1.0 - 0.30 * fatigue[n6]);
        var bridgedFactor = (1.0 - Math.exp(-incDBuf[n6] / 0.12)) * rcArr[n6];
        var isolationCost = 2.40 * (1.0 - bridgedFactor) * mc[n6];
        var gain = (0.58 * bridgedFactor * mc[n6] + 0.35 * sprout + 0.35 * incFluxBuf[n6]) * nutr[n6];
        var holdingCost = (0.24 + 0.60 * fatigue[n6] + 2.10 * rivalTot + 0.90 * mc[n6]) * mc[n6];
        mc[n6] = Math.max(0.0, mc[n6] + dt * (gain - holdingCost - isolationCost));
      }
    }

    // 5. Accrue & recover conformational holding fatigue h_i(t)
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

    // 6. Project onto each core's active metabolic budget B_k(t)
    projectBudgets();
  }

  // Warm-start 300 steps (~15s simulated foraging) so frame 0 opens densely packed and interlocked
  for (var warm = 0; warm < 300; warm++) {
    stepDynamics(0.05);
  }

  // --- 3. WebGL Hyperbolic Metaball & Geodesic Saddle-Bridge Shader ---
  // Uniform vector count: 60 + 72 + 72 + 3 = 207 vec4s (< 224 WebGL1 hardware floor)
  var vsSrc =
    "attribute vec2 a_pos;" +
    "varying vec2 v_p;" +
    "void main() {" +
    "  v_p = vec2(a_pos.x, -a_pos.y) * 1.03;" +
    "  gl_Position = vec4(a_pos, 0.0, 1.0);" +
    "}";

  var fsSrc =
    "precision highp float;" +
    "varying vec2 v_p;" +
    "uniform vec4 u_nodes[60];" +
    "uniform vec4 u_segA[78];" +
    "uniform vec4 u_segB[78];" +
    "uniform vec4 u_ink;" +
    "uniform vec4 u_ptr;" + // xy: pointer in disk, z: pointer energy amp, w: time
    "uniform vec2 u_view;" + // x: pixel AA scale, y: unused
    "float hypDist(vec2 u, float u2, vec2 q) {" +
    "  float q2 = dot(q, q);" +
    "  vec2 diff = u - q;" +
    "  float delta = 2.0 * dot(diff, diff) / max(0.0001, (1.0 - u2) * (1.0 - q2));" +
    "  return log(1.0 + delta + sqrt(delta * (delta + 2.0)));" +
    "}" +
    "void main() {" +
    "  float u2 = dot(v_p, v_p);" +
    "  if (u2 >= 0.96) {" +
    "    gl_FragColor = vec4(0.0);" +
    "    return;" +
    "  }" +
    "  vec2 u = v_p;" +
    "  float r = sqrt(u2);" +
    "  float ks = 24.5;" +
    "  vec3 sumCore = vec3(0.000001);" +
    "  for (int i = 0; i < 60; i++) {" +
    "    vec4 nd = u_nodes[i];" +
    "    if (nd.z > 0.002) {" +
    "      float cIdx = floor(nd.w * 0.25);" +
    "      float amp = nd.w - cIdx * 4.0;" +
    "      float dh = hypDist(u, u2, nd.xy);" +
    "      float term = amp * exp(clamp(ks * (nd.z - dh), -20.0, 11.0));" +
    "      if (cIdx < 0.5) sumCore.x += term;" +
    "      else if (cIdx < 1.5) sumCore.y += term;" +
    "      else sumCore.z += term;" +
    "    }" +
    "  }" +
    "  for (int j = 0; j < 78; j++) {" +
    "    vec4 sb = u_segB[j];" +
    "    if (sb.w > 0.002) {" +
    "      vec4 sa = u_segA[j];" +
    "      vec2 z = sa.xy;" +
    "      vec2 v = sa.zw;" +
    "      vec2 num = u - z;" +
    "      vec2 den = vec2(1.0 - (z.x * u.x + z.y * u.y), z.y * u.x - z.x * u.y);" +
    "      float den2 = max(0.0001, dot(den, den));" +
    "      vec2 w = vec2(num.x * den.x + num.y * den.y, num.y * den.x - num.x * den.y) / den2;" +
    "      float w2 = min(0.985, dot(w, w));" +
    "      float tp = clamp(dot(w, v) * sb.x, 0.0, 1.0);" +
    "      vec2 q = v * tp;" +
    "      float dh = hypDist(w, w2, q);" +
    "      float term = 0.94 * sb.w * exp(clamp(ks * (sb.y - dh), -20.0, 11.0));" +
    "      if (sb.z < 0.5) sumCore.x += term;" +
    "      else if (sb.z < 1.5) sumCore.y += term;" +
    "      else sumCore.z += term;" +
    "    }" +
    "  }" +
    "  vec3 phi = log(sumCore) / ks;" +
    "  float p1 = max(phi.x, max(phi.y, phi.z));" +
    "  float p3 = min(phi.x, min(phi.y, phi.z));" +
    "  float p2 = (phi.x + phi.y + phi.z) - p1 - p3;" +
    "  float dChan = 0.072;" +
    "  float bx = 28.0 * (p2 + dChan);" +
    "  float channelRepel = (bx > 16.0 ? bx : log(1.0 + exp(max(-18.0, bx)))) / 28.0;" +
    "  float field = p1 - channelRepel;" +
    "  float aa = u_view.x * (2.2 / max(0.16, 1.0 - u2));" +
    "  float rim = smoothstep(0.975, 0.87, r);" +
    "  float wash = mix(0.24, 1.0, smoothstep(0.94, 0.28, r));" +
    "  if (u_ptr.z > 0.01) {" +
    "    float dPtr = length(u - u_ptr.xy);" +
    "    wash = min(1.08, wash + 0.38 * u_ptr.z * exp(-4.5 * dPtr * dPtr));" +
    "  }" +
    "  float silhouette = smoothstep(-aa, aa, field) * rim * wash;" +
    "  if (silhouette <= 0.001) {" +
    "    gl_FragColor = vec4(0.0);" +
    "    return;" +
    "  }" +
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
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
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

  var uNodesLoc = gl.getUniformLocation(prog, "u_nodes[0]");
  var uSegALoc = gl.getUniformLocation(prog, "u_segA[0]");
  var uSegBLoc = gl.getUniformLocation(prog, "u_segB[0]");
  var uInkLoc = gl.getUniformLocation(prog, "u_ink");
  var uPtrLoc = gl.getUniformLocation(prog, "u_ptr");
  var uViewLoc = gl.getUniformLocation(prog, "u_view");

  var nodeUniforms = new Float32Array(N * 4);
  var segAUniforms = new Float32Array(MAX_BRIDGES * 4);
  var segBUniforms = new Float32Array(MAX_BRIDGES * 4);
  var pullTmp = new Float32Array(2);

  var edgeRanks = [];
  for (var erIdx = 0; erIdx < M; erIdx++) {
    edgeRanks.push({ ei: erIdx, k: 0, val: 0.0 });
  }

  function smooth01(x) {
    var c = x < 0.0 ? 0.0 : x > 1.0 ? 1.0 : x;
    return c * c * (3.0 - 2.0 * c);
  }

  var mobX = 0.0;
  var mobY = 0.0;
  var targetMobX = 0.0;
  var targetMobY = 0.0;
  var wallTime = 0.0;

  function packUniforms(t) {
    var driftTheta = 0.016 * t;
    var cosT = Math.cos(driftTheta);
    var sinT = Math.sin(driftTheta);
    var ax = 0.032 * Math.cos(t * 0.070) + mobX;
    var ay = 0.032 * Math.sin(t * 0.055) + mobY;

    for (var i = 0; i < N; i++) {
      mobiusTransform(baseX[i], baseY[i], cosT, sinT, ax, ay, curX, curY, i);
      for (var rc = 0; rc < K; rc++) {
        tipAmpFloor[rc][i] = 0.0;
        tipRadFloor[rc][i] = 0.0;
      }
    }

    computeReachability();

    // Score & rank geodesic bridges
    for (var e = 0; e < M; e++) {
      var eu = edgeU[e];
      var ev = edgeV[e];
      var bestK = 0;
      var bestScore = -1.0;
      for (var ek = 0; ek < K; ek++) {
        var anchorM = smooth01((Math.max(mass[ek][eu], mass[ek][ev]) - 0.075) / 0.12);
        var reachE = Math.max(reachBuf[ek][eu], reachBuf[ek][ev]);
        var effD = cond[ek][e] * anchorM * reachE;
        if (effD > bestScore) {
          bestScore = effD;
          bestK = ek;
        }
      }
      edgeRanks[e].ei = e;
      edgeRanks[e].k = bestK;
      edgeRanks[e].val = bestScore;
    }

    edgeRanks.sort(function (a, b) {
      return b.val - a.val;
    });

    // Pack top 72 active hyperbolic geodesic bridges & enforce rounded hyaline caps at every tip
    for (var j = 0; j < MAX_BRIDGES; j++) {
      var ob = j * 4;
      var item = edgeRanks[j];
      var eAmp = smooth01((item.val - 0.045) / 0.11);
      if (eAmp > 0.002) {
        var ei2 = item.ei;
        var uIdx = edgeU[ei2];
        var vIdx = edgeV[ei2];
        var ux = curX[uIdx];
        var uy = curY[uIdx];
        var vx = curX[vIdx];
        var vy = curY[vIdx];
        mobiusPullback(vx, vy, ux, uy, pullTmp);
        var wx = pullTmp[0];
        var wy = pullTmp[1];
        var invV2 = 1.0 / Math.max(1e-5, wx * wx + wy * wy);
        var rMid2 = 0.25 * ((ux + vx) * (ux + vx) + (uy + vy) * (uy + vy));
        var waist = (0.058 + 0.038 * Math.min(1.15, item.val)) * (1.0 + 0.34 * rMid2);

        segAUniforms[ob] = ux;
        segAUniforms[ob + 1] = uy;
        segAUniforms[ob + 2] = wx;
        segAUniforms[ob + 3] = wy;

        segBUniforms[ob] = invV2;
        segBUniforms[ob + 1] = waist;
        segBUniforms[ob + 2] = item.k;
        segBUniforms[ob + 3] = eAmp;

        var capRad = waist * 1.28;
        if (eAmp > tipAmpFloor[item.k][uIdx]) tipAmpFloor[item.k][uIdx] = eAmp;
        if (eAmp > tipAmpFloor[item.k][vIdx]) tipAmpFloor[item.k][vIdx] = eAmp;
        if (capRad > tipRadFloor[item.k][uIdx]) tipRadFloor[item.k][uIdx] = capRad;
        if (capRad > tipRadFloor[item.k][vIdx]) tipRadFloor[item.k][vIdx] = capRad;
      } else {
        segAUniforms[ob] = 0.0;
        segAUniforms[ob + 1] = 0.0;
        segAUniforms[ob + 2] = 0.0;
        segAUniforms[ob + 3] = 0.0;
        segBUniforms[ob] = 1.0;
        segBUniforms[ob + 1] = 0.0;
        segBUniforms[ob + 2] = 0.0;
        segBUniforms[ob + 3] = 0.0;
      }
    }

    // Pack all 60 lattice vertices (strictly tied to active tree bridges so zero orphan dots float)
    for (var n = 0; n < N; n++) {
      var o = n * 4;
      var ck = 0;
      var bestNodeAmp = -1.0;
      for (var nk = 0; nk < K; nk++) {
        var mAmp = smooth01((mass[nk][n] - 0.05) / 0.13) * reachBuf[nk][n];
        var candAmp = n === coreRoots[nk] ? mAmp : tipAmpFloor[nk][n];
        if (candAmp > bestNodeAmp) {
          bestNodeAmp = candAmp;
          ck = nk;
        }
      }

      if (bestNodeAmp > 0.002) {
        var r2 = curX[n] * curX[n] + curY[n] * curY[n];
        var mv = mass[ck][n];
        var baseRad = (0.112 + 0.054 * Math.min(1.15, mv)) * (1.0 + 0.36 * r2);
        var rad = Math.max(baseRad, tipRadFloor[ck][n]);
        nodeUniforms[o] = curX[n];
        nodeUniforms[o + 1] = curY[n];
        nodeUniforms[o + 2] = rad;
        nodeUniforms[o + 3] = ck * 4.0 + bestNodeAmp;
      } else {
        nodeUniforms[o] = 0.0;
        nodeUniforms[o + 1] = 0.0;
        nodeUniforms[o + 2] = 0.0;
        nodeUniforms[o + 3] = 0.0;
      }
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
    gl.uniform4fv(uNodesLoc, nodeUniforms);
    gl.uniform4fv(uSegALoc, segAUniforms);
    gl.uniform4fv(uSegBLoc, segBUniforms);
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
    geometry: "Poincare disk model of H^2 — 60-vertex, 162-edge 4-shell quasi-{3,7} hyperbolic lattice",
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

    stepDynamics(dt * 0.88);
    renderAt(wallTime);
  }
  requestAnimationFrame(loop);
})();
