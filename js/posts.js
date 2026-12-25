const guestUrl = async p => (await db.storage.from("guest-photos").createSignedUrl(p, 3600, {})).data?.signedUrl || "";
function make(tag, text, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
async function showPosts(slug) {
  const box = make("div", "", "card rsvp");
  box.id = "guestbook";
  const link = make("a", "Share a photo or message", "btn"); link.href = "/share.html?w=" + encodeURIComponent(slug);
  box.append(make("h2", "Guestbook and photos"), link);
  const { data } = await db.rpc("get_posts", { wanted: slug });
  for (const p of data || []) {
    if (p.kind === "photo") { const i = make("img"); i.src = await guestUrl(p.path); i.alt = p.body || "Guest photo"; box.append(i); }
    box.append(make("p", [p.body, p.name && "— " + p.name].filter(Boolean).join(" "), "post"));
  }
  document.querySelector("#site .w").append(box);
}
