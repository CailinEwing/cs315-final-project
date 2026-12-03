# Gridiron Analytics

CS 315 sports statistics project. The Flask backend reads NFL player statistics
from PostgreSQL on Supabase and returns JSON for the frontend.

The data flow follows the proposal: the existing importer downloads NFL data
and stores it in PostgreSQL. The React frontend then calls Flask to search
players and compare statistics from the database. Import instructions are in
[DATABASE_SETUP.md](DATABASE_SETUP.md).

## Setup and run (PowerShell)

Run these commands from the repository root:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set `DATABASE_URL` in the local `.env` to the team's Supabase connection string.
Keep credentials out of source code and version control.
See [DATABASE_SETUP.md](DATABASE_SETUP.md) for database setup and imports.

Start the backend:

```powershell
python backend/app.py
```

## Manual verification

Open these addresses in a browser or Postman while the backend is running:

- `http://127.0.0.1:5000/api/players?position=QB&season=2024`
- `http://127.0.0.1:5000/api/players?position=RB&season=2024`
- `http://127.0.0.1:5000/api/players?position=WR&season=2024`
- `http://127.0.0.1:5000/api/players?position=TE&season=2024`

Each request should return HTTP 200 and JSON containing `count`, `position`,
`season`, and `players`. Confirm the records match the requested position and
season. An invalid position such as `K` or a season such as `abc` should return
HTTP 400 with an error message.

To search by name, add `search` to the player request:

- `http://127.0.0.1:5000/api/players?position=QB&season=2024&search=Allen`

Search ignores case and matches part of a name. Leaving it out returns all
players at the selected position for that season.

To compare players, use two `player_id` values from the player list:

- `http://127.0.0.1:5000/api/compare?season=2024&player_ids=00-0033873,00-0034857`

The response contains two records in `players`, in the order requested. The
players must be different and play the same supported position. Missing or
duplicate IDs and different positions return HTTP 400. A player without
statistics for that season returns HTTP 404. Player and comparison requests
default to season 2024; player lists default to position QB.

Major function purposes are described in the Python docstrings. The database
schema is in `supabase/migrations/`, and the data importer is in `scripts/`.
