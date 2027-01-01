(async () => {
  const page = location.pathname.split("/").pop().replace(".html", "") || "index";
  const dash = ["dashboard", "create-wedding", "wedding", "guests", "manage", "extras", "notifications"].includes(page);
  const current = () => location.hash.slice(1) || (page === "manage" ? "meals" : "overview");
  const mark = () => document.querySelectorAll(".drawer a").forEach(a => {
    const [p, h] = a.getAttribute("href").split("#");
    const here = p === page + ".html" && (!h && page !== "dashboard" || (h || "overview") === current());
    here ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
  const sections = () => {
    if (!dash) return;
    document.querySelectorAll("[data-sec]").forEach(e => e.classList.toggle("on", e.dataset.sec.split(" ").includes(current())));
    document.body.className = "sec-" + current();
    mark();
  };
  sections(); addEventListener("hashchange", sections);
  if (!dash) {
    document.querySelectorAll("footer, .foot").forEach(e => e.remove());
    const f = document.createElement("div");
    f.className = "foot";
    f.innerHTML = '<div class="cols"><div><h3>WedHub</h3><p>Your all-in-one Wedding Website</p></div><div><h3>Explore</h3><a href="index.html">Home</a><a href="index.html#pricing">Packages</a><a href="account.html">My account</a></div><div><h3>Guides</h3><a href="guides.html">All wedding guides</a><a href="rsvp-wording-generator.html">Free RSVP wording tool</a><a href="wedding-rsvp-wording.html">RSVP wording</a><a href="what-to-put-on-a-wedding-website.html">Website checklist</a><a href="online-vs-paper-rsvp.html">Online or paper RSVPs</a></div><div><h3>Help</h3><a href="support.html">Contact us</a><a href="legal.html#privacy">Privacy policy</a><a href="legal.html#terms">Terms and conditions</a></div></div>';
    document.body.append(f);
  }
  const nav = document.querySelector("nav"), logo = nav.querySelector(".logo");
  const link = (text, href, cls) => { const a = document.createElement("a"); a.textContent = text; a.href = href; a.className = cls; return a; };
  const session = db ? (await db.auth.getSession()).data.session : null;
  if (!session) {
    nav.classList.add("ready");
    // Signed-out visitors get a menu too.
    const side = document.createElement("aside"), burger = document.createElement("button");
    side.className = "drawer";
    side.append(...[["Home", "index.html"], ["Example website", "example.html"], ["Packages and prices", "index.html#pricing"], ["Wedding guides", "guides.html"], ["RSVP wording tool", "rsvp-wording-generator.html"], ["Help and contact", "support.html"], ["Log in", "account.html#login"], ["Sign up", "account.html#register"]].map(([n, h]) => link(n, h, "")));
    burger.type = "button"; burger.className = "tab"; burger.textContent = "☰ Menu";
    const show = open => { side.classList.toggle("open", open); burger.setAttribute("aria-expanded", open); };
    burger.onclick = e => { e.stopPropagation(); show(!side.classList.contains("open")); };
    document.addEventListener("click", e => { if (!side.contains(e.target) || e.target.closest("a")) show(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") show(false); });
    nav.className = "bar";
    nav.replaceChildren(burger, logo, page === "index" ? link("Sign up", "account.html#register", "btn") : link("Home", "index.html", "tab"));
    document.body.append(side); show(false);
    db?.auth.onAuthStateChange(event => { if (event === "SIGNED_IN") setTimeout(() => location.reload()); });
    return;
  }
  let items = [["Dashboard", "dashboard.html"], ["My account", "account.html"], ["Package and billing", "checkout.html"], ["Order history", "orders.html"], ["Example website", "example.html"], ["Wedding guides", "guides.html"], ["RSVP wording tool", "rsvp-wording-generator.html"], ["Help", "support.html"]];
  if (dash) {
    const { data } = await db.from("profiles").select("package").single();
    const pack = data?.package, plus = pack === "premium" || pack === "deluxe";
    items = [["Overview", "dashboard.html"], ["Website and QR code", "dashboard.html#website"], ["Edit details", "create-wedding.html"], ["Guests", "guests.html"],
      ...(plus ? [["Meals", "manage.html#meals"], ["Photos and guestbook", "manage.html#photos"], ["Gifts and extras", "extras.html"]] : []),
      ...(pack === "deluxe" ? [["Seating plan", "manage.html#seating"]] : []),
      ["Emails", "notifications.html"]];
  }
  const { data: boss } = await db.rpc("am_admin");
  if (boss) items.push(["Admin", "admin.html"]);
  const drawer = document.createElement("aside"), button = document.createElement("button"), out = document.createElement("button");
  drawer.className = "drawer";
  drawer.append(...items.map(([n, h]) => link(n, h, "")), dash ? link("← Back to my account", "account.html", "back") : out);
  out.type = button.type = "button"; out.textContent = "Log out";
  out.onclick = async () => { await db.auth.signOut(); location.href = "index.html"; };
  button.className = "tab"; button.textContent = "☰ Menu";
  const set = open => { drawer.classList.toggle("open", open); button.setAttribute("aria-expanded", open); };
  button.onclick = e => { e.stopPropagation(); set(!drawer.classList.contains("open")); };
  document.addEventListener("click", e => { if (!drawer.contains(e.target) || e.target.closest("a")) set(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
  nav.className = "bar";
  nav.replaceChildren(button, logo, page === "index" ? document.createElement("span") : link("Home", "index.html", "tab"));
  document.body.append(drawer); set(false); mark();
  nav.classList.add("ready");
})();
