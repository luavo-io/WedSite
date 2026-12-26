const esc = v => String(v || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const niceDate = v => v ? new Date(v + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
function renderWedding(d, design, main, extras) {
  const nav = [], text = v => v ? `<p class="pre">${esc(v)}</p>` : "";
  const sec = (id, title, body, menu) => { if (!body) return ""; if (menu) nav.push(`<a href="#${id}">${menu}</a>`); return `<section id="${id}"><h2>${title}</h2>${body}</section>`; };
  const lines = v => String(v || "").split("\n").map(x => x.trim()).filter(Boolean);
  const item = (time, what) => `<li>${time ? `<b>${esc(time)}</b>` : ""}${esc(what)}</li>`;
  const times = [d.ceremony && item(d.ceremony, "Ceremony"), d.reception && item(d.reception, "Reception"),
    ...lines(d.schedule).map(l => { const m = l.match(/^(\d[\d:.]*\s?(?:am|pm)?)\s*[-–:]?\s*(.*)$/i); return m ? item(m[1], m[2]) : item("", l); })].filter(Boolean).join("");
  const where = [d.venue, d.address].filter(Boolean).join(", ");
  const left = new Date(d.date + "T00:00") - new Date();
  const count = left > 0 ? `<div class="count">${[["days", 864e5, 1e9], ["hours", 36e5, 24], ["minutes", 6e4, 60]].map(([n, u, m]) => `<div><b>${Math.floor(left / u) % m}</b>${n}</div>`).join("")}</div>` : "";
  const intro = text(d.welcome) + count;
  const body = (intro ? `<section class="intro">${intro}</section>` : "") +
    sec("story", "Our story", d.story || d.storyPhoto ? `<div class="cols">${d.storyPhoto && d.storyUrl ? `<img class="arch" src="${esc(d.storyUrl)}" alt="Our story">` : ""}<div>${text(d.story)}</div></div>` : "", "Our story") +
    sec("day", "The day", (times ? `<ul class="time">${times}</ul>` : "") + (d.dress ? `<p>Dress code: ${esc(d.dress)}</p>` : "") +
      `<p>${esc(where)}<br><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}">Get directions</a></p>`, "The day") +
    sec("menu", "The menu", lines(d.meals).length ? `<div class="cards">${lines(d.meals).map(x => `<div><h3>${esc(x)}</h3></div>`).join("")}</div>` : "", "Menu") +
    sec("photos", "Photos", extras.length ? `<div class="gallery">${extras.map(u => `<img src="${esc(u)}" alt="Wedding photo">`).join("")}</div>` : "", "Photos") +
    sec("gifts", "Gift list", text(d.gifts), "Gifts") +
    sec("info", "Good to know", d.page1 || d.page2 ? `<div class="cards">${[1, 2].filter(i => d["page" + i]).map(i => `<div><h3>${esc(d["title" + i] || "Information")}</h3>${text(d["page" + i])}</div>`).join("")}</div>` : "", "Info") +
    (d.deadline ? `<section class="by"><p>Please reply by ${niceDate(d.deadline)}.</p></section>` : "");
  return `<div class="w w-${design}">${nav.length ? `<div class="navwrap"><nav class="wnav" aria-label="Sections, swipe for more">${nav.join("")}</nav><span class="swipe" aria-hidden="true">Swipe →</span></div>` : ""}
<header${main ? ` class="has-photo" style="background-image:linear-gradient(#0005,#0008),url('${esc(main)}')"` : ""}><div><p>Together with their families</p><h1>${esc(d.p1)} <em>&amp;</em> ${esc(d.p2)}</h1><p>${niceDate(d.date)} · ${esc(d.venue)}</p></div></header>${body}</div>`;
}
// Show "Swipe" while the menu has more links off screen.
if (typeof MutationObserver !== "undefined") {
  const check = () => document.querySelectorAll(".navwrap").forEach(w => { const n = w.firstElementChild; w.classList.toggle("can", n.scrollWidth - n.clientWidth - n.scrollLeft > 4); });
  new MutationObserver(check).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("scroll", check, true); addEventListener("resize", check); addEventListener("load", check); document.fonts?.ready.then(check);
}
