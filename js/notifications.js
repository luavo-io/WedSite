loadMine().then(async () => {
  const f = $("form"), { data, error } = await db.from("notification_prefs").select("*").maybeSingle();
  if (error) throw error;
  if (data) for (const el of f.elements) if (el.name) el[el.type === "checkbox" ? "checked" : "value"] = data[el.name] ?? "";
  const { data: p } = await db.from("profiles").select("package").single();
  if (p?.package === "essential") for (const n of ["new_photo", "new_message"]) f.elements[n].closest("label").hidden = true;
  f.hidden = false; $("msg").textContent = "";
  f.onsubmit = async e => {
    e.preventDefault();
    const row = {};
    for (const el of f.elements) if (el.name) row[el.name] = el.type === "checkbox" ? el.checked : el.value;
    const r = await db.from("notification_prefs").upsert(row);
    $("msg").textContent = r.error ? r.error.message : "Preferences saved. No emails are sent yet.";
  };
}).catch(e => $("msg").textContent = e.message);
