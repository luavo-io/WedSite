(async () => {
  if (!db || !(await db.auth.getSession()).data.session) return;
  const box = document.querySelector("nav .links");
  box.innerHTML = '<details class="account"><summary class="btn alt">☰ Account</summary><div><a href="account.html">My account</a><a href="dashboard.html">Dashboard</a><a href="checkout.html">Package and billing</a><button type="button">Log out</button></div></details>';
  box.querySelector("button").onclick = async () => { await db.auth.signOut(); location.reload(); };
  document.addEventListener("click", e => { const d = box.querySelector("details"); if (!d.contains(e.target)) d.open = false; });
})();
