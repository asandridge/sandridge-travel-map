# Sandridge Travel Map

An interactive world map of where everyone in the family has been, built from the Century Club spreadsheet. There's no database: the spreadsheet is converted to `data/visits.json` and bundled with the app.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # counting logic + mapping sanity checks
```

## Using it
- **People**: click names to toggle them. Double-click a name to show only that person.
- **Where they've been**: darker blue means more of the selected people have been there.
- **Compare two people**: with two people selected, tick *Compare two people*. The first is blue, the second red, and places they've both been are purple.
- Hover a place for who's been there. Click it for every Century Club place in that country, with who has visited each. Click it again, click the sea, or press Esc to close.
- **Find a country or place** zooms the map to it. Clicking a name in the *Nobody in the family has been to* lists does the same.
- Drag to pan, scroll to zoom. With the map focused, `+` / `−` zoom and `0` resets.
- Click the *Century Club* or *Countries* column header to sort the counts. Hover a row and click *only* to show just that person.
- The selection is kept in the address bar (`?people=Ted,Kay&compare=1`), so it survives a refresh and can be bookmarked.
- Small places and regions without their own outline (Alaska, Scotland, each UAE emirate, small islands) are shown as dots.

## The two counts
- **Century Club**: one per spreadsheet row visited (330 rows after merging the duplicated Armenia and Azerbaijan rows).
- **Countries**: the 193 UN members plus Vatican City and Palestine. Integral parts of a country count toward it: Alaska/Hawaii → USA, Scotland → UK, the emirates → UAE, Canaries → Spain, Martinique → France, Bonaire → Netherlands. Dependent territories (Puerto Rico, Aruba, Hong Kong, Guernsey…), disputed areas (Kosovo, Taiwan, Abkhazia, Northern Cyprus…) and Antarctica don't count.

To change how a row counts, edit its `country` in `lib/entries.ts`.

## Updating the data
1. Save the updated spreadsheet over `data/source/century-club.xls`, or pass its path: `npm run import-data -- "/path/to/file.xls"`.
2. Run `npm run import-data`. It rewrites `data/visits.json` and prints each person's count next to the spreadsheet's own TOTALS row.
3. If you added new rows, the import stops and lists them. Add each one to `lib/entries.ts`. Then either give it a `point: [lon, lat]` for a dot, or add it to `lib/shapes.ts` if it matches a map outline.
4. Run `npm test` to confirm every row is mapped and appears on the map.

## Layout
| Path | What it is |
|---|---|
| `scripts/import-xls.mjs` | spreadsheet → `data/visits.json` |
| `lib/entries.ts` | each spreadsheet row: display name, which country it counts toward, dot position |
| `lib/shapes.ts` | which map outline (or part of one, split by bounding box) shows which rows |
| `lib/un-countries.ts` | the 195 countries |
| `lib/stats.ts` | counting functions |
| `lib/geo.ts` | builds the projected SVG paths; written once at build time to `/map-geometry.json` |
| `components/` | the UI (`TravelApp` holds the state) |

Map outlines come from Natural Earth via [`world-atlas`](https://github.com/topojson/world-atlas) (50m).
