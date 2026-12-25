// Shared by signed-in pages.
async function loadMine() {
  if (!db) throw new Error("Supabase is not connected.");
  const { data: s } = await db.auth.getSession();
  if (!s.session) { location.href = "account.html#login"; return new Promise(() => {}); }
  const uid = s.session.user.id;
  const [p, w] = await Promise.all([
    db.from("profiles").select("package").single(),
    db.from("weddings").select("*").maybeSingle()]);
  if (p.error || w.error) throw new Error((p.error || w.error).message);
  return { uid, pack: p.data.package, data: w.data?.data || {}, design: w.data?.design || "classic", saved: !!w.data };
}
const ready = d => d.p1 && d.p2 && d.date && d.venue;
async function photoUrl(path) {
  if (!path) return "";
  const { data } = await db.storage.from("wedding-photos").createSignedUrl(path, 3600);
  return data?.signedUrl || "";
}
