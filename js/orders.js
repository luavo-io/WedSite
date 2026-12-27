loadMine().then(async () => {
  const { data, error } = await db.from("orders").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  $("msg").textContent = data.length ? "" : "You have no orders yet.";
  $("list").replaceChildren(...data.map(o => {
    const card = document.createElement("div"), h = document.createElement("h3"), p = document.createElement("p");
    card.className = "card";
    h.textContent = `${cap(o.package)} package`;
    p.textContent = `${money(o.amount_pence)} · ${new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}${o.is_test ? " · Test order" : ""}`;
    card.append(h, p);
    return card;
  }));
}).catch(e => $("msg").textContent = e.message);
