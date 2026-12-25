loadMine().then(m => {
  const f = $("form");
  if (!m.pack || m.pack === "essential") return $("msg").textContent = "Extras need Premium or Deluxe.";
  if (m.pack !== "deluxe") $("deluxe").remove();
  for (const el of f.elements) if (el.name) el.value = m.data[el.name] || "";
  f.hidden = false; $("msg").textContent = "";
  f.onsubmit = async e => {
    e.preventDefault();
    Object.assign(m.data, Object.fromEntries(new FormData(f)));
    const { error } = await db.from("weddings").upsert({ user_id: m.uid, data: m.data, design: m.design });
    $("msg").textContent = error ? error.message : "Saved";
  };
}).catch(e => $("msg").textContent = e.message);
