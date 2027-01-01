/** The masthead stays put during a page transition. Tilt only the orbital ring. */
export function initEntrances() {
  const header = document.querySelector(".site-header");
  const links = [...header.querySelectorAll(".site-nav a")];
  function aim(event) {
    const index = links.indexOf(event.target.closest(".site-nav a"));
    if (index < 0) header.style.removeProperty("--orbit");
    else header.style.setProperty("--orbit", (index - 1.5) * 16 + "deg");
  }
  header.addEventListener("pointerover", aim);
  header.addEventListener("focusin", aim);
  for (const name of ["pointerleave", "focusout", "click"]) {
    header.addEventListener(name, () => header.style.removeProperty("--orbit"));
  }
}
