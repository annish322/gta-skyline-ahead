# Commercial platform

What the business side of the site does, what it cannot do yet, and what each missing part needs. Written December 31, 2026.

## What works today, free, in the browser

| Section | Address | Does |
| --- | --- | --- |
| Industry overview | `#/industry` | Landing page, live example, tools by field, coverage |
| Development Intelligence | `#/intelligence` | 6,133 records. Filters: place, circle around a point, map area, status, use, storeys, height, homes, date. Table, map and 3D views, comparison, export |
| Site Intelligence | `#/site?at=lat,lng&r=0.5&n=Name` | Any point at 250 m, 500 m, 1 km or 2 km: projects, homes by stage, infrastructure, 3D, summary, PDF, Excel |
| Pipeline Index | `#/pipeline` | 158 Toronto neighbourhoods on five measures, with the working |
| Market Reports | `#/market-reports` | Five place reports and one corridor report, as PDF |
| Data Services | `#/data-services` | Six datasets with fields, source, dates, limits and licence |
| Enterprise | `#/enterprise` | Services, proposed plans, request form |
| Workspace | `#/workspace` | Saved sites, projects, searches and comparisons, in folders, with recorded changes |

## Where each part lives

| Concern | File |
| --- | --- |
| Prices and plan contents. **The only file to edit for these** | `plans.js` |
| Analysis around a point | `site.js`, on top of `dossier.js` and `records.js` |
| Index method | `pipeline.js` |
| Report templates | `market.js` (`TEMPLATES`), layouts in `pdf.js` |
| Dataset catalogue. Add an entry to `CATALOGUE` to add a dataset | `services.js` |
| Address search | `address.js`, `data/addr/`, built by `ingest/places.mjs` |
| Saved items and folders | `watch.js`, `workspace.js` |

An address typed into the site is matched against files served with the site. It is not sent to a map service.

## Four kinds of information

1. **Source information.** A field in a municipal or agency file. Shown with no label.
2. **Calculated.** Counts, distances, the index. The method is printed beside the figure.
3. **Interpretation.** Only under "Our reading" in a site analysis, written by fixed rules in `site.js`.
4. **Estimates and gaps.** Marked "reported" or "derived", or shown as "Not available".

Homes at different stages are never added into one supply figure.

## Missing data

| Missing | Effect |
| --- | --- |
| No open application list is loaded for Mississauga, Pickering, Ajax, Whitby, Oshawa, Burlington, Milton, Halton Hills or Caledon | Only towers tracked by hand appear there |
| Homes and floor area are fields only in the Toronto and Oakville files | No homes totals for York Region or Brampton |
| Address points loaded for Toronto only | Elsewhere, search by project, station, coordinates or the map |
| Developer names are in no municipal file | Known for tracked towers only |
| Building shapes are in no municipal file | Untracked projects are flat markers in 3D |
| Infrastructure is a list checked by hand, with no saved history | A new infrastructure project cannot raise a monitoring change |
| Comparison between loads began December 24, 2026 | No growth rate or trend can be given yet |

## What needs a server

The site is a set of public files. Anything in it can be read by anyone, so a paid or private feature cannot be protected here. Hiding a button is not access control.

```
browser (this site, unchanged)
   |  signed-in requests over HTTPS
API service ---- sign-in provider (sessions, password reset, two-step sign-in)
   |        \--- payment provider (checkout page, signed webhooks)
   |        \--- mail service (alerts)
database: accounts, teams, workspaces, watches, subscriptions, usage, project records
   ^
daily job: ingest/run.mjs -> diff.mjs -> records and changes -> alerts
```

The ingest and change detection already exist and can write to a database in place of files.

**Tables.** `account`, `team`, `membership(role)`, `folder`, `saved_item(kind, key, folder, saved_from)`, `watch(scope, kinds, channel)`, `notification(change_id, watch_id, sent_at)`, `subscription(plan, status, provider_id)`, `api_key(hash, scopes, revoked_at)`, `usage(key, day, calls, rows)`. `saved_item.kind` and `key` are the same letters and strings `watch.js` stores today, so a visitor's list can be imported.

**Access.** Every request is checked on the server against the account, its team role and its plan. A plan is active only after the payment provider's signed webhook says so. Card details stay with the provider.

**Alerts.** Each change row from `diff.mjs` is matched to watches by the same place strings (`near:`, `nb:`, `city:`). No matching change means no message. Each message states the old value, the new value, both load dates and the official link.

## API design

Not built. There is no test endpoint, because one would only return fixed sample data.

| Call | Returns |
| --- | --- |
| `GET /v1/projects?place=&status=&use=&min_storeys=&cursor=` | Project search |
| `GET /v1/projects/near?lat=&lng=&radius_m=` | Projects by distance, 5 km at most |
| `GET /v1/projects/{id}` | One project, its applications, and the basis of each figure |
| `GET /v1/neighbourhoods/{name}/statistics` | Counts, homes by stage, index with its five measures |
| `GET /v1/infrastructure?near=` | Infrastructure with status and source |
| `GET /v1/datasets` | Fields, dates, limits, licence |

- **Keys.** Sent in the `Authorization` header and never in an address. Stored as a hash, shown once, revocable.
- **Permissions.** Scopes for each dataset: `projects:read`, `stats:read`, `export:bulk`.
- **Limits.** For each key, by minute and by month, with `429` and `Retry-After`. Bulk export has its own limit.
- **Usage.** Calls and rows by key and day, visible to the customer.
- **Every response** carries `loaded_on`, `source`, `licence` and `attribution`. A missing value is `null`, with its basis.

## Privacy

Today the site has no accounts. Saved items stay in the visitor's browser. A request sent through the Enterprise form or a building's inquiry form goes to the form service set as `inquiries` in `config.js`, which holds the sender's name, email and message. Delete old submissions there.

Before accounts open, PIPEDA and any provincial law that applies need: a named person responsible, a privacy policy, consent at sign-up, a stated purpose for each field, export and deletion on request, a retention period, a breach process, and disclosure of where data is stored. Collect an email address and a name, and nothing else unless it is needed. Saved sites can reveal a client's plans, so they are confidential: encrypt them, restrict staff access and log it.

## Reviews still needed

None of these has been done by a professional.

- **Licences.** The source licences appear to allow commercial use with attribution. A lawyer should confirm that for each dataset before anything is sold.
- **OpenStreetMap and Overture building outlines** are share-alike (ODbL). They must not be sold as a dataset. Maps and reports made with them need the credit.
- **Photos** carry their own licences, listed on the About page. Check each before using it in a paid report.
- **Terms of sale, refunds, taxes and liability.** Not written.
- **Prices.** Proposals only, in `plans.js`.

## Order of work

1. Done: a private inbox for requests. Reports can be sold by invoice with no server, once the reviews above are finished.
2. Sign-in, saved work on any device, folders shared by a team.
3. Daily load and email alerts.
4. Payments, with checks on the server.
5. API.
