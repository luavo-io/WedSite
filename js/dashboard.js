let url = "";
const say = t => $("msg").textContent = t;
async function show() {
  const m = await loadMine(), d = m.data;
  if (!m.pack) return say("Choose a package on your account page first.");
  const { data: w, error } = await db.from("weddings").select("slug,published").maybeSingle();
  if (error) return say(error.message);
  const live = !!w?.published;
  say("");
  $("overview").hidden = false;
  $("couple").textContent = d.p1 && d.p2 ? `${d.p1} & ${d.p2}` : "Your wedding";
  $("when").textContent = "Wedding date: " + (niceDate(d.date) || "not set");
  $("status").textContent = "Website status: " + (live ? "Published" : ready(d) ? "Draft (not published)" : "Unfinished");
  $("edit").textContent = m.saved ? "Edit details" : "Create your website";
  $("preview").hidden = $("publish").hidden = !ready(d);
  $("publish").textContent = live ? "Unpublish" : "Publish website";
  $("publish").onclick = async () => {
    $("publish").disabled = true;
    const res = await db.rpc(live ? "unpublish_wedding" : "publish_wedding");
    $("publish").disabled = false;
    if (res.error) return say(res.error.message);
    show().catch(e => say(e.message));
  };
  $("share").hidden = !live;
  if (!live) return;
  url = `${location.origin}/wedding/${w.slug}`;
  $("link").textContent = $("link").href = url;
  const qr = qrcode(0, "M"); qr.addData(url); qr.make();
  const n = qr.getModuleCount(), size = 12, c = $("qr"), x = c.getContext("2d");
  c.width = c.height = (n + 8) * size;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#000";
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) x.fillRect((k + 4) * size, (r + 4) * size, size, size);
  $("download").href = c.toDataURL("image/png");
}
$("copy").onclick = () => navigator.clipboard.writeText(url).then(() => say("Link copied"), () => say("Press and hold the link to copy it."));
$("print").onclick = () => print();
$("send").hidden = !navigator.share;
$("send").onclick = () => navigator.share({ url }).catch(() => {});
show().catch(e => say(e.message));
