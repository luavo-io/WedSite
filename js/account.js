let user, recovering = location.hash.includes("type=recovery");
const say = t => { $("msg").textContent = t; $("msg").hidden = !t; };
const here = location.origin + location.pathname;
async function show() {
  const { data } = await db.auth.getSession();
  user = data.session?.user;
  $("signedout").hidden = !!user && !recovering;
  $("auth").hidden = !!user; $("newpw").hidden = !(user && recovering); $("dash").hidden = !user || recovering;
  if (!user || recovering) return;
  const [profile, packs] = await Promise.all([db.from("profiles").select("*").single(), getPackages()]);
  if (profile.error) return say(profile.error.message);
  const current = packs.find(p => p.id === profile.data.package);
  $("who").textContent = user.email;
  $("fullname").value = profile.data.full_name || "";
  $("pkg").textContent = current ? current.name : "No package yet";
  $("change").textContent = !current ? "Choose a package" : current.id === "deluxe" ? "View billing" : "Upgrade package";
  $("todash").hidden = !current;
}
if (!db) say("Accounts are not connected yet.");
else {
  $("auth").onsubmit = async e => {
    e.preventDefault();
    const action = e.submitter?.value || $("go").value, email = $("email").value, password = $("password").value;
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
  $("logout").onclick = async () => { await db.auth.signOut(); location.href = "index.html"; };
  db.auth.onAuthStateChange(event => { if (event === "PASSWORD_RECOVERY") { recovering = true; setTimeout(show); } });
  show();
}
