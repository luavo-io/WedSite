(() => {
  const page = location.pathname.split("/").pop().replace(".html", "");
  const slug = new URLSearchParams(location.search).get("w");
  const parent = { account: "index.html", support: "index.html", legal: "index.html", dashboard: "account.html", checkout: "account.html" }[page] || "dashboard.html";
  const row = document.createElement("p");
  row.className = "backrow";
  const add = (text, href) => { const a = document.createElement("a"); a.className = "tab"; a.textContent = text; a.href = href; row.append(a); };
  if (page === "share") add("← Back to the wedding", "/wedding/" + encodeURIComponent(slug || ""));
  else { add("← Back", parent); if (parent !== "index.html") add("Home page", "index.html"); }
  document.querySelector("nav").after(row);
})();
