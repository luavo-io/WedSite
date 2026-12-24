let user, recovering = location.hash.includes("type=recovery");
const say = t => { $("msg").textContent = t; $("msg").hidden = !t; };
const here = location.origin + location.pathname;

async function show() {
  const { data } = await db.auth.getSession();
  user = data.session?.user;
  $("auth").hidden = !!user; $("newpw").hidden = !(user && recovering); $("dash").hidden = !user || recovering;
  if (!user || recovering) return;
  const [profile, packs, orders] = await Promise.all([
    db.from("profiles").select("*").single(), getPackages(),
    db.from("orders").select("*").order("created_at", { ascending: false })]);
  if (profile.error) return say(profile.error.message);
  const current = packs.find(p => p.id === profile.data.package);
  [...$("steps").children].forEach((li, i) => li.className = i === (current ? 2 : 1) ? "now" : "");
  $("who").textContent = "Signed in as " + user.email;
  $("fullname").value = profile.data.full_name || "";
  $("pkg").textContent = "Your package: " + (current ? current.name + " (test)" : "none yet");
  $("datareq").href = "mailto:" + C.contactEmail + "?subject=" + encodeURIComponent("Data or deletion request for " + user.email);
  $("buy").replaceChildren(...packs.filter(p => p.rank > (current?.rank || 0)).map(p => {
    const b = document.createElement("button"); b.className = "btn";
    b.textContent = `Test ${current ? "upgrade to" : "buy"} ${p.name} (${money(p.price_pence - (current?.price_pence || 0))})`;
    b.onclick = async () => {
      b.disabled = true;
      const { error } = await db.rpc("test_checkout", { wanted: p.id });
      say(error ? error.message : "Test purchase recorded. No payment was taken.");
      show();
    };
    return b;
  }));
  $("orders").replaceChildren(...(orders.data || []).map(o => {
    const li = document.createElement("li");
    li.textContent = `TEST: ${o.package}, ${money(o.amount_pence)}, ${new Date(o.created_at).toLocaleDateString("en-GB")}`;
    return li;
  }));
}

if (!db) say("Accounts are not connected yet. Add your Supabase details to js/config.js (see README).");
else {
  $("auth").onsubmit = async e => {
    e.preventDefault();
    const action = e.submitter?.value || "login", email = $("email").value, password = $("password").value;
    if (action !== "reset" && !password) return say("Enter your password.");
    const res = action === "register"
      ? await db.auth.signUp({ email, password, options: { data: { full_name: $("name").value }, emailRedirectTo: here } })
      : action === "reset" ? await db.auth.resetPasswordForEmail(email, { redirectTo: here })
      : await db.auth.signInWithPassword({ email, password });
    say(res.error ? res.error.message : action === "login" ? "" : "Check your email for the next step.");
    show();
  };
  $("newpw").onsubmit = async e => {
    e.preventDefault();
    const { error } = await db.auth.updateUser({ password: $("password2").value });
    if (error) return say(error.message);
    recovering = false; say("Password updated."); show();
  };
  $("profile").onsubmit = async e => {
    e.preventDefault();
    const { error } = await db.from("profiles").update({ full_name: $("fullname").value }).eq("id", user.id);
    say(error ? error.message : "Name saved.");
  };
  $("logout").onclick = async () => { await db.auth.signOut(); say(""); show(); };
  db.auth.onAuthStateChange(event => { if (event === "PASSWORD_RECOVERY") { recovering = true; setTimeout(show); } });
  show();
}
