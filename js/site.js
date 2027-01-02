(async () => {
  const note = t => document.getElementById("site").textContent = t;
  if (!db) return note("This website is not connected yet.");
  const slug = location.pathname.split("/").filter(Boolean)[1] || "";
  const { data: w, error } = await db.rpc("get_wedding", { wanted: slug });
  if (error) return note("Something went wrong. Please try again shortly.");
  if (!w) return note("This wedding website isn’t available.");
  const d = w.data;
  const [main, storyUrl, ...extras] = await Promise.all([d.main, d.storyPhoto, ...(d.extras || [])].map(photoUrl));
  document.title = `${d.p1} & ${d.p2}’s WedHub`;
  document.getElementById("site").innerHTML = renderWedding({ ...d, storyUrl }, w.design, main, extras);
  if (w.deluxe) document.querySelector("#site .w").classList.add("deluxe");
  rsvpForm(slug, d, w.full);
  const form = document.getElementById("rsvp");
  if (form) {
    const label = form.querySelector("h2").textContent === "RSVP" ? "RSVP now ↓" : "RSVP and choose your meal ↓";
    const make = cls => { const a = document.createElement("a"); a.className = cls; a.href = "#rsvp"; a.textContent = label; return a; };
    const note = document.createElement("p"), float = make("float");
    note.className = "jumpnote"; note.textContent = "The reply form is at the bottom of this page.";
    const header = document.querySelector("#site header div");
    header.append(make("jump"), note);
    document.body.append(float);
    // Show the floating button only between the top button and the RSVP form.
    const top = header.querySelector(".jump");
    const place = () => float.hidden = top.getBoundingClientRect().bottom > 0 || form.getBoundingClientRect().top < innerHeight;
    addEventListener("scroll", place, { passive: true }); addEventListener("resize", place); place();
  }
  if (w.full) await showPosts(slug);
  const page = document.querySelector("#site .w"), made = document.createElement("p");
  made.className = "made"; made.textContent = "Made with WedHub";
  page.append(made);
  await guestExtras(slug, d, w);
  const links = document.querySelector("#site .wnav");
  if (links) for (const [id, label] of [["guestbook", "Guestbook"], ["rsvp", "RSVP"], ["table", "Find your table"]]) if (document.getElementById(id)) links.insertAdjacentHTML("beforeend", `<a href="#${id}">${label}</a>`);
  document.body.style.background = getComputedStyle(page).backgroundColor;
})();
