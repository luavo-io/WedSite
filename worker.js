import { sendNotifications } from "./email.js";
// Puts the couple's names into link previews (apps don't run page scripts).
const SUPABASE = "https://ziiaamlzzyampvmycoav.supabase.co";
const KEY = "sb_publishable_kplPb7lw9rjBoxvUqrAAAw_K4z77juT"; // public key, safe here
// Stripe payments. Secrets are set in Cloudflare, never in this file.
const reply = (body, status = 200) => Response.json(body, { status });
const rest = (env, path, init = {}) => fetch(SUPABASE + "/rest/v1/" + path, { ...init, headers: { apikey: env.SUPABASE_SECRET_KEY, "Content-Type": "application/json" } });

async function checkout(request, env, url) {
  if (!env.STRIPE_SECRET_KEY || !env.SUPABASE_SECRET_KEY) return reply({ error: "Payments are not set up yet." }, 503);
  const who = await fetch(SUPABASE + "/auth/v1/user", { headers: { apikey: KEY, Authorization: request.headers.get("Authorization") || "" } });
  if (!who.ok) return reply({ error: "Please log in again." }, 401);
  const user = await who.json();
  const { package: wanted } = await request.json().catch(() => ({}));
  const [packs, profiles] = await Promise.all([rest(env, "packages?select=*"), rest(env, "profiles?select=package,held_package&id=eq." + user.id)]);
  if (!packs.ok || !profiles.ok) return reply({ error: "Could not load your account." }, 502);
  const list = await packs.json(), mine = (await profiles.json())[0];
  if (mine?.held_package) return reply({ error: "Your package is on hold. Please contact support." }, 403);
  const next = list.find(p => p.id === wanted), now = list.find(p => p.id === mine?.package);
  if (!next || !mine || (now && next.rank <= now.rank)) return reply({ error: "That package isn’t available for your account." }, 400);
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.STRIPE_SECRET_KEY },
    body: new URLSearchParams({
      mode: "payment", client_reference_id: user.id, customer_email: user.email, "metadata[package]": next.id,
      "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "gbp",
      "line_items[0][price_data][unit_amount]": String(next.price_pence - (now?.price_pence || 0)),
      "line_items[0][price_data][product_data][name]": "WedHub " + next.name + (now ? " upgrade" : " package"),
      success_url: url.origin + "/checkout?paid=" + next.id, cancel_url: url.origin + "/checkout"
    })
  });
  const session = await res.json();
  return res.ok ? reply({ url: session.url }) : reply({ error: "Stripe could not start the payment." }, 502);
}

async function webhook(request, env) {
  const body = await request.text();
  const parts = (request.headers.get("Stripe-Signature") || "").split(",").map(x => x.split("="));
  const time = parts.find(p => p[0] === "t")?.[1];
  if (!env.STRIPE_WEBHOOK_SECRET || !time || Math.abs(Date.now() / 1000 - time) > 300) return reply({ error: "Rejected" }, 400);
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(env.STRIPE_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  let valid = false;
  for (const [k, v] of parts) if (k === "v1" && /^[0-9a-f]{64}$/.test(v))
    valid = valid || await crypto.subtle.verify("HMAC", key, Uint8Array.from(v.match(/../g), h => parseInt(h, 16)), enc.encode(time + "." + body));
  if (!valid) return reply({ error: "Bad signature" }, 400);
  const event = JSON.parse(body), s = event.data.object;
  const paid = ["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type) && s.payment_status === "paid";
  if (paid && s.client_reference_id && s.metadata?.package) {
    const res = await rest(env, "rpc/record_payment", { method: "POST", body: JSON.stringify({ uid: s.client_reference_id, pack: s.metadata.package, pence: s.amount_total, session: s.id, test: !event.livemode }) });
    if (!res.ok) return reply({ error: "Could not record" }, 500); // Stripe will retry
  }
  return reply({ received: true });
}

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(sendNotifications(env, event.scheduledTime)); },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/robots.txt") return new Response("User-agent: *\nAllow: /\nSitemap: " + url.origin + "/sitemap.xml\n");
    if (url.pathname === "/sitemap.xml") return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ['/', '/example', '/rsvp-wording-generator', '/guides', '/save-the-date-wording', '/wedding-seating-plan-tips', '/wedding-guest-list-guide', '/qr-code-for-wedding-invitations', '/wedding-meal-choices-rsvp', '/wedding-table-finder', '/wedding-website-cost-uk', '/wedding-rsvp-wording', '/what-to-put-on-a-wedding-website', '/online-vs-paper-rsvp'].map(p => "<url><loc>" + url.origin + p + "</loc></url>").join("") + "</urlset>", { headers: { "Content-Type": "application/xml" } });
    if (request.method === "POST" && url.pathname === "/api/checkout") return checkout(request, env, url);
    if (request.method === "POST" && url.pathname === "/api/stripe-webhook") return webhook(request, env);
    const wedding = url.pathname.startsWith("/wedding/");
    const share = url.pathname === "/share" || url.pathname === "/share.html";
    if (!wedding && !share) return env.ASSETS.fetch(request);
    const page = await env.ASSETS.fetch(new Request(new URL(wedding ? "/site" : "/share", url)));
    const slug = wedding ? url.pathname.split("/")[2] : url.searchParams.get("w");
    let title = "WedHub: Your all-in-one Wedding Website";
    try {
      const r = await fetch(SUPABASE + "/rest/v1/rpc/get_wedding", {
        method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ wanted: slug }) });
      const w = r.ok ? await r.json() : null;
      if (w) title = `${w.data.p1} & ${w.data.p2}’s WedHub`;
    } catch (e) {}
    const safe = title.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    return new HTMLRewriter()
      .on("title", { element: el => el.setInnerContent(title) })
      .on("head", { element: el => el.prepend(`<meta property="og:title" content="${safe}">`, { html: true }) })
      .transform(page);
  }
};
