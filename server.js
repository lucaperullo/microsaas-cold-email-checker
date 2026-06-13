import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import { checkContent } from "./lib/check.js";
import { checkDomainAuth, authIssues } from "./lib/dns.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/check", async (req, res) => {
  try {
    const { subject = "", body = "", domain = "" } = req.body || {};
    const content = checkContent({ subject, body });
    let auth = null, authPenalty = 0, allIssues = [...content.issues];

    if (domain && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
      auth = await checkDomainAuth(domain.trim().toLowerCase());
      const ai = authIssues(auth);
      allIssues = allIssues.concat(ai);
      authPenalty = ai.reduce((s, i) => s + (i.level === "error" ? 15 : i.level === "warn" ? 8 : 0), 0);
    }

    const deliverability = Math.max(0, Math.min(100, content.score - authPenalty));
    const grade = deliverability >= 85 ? "A" : deliverability >= 70 ? "B" : deliverability >= 55 ? "C" : deliverability >= 40 ? "D" : "F";
    res.json({ deliverability, grade, contentScore: content.score, stats: content.stats, auth, issues: allIssues });
  } catch (e) {
    res.status(500).json({ error: "Check failed", detail: String(e) });
  }
});

const PORT = process.env.PORT || 3002;
// Only listen when run directly (local dev). On Vercel the app is imported.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(PORT, () => console.log(`cold-email-checker on :${PORT}`));
}
export default app;
