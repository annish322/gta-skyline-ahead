# GTA Skyline Ahead

An independent, sourced guide to upcoming, rising and completed towers in the Greater Toronto Area: photo profiles, a street map, neighbourhood pages, construction photo histories and a 3D model of downtown Toronto.

Live site: https://annish322.github.io/gta-skyline-ahead/

## Files

- `index.html`, `styles.css`: page shell and design
- `data.js`: every tower, neighbourhood, photo credit and station
- `app.js`: pages, filters and construction tracker
- `map.js`: street map (Leaflet)
- `explorer.js`: 3D downtown (three.js), loaded only when opened
- `check.js`: data self-check, with instructions in its first line
- `geo.json`, `city3d.json`: streets, shoreline and building shapes from OpenStreetMap

There is no build step. Serve the folder with any web server; opening `index.html` directly will not work.

## Rules for the data

- Every tower links to the source of its figures. "Approved" also needs a source for the approval.
- Unknown values stay blank or say so. Nothing is estimated.
- In the 3D timeline, towers without a published date never appear as solid buildings.

## Credits

Building data: UrbanToronto, Wikipedia, CTV News and the other pages linked on each tower. Map and building shapes: OpenStreetMap contributors, Open Database License. Photos: Wikimedia Commons, each credited with its licence on the About page. Developers' renderings are linked, not copied.