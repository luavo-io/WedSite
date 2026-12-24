const slug = new URLSearchParams(location.search).get("w") || "";
const say = t => $("msg").textContent = t;
let folder;
(async () => {
  if (!db) return say("Not connected.");
  const { data: w } = await db.rpc("get_wedding", { wanted: slug });
  if (!w?.full) return say("Sharing isn’t available for this wedding.");
  $("forms").hidden = false; say("");
  folder = (await db.rpc("upload_folder", { wanted: slug })).data;
  $("photo").hidden = !folder; $("later").hidden = !!folder;
})();
async function send(form, path) {
  const { error } = await db.rpc("add_post", { wanted: slug, p_name: form.elements.who.value, p_body: form.elements.text.value, p_path: path });
  if (error) throw error;
}
for (const id of ["photo", "book"]) $(id).onsubmit = async e => {
  e.preventDefault();
  const form = e.target, button = form.querySelector("button");
  button.disabled = true; say("Sending…");
  try {
    if (id === "book") await send(form, null);
    else for (const file of form.elements.files.files) {
      const path = `${folder}/${crypto.randomUUID()}`;
      const { error } = await db.storage.from("guest-photos").upload(path, file, { contentType: file.type });
      if (error) throw error;
      await send(form, path);
    }
    form.reset(); say("Thank you! The couple will review it first.");
  } catch (err) { say(err.message); }
  button.disabled = false;
};
