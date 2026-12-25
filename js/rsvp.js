function rsvpForm(slug, d, full) {
  if (d.deadline && new Date() > new Date(d.deadline + "T23:59:59")) return;
  const meals = full ? (d.meals || "").split("\n").map(x => x.trim()).filter(Boolean) : [];
  const field = (label, name, extra = "") => `<label>${label}<input name="${name}" ${extra}></label>`;
  const pick = (label, name) => meals.length ? `<label>${label}<select name="${name}"><option value="">Choose…</option>${meals.map(x => `<option>${esc(x)}</option>`).join("")}</select></label>` : "";
  const f = document.createElement("form");
  f.className = "card rsvp";
  f.id = "rsvp";
  f.innerHTML = `<h2>${meals.length ? "RSVP and meal choices" : "RSVP"}</h2>` + field("Your name", "name", 'required maxlength="100"') + field("Email", "email", 'type="email" required') +
    '<label>Can you make it?<select name="status" required><option value="">Choose…</option><option value="attending">Yes, I’ll be there</option><option value="declining">Sorry, I can’t</option></select></label>' +
    (d.plusOnes ? field("Plus-one’s name (if bringing one)", "plus_one") : "") + (d.children ? field("Children coming (names)", "children") : "") +
    pick("Your meal", "meal") + (d.plusOnes ? pick("Plus-one’s meal", "plus_meal") : "") +
    (full && d.dietary ? field("Dietary needs or allergies for your party (optional: by entering these you consent to us storing them and sharing them with the couple)", "dietary", 'maxlength="500"') : "") +
    '<label>Message (optional)<textarea name="message" maxlength="1000"></textarea></label><p>Your details go to the couple. <a href="/legal.html#privacy">Privacy</a></p><button class="btn">Send reply</button><p role="status"></p>';
  f.onsubmit = async e => {
    e.preventDefault();
    const button = f.querySelector("button"), out = f.querySelector("[role=status]");
    button.disabled = true;
    const { error } = await db.rpc("submit_rsvp", { wanted: slug, r: Object.fromEntries(new FormData(f)) });
    out.textContent = error ? error.message : "Thank you, your reply has been sent.";
    button.disabled = !error;
  };
  document.querySelector("#site .w").append(f);
}
