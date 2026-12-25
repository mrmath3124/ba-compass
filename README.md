# BA Compass

A phone-first campus for New Jersey school business administrators: resources, deadlines and tools in one place.

Not an official NJDOE or NJASBO site. Every item links to its original source.

## What's here

| Page | What it does |
|---|---|
| `index.html` | Campus home: swipeable map, building tiles, Coming up, search |
| `building.html?b=<key>` | A building's Use / Remember / Solve tabs |
| `accounts.html` | Keyword search of the 2026-27 Uniform Minimum Chart of Accounts: account names, then NJDOE's code definitions |
| `calendar.html` | Every FY27 deadline, filterable by building |
| `stateaid.html` | State aid estimator: 2027-28 K-12 aid from 14 numbers (last year's notice + this year's ASSA), with the math shown |

Building keys: `business`, `law`, `transport`, `buildings`, `grounds`, `risk`, `insurance`, `security`, `technology`, `lounge`.

Light and dark mode: one button in the header, remembered on the device, applied to every page.

## Data (`data/`)

- `resources.json`: forms, guides and links by building (from the NJASBO Resource Index sheet; historical items, private copies and district-only records are left out)
- `calendar.json`: FY27 SBA calendar of tasks, with Homeroom shortcuts where one applies
- `buildings.json`: building names, colors and Solve cards
- `coa.json`: 1,678 account lines parsed from the NJDOE chart of accounts PDF
- `coa-defs.json`: NJDOE's definitions of each function and object code (2026-27 chart of accounts, Section 3), so the account search also finds words like "furniture" that appear only in a definition. Rebuild with `tools/coa_defs.py`.
- `stateaid.json`: security aid rates, statewide equalized valuation growth and default assumptions for the estimator. The estimator scales last year's notice by this year's changes; checked against the full-formula model sheet (same K-12 aid for Belleville and Elmwood Park, within about 3% before the limit).
- `homeroom.json`: Homeroom application links (users sign in themselves)

`tools/` holds the Python scripts that rebuild these files.

## Publish with GitHub Pages

1. Upload everything in this folder to the root of the repository's `main` branch.
2. Settings > Pages > Build and deployment > Deploy from a branch > `main` / `(root)`.
3. On a free GitHub account Pages needs a public repository: Settings > General > Change visibility.

No build step. `.nojekyll` keeps GitHub from processing the files.
