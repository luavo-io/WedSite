const say = t => $("msg").textContent = t;
const make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
let data;
async function act(fn, args) { const { error } = await db.rpc(fn, args); if (error) say(error.message); else load(); }
function customers() {
  const q = $("search").value.toLowerCase();
  $("customers").replaceChildren(...data.customers.filter(c => `${c.email} ${c.full_name || ""} ${c.couple || ""} ${c.slug || ""}`.toLowerCase().includes(q)).map(c => {
    const d = make("div", "", "card"), b = make("button", c.disabled ? "Enable" : "Disable", "btn");
    d.append(make("h3", c.full_name || c.email), make("p", `${c.email} · ${cap(c.package) || "No package"} · ${c.published ? "Published" : c.started ? "Draft" : "Not started"}${c.disabled ? " · DISABLED" : ""}`));
    if (c.published) { const a = make("a", "View website"); a.href = "/wedding/" + c.slug; d.append(a, make("br")); }
    b.onclick = () => act("admin_set_disabled", { uid: c.id, off: !c.disabled }); d.append(b);
    if (c.couple) d.querySelector("h3").after(make("p", "Couple: " + c.couple));
    if (c.package || c.held_package) {
      const off = !!c.package, label = off ? "Remove package" : "Restore " + cap(c.held_package) + " package";
      const pb = make("button", label, "btn alt");
      pb.onclick = () => {
        if (pb.textContent === label) return pb.textContent = "Tap again to confirm";
        act("admin_set_package_off", { uid: c.id, off });
      };
      d.append(pb);
    }
    const rank = id => data.packages.find(p => p.id === id)?.rank || 0;
    const higher = data.packages.filter(p => p.rank > rank(c.package || c.held_package));
    if (higher.length) {
      const label = make("label", "Upgrade for free"), s = make("select");
      s.append(new Option("Choose a package", ""), ...higher.map(p => new Option(p.name, p.id)));
      const ub = make("button", "Give free upgrade", "btn alt");
      s.onchange = () => ub.textContent = "Give free upgrade";
      ub.onclick = () => {
        if (!s.value) return say("Choose a package first.");
        if (ub.textContent === "Give free upgrade") return ub.textContent = "Tap again to confirm";
        act("admin_upgrade", { uid: c.id, pack: s.value });
      };
      label.append(s); d.append(label, ub);
    }
    const mine = data.orders.filter(o => o.user_id === c.id), history = make("details"), list = make("ul");
    history.append(make("summary", `Order history (${mine.length})`), list);
    list.append(...mine.map(o => make("li", `${new Date(o.created_at).toLocaleDateString("en-GB")} · ${cap(o.package)} · ${o.amount_pence ? money(o.amount_pence) : "Free"}${o.is_test ? " · Test" : ""}`)));
    d.append(history);
    return d;
  }));
}
async function load() {
  if (!db) return say("Not connected.");
  const r = await db.rpc("admin_data");
  if (r.error) return say(r.error.message === "Not authorised" ? "Not authorised. Log in with your admin account." : r.error.message);
  data = r.data; say(""); $("tools").hidden = false;
  const c = data.customers, live = c.filter(x => x.published).length;
  $("stats").textContent = `${c.length} customers · ${c.filter(x => x.started).length} websites · ${live} published · ${c.filter(x => x.started && !x.published).length} unpublished · ${data.packages.map(p => p.name + ": " + c.filter(x => x.package === p.id).length).join(" · ")} · ${data.orders.filter(o => !o.is_test && o.amount_pence).length} paid orders, ${money(data.orders.filter(o => !o.is_test).reduce((t, o) => t + o.amount_pence, 0))} revenue · ${data.orders.filter(o => o.is_test).length} test orders`;
  $("prices").replaceChildren(...data.packages.map(p => {
    const label = make("label", p.name + " price (£)"), i = make("input"); i.type = "number"; i.min = 0; i.step = "0.01"; i.value = p.price_pence / 100;
    i.onchange = () => act("admin_set_price", { pack: p.id, pence: Math.round(i.value * 100) }); label.append(i); return label;
  }));
  const fill = (id, rows) => $(id).replaceChildren(...rows.map(t => make("li", t)));
  const day = v => new Date(v).toLocaleDateString("en-GB");
  fill("orders", data.orders.slice(0, 30).map(o => `${day(o.created_at)} ${o.is_test ? "Test: " : ""}${cap(o.package)} ${money(o.amount_pence)} ${c.find(x => x.id === o.user_id)?.email || ""}`));
  fill("enquiries", data.enquiries.map(e => `${day(e.created_at)} ${e.name || ""} <${e.email}>: ${e.message}`));
  fill("emails", data.emails.map(e => `${day(e.created_at)} ${cap(e.kind)}: ${cap(e.status)}`));
  customers();
}
$("search").oninput = () => data && customers();
load();
