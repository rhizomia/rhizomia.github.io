(function () {
  var btn = document.getElementById("theme-toggle");
  if (!btn) return;
  btn.addEventListener("click", function () {
    var root = document.documentElement;
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("rhizomia-theme", next); } catch (e) {}
    var meta = document.getElementById("meta-theme-color");
    if (meta) meta.setAttribute("content", next === "dark" ? "#131619" : "#f6f3eb");
  });
})();
