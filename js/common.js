const C = window.WEDSITE;
const db = C.supabaseUrl && window.supabase ? window.supabase.createClient(C.supabaseUrl, C.supabaseKey) : null;
const $ = id => document.getElementById(id);
const money = pence => "£" + (pence / 100).toFixed(pence % 100 ? 2 : 0);
async function getPackages() {
  if (!db) return [];
  const { data } = await db.from("packages").select("*").order("rank");
  return data || [];
}
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
