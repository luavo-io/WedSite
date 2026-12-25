loadMine().then(async m => {
  const d = { ...m.data };
  if (m.pack === "essential") { d.extras = []; delete d.gifts; delete d.meals; }
  if (m.pack !== "deluxe") { delete d.welcome; delete d.page1; delete d.page2; }
  if (!ready(d)) { location.href = "create-wedding.html"; return; }
  const [main, storyUrl, ...extras] = await Promise.all([d.main, d.storyPhoto, ...(d.extras || [])].map(photoUrl));
  const draw = design => { $("site").innerHTML = renderWedding({ ...d, storyUrl }, design, main, extras); if (m.pack === "deluxe") $("site").firstElementChild.classList.add("deluxe"); };
  $("design").value = m.design; draw(m.design);
  
  $("design").onchange = async e => {
    draw(e.target.value);
    const { error } = await db.from("weddings").update({ design: e.target.value }).eq("user_id", m.uid);
    $("msg").textContent = error ? error.message : "Design saved";
  };
}).catch(e => $("msg").textContent = e.message);
