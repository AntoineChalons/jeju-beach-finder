# Jeju Beach Finder

A sortable comparison dashboard, interactive map, and recommendation engine for choosing a beach on Jeju Island, South Korea. Live static site — no build step, no backend, no database.

**Live demo:** see the "About" section of this repo for the deployed URL.

![Type](https://img.shields.io/badge/type-static%20site-0E7C86) ![Stack](https://img.shields.io/badge/stack-vanilla%20JS-F2B94A) ![License](https://img.shields.io/badge/license-MIT-62716F)

---

## Table of contents

- [What this project does](#what-this-project-does)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Running it locally](#running-it-locally)
- [Source code documentation](#source-code-documentation)
  - [`data.js` — the data layer](#datajs--the-data-layer)
  - [`app.js` — the application logic](#appjs--the-application-logic)
  - [`index.html` — markup](#indexhtml--markup)
  - [`style.css` — design tokens & styling](#stylecss--design-tokens--styling)
- [Guide: adding a beach](#guide-adding-a-beach)
  - [When the beach isn't listed on Naver Map](#when-the-beach-isnt-listed-on-naver-map)
- [Guide: adding a new criterion](#guide-adding-a-new-criterion)
- [Research notes: lifeguard status corrections](#research-notes-lifeguard-status-corrections)
- [Contributing](#contributing)

---

## What this project does

26 spots on Jeju Island — 17 official beaches plus 9 additional unsupervised coves, ports, and wind/kite-sports launch points — are scored against 12 boolean criteria (sand, photo-worthiness, snorkeling, surfing, cafes nearby, free parking, kid-friendliness, free public showers, sun beds, windsurfing, kitesurfing, no lifeguard). Users can:

- Filter by **coast** (North / East / South / West) via radio buttons
- Filter by any combination of the 12 **criteria** via checkboxes
- See results update live across three synced views:
  - A **recommendation panel** ranking the top 3 matches
  - An **interactive map** (MapLibre GL JS + OpenFreeMap tiles) showing only matching beaches
  - A **sortable comparison table** with a match-count column
- Click any beach name (table, map popup, or recommendation card) to open its real listing on **Naver Map** in a new tab
- Open a **live tide & weather forecast** for Jeju (linked next to the map, sourced from [badatime.com](https://www.badatime.com/67/tide), which republishes official Korea Hydrographic and Oceanographic Agency tide data alongside KMA-sourced wind/wave forecasts)
- Toggle **dark/light mode** (follows system preference, no persistence — see [Design decisions](#design-decisions))
- Use it comfortably on **mobile** (collapsible filter drawer)

### Design decisions

- **No `localStorage` / cookies.** Theme is re-derived from `prefers-color-scheme` on every load. This is intentional — the project has no backend to justify persisted client state, and it keeps the app trivially embeddable/sandboxable.
- **No backend.** All data lives in `data.js` and ships with the page. Updating the dataset means editing a file and redeploying — see the guides below.
- **Naver Map, not an embedded map SDK.** The interactive map runs on MapLibre GL JS with free [OpenFreeMap](https://openfreemap.org/) tiles (no API key required). Naver's own Maps JavaScript SDK requires a Naver Cloud Platform Client ID, which this project does not have configured. Every beach name/marker still deep-links to the real Naver Map listing, satisfying the "click through to Naver" requirement without the paid SDK dependency.
- **"No lifeguard" is a criterion, not a warning banner.** It's modeled as a plain boolean like every other criterion so it slots into the existing filter/sort/recommend machinery for free. Several official Jeju-designated beaches (Hyeopjae, Hamdeok, Woljeongri) are correctly `noLifeguard: false` despite being informally described as unsupervised in some travel write-ups — see the [research notes](#research-notes-lifeguard-status-corrections) below. Treat this field as informational, not a safety guarantee; always check current conditions and posted signage on-site.
- **One tide/weather link, not a per-beach forecast.** All spots share the same island-wide link rather than a per-beach deep link, since Jeju's tide/wind data is published per named observation station, not per beach.

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Structure | Plain HTML5 | No framework needed for a single-page dashboard |
| Styling | Plain CSS3 with custom properties (design tokens) | Full control over theming (light/dark) without a build step |
| Logic | Vanilla JavaScript (ES5-leaning, IIFE-wrapped) | Zero dependencies, zero build tooling, loads instantly |
| Map | [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) via jsDelivr CDN | Open-source Mapbox GL fork, free, no API key |
| Map tiles | [OpenFreeMap](https://openfreemap.org/) (Positron style) | Free vector tiles, no API key, no usage cap |
| Icons | [Lucide](https://lucide.dev/) via unpkg CDN | Consistent, tree-shakeable icon set, loaded as a UMD bundle |
| Fonts | Cabinet Grotesk + Satoshi via [Fontshare](https://www.fontshare.com/), Noto Sans CJK via Google Fonts | Distinctive Latin UI type plus dependable Chinese, Japanese and Korean coverage |
| Tide/weather data | [badatime.com](https://www.badatime.com/67/tide) (republishes [KHOA](https://www.khoa.go.kr/swtc/main.do) tide predictions + KMA wind/wave forecasts) | One combined, free, no-signup page covering both tide times and marine weather for Jeju |

No `package.json`, no `node_modules`, no bundler. Open `index.html` in a browser (or serve the folder statically) and it runs.

---

## Project structure

```
.
├── index.html   # Markup: sidebar filters, header, 3 main panels
├── style.css    # Design tokens (CSS custom properties) + all styling
├── data.js      # REGIONS, CRITERIA, and the BEACHES array (the dataset)
├── i18n.js      # English, Simplified Chinese, Japanese, Korean UI + beach translations
├── app.js       # All application logic (filtering, map, table, recommendations)
└── README.md    # This file
```

There is a deliberate one-way data flow: `data.js` defines *what exists*, `i18n.js` defines *how it is translated*, `app.js` defines *how it's displayed and filtered*, and `index.html`/`style.css` define *where and how it looks*. You should almost never need to touch `app.js` to update beach data or add a beach — only to change *behavior*.

---

## Running it locally

Any static file server works. From the project root:

```bash
# Option A — Node's npx (no install)
npx serve .

# Option B — Python
python3 -m http.server 8000
```

Then open the printed local URL in a browser. There is no build step — edits to `data.js`, `app.js`, `style.css`, or `index.html` take effect on a page refresh.

---

## Source code documentation

### `data.js` — the data layer

Three exports (plain `const` globals, no module system):

#### `REGIONS: string[]`

```js
const REGIONS = ["North", "East", "South", "West"];
```

The four coast options used to populate the region radio buttons. Order here is the display order in the UI.

#### `CRITERIA: Criterion[]`

```ts
type Criterion = {
  key: string;    // property name looked up on each Beach object, e.g. "sand"
  label: string;  // human-readable checkbox label, e.g. "Good for photos"
  icon: string;   // Lucide icon slug, e.g. "camera" — see https://lucide.dev/icons
};
```

```js
const CRITERIA = [
  { key: "sand",     label: "Sand",                     icon: "palmtree" },
  { key: "photos",   label: "Good for photos",           icon: "camera" },
  { key: "snorkel",  label: "Good for snorkeling",       icon: "fish" },
  { key: "surf",     label: "Surfing",                   icon: "waves" },
  { key: "cafes",    label: "Cafes nearby",               icon: "coffee" },
  { key: "parking",  label: "Free parking nearby",        icon: "square-parking" },
  { key: "kids",     label: "Easy for young children",    icon: "baby" },
  { key: "showers",  label: "Free public showers",        icon: "shower-head" },
  { key: "sunbeds",  label: "Sun beds available",         icon: "umbrella" },
  { key: "windsurf", label: "Good for windsurfing",        icon: "wind" },
  { key: "kitesurf", label: "Good for kite surfing",       icon: "triangle" },
  { key: "noLifeguard", label: "No lifeguard",             icon: "eye-off" },
];
```

This array is the **single source of truth** for which criteria exist. `app.js` renders the checkbox list, table columns, and recommendation tags entirely by iterating over `CRITERIA` — it never hardcodes a criterion name. This is what makes adding/removing a criterion a data-only change (see the [guide](#guide-adding-a-new-criterion) below).

> Note on icons: `kitesurf` uses the `triangle` Lucide icon rather than a literal kite shape — `lucide-static` has no `kite` icon (verified against the CDN), so `triangle` was picked as the closest visual stand-in for a kite-sports symbol.

#### `BEACHES: Beach[]`

```ts
type Beach = {
  id: string;         // unique slug, kebab/lowercase, used as marker id and React-free "key"
  name: string;        // English display name
  nameKr: string;       // Korean display name (shown under the English name everywhere)
  region: "North" | "East" | "South" | "West";  // must be one of REGIONS
  lat: number;          // WGS84 latitude
  lng: number;           // WGS84 longitude
  sand: boolean;
  photos: boolean;
  snorkel: boolean;
  surf: boolean;
  cafes: boolean;
  parking: boolean;
  kids: boolean;
  showers: boolean;
  sunbeds: boolean;
  windsurf: boolean;
  kitesurf: boolean;
  noLifeguard: boolean;
  blurb: string;         // 1–2 sentence description, shown on map popups & recommendation cards
  naverUrl: string;      // full https://map.naver.com/p/search/<percent-encoded Korean name> URL
  sourceUrl: string;      // citation URL for where the facts/coordinates came from
};
```

Every boolean field name **must match a `key` in `CRITERIA` exactly**. `app.js` filters and scores beaches by doing `beach[criterion.key]` — there is no separate mapping table.

`naverUrl` is built as:

```
https://map.naver.com/p/search/<percent-encoded Korean beach name>
```

e.g. for 협재해수욕장 (Hyeopjae Beach):

```
https://map.naver.com/p/search/%ED%98%91%EC%9E%AC%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A5
```

You can generate this by URL-encoding the Korean name (`encodeURIComponent("협재해수욕장")` in any JS console, or an online URL-encoder).

---

### `app.js` — the application logic

Single IIFE (`(function () { "use strict"; ... })()`), no globals leaked except what `data.js` defines. Organized into commented sections, in order:

| Section | Responsibility |
|---|---|
| **Localization** | Detects the browser’s preferred language, applies URL overrides, updates document metadata and resolves translated UI/Beach content |
| **Theme** | Reads `prefers-color-scheme`, toggles `data-theme` attribute on `<html>`, re-renders the sun/moon icon |
| **Language menu** | Opens the globe-image selector, switches between English, Simplified Chinese, Japanese and Korean, and writes a shareable `?lang=<locale>` override |
| **Mobile sidebar toggle** | Opens/closes the filter drawer on narrow viewports, closes on outside click |
| **Filter state** (`selectedCriteriaKeys`, `matchesFilters`, `matchCount`, `regionMatches`) | Pure functions computing which beaches currently match the active region + checkbox selection |
| **Filter wiring** | Attaches `change` listeners to every checkbox/radio; calls `update()` on any change; `resetFilters()` clears everything |
| **Map** (`buildPopupHtml`, `createMarkers`, `updateMapMarkers`) | Initializes MapLibre GL JS, creates one DOM marker per beach colored by `REGION_COLORS[beach.region]`, shows/hides markers to match the active filter set, and calls `map.fitBounds(...)` when the visible set changes |
| **Table** (`renderTableHeader`, `setSort`, `sortValue`, `renderTable`) | Renders `<thead>`/`<tbody>` dynamically from `CRITERIA`, implements keyboard/click sorting with `aria-sort`, computes the "Match" column |
| **Recommendations** (`renderRecommendations`) | Scores every beach in the active region pool by count of matched *selected* criteria (or all 12 criteria for "well-roundedness" when nothing is checked), returns the top 3 |
| **Summary** (`renderSummary`) | Updates the localized matching-beaches sidebar text |
| **`update()`** | The single function that re-renders everything (table + map + recommendations + summary) after any state change — called once on load and once per filter change |

**Key implementation details:**

- `REGION_COLORS` (object, top of the Map section) maps each of the 4 regions to a hex color used for marker dots and the legend. If you add a 5th region, add a color here too.
- The table and checkbox list are never hand-written in `index.html` — they're built by iterating `CRITERIA` at runtime. This is why criterion changes never require touching markup.
- `matchCount(beach, keys)` counts how many of the given criterion keys are truthy on `beach`. It is reused by both the table's "Match" column and the recommendation engine's scoring, so the two views always agree.
- There is no map framework abstraction — MapLibre's vanilla API (`new maplibregl.Map(...)`, `new maplibregl.Marker(...)`) is used directly.

---

### `i18n.js` — translations and locale behavior

`APP_TRANSLATIONS` contains all user-facing interface copy for English (`en`), Simplified Chinese (`zh-CN`), Japanese (`ja`), and Korean (`ko`). `BEACH_TRANSLATIONS` contains the localized display names and descriptions for every beach.

On first visit, `app.js` chooses the first compatible value from `navigator.languages` (falling back to `navigator.language`). It detects the browser language only, not a visitor’s precise location or IP address. The header globe image opens a manual selector; choosing a language adds a shareable `?lang=en`, `?lang=zh-CN`, `?lang=ja`, or `?lang=ko` override to the URL. No cookies, analytics, or browser storage are used.

When adding a beach, add its three non-English `{ name, blurb }` entries to `BEACH_TRANSLATIONS` using the same `id` as `data.js`. A validation check should ensure every beach has all three translated entries.

---

### `index.html` — markup

Single page. Notable regions:

- `<aside class="sidebar">` — brand header, theme toggle, region radios (hand-written, since there are always exactly 4), the dynamically-populated `#criteriaList`, results summary, the "Suggest an edit" link (`#suggestEditBtn`), and the footnote.
- `<header class="header">` — mobile drawer toggle, page title and top-right globe-image language selector.
- `<main class="main">` — three `<section class="panel">` blocks in order: recommendations, map, table. Table `<thead>`/`<tbody>` are empty shells (`#tableHeadRow`, `#tableBody`) populated by `app.js`.

Every interactive/dynamic element carries a `data-testid` attribute for QA/automation purposes (e.g. `data-testid="checkbox-surf"`, `data-testid="link-suggest-edit"`).

---

### `style.css` — design tokens & styling

All colors, spacing, radii, and type sizes are CSS custom properties defined once in `:root` (light mode) and overridden in `[data-theme="dark"]` (and a `prefers-color-scheme: dark` media-query fallback). Component styles reference `var(--color-*)`, never hardcoded hex values, so dark mode is "free" everywhere except images.

Notable tokens:

```css
--color-primary        /* teal accent — CTAs, active states */
--color-surface         /* card / page background */
--color-surface-2       /* secondary surface, e.g. checkbox rows, footer */
--color-text / --color-text-muted / --color-text-faint
--radius-sm / --radius-md / --radius-lg / --radius-xl / --radius-full
```

Region marker/legend colors live in `app.js` (`REGION_COLORS`), not in CSS, since they're applied inline to dynamically created map markers.

Responsive breakpoint: **900px** — below this, the sidebar becomes a slide-in drawer (`.sidebar.open`).

---

## Guide: adding a beach

1. **Open `data.js`.**
2. **Copy an existing beach object** inside the `BEACHES` array as a template — e.g. the `hyeopjae` entry.
3. **Fill in every field**, matching the `Beach` type described [above](#beaches-beach):
   - `id` — a unique, lowercase, no-spaces slug (e.g. `saekdal2`). Used internally as a DOM id for its map marker, so it must be unique across the whole array.
   - `name` / `nameKr` — English and Korean display names.
   - `region` — must be exactly one of `"North" | "East" | "South" | "West"` (case-sensitive, matches `REGIONS` in the same file).
   - `lat` / `lng` — decimal degrees (WGS84). Get these from Google Maps ("right-click → What's here?") or Naver Map itself (see below).
   - One boolean per entry in `CRITERIA` (currently: `sand`, `photos`, `snorkel`, `surf`, `cafes`, `parking`, `kids`, `showers`, `sunbeds`, `windsurf`, `kitesurf`, `noLifeguard`). **Every key in `CRITERIA` must be present** — the app does not defensively handle missing keys, and an undefined boolean will render as unchecked/`false`-like everywhere.
   - `blurb` — one or two sentences, no HTML (it's inserted via `escapeHtml`-safe rendering, but keep it plain text).
   - `naverUrl` — see below.
   - `sourceUrl` — the URL of whatever page you used to verify the beach's facts (Visit Jeju, VisitKorea, a travel blog, etc.). This keeps the dataset auditable.
4. **Save, refresh the page** (no build step). The new beach should appear immediately in the table, map, and recommendation pool once its filters match.
5. **Verify:** check that the new marker appears on the map roughly where expected, that its `nameKr` renders correctly (no mojibake), and that clicking its name opens the correct Naver Map page in a new tab.

### Getting `lat`/`lng` and `naverUrl`

1. Search the beach's Korean name on [map.naver.com](https://map.naver.com).
2. Once you're on its detail panel, the URL bar (or the "Copy" / share option in Naver Map) gives you a shareable link — use `https://map.naver.com/p/search/<percent-encoded Korean name>` as the `naverUrl` value. You can percent-encode the name using any online URL encoder or `encodeURIComponent("여기에 이름")` in a browser's developer console.
3. For coordinates, Naver Map doesn't expose lat/lng as easily as Google Maps. The simplest approach: search the same Korean name on Google Maps, right-click the pin → **What's here?**, and copy the decimal coordinates shown at the bottom.

### When the beach isn't listed on Naver Map

Some coastline spots (tide pools, tidal flats, small coves) aren't registered as a searchable place on Naver Map. If a normal name search returns nothing relevant:

1. **Search a nearby landmark instead** — the closest fishing port (포구), village name (-리), or an adjacent named beach — and use that as the `naverUrl` target. Mention this substitution in the `blurb` or as a code comment above the beach object, e.g. `// naverUrl points to the nearest port; spot itself isn't a named Naver Map location`.
2. **Fall back to Naver Map's coordinate search.** Naver Map supports opening a raw coordinate pin via a URL like:
   ```
   https://map.naver.com/p/entry/place/coordinate/<lng>,<lat>?c=15,0,0,0,dh
   ```
   Verify this renders a usable pin before committing it — Naver's URL scheme for coordinate-only pins has changed in the past, so always click through and confirm in a browser rather than trusting the pattern blindly.
3. **As a last resort, link to VisitKorea or Visit Jeju's page for the spot instead of Naver Map**, and note the substitution in `sourceUrl`. This keeps the link useful for visitors even if it deviates from the "always Naver Map" rule — better than a dead/irrelevant link.

---

## Guide: adding a new criterion

Because `app.js` renders checkboxes, table columns, and recommendation tags purely by iterating `CRITERIA`, adding a criterion is almost entirely a `data.js` change.

1. **Pick a `key`.** Short, camelCase, and not already used (`sand`, `photos`, `snorkel`, `surf`, `cafes`, `parking`, `kids`, `showers`, `sunbeds`, `windsurf`, `kitesurf`, `noLifeguard` are taken).
2. **Pick a Lucide icon.** Browse [lucide.dev/icons](https://lucide.dev/icons) and copy the exact kebab-case slug shown under each icon (e.g. `tent`, `dog`, `sunrise`). Double-check the slug renders — a typo silently renders a blank icon instead of erroring.
3. **Add an entry to `CRITERIA`** in `data.js`, in the position you want it to appear in the sidebar/table (order in the array = display order everywhere):
   ```js
   const CRITERIA = [
     // ...existing entries...
     { key: "camping", label: "Camping allowed", icon: "tent" },
   ];
   ```
4. **Add the same key to every object in `BEACHES`.** This is the step that's easy to forget — a beach missing the new key will be treated as not matching that criterion (falsy) rather than throwing an error, so it fails silently. The safest way to avoid missing one:
   - Open `data.js`, use your editor's find-and-replace across the file, or
   - Run a quick sanity check in a browser console after loading the page:
     ```js
     BEACHES.forEach(b => { if (!(newKey in b)) console.warn('missing', newKey, 'on', b.id); });
     ```
     (replace `newKey` with your actual key, e.g. `"camping"`)
5. **Research and set the boolean value for each beach honestly.** Don't default everything to `false` and forget to fill them in — that silently makes the new filter useless. Cite a source for each fact if you can (add it as a code comment, or fold it into `sourceUrl` if it's the primary source for that beach already).
6. **Save and refresh.** The checkbox, its icon, the table column, and its appearance in recommendation-card tags all appear automatically — no `app.js` or `index.html` edit needed.

### Editing the value of an existing criterion for existing beaches

Since every beach's criteria are plain booleans on its object in `BEACHES`, just find the beach (search `data.js` for its `id` or `name`) and flip the field:

```js
{
  id: "gimnyeong",
  // ...
  showers: false,   // ← change this to true/false as needed
  // ...
}
```

No other file needs to change. If you're updating a fact, it's good practice to also update or add a `sourceUrl`/comment reflecting where the corrected information came from, so the dataset stays auditable.

### Removing a criterion

1. Delete its entry from the `CRITERIA` array in `data.js`.
2. Optionally (not required — unused keys are simply ignored) remove the corresponding field from every `BEACHES` object to keep the dataset tidy.
3. Save and refresh — the checkbox, table column, and any references to it in recommendation tags disappear automatically.

---

## Research notes: lifeguard status corrections

When the `noLifeguard` criterion was added, every beach's supervision status was independently re-verified against official Jeju/Seogwipo tourism sources rather than trusted blindly. This turned up a few corrections worth documenting so the dataset stays auditable:

- **Hyeopjae, Hamdeok, and Woljeongri are official Jeju-designated beaches with seasonal lifeguards.** All three are correctly `noLifeguard: false`, even though some informal write-ups group them with "quiet, unsupervised" spots.
- **Sehwa, Sagye (Yongmeori Coast), Gwangchigi, and Sinsan are genuinely not officially designated/supervised** and are correctly `noLifeguard: true`.
- **Panpo Port and Udo's Seobin Baeksa Beach (Hongjodangdae) both have seasonal lifeguards** despite being sourced from research on "unsupervised/hidden" spots — both are set to `noLifeguard: false`, with the nuance called out in their `blurb`.
- **Hwangwooji Coast (황우지해안) has been closed to public entry since July 2023** due to rockfall risk. Its `snorkel` field is set to `false` to reflect the current closure rather than its historical use — this is a live-access warning, not a description of the spot's underlying quality.

If you're re-verifying or contesting any of these, please cite an official source (Visit Jeju, a local government notice, or a recent on-the-ground report) via the "Suggest an edit" flow below.

---

## Research provenance: recent additions

The entries below were added in August 2026. Their Boolean flags are deliberately conservative: an activity or facility is marked available only where an official tourism listing or current map listing supports it.

| Spot | Primary source | Map verification | Scope of evidence |
|---|---|---|---|
| Hado Beach (하도해수욕장) | [Visit Jeju](https://www.visitjeju.net/kr/detail/view?contentsid=CONT_000000000500677) | [Naver Map](https://map.naver.com/p/search/%ED%95%98%EB%8F%84%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A5) · [Kakao Map](https://place.map.kakao.com/11340501) | Broad sand, shallow water, snorkelling/kayaking and public shower/toilet facilities. Map listings verify the public parking, family-oriented water play and seasonal safety coverage. |
| Ojeoyeo Rock (오저여) | [VisitKorea linked data](http://data.visitkorea.or.kr/linkedview/3071816) | [Naver Map](https://map.naver.com/p/search/%EC%98%A4%EC%A0%80%EC%97%AC) · [Kakao Map](https://place.map.kakao.com/1365381) | Low-tide reef, sunrise/sunset scenery, exact coordinates and parking. It remains classified as an unsupervised photo/walk stop rather than a swimming beach. |
| Namwon Keuneong Coast (큰엉해안경승지) | [Visit Jeju](https://www.visitjeju.net/en/detail/view?contentsid=CNTS_000000000019750) · [VisitKorea](https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=77775) | [Naver Map](https://map.naver.com/p/search/%EB%82%A8%EC%9B%90%20%ED%81%B0%EC%97%89%ED%95%B4%EC%95%88) · [Kakao Map](https://place.map.kakao.com/339316085) | Cliff-and-cave coastal walk, viewpoints, toilets and free parking. It remains marked unsupervised and non-swimming; [Tripadvisor](https://www.tripadvisor.com/Attraction_Review-g297885-d25437990-Reviews-Namwon_Keuneong_Coastal_Walkway-Jeju_Jeju_Island.html) provides additional visitor confirmation of the walk and toilets. |

---

## Contributing

Spotted a wrong fact, an outdated price, a beach that should be added, or a bug? Use the **"Suggest an edit"** button in the app sidebar — it opens this repo's [issue creation page](https://github.com/AntoineChalons/jeju-beach-finder/issues/new) in a new tab. Please include:

- The beach name (English + Korean if known)
- What's wrong or what should be added
- A source link if you have one (an official tourism page, a recent blog post, etc.)

Pull requests are welcome too — see the guides above for how the dataset and criteria are structured.
