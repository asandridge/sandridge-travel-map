#!/usr/bin/env node
// Converts the family's Century Club spreadsheet into data/visits.json.
// Usage: npm run import-data [-- path/to/file.xls]   (default: data/source/century-club.xls)
import { readFileSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import * as XLSX from "xlsx";
import { ENTRIES } from "../lib/entries.ts";
import { UN_COUNTRIES } from "../lib/un-countries.ts";

const root = resolve(import.meta.dirname, "..");
const src = resolve(process.argv[2] ?? `${root}/data/source/century-club.xls`);
const out = `${root}/data/visits.json`;

const norm = (s) => String(s).replace(/\s+/g, " ").trim();
// Misspelled row names seen in spreadsheet revisions → the key used in lib/entries.ts.
// Also folds duplicate rows for the same place into one key.
const ALIASES = {
  Liectenstein: "Liechtenstein",
  "Portugal (Azores Islands)": "Azores",
  "Canada (St. Pierre)": "St. Pierre",
  "St. Andres": "San Andres",
};
// Spreadsheet rows we don't count as separate places.
const EXCLUDED = new Set(["Alderney", "Sark", "Shetland Islands"]);
// Visits we add by hand because they aren't in the spreadsheet: key -> people.
const EXTRA_VISITS = { Canada: ["Chelsea"] };
// Spreadsheet columns (people) we leave out of the map.
const EXCLUDED_PEOPLE = new Set(["Mandy"]);

const wb = XLSX.read(readFileSync(src));
const sheet = wb.Sheets[wb.SheetNames[0]];
const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

const [header, ...body] = rows;
const people = header.slice(1).map(norm).filter(Boolean);

const visits = new Map(); // key -> Set(person)
let totalsRow = null;
const duplicates = [];
for (const row of body) {
  const name = norm(row[0]);
  const key = ALIASES[name] ?? name;
  if (!key || EXCLUDED.has(key)) continue;
  if (key.toUpperCase() === "TOTALS") {
    totalsRow = row;
    continue;
  }
  if (visits.has(key)) duplicates.push(key);
  const set = visits.get(key) ?? new Set();
  people.forEach((p, i) => {
    const v = row[i + 1];
    if (v !== "" && v !== 0 && v != null) set.add(p);
  });
  visits.set(key, set);
}

for (const [key, who] of Object.entries(EXTRA_VISITS)) {
  if (!visits.has(key)) throw new Error(`EXTRA_VISITS: no spreadsheet row ${JSON.stringify(key)}`);
  for (const p of who) {
    if (!people.includes(p)) throw new Error(`EXTRA_VISITS: no person ${JSON.stringify(p)}`);
    visits.get(key).add(p);
  }
}

const unmapped = [...visits.keys()].filter((k) => !ENTRIES[k]);
if (unmapped.length) {
  console.error("These spreadsheet rows have no entry in lib/entries.ts (and lib/shapes.ts if they have an outline):");
  unmapped.forEach((k) => console.error(`  - ${JSON.stringify(k)}`));
  process.exit(1);
}
const stale = Object.keys(ENTRIES).filter((k) => !visits.has(k));
if (stale.length) console.warn(`lib/entries.ts has rows no longer in the spreadsheet: ${stale.join(", ")}`);

const included = people.filter((p) => !EXCLUDED_PEOPLE.has(p));
const data = {
  people: included,
  entries: [...visits].map(([key, who]) => ({ key, visitedBy: included.filter((p) => who.has(p)) })),
  importedAt: new Date().toISOString(),
  source: basename(src),
};
writeFileSync(out, JSON.stringify(data, null, 1) + "\n");

console.log(`Wrote ${out}: ${data.entries.length} rows × ${included.length} people`);
if (duplicates.length) console.log(`Merged duplicate rows: ${duplicates.join(", ")}`);

console.log("\nPerson        CC (ours)  TOTALS row  Real countries");
people.forEach((p, i) => {
  if (EXCLUDED_PEOPLE.has(p)) return;
  const keys = data.entries.filter((e) => e.visitedBy.includes(p)).map((e) => e.key);
  const real = new Set(keys.map((k) => ENTRIES[k].country).filter(Boolean)).size;
  const sheetTotal = totalsRow?.[i + 1];
  const flag = sheetTotal !== "" && sheetTotal !== undefined && sheetTotal !== keys.length ? "  ← differs" : "";
  console.log(`${p.padEnd(13)} ${String(keys.length).padStart(9)}  ${String(sheetTotal ?? "").padStart(10)}  ${String(real).padStart(14)}${flag}`);
});

const covered = new Set([...visits.keys()].map((k) => ENTRIES[k].country).filter(Boolean));
const missing = Object.keys(UN_COUNTRIES).filter((c) => !covered.has(c));
if (missing.length) {
  console.log(`\nUN countries with no row in the spreadsheet (always unvisited): ${missing.map((c) => UN_COUNTRIES[c]).join(", ")}`);
}
