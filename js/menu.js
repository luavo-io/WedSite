(async () => {
  if (!db) return;
  const { data: s } = await db.auth.getSession();
  const page = location.pathname.split("/").pop().replace(".html", "");
  const current = () => location.hash.slice(1) || (page === "manage" ? "meals" : "overview");
  const sections = () => {
    document.querySelectorAll("[data-sec]").forEach(e => e.classList.toggle("on", e.dataset.sec.split(" ").includes(current())));
    document.body.className = "sec-" + current();
    document.querySelectorAll(".drawer a").forEach(a => {
      const [p, h] = a.getAttribute("href").split("#");
      const here = p === page + ".html" && (!h && page !== "dashboard" || (h || "overview") === current());
      here ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
  };
  sections(); addEventListener("hashchange", sections);
  if (!s.session) return;
  const { data: p } = await db.from("profiles").select("package").single();
  const pack = p?.package;
  const items = [["Overview", "dashboard.html"], ["Website", "dashboard.html#website"], ["Edit details", "create-wedding.html"], ["Guests", "guests.html"],
    ...(pack === "premium" || pack === "deluxe" ? [["Meals", "manage.html#meals"], ["Photos", "manage.html#photos"], ["Guestbook", "manage.html#guestbook"]] : []),
    ...(pack === "deluxe" ? [["Seating plan", "manage.html#seating"]] : []), ...(pack === "premium" || pack === "deluxe" ? [["Gifts and extras", "extras.html"]] : []), ["Emails", "notifications.html"], ["Help", "support.html"], ["Account", "account.html"],
    ...(pack !== "deluxe" ? [["★ Upgrade", "checkout.html"]] : [])];
  const drawer = document.createElement("aside"), button = document.createElement("button");
  drawer.className = "drawer";
  drawer.innerHTML = items.map(([n, h]) => `<a href="${h}">${n}</a>`).join("");
  button.type = "button"; button.className = "tab burger"; button.textContent = "☰ Menu";
  const set = open => { drawer.classList.toggle("open", open); button.setAttribute("aria-expanded", open); };
  button.onclick = e => { e.stopPropagation(); set(!drawer.classList.contains("open")); };
  document.addEventListener("click", e => { if (!drawer.contains(e.target) || e.target.closest("a")) set(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
  const nav = document.querySelector("nav");
  nav.replaceChildren(button, nav.querySelector(".logo"));
  document.body.append(drawer); set(false); sections();
})();
