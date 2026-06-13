# Cold Email Deliverability Checker

Paste an email + sending domain → get a deliverability grade and a concrete fix-list. Combines content rules (spam words, caps, link/image ratios, subject) with live **SPF / DKIM / DMARC** DNS lookups.

## Run
```bash
npm install
npm start          # http://localhost:3002
npm test           # unit-tests the content scorer (offline)
```
No API keys needed — DNS checks use Node's built-in resolver.

## API
`POST /api/check` → `{ subject, body, domain }` → `{ deliverability, grade, contentScore, auth, issues[] }`

## Monetize
Free single check = the lead magnet. Charge **$19/mo** for bulk checks (paste a CSV of variants), saved history, team seats, and a `/api/check` API key. Use Polar for billing.

## Honest notes
- Free competitors exist (Mail-Tester). The wedge: combine content + DNS auth in one "here's exactly what to fix" report, plus a bulk/API tier for agencies running many variants.
- DKIM has no fixed selector; we probe common ones and tell the user to confirm with their ESP. For exact DKIM validation, parse a real sent message's headers.
- Buyers: founders, SDRs, cold-email + lead-gen agencies (r/sales, r/coldemail, r/Emailmarketing).
