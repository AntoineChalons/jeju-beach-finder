# Jeju Beach Finder

A sortable comparison dashboard, interactive map, and recommendation engine for
choosing a beach on Jeju Island, South Korea.

**Live demo:** see the About section of this repository for the deployed URL.

## What this project does

The app compares 29 official beaches, coves, ports, and water-sports points.
Users can:

- Filter by coast and 12 beach criteria.
- See synchronized recommendations, map markers, and table rows.
- Sort the comparison table.
- Open each location in Naver Map.
- Switch between English, Simplified Chinese, Japanese, and Korean.
- Use the responsive interface in light or dark mode.

The browser downloads a generated SQLite database and queries it with sql.js.
The app remains a static GitHub Pages site. It has no application server.
The header subtitle reads the current beach count from the loaded database.

## Data architecture

The project uses three repositories:

| Repository | Visibility | Purpose |
|---|---|---|
| `AntoineChalons/jeju-beach-finder` | Public | Static web app and UI translations |
| `AntoineChalons/jeju-beach-data` | Private | Source CSV files, validation, tests, and SQLite build tools |
| [`AntoineChalons/public-data`](https://github.com/AntoineChalons/public-data) | Public | Generated `beaches.db` artifact |

The CSV files in the private data repository are the source of truth. A GitHub
Actions workflow validates them, builds `beaches.db`, checks its integrity, and
publishes only the database to `public-data`.

The production app loads:

```text
https://antoinechalons.github.io/public-data/beaches.db
```

Do not add source CSV files or generated database files to this repository.

## Tech stack

| Layer | Choice |
|---|---|
| Structure | Plain HTML5 |
| Styling | Plain CSS with custom properties |
| Logic | Vanilla JavaScript |
| Data query | sql.js and WebAssembly |
| Map | MapLibre GL JS |
| Tiles | OpenFreeMap |
| Icons | Lucide |
| Hosting | GitHub Pages |

There is no package manager, bundler, or application backend.

## Project structure

```text
docs/
├── app.js          # Filters, recommendations, map, table, and UI behavior
├── bootstrap.js    # Loads the database before app.js starts
├── data-config.js  # Stable coast and criterion definitions
├── db-loader.js    # Downloads and queries beaches.db with sql.js
├── i18n.js         # UI translations only
├── index.html      # Page markup and third-party scripts
├── style.css       # Design tokens and responsive styling
└── vendor/sql.js/  # Pinned sql.js 1.13.0 runtime and license
README.md
```

The runtime data flow is:

```text
private CSV files
  -> validation and SQLite build
  -> public-data/beaches.db
  -> db-loader.js
  -> BEACHES and BEACH_TRANSLATIONS
  -> app.js
```

## Run locally

Serve the `docs` directory:

```bash
python3 -m http.server 8000 --directory docs
```

Then open `http://localhost:8000`. By default, the local app uses the published
database.

To test a locally built database, serve the database from a second local server:

```bash
python3 -m http.server 8001 --directory /path/to/jeju-beach-data/build
```

Then open:

```text
http://localhost:8000/?database=http://localhost:8001/beaches.db
```

The database server must allow cross-origin requests. You can also set
`window.JEJU_BEACH_DATABASE_URL` before `db-loader.js` runs.

## Update beach data

Data changes belong in the private `jeju-beach-data` repository.

1. Edit `data/beaches.csv` for facts, coordinates, criteria, links, and English
   text.
2. Edit `data/translations.csv` for Chinese, Japanese, and Korean names and
   descriptions.
3. Keep one source URL for every beach.
4. Run the local validation and tests documented in that repository.
5. Commit and push to `main`.
6. Confirm that the `Publish beach database` workflow succeeds.
7. Confirm that `public-data/beaches.db` was updated.

Do not edit `beaches.db` directly. The next workflow run will replace it.

## Add a beach

Add one row to `data/beaches.csv`. Required values include:

- A unique alphanumeric `id`.
- English and Korean names.
- A coast: `North`, `East`, `South`, or `West`.
- WGS84 latitude and longitude.
- `0` or `1` for every criterion.
- An English description.
- A Naver Map URL.
- A source URL.

Then add exactly three rows to `data/translations.csv`, one for each locale:
`zh-CN`, `ja`, and `ko`.

The validator rejects duplicate IDs, invalid coordinates, invalid booleans,
missing translations, and malformed URLs.

## Add a criterion

A criterion change affects the data schema and the app. Update all of these
locations:

1. `data/beaches.csv` and `tools/schema.py` in `jeju-beach-data`.
2. The `beaches` table and import/export tools in `jeju-beach-data`.
3. The SQL query and field mapping in `docs/db-loader.js`.
4. The `CRITERIA` array in `docs/data-config.js`.
5. Criterion labels in every locale in `docs/i18n.js`.

Add tests for the new field before publication.

## Design and safety decisions

- Theme follows the system preference and is not stored.
- MapLibre and OpenFreeMap provide the map without an API key.
- Beach names link to Naver Map rather than an embedded Naver SDK.
- `noLifeguard` is a filter criterion, not a safety guarantee.
- Source URLs remain attached to each database record and appear in map popups.
- Classifications must be conservative. Check current conditions and posted
  signs before entering the water.

## Contributing

Open an issue or use the in-app Suggest an edit link. Public code changes can use
pull requests in this repository. Data changes require access to the private
`jeju-beach-data` repository.

## License

MIT
