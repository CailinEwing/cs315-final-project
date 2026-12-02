-- Small deterministic dataset for local development and the first demo.
insert into public.players
  (gsis_id, display_name, short_name, position, position_group)
values
  ('00-0033873', 'Patrick Mahomes', 'P.Mahomes', 'QB', 'QB'),
  ('00-0034857', 'Josh Allen', 'J.Allen', 'QB', 'QB'),
  ('00-0036223', 'Jonathan Taylor', 'J.Taylor', 'RB', 'RB'),
  ('00-0036322', 'Justin Jefferson', 'J.Jefferson', 'WR', 'WR'),
  ('00-0030506', 'Travis Kelce', 'T.Kelce', 'TE', 'TE')
on conflict (gsis_id) do update set
  display_name = excluded.display_name,
  short_name = excluded.short_name,
  position = excluded.position,
  position_group = excluded.position_group;

insert into public.player_season_stats
  (player_id, season, season_type, team_abbreviation, games, completions,
   attempts, passing_yards, passing_tds, passing_interceptions)
values
  ('00-0033873', 2023, 'REG', 'KC', 16, 401, 597, 4183, 27, 14),
  ('00-0034857', 2023, 'REG', 'BUF', 17, 385, 579, 4306, 29, 18)
on conflict (player_id, season, season_type, team_abbreviation) do update set
  games = excluded.games,
  completions = excluded.completions,
  attempts = excluded.attempts,
  passing_yards = excluded.passing_yards,
  passing_tds = excluded.passing_tds,
  passing_interceptions = excluded.passing_interceptions,
  imported_at = now();

insert into public.player_season_stats
  (player_id, season, season_type, team_abbreviation, games, carries,
   rushing_yards, rushing_tds, targets, receptions, receiving_yards,
   receiving_tds)
values
  ('00-0036223', 2023, 'REG', 'IND', 10, 169, 741, 7, 23, 19, 153, 1),
  ('00-0036322', 2023, 'REG', 'MIN', 10, 1, -12, 0, 100, 68, 1074, 5),
  ('00-0030506', 2023, 'REG', 'KC', 15, 0, 0, 0, 121, 93, 984, 5)
on conflict (player_id, season, season_type, team_abbreviation) do update set
  games = excluded.games,
  carries = excluded.carries,
  rushing_yards = excluded.rushing_yards,
  rushing_tds = excluded.rushing_tds,
  targets = excluded.targets,
  receptions = excluded.receptions,
  receiving_yards = excluded.receiving_yards,
  receiving_tds = excluded.receiving_tds,
  imported_at = now();

