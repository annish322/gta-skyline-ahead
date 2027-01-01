# GTA Skyline Ahead

Sourced development records for the Greater Toronto Area: a 3D skyline and map, a database of about 6,000 projects with their official wording, analytics for any place, side-by-side comparison, PDF and spreadsheet exports, and a log of what changed between loads. How it fits together: [docs/platform.md](docs/platform.md).

Live site: https://annish322.github.io/gta-skyline-ahead/

## Files

| File | What it holds |
| --- | --- |
| `projects.js` | Most records. **Add new projects here**; see [ADDING-DATA.md](ADDING-DATA.md) |
| `data.js` | The original, longer records, neighbourhoods, photo credits and stations. Merges everything into one list |
| `districts.js` | The 26 named areas you can jump to in the 3D skyline |
| `config.js` | Contact email and payment links |
| `sponsors.js` | Paid panels on profiles (empty for now) |
| `home.js` | The home page: figures, live 3D preview, dated changes and research |
| `atlas.js`, `atlas/` | The Regional Atlas, at `#/atlas`. `map.js` draws the map (MapLibre), `layers.js` lists the layers and years, `facts.js` fills the details panel, `data.js` loads the files and lists every source. The `.json` files are built by [`tools/atlas/`](tools/atlas/README.md) |
| `theme.css` | The dark look of the whole site, and the white one for reports |
| `app.js` | Page addresses, overview, developments, profiles, map page, neighbourhoods, timeline, about |
| `pro.js` | Analytics, data explorer, comparison, reports, industry tools, sponsor builder |
| `history.js`, `changes.js`, `past.js`, `swipe.js` | Historical Atlas (`#/history?y=`) and Change Detector (`#/changes?at=&from=&to=`). `past.js` holds the photo years, shorelines, milestones and every dated event around a point. `data/past/` is made by `tools/atlas/past.mjs` from City building permits |
| `infrastructure.js`, `net.js` | Infrastructure Atlas (`#/infrastructure`), a profile for each line, highway, airport and yard (`#/infrastructure/<id>`), and seven Growth Corridors (`#/corridors/<id>`). `data/network.json`, `data/bikes.json` and `data/bridges.json` are made by `tools/atlas/network.mjs` |
| `simulator.js`, `sim.js` | Growth Simulator, at `#/simulator?at=<lat>,<lng>&v=<scenario>`. Hypothetical buildings on a real site in 3D. `sim.js` holds the arithmetic and the source of every ratio, and is covered by `ingest/test.mjs` |
| `monitor.js`, `watch.js` | Regional Monitor, at `#/monitor`: dated events at the saved places. `watch.js` keeps the saved list in the browser |
| `connections.js`, `relate.js` | Connections, at `#/connections?of=<kind>:<id>`. `relate.js` holds every link rule (distance, overlap, same developer) and the census and tall-building counts for any place (`ground`), and is covered by `ingest/test.mjs` |
| `profile.js`, `data/planning.json` | The past, character, land, jobs and planning-area section on every area page. The planning areas are made by `tools/atlas/planning.mjs` |
| `observatory.js`, `atlas/measures.js` | Urban Observatory, at `#/observatory`. `measures.js` defines each measure, its source and its limits; `atlas/more.json` holds jobs and land shares per census tract |
| `buildings.js`, `data/buildings.json` | Architectural Atlas, at `#/architecture`. Facts from Wikidata, photos from Wikimedia Commons with their licences, joined with our own projects and landmarks |
| `places.js`, `transit.js`, `impact.js`, `compare.js`, `record.js` | Neighbourhood profiles, transit pages, community impact, before and after, municipal file pages |
| `timeline.js`, `insights.js` | Activity list on the timeline; official charts on the analytics page |
| `areas.js` | Side-by-side comparison of districts and municipalities |
| `city.js` | One page for each municipality |
| `area.js` | Combined impact of everything planned in an area, on the community impact page |
| `watch.js` | The watchlist, kept in the visitor's browser |
| `studies.js` | Four standing reports: GTA overview, Toronto high-rises, transit-oriented development, municipal comparison |
| `intel.js`, `readers.js` | Neighbourhood intelligence reports, written for six kinds of reader |
| `infra.js` | Transit, hospital, park and road projects, each with its source |
| `records.js`, `dossier.js` | The project records every page shares, and one computed summary per place |
| `status.js`, `sources.js` | Status mapping and source registry |
| `database.js`, `record.js`, `analysis.js`, `compareto.js` | Data explorer, project page, place analytics, comparisons |
| `report.js`, `pdf.js`, `exports.js` | Report builder, PDF, Excel, CSV and GeoJSON |
| `workspace.js`, `industry.js`, `methodology.js`, `hoods.js` | Saved items and change log, tools by profession, method, areas index |
| `ingest/`, `data/` | Loads and compares municipal files; what it wrote. `node ingest/test.mjs` checks it |
| `site.js`, `pipeline.js`, `market.js`, `services.js`, `plans.js` | Site Intelligence, Pipeline Index, market reports, data and enterprise pages, proposed prices. See [docs/commercial.md](docs/commercial.md) |
| `address.js`, `data/addr/` | Toronto address search from the City's address points. `node ingest/places.mjs` rebuilds the files |
| `kit.js`, `find.js` | Data loading, evidence labels, sliders, printable maps; search box |
| `density.json` | Homes on file and boundaries by Toronto neighbourhood, written by the ingest |
| `places.json`, `parks.json`, `transit.json` | Census and services by neighbourhood; park shapes; transit lines |
| `core.js` | Shared formatting, scale drawings, downloads |
| `motion.js` | Page entrances, scroll reveals and sliding controls. Does nothing when the visitor asks for reduced motion |
| `map.js` | Street map (Leaflet), loaded only when opened |
| `explorer.js` | 3D skyline (three.js), loaded only when opened: camera, controls and what is switched on |
| `skyline/` | The rest of the 3D skyline. `world.js` builds the model, `look.js` its materials and light, `shape.js` and `landmarks.js` the buildings, `roofs.js` the landmarks whose parts are mapped in OpenStreetMap (`3d/marks.json`, rebuilt by `node tools/landmarks.mjs`), `years.js` the year and filter rules, `ui.js` and `panel.js` the controls and project panel, `context.js` neighbourhoods and parks. `node skyline/test.mjs` checks the year rules, and `tools/model-test.html`, opened in a browser, checks the landmark shapes |
| `architecture.js` | Architects, styles and outside materials of finished towers, each with the article it was read in |
| `check.js` | Data self-check: `node check.js` |
| `geo.json`, `lanes.json` | Main streets and shoreline; small streets |
| `3d/` | The 3D city: `core.json` (tall buildings downtown and every tracked project, loaded first), `far.json` (all other buildings 16 m and up, loaded after), one file per 4 km square for the rest, `ground.png` (how built-up the land is) |
| `city3d.json`, `city/`, `tools/` | Detailed downtown shapes and outlines matched to tracked towers, and the scripts that merge them with Overture Maps buildings and the City of Toronto's 3D Massing heights into `3d/`. `tools/cityheights.mjs` holds the rules for when a City height is used. Not loaded by the site |
| `img/m/`, `img/s/` | 3D preview pictures, and smaller copies of the photos for cards and phones. Redraw them with `tools/stills.html` and `tools/photos.html` after changing the model, adding a project or adding a photo; `tools/stills.mjs` explains how |
| `reports/` | PDF copies of the standing reports and sample neighbourhood reports |

