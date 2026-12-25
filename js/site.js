(async () => {
  const note = t => document.getElementById("site").textContent = t;
  if (!db) return note("This website is not connected yet.");
  const slug = location.pathname.split("/").filter(Boolean)[1] || "";
  const { data: w, error } = await db.rpc("get_wedding", { wanted: slug });
  if (error) return note("Something went wrong. Please try again shortly.");
  if (!w) return note("This wedding website isn’t available.");
  const d = w.data;
  const [main, storyUrl, ...extras] = await Promise.all([d.main, d.storyPhoto, ...(d.extras || [])].map(photoUrl));
  document.title = `${d.p1} & ${d.p2}’s WedSite`;
  document.getElementById("site").innerHTML = renderWedding({ ...d, storyUrl }, w.design, main, extras);
  if (w.deluxe) document.querySelector("#site .w").classList.add("deluxe");
  rsvpForm(slug, d, w.full);
  if (w.full) await showPosts(slug);
})();
