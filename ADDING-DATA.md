# Adding and updating developments

Everything on the site (cards, map, 3D, timeline, analytics, reports, downloads) reads the same list, so one edit updates all of it.

## Add an upcoming project

Add one object to `PROJECTS` in `projects.js`:

```js
{id:"example-100",n:"100 Example Street",c:"Toronto",hood:"mid",s:"Approved",a:"100 Example Street",at:[43.7001,-79.3999],
 h:165.4,f:50,homes:520,ten:"Rental",type:"Residential",d:"Developer Name",r:"Architect Name",
 t:"One plain sentence on what it is.",why:"City Council approved it in July 2026.",whyUrl:"https://…",u:"https://…"},
```

| Field | Meaning | Required |
| --- | --- | --- |
| `id` | Lowercase words with dashes. It is the page address, so never change it later | yes |
| `n`, `c` | Name, municipality | yes |
| `hood` | Neighbourhood id from `HOODS` in `data.js` | yes |
| `s` | `Under construction`, `Approved`, `Proposed` or `Completed` | yes |
| `at` | Latitude, longitude. Add a third value `1` if the position is approximate | yes |
| `f` | Storeys (of the tallest building) | yes |
| `u` | Link to the source of the figures | yes |
| `t` | One-sentence description | yes |
| `why`, `whyUrl` | What the approval is, and its source | for `Approved` |
| `h` | Height in metres. Leave out if not published | no |
| `y` | Published completion year. Never estimate one | no |
| `top` | `1` when the tower has reached full height | no |
| `tw`, `rng` | Number of buildings, and their storeys as text | no |
| `homes`, `ten` | Home count; `Rental`, `Condo` or `Mixed` | no |
| `a`, `d`, `r`, `type` | Address, developer, architect, building type | no |

## Update a project

Search for its `id` in `projects.js`, or in `data.js` for the original records, and edit the fields. When a tower finishes, set `s:"Completed"` and `y`.

## Add a neighbourhood

Add it to `HOODS` in `data.js` with an id, name, municipality, text and bounds. Then add the id to an area in `districts.js`, or the 3D view cannot place it.

## Give a tower its own look in 3D

Heights and outlines come from the record and the map data. To change the cladding or shape of a well-known building, add its id to `skyline/landmarks.js`. Describe only what a source or a photo shows; every other tower keeps an illustrative facade.

## Add or update an infrastructure project

Edit `INFRA` in `infra.js`. Every entry needs a status, an official link (`u`) and dated milestones (`ms`). Leave the opening as “No date” unless the agency publishes one.

## Municipal planning files

Never edit `data/` by hand. Run `node ingest/run.mjs`, then `node ingest/test.mjs`, and read `data/changes.json` before publishing. New status wording goes in `status.js`; to match a tower to its municipal file, add it to `ingest/links.json`.

## Add a sponsored panel

The Sponsor page produces an entry. Paste it into `SPONSORS` in `sponsors.js`. It shows from its start date to its end date.

## Before publishing

1. Run `node check.js`. It lists any missing source, unknown neighbourhood or odd figure. Then run `node skyline/test.mjs`, which checks the year and filter rules in the 3D view.
2. Update the "checked" date: `VERIFIED` in `core.js`. The ingest sets the municipal load date itself.
3. If the figures changed a lot, open Reports, save each kind and the samples as PDF again and replace the files in `reports/`.
