// Puts the couple's names into link previews (apps don't run page scripts).
const SUPABASE = "https://ziiaamlzzyampvmycoav.supabase.co";
const KEY = "sb_publishable_kplPb7lw9rjBoxvUqrAAAw_K4z77juT"; // public key, safe here
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const wedding = url.pathname.startsWith("/wedding/");
    const share = url.pathname === "/share" || url.pathname === "/share.html";
    if (!wedding && !share) return env.ASSETS.fetch(request);
    const page = await env.ASSETS.fetch(new Request(new URL(wedding ? "/site" : "/share", url)));
    const slug = wedding ? url.pathname.split("/")[2] : url.searchParams.get("w");
    let title = "WedWebsites: Your Wedding Website";
    try {
      const r = await fetch(SUPABASE + "/rest/v1/rpc/get_wedding", {
        method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ wanted: slug }) });
      const w = r.ok ? await r.json() : null;
      if (w) title = `${w.data.p1} & ${w.data.p2}’s WedWebsites`;
    } catch (e) {}
    const safe = title.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    return new HTMLRewriter()
      .on("title", { element: el => el.setInnerContent(title) })
      .on("head", { element: el => el.prepend(`<meta property="og:title" content="${safe}">`, { html: true }) })
      .transform(page);
  }
};
