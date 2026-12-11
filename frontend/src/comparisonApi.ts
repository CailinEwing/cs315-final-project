import type {
  ComparisonPlayer,
  PlayerPosition,
} from './comparisonTypes';

export const API_BASE = import.meta.env.VITE_API_BASE_URL
  || 'http://127.0.0.1:5000/api';

async function fetchData<T>(
  endpoint: string,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(
    `${API_BASE}${endpoint}`,
    { signal }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));

    throw new Error(
      error.error || `API request failed: ${response.status}`
    );
  }

  return response.json();
}

export async function getSeasons(
  signal?: AbortSignal
): Promise<number[]> {
  const data = await fetchData<{
    count: number;
    seasons: number[];
  }>('/seasons', signal);

  return data.seasons;
}

export async function getPlayers(
  position: PlayerPosition,
  season: string,
  signal?: AbortSignal
): Promise<ComparisonPlayer[]> {
  const params = new URLSearchParams({
    position,
    season,
  });

  const data = await fetchData<{
    count: number;
    players: ComparisonPlayer[];
  }>(`/players?${params.toString()}`, signal);

  return data.players;
}

export async function comparePlayers(
  firstId: string,
  secondId: string,
  season: string,
  signal?: AbortSignal
): Promise<ComparisonPlayer[]> {
  const params = new URLSearchParams({
    season,
    player_ids: `${firstId},${secondId}`,
  });

  const data = await fetchData<{
    count: number;
    players: ComparisonPlayer[];
  }>(`/compare?${params.toString()}`, signal);

  return data.players;
}
