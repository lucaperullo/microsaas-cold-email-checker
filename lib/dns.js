import { resolveTxt } from "node:dns/promises";

const flat = (records) => records.map((r) => (Array.isArray(r) ? r.join("") : r));

async function txt(name) {
  try { return flat(await resolveTxt(name)); } catch { return []; }
}

// Common DKIM selectors to probe (we can't know the real one without the email headers).
const DKIM_SELECTORS = ["google", "default", "selector1", "selector2", "k1", "mail", "dkim"];

export async function checkDomainAuth(domain) {
  const root = await txt(domain);
  const spfRecord = root.find((r) => /v=spf1/i.test(r)) || null;

  const dmarcRecords = await txt(`_dmarc.${domain}`);
  const dmarcRecord = dmarcRecords.find((r) => /v=DMARC1/i.test(r)) || null;
  const dmarcPolicy = dmarcRecord?.match(/\bp=(\w+)/i)?.[1] || null;

  let dkimSelector = null;
  for (const sel of DKIM_SELECTORS) {
    const rec = await txt(`${sel}._domainkey.${domain}`);
    if (rec.some((r) => /v=DKIM1|k=rsa|p=/i.test(r))) { dkimSelector = sel; break; }
  }

  return {
    domain,
    spf: { present: !!spfRecord, record: spfRecord },
    dmarc: { present: !!dmarcRecord, policy: dmarcPolicy, record: dmarcRecord },
    dkim: { present: !!dkimSelector, selectorFound: dkimSelector, note: dkimSelector ? null : "No DKIM at common selectors — confirm with your ESP's selector." },
  };
}

export function authIssues(auth) {
  const out = [];
  if (!auth.spf.present) out.push({ level: "error", msg: "No SPF record — set v=spf1 including your sending provider." });
  if (!auth.dmarc.present) out.push({ level: "error", msg: "No DMARC record — add v=DMARC1 at _dmarc (start with p=none)." });
  else if (auth.dmarc.policy === "none") out.push({ level: "info", msg: "DMARC p=none — fine to start, tighten to quarantine/reject later." });
  if (!auth.dkim.present) out.push({ level: "warn", msg: auth.dkim.note });
  return out;
}