There is no build step. Serve the folder with any web server; opening `index.html` directly will not work.

## Rules for the data

- Every record links to the source of its figures. "Approved" also needs a source for the approval.
- Unknown values stay blank or say so. A figure read from a description is marked as derived.
- A future tower appears in a year view only if a published completion year supports it. Undated plans stay out until the visitor adds them, and are always see-through.
- Every card, panel and page shows the source, the last-checked date (`VERIFIED` in `core.js`) and whether a year is confirmed, a published estimate or not verified.
- Sponsored panels are labelled and never change a fact, a status or an order.

## What the municipal files cover

Toronto, York Region, Brampton and Oakville open data. Home counts and floor area are published only by Toronto and Oakville. `data/meta.json` has the load dates. Refresh with `node ingest/run.mjs`; a weekly GitHub Action opens a pull request with the same result once it is on the default branch.

## Charging for products

The reports, data downloads and industry views all work and are free. Two things are needed before you can charge:

1. **A way to take payment**, such as a Stripe Payment Link. Paste it in `config.js` and a "Buy" button appears beside the product.
2. **Somewhere private to keep paid content.** This site and its repository are public, so anything in them can be copied, whatever the page says. Sell what is *not* here: custom reports, scheduled updates and wider datasets, delivered by email. A login needs a separate service.

Until `email` is set in `config.js`, enquiries open as public GitHub issues.

**Project inquiries** are the exception, because they carry a visitor's name and contact details. "Inquire about this project" in the 3D skyline sends only to `inquiries` in `config.js` (a form service address or an email), or to `email`. With neither set, the button does not appear on the live site; a local preview shows it but sends nothing. Visitors choose whether their details may be passed to an agent or developer, and each inquiry says `Yes` or `No`: respect it.

## Credits

Building data: UrbanToronto, Wikipedia, CTV News, municipal documents and the other pages linked on each record. Map, streets and building shapes: OpenStreetMap contributors (Open Database License) and Overture Maps Foundation, including Microsoft building footprints. Toronto building heights: City of Toronto 3D Massing 2026. Contains information licensed under the Open Government Licence – Toronto. Photos: Wikimedia Commons, each credited with its licence on the About page. Developers' renderings are linked, not copied.
