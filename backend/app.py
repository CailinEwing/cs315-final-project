"""Serve NFL player statistics and comparisons for Gridiron Analytics.

Read stored season totals from PostgreSQL and return JSON.
Load the database URL from the environment or the local .env file.
"""

from __future__ import annotations

import os

import psycopg
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from psycopg.rows import dict_row


# Load the .env file from the repository root when running locally.
load_dotenv()

app = Flask(__name__)
CORS(app)

SUPPORTED_POSITIONS = {"QB", "RB", "WR", "TE"}
PLAYER_COLUMNS = """
    player_id, display_name, position, teams, season, games,
    completions, attempts, completion_percentage,
    passing_yards, passing_tds, passing_interceptions,
    carries, rushing_yards, rushing_tds,
    targets, receptions, receiving_yards, receiving_tds
"""


@app.get("/api/seasons")
def get_seasons():
    """Return regular seasons that have player statistics."""
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        return jsonify({"error": "Server is missing DATABASE_URL"}), 500

    sql = """
        select distinct season
        from public.player_season_totals
        where season_type = 'REG'
        order by season desc
    """

    try:
        with psycopg.connect(database_url) as connection:
            with connection.cursor() as cursor:
                cursor.execute(sql)
                seasons = [row[0] for row in cursor.fetchall()]
    except psycopg.Error:
        app.logger.exception("Database query failed")
        return jsonify({"error": "Could not query the database"}), 500

    return jsonify({"count": len(seasons), "seasons": seasons})


@app.get("/api/players")
def get_players():
    """Return player statistics filtered by position, season, and name.

    Read position (default QB), season (default 2024), and search text
    from the query string. Return JSON with players and their count.
    Invalid filters return HTTP 400; configuration or database failures
    return HTTP 500.
    """
    position = request.args.get("position", "QB").strip().upper()
    season_text = request.args.get("season", "2024").strip()
    search = request.args.get("search", "").strip()

    if position not in SUPPORTED_POSITIONS:
        return jsonify({
            "error": "position must be one of QB, RB, WR, or TE",
        }), 400

    try:
        season = int(season_text)
    except ValueError:
        return jsonify({"error": "season must be a number"}), 400

    if season < 1999 or season > 2100:
        return jsonify({"error": "season must be between 1999 and 2100"}), 400

    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        return jsonify({"error": "Server is missing DATABASE_URL"}), 500

    sql = f"""
        select {PLAYER_COLUMNS}
        from public.player_season_totals
        where position = %s
          and season = %s
          and season_type = 'REG'
          and strpos(lower(display_name), lower(%s)) > 0
        order by display_name
    """

    try:
        with psycopg.connect(
            database_url, row_factory=dict_row, connect_timeout=5,
        ) as connection:
            with connection.cursor() as cursor:
                cursor.execute(sql, (position, season, search))
                players = cursor.fetchall()
    except psycopg.Error:
        # Keep credentials and database error details out of responses.
        app.logger.error("Database query failed")
        return jsonify({"error": "Could not query the database"}), 500

    for player in players:
        player["completion_percentage"] = float(
            player["completion_percentage"]
        )

    return jsonify({
        "count": len(players),
        "position": position,
        "season": season,
        "players": players,
    })


@app.get("/api/compare")
def compare_players():
    """Return two same-position players in the requested order.

    Read two comma-separated player_ids and a season (default 2024)
    from the query string. Return JSON with both players' statistics.
    Invalid selections return HTTP 400, missing statistics return HTTP
    404, and configuration or database failures return HTTP 500.
    """
    season_text = request.args.get("season", "2024").strip()
    player_ids = request.args.get("player_ids", "").split(",")
    player_ids = [player_id.strip() for player_id in player_ids]

    try:
        season = int(season_text)
    except ValueError:
        return jsonify({"error": "season must be a number"}), 400

    if season < 1999 or season > 2100:
        return jsonify({"error": "season must be between 1999 and 2100"}), 400
    if len(player_ids) != 2 or not all(player_ids):
        return jsonify({
            "error": "Provide exactly two comma-separated player IDs",
        }), 400
    if player_ids[0] == player_ids[1]:
        return jsonify({"error": "Select two different players"}), 400

    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        return jsonify({"error": "Server is missing DATABASE_URL"}), 500

    sql = f"""
        select {PLAYER_COLUMNS}
        from public.player_season_totals
        where season = %s
          and season_type = 'REG'
          and player_id in (%s, %s)
    """

    try:
        with psycopg.connect(
            database_url, row_factory=dict_row, connect_timeout=5,
        ) as connection:
            with connection.cursor() as cursor:
                cursor.execute(sql, (season, player_ids[0], player_ids[1]))
                players = cursor.fetchall()
    except psycopg.Error:
        app.logger.error("Database query failed")
        return jsonify({"error": "Could not query the database"}), 500

    if len(players) != 2:
        return jsonify({
            "error": "Player statistics not found for the selected season",
        }), 404
    if (
        players[0]["position"] not in SUPPORTED_POSITIONS
        or players[0]["position"] != players[1]["position"]
    ):
        return jsonify({
            "error": "Select two players at the same supported position",
        }), 400

    # Return the players in the order selected in the frontend.
    players_by_id = {player["player_id"]: player for player in players}
    players = [players_by_id[player_id] for player_id in player_ids]
    for player in players:
        player["completion_percentage"] = float(
            player["completion_percentage"]
        )

    return jsonify({
        "count": 2,
        "position": players[0]["position"],
        "season": season,
        "players": players,
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
