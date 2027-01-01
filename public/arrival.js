(() => {
  // Use the same reading order as the site's navigation, including history traversal.
  function setDirection() {
    const source = window.navigation?.activation?.from?.url;
    const root = document.documentElement;
    delete root.dataset.arrival;
    if (!source) return;
    const route = (url) => new URL(url).pathname.replace("/index.html", "/");
    const order = [
      "/",
      "/observe.html",
      "/trajectories.html",
      "/research.html",
      "/lab.html",
      "/reproducibility.html",
      "/guide.html",
    ];
    const from = order.indexOf(route(source));
    const to = order.indexOf(route(location.href));
    if (from === 0 && to === 1) root.dataset.arrival = "dive";
    else if (from > to) root.dataset.arrival = "back";
  }
  setDirection();
  window.addEventListener("pagereveal", setDirection);
})();
// Isolate the image from the page chrome while the camera moves into Observe.
// Native navigation still works when cross-document transitions are unavailable.
window.addEventListener("pageswap", (event) => {
  const target = event.activation?.entry?.url;
  const source = document.querySelector(".hero-render");
  if (
    !event.viewTransition ||
    !source ||
    !target ||
    new URL(target).pathname !== "/observe.html"
  )
    return;
  source.style.viewTransitionName = "sky";
  event.viewTransition.finished.finally(() =>
    source.style.removeProperty("view-transition-name"),
  );
});
