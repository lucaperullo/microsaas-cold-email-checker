// Pure content scorer — no network, fully unit-tested.
export const SPAM_WORDS = [
  "free", "guarantee", "guaranteed", "act now", "limited time", "click here",
  "buy now", "order now", "risk-free", "100%", "cash", "cheap", "discount",
  "earn money", "make money", "no obligation", "winner", "congratulations",
  "urgent", "double your", "income", "investment", "credit", "loan",
  "viagra", "weight loss", "amazing", "miracle", "incredible deal",
];

function countMatches(text, phrases) {
  const lower = text.toLowerCase();
  const hits = [];
  for (const p of phrases) {
    const re = new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    const m = lower.match(re);
    if (m) hits.push({ phrase: p, count: m.length });
  }
  return hits;
}

export function checkContent({ subject = "", body = "" } = {}) {
  const issues = [];
  let score = 100;
  const penalize = (n, level, msg) => { score -= n; issues.push({ level, msg }); };

  // Spam trigger words
  const spamHits = countMatches(`${subject} ${body}`, SPAM_WORDS);
  const spamTotal = spamHits.reduce((s, h) => s + h.count, 0);
  if (spamTotal) penalize(Math.min(spamTotal * 6, 36), "warn",
    `Spam-trigger words (${spamTotal}): ${spamHits.map((h) => h.phrase).join(", ")}`);

  // Subject line
  if (!subject.trim()) penalize(15, "error", "Missing subject line.");
  else {
    if (subject.length > 60) penalize(8, "warn", `Subject is ${subject.length} chars — aim for ≤ 60.`);
    if (/^\s*re:/i.test(subject) || /^\s*fwd:/i.test(subject)) penalize(10, "warn", "Fake Re:/Fwd: in subject hurts trust + deliverability.");
    const subjCaps = (subject.match(/\b[A-Z]{3,}\b/g) || []).length;
    if (subjCaps) penalize(6, "warn", "ALL-CAPS words in subject look spammy.");
  }

  // Body signals
  const exclaim = (body.match(/!/g) || []).length;
  if (exclaim > 1) penalize(Math.min(exclaim * 3, 12), "warn", `${exclaim} exclamation marks — use at most one.`);
  const caps = (body.match(/\b[A-Z]{4,}\b/g) || []).length;
  if (caps > 2) penalize(8, "warn", `${caps} ALL-CAPS words in body.`);

  const links = (body.match(/https?:\/\/\S+/gi) || []).length;
  const images = (body.match(/<img|\.(png|jpe?g|gif)\b/gi) || []).length;
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  if (links > 3) penalize(8, "warn", `${links} links — cold emails convert best with 0–1.`);
  if (words && links && words / links < 40) penalize(8, "warn", "Low text-to-link ratio looks promotional.");
  if (images > links + 1) penalize(6, "warn", "Image-heavy emails trip spam filters; prefer plain text.");
  if (words < 25) penalize(5, "info", "Very short body — may read as low-effort.");
  if (words > 200) penalize(5, "info", `${words} words — cold emails do best under ~125.`);

  if (!/\bunsubscribe\b|\bopt[- ]?out\b|\breply .*stop\b/i.test(body))
    penalize(6, "info", "No clear opt-out — required for bulk sending (CAN-SPAM).");

  score = Math.max(0, Math.min(100, Math.round(score)));
  return { score, issues, stats: { words, links, images, exclaim, spamWords: spamTotal } };
}
