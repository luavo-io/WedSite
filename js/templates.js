const esc = v => String(v || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const niceDate = v => v ? new Date(v + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
function renderWedding(d, design, main, extras) {
  const sec = (title, body) => body ? `<section><h2>${title}</h2><div>${body}</div></section>` : "";
  const line = (label, v) => v ? `<p><strong>${label}</strong> ${esc(v)}</p>` : "";
  const days = Math.ceil((new Date(d.date + "T00:00") - new Date()) / 864e5);
  const where = [d.venue, d.address].filter(Boolean).join(", ");
  return `<div class="w w-${design}"><header>${main ? `<img src="${esc(main)}" alt="The couple">` : ""}
<div><p>The wedding of</p><h1>${esc(d.p1)} <em>&amp;</em> ${esc(d.p2)}</h1><p>${niceDate(d.date)} · ${esc(d.venue)}</p>
${days > 0 ? `<p class="count">${days} day${days > 1 ? "s" : ""} to go</p>` : ""}</div></header>` +
    sec("Welcome", d.welcome ? `<p class="pre">${esc(d.welcome)}</p>` : "") +
    sec("Our story", (d.story ? `<p class="pre">${esc(d.story)}</p>` : "") + (d.storyPhoto ? `<img src="${esc(d.storyUrl)}" alt="Our story">` : "")) +
    sec("The day", line("Ceremony", d.ceremony) + line("Reception", d.reception) + (d.schedule ? `<p class="pre">${esc(d.schedule)}</p>` : "") + line("Dress code", d.dress)) +
    sec("Venue", `<p>${esc(where)}</p><p><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}">Get directions</a></p>`) +
    sec("RSVP", d.deadline ? `<p>Please reply by ${niceDate(d.deadline)}.</p>` : "") +
    sec("Gift list", d.gifts ? `<p class="pre">${esc(d.gifts)}</p>` : "") +
    [1, 2].map(i => sec(esc(d["title" + i] || "More information"), d["page" + i] ? `<p class="pre">${esc(d["page" + i])}</p>` : "")).join("") +
    sec("Photos", extras.length ? `<div class="gallery">${extras.map(u => `<img src="${esc(u)}" alt="Wedding photo">`).join("")}</div>` : "") + "</div>";
}
