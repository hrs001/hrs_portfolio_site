(function () {
  var STORAGE_KEY = "hrs-portfolio-theme";
  var mode = null;
  try {
    mode = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    /* noop */
  }
  if (mode !== "light" && mode !== "dark") {
    try {
      mode = sessionStorage.getItem(STORAGE_KEY);
    } catch (e2) {
      /* noop */
    }
  }
  if (mode === "dark") {
    document.documentElement.classList.add("dark");
    document.documentElement.dataset.theme = "dark";
  } else {
    document.documentElement.dataset.theme = "light";
  }
})();