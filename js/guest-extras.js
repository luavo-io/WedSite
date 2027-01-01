// Add to calendar (Premium and Deluxe) and Find your table (Deluxe).
async function guestExtras(slug, d, w) {
  if (!w.full) return;
  const day = d.date.replace(/-/g, ""), next = new Date(d.date + "T12:00Z");
  next.setUTCDate(next.getUTCDate() + 1);
  const clean = v => String(v || "").replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, " ");
  const start = d.ceremony ? [`DTSTART:${day}T${d.ceremony.replace(":", "")}00`, "DURATION:PT8H"]
    : [`DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, "")}`];
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//WedHub//EN", "BEGIN:VEVENT", `UID:${slug}-${day}@wedhub`,
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), ...start, `SUMMARY:${clean(`${d.p1} & ${d.p2}’s wedding`)}`,
    `LOCATION:${clean([d.venue, d.address].filter(Boolean).join(", "))}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const add = document.createElement("a");
  add.className = "jump"; add.textContent = "Add to calendar"; add.download = "wedding.ics";
  add.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const box = document.createElement("p"); box.append(add);
  document.querySelector("#site header div").append(box);
  if (!w.deluxe || !(await db.rpc("has_seating", { wanted: slug })).data) return;
  const f = document.createElement("form");
  f.className = "card rsvp"; f.id = "table";
  f.innerHTML = '<h2>Find your table</h2><label>Your full name, as on your invitation<input name="who" required maxlength="100"></label><button class="btn">Find my table</button><p role="status"></p>';
  f.onsubmit = async e => {
    e.preventDefault();
    const out = f.querySelector("[role=status]");
    const { data, error } = await db.rpc("find_table", { wanted: slug, who: f.elements.who.value });
    out.textContent = error ? "Something went wrong. Please try again." : data ? `You’re on table: ${data.table}.${data.with.length ? " With: " + data.with.join(", ") + "." : ""}` : "We couldn’t find that name. Try your full name, or ask the couple.";
  };
  document.querySelector("#site .w").append(f);
}
