// Offline unit check of the Monid link extractor and subject detection (no network, no key).
import { extractLinks, subjectOf } from "../src/monid";
const sample = { organic: [{ title: "Algebra", link: "https://a.example/x" }, { title: "Bad", link: "javascript:alert(1)" }], videos: { items: [{ name: "Vid", url: "https://y.example/v" }] } };
const got = extractLinks(sample, "Web");
const ok = got.length === 2 && got.every((r) => r.url.startsWith("https://")) && subjectOf("find study resources for chemistry") === "chemistry" && subjectOf("what is due") === null;
console.log(ok ? "ok   monid extract" : "FAIL monid extract", JSON.stringify(got));
process.exit(ok ? 0 : 1);
