import { checkContent } from "./lib/check.js";

let failed = 0;
const assert = (name, cond) => { if (!cond) failed++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); };

const clean = checkContent({
  subject: "Quick question about your onboarding flow",
  body: "Hi Sam, I noticed your signup has a few drop-off points. I help SaaS teams fix this. Worth a 10-min call next week? Reply stop to opt out.",
});
assert("clean email scores high (>=80)", clean.score >= 80);
assert("clean email has few issues", clean.issues.filter(i => i.level !== "info").length === 0);

const spammy = checkContent({
  subject: "ACT NOW!!! 100% FREE GUARANTEE",
  body: "CONGRATULATIONS WINNER!!! Click here http://x.co http://y.co http://z.co http://w.co to make money fast. Risk-free cash guaranteed!!!",
});
assert("spammy email scores low (<50)", spammy.score < 50);
assert("spammy email flags spam words", spammy.issues.some(i => /Spam-trigger/.test(i.msg)));
assert("spammy email flags links", spammy.issues.some(i => /links/.test(i.msg)));
assert("spammy < clean", spammy.score < clean.score);

console.log(failed ? `\n${failed} failed` : "\nAll content-check tests passed ✅");
process.exit(failed ? 1 : 0);
