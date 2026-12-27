let m, slug;
const say = t => $("msg").textContent = t;
const check = r => { if (r.error) { say(r.error.message); throw r.error; } return r.data; };
function button(text, fn) { const b = make("button", text, "btn"); b.type = "button"; b.onclick = fn; return b; }
function csv(name, rows) {
  const cell = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const a = make("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" })); a.download = name; a.click();
}
async function load() {
  const guests = check(await db.from("guests").select("*").order("name")).filter(g => g.status === "attending");
  const totals = {};
  guests.flatMap(g => [g.meal, g.plus_meal]).filter(Boolean).forEach(x => totals[x] = (totals[x] || 0) + 1);
  $("totals").replaceChildren(...Object.entries(totals).map(([k, v]) => make("li", `${k}: ${v}`)));
  $("diets").replaceChildren(...guests.filter(g => g.dietary).map(g => make("li", `${g.name}: ${g.dietary}`)));
  $("mealcsv").onclick = () => csv("meals.csv", [["Guest", "Meal", "Plus-one", "Plus-one meal", "Dietary"], ...guests.map(g => [g.name, g.meal, g.plus_one, g.plus_meal, g.dietary])]);

  const posts = check(await db.from("posts").select("*").order("created_at", { ascending: false }));
  $("posts").replaceChildren(...await Promise.all(posts.map(async p => {
    const card = make("div", "", "card");
    card.dataset.kind = p.kind;
    card.append(make("h3", `${p.kind === "photo" ? "Photo" : "Message"} from ${p.name || "a guest"} (${cap(p.status)})`));
    if (p.path) {
      const url = await guestUrl(p.path), img = make("img"); img.src = url; img.alt = "Guest photo"; img.style.maxWidth = "100%";
      const a = make("a", "Download"); a.href = url + "&download="; card.append(img, a);
    }
    card.append(make("p", p.body));
    for (const [label, status] of [["Show publicly", "public"], ["Keep private", "private"], ["Reject", "rejected"]])
      card.append(button(label, async () => { check(await db.from("posts").update({ status }).eq("id", p.id)); load(); }));
    card.append(button("Delete", async e => {
      if (e.target.textContent === "Delete") return e.target.textContent = "Tap again to delete";
      if (p.path) check(await db.storage.from("guest-photos").remove([p.path]));
      check(await db.from("posts").delete().eq("id", p.id)); load();
    }));
    return card;
  })));

  if (m.pack !== "deluxe") return;
  const tables = check(await db.from("seat_tables").select("*").order("created_at"));
  $("plan").replaceChildren(...tables.map(t => {
    const here = guests.filter(g => g.table_id === t.id), card = make("div", "", "card");
    card.append(make("h3", `${t.name} (${here.reduce((n, g) => n + (g.plus_one ? 2 : 1), 0)})`), make("p", here.map(g => g.name + (g.plus_one ? " + " + g.plus_one : "")).join(", ")),
      button("Remove table", async () => { check(await db.from("seat_tables").delete().eq("id", t.id)); load(); }));
    return card;
  }));
  $("assign").replaceChildren(...guests.map(g => {
    const label = make("label", g.name), s = make("select");
    s.append(new Option("No table", ""), ...tables.map(t => new Option(t.name, t.id))); s.value = g.table_id || "";
    s.onchange = async () => { check(await db.from("guests").update({ table_id: s.value || null }).eq("id", g.id)); load(); };
    label.append(s); return label;
  }));
  $("seatcsv").onclick = () => csv("seating.csv", [["Table", "Guest", "Plus-one"], ...guests.map(g => [tables.find(t => t.id === g.table_id)?.name, g.name, g.plus_one])]);
}
loadMine().then(async mine => {
  m = mine;
  if (!m.pack || m.pack === "essential") return say("These features need Premium or Deluxe. You can upgrade on your account page.");
  $("tools").hidden = false; $("seating").hidden = m.pack !== "deluxe";
  slug = check(await db.from("weddings").select("slug").maybeSingle())?.slug;
  if (slug) {
    const url = `${location.origin}/share.html?w=${slug}`, qr = qrcode(0, "M"); qr.addData(url); qr.make();
    $("qr").src = $("qrdl").href = qr.createDataURL(10, 40); $("sharelink").textContent = $("sharelink").href = url;
  } else $("qrbox").hidden = true;
  $("meals").value = m.data.meals || "";
  $("mealform").onsubmit = async e => {
    e.preventDefault(); m.data.meals = $("meals").value;
    check(await db.from("weddings").update({ data: m.data }).eq("user_id", m.uid)); say("Meal choices saved");
  };
  $("addtable").onsubmit = async e => { e.preventDefault(); check(await db.from("seat_tables").insert({ name: $("tname").value })); $("tname").value = ""; load(); };
  await load(); say("");
}).catch(e => say(e.message));
