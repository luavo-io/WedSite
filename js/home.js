document.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
  const g = b.dataset.g;
  document.querySelectorAll(`[data-g="${g}"]`).forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
  document.querySelectorAll(`[data-p="${g}"]`).forEach((p, i) => p.hidden = i != b.dataset.i);
});
const days = Math.max(0, Math.ceil((new Date("2027-08-14T00:00") - new Date()) / 864e5));
document.querySelectorAll(".days").forEach(e => e.textContent = days);
getPackages().then(list => {
  if (!list.length) return;
  $("from").textContent = money(Math.min(...list.map(p => p.price_pence)));
  list.forEach(p => { const th = document.getElementById("th-" + p.id); if (th) th.textContent = `${p.name} ${money(p.price_pence)}`; });
});
