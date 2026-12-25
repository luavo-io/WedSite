const say = t => $("msg").textContent = t;
const features = { essential: ["Wedding website and countdown", "RSVP form and guest list", "Unique link and QR code"], premium: ["Everything in Essential", "Meals and dietary needs", "Photos, guestbook and gift list"], deluxe: ["Everything in Premium", "Seating plan", "Welcome message and extra pages"] };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
async function show() {
  const m = await loadMine(), packs = await getPackages();
  const orders = await db.from("orders").select("*").order("created_at", { ascending: false });
  const current = packs.find(p => p.id === m.pack);
  $("plans").replaceChildren(...packs.map(p => {
    const card = el("div", "", "card plan"), list = el("ul"), b = el("button", p.id === m.pack ? "Your package" : current && p.rank < current.rank ? "Included" : "Select", "btn");
    list.append(...(features[p.id] || []).map(t => el("li", t)));
    b.disabled = !!current && p.rank <= current.rank;
    b.onclick = () => {
      document.querySelectorAll(".plan").forEach(c => c.classList.toggle("chosen", c === card));
      const due = money(Math.max(p.price_pence - (current?.price_pence || 0), 0));
      $("item").textContent = current ? `Upgrade to ${p.name}` : `${p.name} package`;
      $("due").textContent = $("total").textContent = due;
      $("summary").hidden = false; $("summary").scrollIntoView({ behavior: "smooth" });
      $("pay").onclick = async () => {
        $("pay").disabled = true;
        const { error } = await db.rpc("test_checkout", { wanted: p.id });
        $("pay").disabled = false;
        if (error) return say(error.message);
        $("summary").hidden = true; $("done").hidden = false; say("");
        await show(); $("done").scrollIntoView({ behavior: "smooth" });
      };
    };
    card.append(el("h3", p.name), el("p", money(p.price_pence), "price"), list, b);
    return card;
  }));
  $("orders").replaceChildren(...(orders.data || []).map(o => el("li", `TEST: ${o.package}, ${money(o.amount_pence)}, ${new Date(o.created_at).toLocaleDateString("en-GB")}`)));
}
show().then(() => say("")).catch(e => say(e.message));
