let m, step = 0, timer, chain = Promise.resolve(true);
const form = $("wizard"), steps = [...form.querySelectorAll("fieldset")];
const status = t => $("msg").textContent = t;
function save() {
  clearTimeout(timer); status("Saving…");
  chain = chain.then(async () => {
    const { error } = await db.from("weddings").upsert({ user_id: m.uid, data: m.data, design: m.design, updated_at: new Date().toISOString() });
    status(error ? "Not saved: " + error.message : "Saved");
    return !error;
  });
  return chain;
}
function go(n) {
  step = n; steps.forEach((s, i) => s.hidden = i !== n);
  $("bar").value = n + 1; $("count").textContent = `Step ${n + 1} of 5`;
  $("back").hidden = !n; $("next").textContent = n === 4 ? "Preview my website" : "Next";
  scrollTo(0, 0);
}
async function thumbs() {
  const items = [["main", m.data.main], ["storyPhoto", m.data.storyPhoto], ...(m.data.extras || []).map(p => ["extras", p])].filter(x => x[1]);
  const figures = await Promise.all(items.map(async ([key, path]) => {
    const f = document.createElement("figure"), img = new Image(), b = document.createElement("button");
    img.src = await photoUrl(path); img.alt = key === "main" ? "Main photo" : "Photo";
    b.type = "button"; b.textContent = "Remove";
    b.onclick = async () => {
      if (key === "extras") m.data.extras = m.data.extras.filter(p => p !== path); else delete m.data[key];
      if (await save()) await db.storage.from("wedding-photos").remove([path]);
      thumbs();
    };
    f.append(img, document.createElement("br"), b); return f;
  }));
  $("thumbs").replaceChildren(...figures);
}
async function upload(input) {
  const key = input.dataset.photo;
  for (const file of input.files) {
    if (key === "extras" && (m.data.extras || []).length >= 6) { status("Up to 6 extra photos."); break; }
    if (file.size > 5 * 1024 * 1024) { status(file.name + " is over 5 MB."); continue; }
    status("Uploading…");
    const path = `${m.uid}/${crypto.randomUUID()}`;
    const { error } = await db.storage.from("wedding-photos").upload(path, file, { contentType: file.type });
    if (error) { status(error.message); continue; }
    const old = key === "extras" ? null : m.data[key];
    if (key === "extras") m.data.extras = [...(m.data.extras || []), path]; else m.data[key] = path;
    if (await save() && old) await db.storage.from("wedding-photos").remove([old]);
  }
  input.value = ""; thumbs();
}
loadMine().then(mine => {
  m = mine;
  if (!m.pack) { location.href = "checkout.html"; return; }
  if (m.pack === "essential") { $("meals").remove(); form.querySelector('[data-photo="extras"]').parentElement.remove(); }
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === "checkbox") el.checked = !!m.data[el.name];
    else if (el.name === "design") el.checked = el.value === m.design;
    else el.value = m.data[el.name] || "";
  }
  form.oninput = e => {
    const el = e.target;
    if (!el.name) return;
    if (el.name === "design") m.design = el.value;
    else m.data[el.name] = el.type === "checkbox" ? el.checked : el.value;
    status("Saving…"); clearTimeout(timer); timer = setTimeout(save, 700);
  };
  form.querySelectorAll("[data-photo]").forEach(i => i.onchange = () => upload(i));
  form.onsubmit = async e => {
    e.preventDefault();
    if (!await save()) return;
    if (step < 4) return go(step + 1);
    if (!ready(m.data)) { go(0); return status("Add both names, the date and the venue."); }
    location.href = "wedding.html";
  };
  $("back").onclick = () => go(step - 1);
  scheduleEditor(); form.hidden = false; status(""); go(0); thumbs();
}).catch(e => status(e.message));

// Schedule builder: saved as one "HH:MM description" line per item.
function scheduleEditor() {
  const store = form.elements.schedule, list = $("schedule");
  const update = () => {
    store.value = [...list.children].map(r => { const [t, w] = r.querySelectorAll("input"); return `${t.value} ${w.value}`.trim(); }).filter(Boolean).join("\n");
    store.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const add = (time, what) => {
    const row = document.createElement("div");
    row.className = "item";
    row.innerHTML = '<label>Time<input type="time"></label><label>What’s happening<input maxlength="100" placeholder="e.g. Drinks reception"></label><button type="button" class="tab">Remove</button>';
    const [t, w] = row.querySelectorAll("input");
    t.value = time; w.value = what;
    t.oninput = w.oninput = t.onchange = update;
    row.querySelector("button").onclick = () => { row.remove(); update(); };
    list.append(row);
  };
  list.replaceChildren();
  store.value.split("\n").map(x => x.trim()).filter(Boolean).forEach(line => add(...splitTime(line)));
  $("additem").onclick = () => add("", "");
}
