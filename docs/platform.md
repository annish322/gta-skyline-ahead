# Platform notes

What was found in the audit, how the records work, what is finished, and what would need a server. Written December 30, 2026.

## Audit and plan

**Kept.** The 3D skyline, street map, 298 tracked towers and their pages, timeline, community impact, before and after, tower comparison, standing reports, the hash addresses, and the no-build static setup.

**Improved.** Municipal files were one flat list in `official.json`, with a status squeezed into three letters. Each page worked out its own totals. Load dates were typed into a dozen files. Nothing recorded what changed.

**New.** One set of project records, a source registry, a status mapping, an ingest with change detection, and pages that all read from them.

## Platform transformation, in eight phases

Started January 1, 2027. Each phase is tested and reviewed before the next one begins.

| Phase | Builds on | Adds | Limits known now |
| --- | --- | --- | --- |
| 1. Design system and home page (built) | `theme.css`, shared records, embedded 3D | Manrope and IBM Plex Mono, one set of colour tokens, new navigation, new home page (`home.js`) | No newsletter: nothing here can send one |
| 2. 3D atlas and architecture (built) | `explorer.js`, `skyline/` | Landmark shapes from parts mapped in OpenStreetMap (`skyline/roofs.js`, `3d/marks.json`), window depth and district materials in `skyline/look.js` and `skyline/shape.js`, and architects, styles and materials in `architecture.js` | Windows and ordinary building materials are illustrative. Most finished towers have no sourced architect yet. The Mississauga clock tower and the Royal York are lower on the map than their published heights, and the panel says so |
| 3. Urban Observatory and Architectural Atlas (built) | `atlas/` layers, census tables, tower records | `observatory.js`: twelve measures for 1,339 census tracts, any two at once, with the overlap counted beside what chance would give. `buildings.js`: 720 buildings and projects by style, period, use, height and municipality | Jobs are from May 2021. Land shares come from OpenStreetMap, not zoning. Homes in open files exist only for Toronto and Oakville. Nine in ten documented buildings are in Toronto |
| 4. Neighbourhood profiles and relationships (built) | `dossier.js`, `places.js`, `site.js` | `connections.js` with the link rules in `relate.js`; `profile.js` adds boundary, building age, documented buildings, land, jobs and planning areas to all City neighbourhoods, growth areas and municipalities. Planning areas and employment centres are open data for Toronto only |
| 5. Historical Atlas and change detector (built) | `timeline.js`, atlas years, `changes.json` | `history.js`: shorelines 1818 to 1910, aerial photos for 15 years from 1931 to 2025, buildings, subway and 14 sourced milestones on one year slider. `changes.js`: two photos with a line to drag, and dated records from 25,853 City permits, towers, buildings, approvals and milestones. Photos and permits cover the City of Toronto only, and permits start in 2017 |
| 6. Infrastructure Atlas and corridors (built) | `infra.js`, `transit.js` | `infrastructure.js`, `net.js`: ten kinds of network on one map, a profile for each item, cycling by year, 1,231 bridges, and seven corridors from end to end | Cycling and bridges cover Toronto only. Four provincial road projects have no open route file and are listed, not drawn. We found no open traffic counts after 2016 |
| 7. Growth simulator and monitoring (built) | `atlas/map.js`, `watch.js`, `workspace.js`, `past.js` | `simulator.js` with its arithmetic in `sim.js`: height, density, uses, green space and transit on any GTA site. `monitor.js`: dated events at every saved place, line, corridor and project, plus saved scenarios and bookmarks | Alerts by email need a server. Permits cover Toronto only. No transit share has been measured near Lines 5 and 6 yet |
| 8. Integration and polish (built) | Everything above | Compare Areas adds population, jobs, green space and standing tall buildings for any place, including growth corridors, which can also be reported on. Every project, site and area page links to the same spot in the other tools. Twelve doors on the home page, labelled sliders, and checks of links, contrast, page weight and five screen widths | Building heights miss buildings with no recorded height. Census figures for small areas are rough. Not tested with a screen reader or on a physical phone |

Addresses after phase 1: `#/` is the home page and `#/atlas` is the map. Old atlas links such as `#/?sel=tower:skytower` still open the atlas. The earlier overview page is at `#/overview`. The home page reads `meta.json` `home`, which `ingest/run.mjs` computes from the records.

## How data flows

```
municipal open data
  -> ingest/run.mjs     fetch, normalise, join by site, match towers, compare with the last load
  -> data/*.json        records, applications, changes, areas, meta, snapshots
  -> records.js         one record per project, shared by every page
  -> dossier.js         one computed summary per place
  -> pages, PDF (pdf.js), Excel / CSV / GeoJSON (exports.js)
```

| File | Holds |
| --- | --- |
| `data/records.json` | One row per site. `fields` names the columns |
| `data/applications.json` | Every application behind each record |
| `data/changes.json` | Differences between loads |
| `data/snapshots/` | The compared fields from each load |
| `data/meta.json`, `data/asof.js` | Load dates and counts |
| `data/areas.json` | Census facts, schools, libraries and child care for Toronto |
| `status.js` | The nine stages, and the rule for each municipal wording |
| `sources.js` | Every dataset: provider, licence, credit line, limits. Also sources checked and not loaded |
| `ingest/links.json` | Towers matched to municipal files by hand |

**A place** is one string, used in every address and tool: `gta`, `city:Vaughan`, `nb:Annex`, `hood:sc`, `line:ontario`, `near:43.70,-79.39,1,Label` or `ids:A,B`.

**IDs** come from the municipality and its first file number, for example `VAU-19T-20V001`. Older `#/record/T~...` links still open. The exception is 136 minor files that are now left out on purpose; the Methodology page lists the kinds.

## Refreshing

`node ingest/run.mjs` loads everything and stops without writing if a feed fails. Then run the three checks. `.github/workflows/refresh-data.yml` does the same each Monday and opens a pull request. It has not run yet: it starts only when it is on the default branch, and the repository must allow Actions to create pull requests.

## What needs a server

The business side, its API design and the reviews it needs are in [commercial.md](commercial.md).

The site is static and public, so none of this exists and none of it is advertised as available.

| Feature | Needs |
| --- | --- |
| Accounts, shared lists, sync between devices | Sign-in service, private database |
| Alerts by email | Sign-in, stored lists, a daily job, a mail service |
| Paid plans | Sign-in, a payment provider, access checks on a server. A payment link alone cannot lock a page |
| An API | A server that checks keys and limits use |
| Private client data | Private storage with access rules |

Possible tiers, not offered: **Free** (what is public now), **Professional** (saved work on any device, alerts, branded reports), **Organization** (shared workspaces, API, custom coverage).

## Risks

- A municipality can rename a field or a status. Unknown wording becomes "Not classified" and is never guessed; a missing feed stops the load.
- Homes and floor area are published only by Toronto and Oakville, so totals elsewhere are blank.
- Applications are joined by address. A site filed under two very different addresses stays as two records.
- Saved items live in one browser and are lost if its storage is cleared.
