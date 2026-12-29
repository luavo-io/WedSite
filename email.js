// Sends couples their notification emails through Gmail. Runs every 5 minutes.
import { connect } from "cloudflare:sockets";
const SUPABASE = "https://ziiaamlzzyampvmycoav.supabase.co";
const SITE = "https://wedwebsite.wedwebsites.workers.dev";
const validEmail = v => /^[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+$/.test(v || "");

async function mailer(user, pass, SITE_URL) {
  const socket = connect({ hostname: "smtp.gmail.com", port: 465 }, { secureTransport: "on" });
  const writer = socket.writable.getWriter(), reader = socket.readable.getReader();
  const enc = new TextEncoder(), dec = new TextDecoder();
  const expect = async code => {
    let text = "";
    while (!/(^|\n)\d{3} [^\n]*\n$/.test(text)) {
      const { value, done } = await reader.read();
      if (done) throw new Error("Mail server closed the connection");
      text += dec.decode(value);
    }
    if (!new RegExp("(^|\\n)" + code + " ").test(text)) throw new Error("Mail error " + text.slice(0, 200));
  };
  const say = async (line, code) => { await writer.write(enc.encode(line + "\r\n")); await expect(code); };
  await expect(220);
  await say("EHLO wedhub", 250);
  await say("AUTH PLAIN " + btoa("\0" + user + "\0" + pass.replace(/\s/g, "")), 235);
  return {
    async send(to, subject, lines, account) {
      await say("RSET", 250);
      await say(`MAIL FROM:<${user}>`, 250);
      await say(`RCPT TO:<${to}>`, 250);
      await say("DATA", 354);
      await say([`From: WedHub <${user}>`, `To: <${to}>`, `Subject: ${subject}`, "Content-Type: text/plain; charset=utf-8", "", ...lines, ...(account ? [] : ["", "See the details: " + SITE_URL + "/dashboard", "Change these emails: " + SITE_URL + "/notifications"]), "."].join("\r\n"), 250);
    },
    async close() { try { await writer.write(enc.encode("QUIT\r\n")); await socket.close(); } catch (e) {} }
  };
}

export async function sendNotifications(env, when) {
  if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD || !env.SUPABASE_SECRET_KEY) return;
  const api = async (path, init = {}) => {
    const r = await fetch(SUPABASE + "/rest/v1/" + path, { ...init, headers: { apikey: env.SUPABASE_SECRET_KEY, "Content-Type": "application/json" } });
    if (!r.ok) throw new Error("Database " + r.status);
    return r.status === 204 ? null : r.json();
  };
  const at = new Date(when), firstRun = at.getUTCMinutes() < 5;
  const daily = firstRun && at.getUTCHours() === 18;
  const weekly = firstRun && at.getUTCHours() === 9 && at.getUTCDay() === 1;
  const prefs = await api("notification_prefs?select=*");
  const byUser = Object.fromEntries(prefs.map(p => [p.user_id, p]));
  // Summary users are only picked up once a day.
  const due = prefs.filter(p => validEmail(p.email) && (p.mode === "immediate" || daily)).map(p => p.user_id);
  const rows = due.length ? await api(`email_log?select=id,user_id,kind&status=eq.pending&user_id=in.(${due.join(",")})&order=id&limit=200`) : [];
  const jobs = [];
  for (const id of [...new Set(rows.map(r => r.user_id))].slice(0, 20)) {
    const mine = rows.filter(r => r.user_id === id), counts = {};
    mine.forEach(r => counts[r.kind] = (counts[r.kind] || 0) + 1);
    jobs.push({ to: byUser[id].email, subject: "New activity on your wedding website", lines: ["Here is what's new:", ...Object.entries(counts).map(([k, n]) => `${k.charAt(0).toUpperCase() + k.slice(1)}: ${n}`)], ids: mine.map(r => r.id) });
  }
  if (weekly) {
    for (const p of prefs.filter(p => validEmail(p.email) && (p.weekly || p.reminders)).slice(0, 15)) {
      const guests = await api("guests?select=status&user_id=eq." + p.user_id);
      const n = s => guests.filter(g => g.status === s).length;
      if (p.weekly) jobs.push({ to: p.email, subject: "Your weekly wedding summary", lines: [`Attending: ${n("attending")}`, `Declining: ${n("declining")}`, `Awaiting reply: ${n("awaiting")}`] });
      else if (n("awaiting")) jobs.push({ to: p.email, subject: "Guests still to reply", lines: [`${n("awaiting")} invited guests haven't replied yet.`] });
    }
  }
  // Purchase and publish emails.
  const site = env.SITE_URL || SITE, name = p => p.charAt(0).toUpperCase() + p.slice(1);
  for (const row of await api("rpc/account_emails", { method: "POST", body: "{}" }).catch(() => [])) {
    const [type, value, pence] = row.kind.split(":");
    const job = type === "published"
      ? { subject: "Your wedding website is live", lines: ["Congratulations, your website is published.", "", "Share this link with your guests:", `${site}/wedding/${value}`, "", "Get your QR code here:", `${site}/dashboard`] }
      : { subject: `Your WedHub ${name(value)} package`, lines: [type === "free" ? `The ${name(value)} package has been added to your account at no charge.` : `Thank you. We received your payment of GBP ${(pence / 100).toFixed(2)} for the ${name(value)} package.`, "", "Start building your website:", `${site}/dashboard`, "", "Questions? Email support.wedhub@gmail.com", `Terms and refunds: ${site}/legal`] };
    jobs.push({ ...job, to: row.email, ids: [row.id], account: true });
  }
  if (!jobs.length) return;
  const mail = await mailer(env.GMAIL_USER, env.GMAIL_APP_PASSWORD, env.SITE_URL || SITE);
  for (const job of jobs) {
    let status = "sent";
    try { await mail.send(job.to, job.subject, job.lines, job.account); } catch (e) { console.log(e.message); status = "failed"; }
    if (job.ids) await api(`email_log?id=in.(${job.ids.join(",")})`, { method: "PATCH", body: JSON.stringify({ status }) });
  }
  await mail.close();
}
