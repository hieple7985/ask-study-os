// Live check (needs MONID_API_KEY in env): real Monid call -> extractLinks. Costs ~$0.0003.
import { searchResources } from "../src/monid";
searchResources("chemistry").then((r) => { console.log(r.length ? "ok  " : "FAIL", JSON.stringify(r, null, 1)); process.exit(r.length ? 0 : 1); });
