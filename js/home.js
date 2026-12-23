getPackages().then(list => {
  if (!list.length) return;
  $("from").textContent = money(Math.min(...list.map(p => p.price_pence)));
  $("prices").replaceChildren(...list.map(p => {
    const d = document.createElement("div"); d.className = "card";
    d.innerHTML = '<h3></h3><p class="price"></p><p>One-off payment</p><a class="btn" href="account.html">Create your website</a>';
    d.querySelector("h3").textContent = p.name;
    d.querySelector(".price").textContent = money(p.price_pence);
    return d;
  }));
});
