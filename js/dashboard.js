loadMine().then(m => {
  const d = m.data;
  if (!m.pack) { $("msg").textContent = "Choose a package on your account page first."; return; }
  $("msg").textContent = "";
  $("overview").hidden = false;
  $("couple").textContent = d.p1 && d.p2 ? `${d.p1} & ${d.p2}` : "Your wedding";
  $("when").textContent = "Wedding date: " + (niceDate(d.date) || "not set");
  $("status").textContent = "Website status: " + (ready(d) ? "Draft, ready to preview (not published)" : "Unfinished");
  $("edit").textContent = m.saved ? "Edit details" : "Create your website";
  $("preview").hidden = !ready(d);
}).catch(e => $("msg").textContent = e.message);
