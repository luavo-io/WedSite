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
        if (!$("agree").checked) { $("agreemsg").textContent = "Please tick the box to agree before paying."; return; }
        $("agreemsg").textContent = "";
        $("pay").disabled = true; say("Opening secure payment…");
        try {
          const { data } = await db.auth.getSession();
          const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + data.session.access_token }, body: JSON.stringify({ package: p.id }) });
          const out = await res.json();
          if (!res.ok) throw new Error(out.error);
          location.href = out.url;
        } catch (e) { say(e.message || "Payment could not start."); $("pay").disabled = false; }
      };
    };
    card.append(el("h3", p.name), el("p", money(p.price_pence), "price"), list, b);
    return card;
  }));
  $("orders").replaceChildren(...(orders.data || []).map(o => el("li", `${o.is_test ? "TEST: " : ""}${o.package}, ${money(o.amount_pence)}, ${new Date(o.created_at).toLocaleDateString("en-GB")}`)));
}
// After Stripe returns, wait for the server to confirm before saying it worked.
const paid = new URLSearchParams(location.search).get("paid");
async function confirmPayment(tries) {
  const m = await loadMine();
  if (m.pack === paid) { say(""); $("done").hidden = false; return show(); }
  if (!tries) return say("Your payment is still being confirmed. Refresh in a minute, and contact us if it doesn’t appear. Please don’t pay again.");
  setTimeout(() => confirmPayment(tries - 1).catch(e => say(e.message)), 2000);
}
show().then(() => { say(paid ? "Confirming your payment…" : ""); if (paid) return confirmPayment(10); }).catch(e => say(e.message));
