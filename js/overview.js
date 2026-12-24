(async () => {
  if (!db || !(await db.auth.getSession()).data.session) return;
  const mine = await loadMine();
  if (!mine.pack) return;
  const date = mine.data.date;
  $("days").textContent = date ? Math.max(0, Math.ceil((new Date(date + "T00:00") - new Date()) / 864e5)) + " days" : "Add your date";
  const [g, p] = await Promise.all([db.from("guests").select("name,status,replied_at"), db.from("posts").select("name,kind,status,created_at")]);
  if (g.error) return $("counts").textContent = g.error.message;
  const n = s => g.data.filter(x => x.status === s).length, total = g.data.length || 1;
  const a = n("attending") / total * 100, d = a + n("declining") / total * 100;
  if (g.data.length) $("donut").style.background = `conic-gradient(#1f4d3d 0 ${a}%,#b8965a ${a}% ${d}%,#e5e1da ${d}%)`;
  $("counts").textContent = `${n("attending")} attending · ${n("declining")} declining · ${n("awaiting")} awaiting`;
  const list = (id, items, empty) => $(id).replaceChildren(...(items.length ? items : [empty]).map(t => { const li = document.createElement("li"); li.textContent = t; return li; }));
  list("waiting", g.data.filter(x => x.status === "awaiting").slice(0, 8).map(x => x.name), "Nobody outstanding");
  list("recent", [
    ...g.data.filter(x => x.replied_at).map(x => [x.replied_at, `${x.name} is ${x.status}`]),
    ...(p.data || []).map(x => [x.created_at, `New ${x.kind} from ${x.name || "a guest"}${x.status === "pending" ? " to review" : ""}`])
  ].sort((x, y) => y[0].localeCompare(x[0])).slice(0, 5).map(x => x[1]), "No activity yet");
})().catch(e => $("counts").textContent = e.message);
