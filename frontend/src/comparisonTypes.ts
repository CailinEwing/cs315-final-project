export type PlayerPosition = 'QB' | 'RB' | 'WR' | 'TE';

export type ComparisonPlayer = {
  player_id: string;
  display_name: string;
  position: PlayerPosition;
  teams: string;
  games: number;
  passing_yards: number;
  passing_tds: number;
  passing_interceptions: number;
  rushing_yards: number;
  rushing_tds: number;
  receiving_yards: number;
  receiving_tds: number;
  receptions: number;
};
