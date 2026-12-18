// Validates every canned demo answer against the component library with the OpenUI parser.
import { createParser } from "@openuidev/lang-core";
import { library } from "../src/library";
import { demoAnswer } from "../src/data/demo";

const Q = [
  "What is due this week?", "Which tasks are overdue?", "Do I have any timetable clashes?",
  "What classes do I have on Monday?", "Show my grades and GPA.", "Any exams coming up?", "Find study resources for chemistry",
  "Tuần này tôi có bài tập nào sắp đến hạn?",
];
let bad = 0;
for (const q of Q) {
  const src = demoAnswer(q, new Date());
  const r: any = createParser((library as any).toJSONSchema()).parse(src);
  const errs = r?.meta?.errors ?? r?.errors ?? [];
  const unresolved = r?.meta?.unresolved ?? [];
  const ok = r?.root && !errs.length && !unresolved.length;
  console.log(ok ? "ok  " : "FAIL", q, ok ? "" : JSON.stringify({ errs, unresolved }).slice(0, 300));
  if (!ok) bad++;
}
process.exit(bad ? 1 : 0);
