# Atlas data

These scripts turn public downloads into the small files in `atlas/`. Nothing here runs on the website.

Put the downloads in one folder outside the repository, open a terminal there, install the shape tool with `npm i mapshaper`, then run:

```
node <repo>/tools/atlas/build.mjs <repo>
```

| File made | From | Publisher and licence | Date |
| --- | --- | --- | --- |
| `municipalities.json`, `regions.json`, `tracts.json` | 2021 census boundary files; Census Profile 2021 | Statistics Canada, Statistics Canada Open Licence | Published 2022 |
| `neighbourhoods.json` | Neighbourhoods; Neighbourhood Profiles 2021; census tracts for population | City of Toronto, Open Government Licence – Toronto | Refreshed November and December 2026 |
| `population.json` | Table 17-10-0152; Ontario population projections 2025 to 2051 | Statistics Canada; Ontario Ministry of Finance, Open Government Licence – Ontario | January 2026; summer 2026 |
| `transit.json` | TTC Routes and Schedules; GO Transit schedule; busways from OpenStreetMap | City of Toronto; Metrolinx; OpenStreetMap contributors (ODbL) | December 2026 |
| `ravines.json` | Ravine and Natural Feature Protection Area | City of Toronto | July 2019 |
| `conservation.json` | Named conservation areas and provincial parks | OpenStreetMap contributors (ODbL) | December 2026 |
| `jobs.json` | Toronto Employment Survey 2025, on secondary plan areas from 2017 | City of Toronto | 2025 |
| `more.json` (made by `areas.mjs`) | Place of work status, table 98-10-0500, census tracts of work; industrial, commercial and retail land from OpenStreetMap (Overpass, `landuse=`); `parks.json`; `conservation.json` | Statistics Canada Open Licence; OpenStreetMap contributors (ODbL) | 2021 Census; January 2027 |
| `data/planning.json` (made by `planning.mjs`) | City of Toronto: secondary plans, business improvement areas, Minister-approved major transit station areas (NAD27 grid, converted to within about 40 m) | Open Government Licence – Toronto | Loaded January 1, 2027 |
| `data/past/` (made by `past.mjs`) | City of Toronto: cleared and active building permits, one JSON file per status and type from the datastore API; heritage shoreline evolution (shapefile) | Open Government Licence – Toronto | Permits of December 31, 2026 |
| `data/network.json` (made by `network.mjs`) | OpenStreetMap through Overpass: motorways, seven corridor streets, airports, runways and named CN and CPKC yards | Open Database Licence 1.0 | January 1, 2027 |
| `data/bikes.json`, `data/bridges.json` (made by `network.mjs`) | City of Toronto: Cycling Network, Bridge Structure | Open Government Licence – Toronto | November 16 and December 1, 2026 |
| `../data/buildings.json` (made by `buildings.mjs`) | Buildings with a recorded style or architect; photos and licences; demolished buildings by Wikipedia category | Wikidata (CC0); Wikimedia Commons, licence kept for each photo | January 2027 |
| `stats.json`, `names.json` | Worked out from the files above | | |

## Rules and limits

- **Subway years.** Each piece of track carries the year its section opened, set by hand in `build.mjs`. The former Line 3 is not included.
- **Subway length** is half of the mapped track, because both directions are mapped.
- **Route length** counts a street or track once, however many routes use it, and only inside the five regions.
- **Near a station** means within 1 km in a straight line of a subway, light rail or GO station. Residents are assumed to be spread evenly inside each census tract, so the figure is an estimate.
- **Homes by age** counts homes that were standing in 2021. Homes torn down before then are not in it.
- **Jobs.** Areas whose name changed since 2017 are left out. No open job count by area was found for the other four regions.
- Scugog and Brock have no census tracts, so each shows one average.
- Shapes are simplified by up to 45 m. Do not use them for legal or survey work.

When you refresh a download, also update its date in `SOURCES` in `atlas/data.js`.
