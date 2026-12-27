let all = [], full = false;
const say = t => $("msg").textContent = t;
const shown = () => all.filter(g => (!$("filter").value || g.status === $("filter").value) && `${g.name} ${g.email || ""} ${g.plus_one || ""}`.toLowerCase().includes($("search").value.toLowerCase()));
const details = g => [g.email, g.plus_one && "Plus-one: " + g.plus_one, g.children && "Children: " + g.children,
  full && g.meal && "Meal: " + g.meal, full && g.plus_meal && "Plus-one meal: " + g.plus_meal, full && g.dietary && "Dietary: " + g.dietary, g.message && "Message: " + g.message].filter(Boolean);
function draw() {
  const n = s => all.filter(g => g.status === s).length;
  const people = all.filter(g => g.status === "attending").reduce((t, g) => t + (g.plus_one ? 2 : 1), 0);
  $("stats").textContent = `${n("attending") + n("declining")} replies · ${n("attending")} attending (${people} with plus-ones, children extra) · ${n("declining")} declining · ${n("awaiting")} awaiting`;
  $("list").replaceChildren(...shown().map(g => {
    const card = document.createElement("div"); card.className = "card";
    const h = document.createElement("h3"); h.textContent = `${g.name} (${cap(g.status)})`; card.append(h);
    details(g).forEach(t => { const p = document.createElement("p"); p.textContent = t; card.append(p); });
    const b = document.createElement("button"); b.className = "btn"; b.textContent = "Remove";
    b.onclick = async () => {
      if (b.textContent === "Remove") return b.textContent = "Tap again to remove";
      const { error } = await db.from("guests").delete().eq("id", g.id);
      if (error) say(error.message); else load();
    };
    card.append(b); return card;
  }));
}
async function load() {
  const { data, error } = await db.from("guests").select("*").order("name");
  if (error) return say(error.message);
  all = data; say(""); draw();
}
loadMine().then(m => {
  if (!m.pack) return say("Choose a package on your account page first.");
  full = m.pack !== "essential";
  $("tools").hidden = false;
  $("search").oninput = $("filter").onchange = draw;
  $("add").onsubmit = async e => {
    e.preventDefault();
    const { error } = await db.from("guests").insert({ name: $("guest").value.trim() });
    if (error) return say(error.message);
    $("guest").value = ""; load();
  };
  $("export").onclick = () => {
    const cell = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    const cols = ["name", "status", "email", "plus_one", "children", ...(full ? ["meal", "plus_meal", "dietary"] : []), "message"];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + [cols, ...shown().map(g => cols.map(c => g[c]))].map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = "guest-list.csv"; a.click();
  };
  load();
}).catch(e => say(e.message));
