import { useState, useEffect } from 'react';
import { getSeasons, getPlayers, comparePlayers } from './comparisonApi';
import type { ComparisonPlayer } from './comparisonTypes';
import type { PlayerPosition } from './comparisonTypes';
import './PlayerComparison.css';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export default function PlayerComparison() {
  const [position, setPosition] = useState<PlayerPosition>('QB');
  const [season, setSeason] = useState('2024');
  const [playerOne, setPlayerOne] = useState('');
  const [playerTwo, setPlayerTwo] = useState('');

  const [seasons, setSeasons] = useState<number[]>([]);
  const [availablePlayers, setAvailablePlayers] =
    useState<ComparisonPlayer[]>([]);
  const [comparison, setComparison] =
    useState<ComparisonPlayer[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [loadingComparison, setLoadingComparison] = useState(false);
  const [seasonError, setSeasonError] = useState('');
  const [playerError, setPlayerError] = useState('');
  const [comparisonError, setComparisonError] = useState('');

  const firstPlayer = comparison.find(
    player => player.player_id === playerOne
  );

  const secondPlayer = comparison.find(
    player => player.player_id === playerTwo
  );

  useEffect(() => {
    const controller = new AbortController();

    getSeasons(controller.signal)
      .then(data => {
        if (controller.signal.aborted) return;
        setSeasons(data);
        setSeason(current =>
          data.includes(Number(current))
            ? current
            : String(data[0] ?? '')
        );
      })
      .catch(error => {
        if (!controller.signal.aborted)
          setSeasonError(error.message);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!season) return;

    const controller = new AbortController();

    setAvailablePlayers([]);
    setPlayerOne('');
    setPlayerTwo('');
    setComparison([]);
    setLoadingPlayers(true);
    setPlayerError('');

    getPlayers(position, season, controller.signal)
      .then(data => {
        if (!controller.signal.aborted)
          setAvailablePlayers(data);
      })
      .catch(error => {
        if (!controller.signal.aborted)
          setPlayerError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted)
          setLoadingPlayers(false);
      });

    return () => controller.abort();
  }, [position, season]);

  useEffect(() => {
    setComparison([]);
    setComparisonError('');
    setLoadingComparison(false);

    if (!playerOne || !playerTwo || !season) return;

    const controller = new AbortController();
    setLoadingComparison(true);

    comparePlayers(
      playerOne,
      playerTwo,
      season,
      controller.signal
    )
      .then(data => {
        if (!controller.signal.aborted)
          setComparison(data);
      })
      .catch(error => {
        if (!controller.signal.aborted)
          setComparisonError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted)
          setLoadingComparison(false);
      });

    return () => controller.abort();
  }, [playerOne, playerTwo, season]);

const metrics =
  position === 'QB'
    ? [
        { label: 'Games Played', key: 'games' },
        { label: 'Passing Yards', key: 'passing_yards' },
        { label: 'Passing Touchdowns', key: 'passing_tds' },
        { label: 'Interceptions', key: 'passing_interceptions' },
        { label: 'Rushing Yards', key: 'rushing_yards' },
        { label: 'Rushing Touchdowns', key: 'rushing_tds' },
      ] as const
    : position === 'RB'
    ? [
        { label: 'Games Played', key: 'games' },
        { label: 'Rushing Yards', key: 'rushing_yards' },
        { label: 'Rushing Touchdowns', key: 'rushing_tds' },
        { label: 'Receiving Yards', key: 'receiving_yards' },
        { label: 'Receiving Touchdowns', key: 'receiving_tds' },
        { label: 'Receptions', key: 'receptions' },
      ] as const
    : [
        { label: 'Games Played', key: 'games' },
        { label: 'Receptions', key: 'receptions' },
        { label: 'Receiving Yards', key: 'receiving_yards' },
        { label: 'Receiving Touchdowns', key: 'receiving_tds' },
      ] as const;

  function handlePositionChange(newPosition: PlayerPosition) {
    setPosition(newPosition);
    setPlayerOne('');
    setPlayerTwo('');
  }

  return (
    <section className="player-comparison">
      <div className="comparison-header">
        <h1>Player Comparison</h1>
        <p>Compare NFL player statistics side by side.</p>
      </div>

      {seasonError && <p role="alert">{seasonError}</p>}
      {playerError && <p role="alert">{playerError}</p>}
      {comparisonError && <p role="alert">{comparisonError}</p>}
      {loadingPlayers && <p>Loading players...</p>}
      {loadingComparison && <p>Loading comparison...</p>}

      <div className="comparison-panel">
        <h2>Select Players</h2>
        <p>Select two players from the same position.</p>

        <div className="comparison-filters">
          <label>
            Season
            <select
              value={season}
              onChange={(event) => setSeason(event.target.value)}
            >
              {seasons.map(year => (
                <option key={year} value={String(year)}>
                  {year}
                </option>
              ))}
            </select>
          </label>

          <label>
            Position
            <select
              value={position}
              onChange={(event) =>
                handlePositionChange(
                  event.target.value as PlayerPosition
                )
              }
            >
              <option value="QB">Quarterback</option>
              <option value="RB">Running Back</option>
              <option value="WR">Wide Receiver</option>
              <option value="TE">Tight End</option>
            </select>
          </label>

          <label>
            Player 1
            <select
              value={playerOne}
              disabled={loadingPlayers}
              onChange={(event) => setPlayerOne(event.target.value)}
            >
              <option value="">Select Player 1</option>

              {availablePlayers.map((player) => (
                <option
                  key={player.player_id}
                  value={player.player_id}
                  disabled={player.player_id === playerTwo}
                >
                  {player.display_name} ({player.teams})
                </option>
              ))}
            </select>
          </label>

          <label>
            Player 2
            <select
              value={playerTwo}
              disabled={loadingPlayers}
              onChange={(event) => setPlayerTwo(event.target.value)}
            >
              <option value="">Select Player 2</option>

              {availablePlayers.map((player) => (
                <option
                  key={player.player_id}
                  value={player.player_id}
                  disabled={player.player_id === playerOne}
                >
                  {player.display_name} ({player.teams})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {firstPlayer && secondPlayer && (
        <div className="comparison-matchup">
          <div className="comparison-player">
            <h2>{firstPlayer.display_name}</h2>
            <p>{firstPlayer.teams} | {firstPlayer.position}</p>
          </div>

          <div className="comparison-vs">VS</div>

          <div className="comparison-player">
            <h2>{secondPlayer.display_name}</h2>
            <p>{secondPlayer.teams} | {secondPlayer.position}</p>
          </div>
        </div>
      )}
         {firstPlayer && secondPlayer && (
        <div className="comparison-panel comparison-stats">
          <h2>Statistical Comparison</h2>
          <p>Regular season performance side by side.</p>

          <table className="comparison-table">
            <thead>
              <tr>
                <th>{firstPlayer.display_name}</th>
                <th>Statistic</th>
                <th>{secondPlayer.display_name}</th>
              </tr>
            </thead>

            <tbody>
              {metrics.map((metric) => {
                const firstValue = firstPlayer[metric.key];
                const secondValue = secondPlayer[metric.key];

                const lowerIsBetter =
                  metric.key === 'passing_interceptions';

                const firstLeads = lowerIsBetter
                  ? firstValue < secondValue
                  : firstValue > secondValue;

                const secondLeads = lowerIsBetter
                  ? secondValue < firstValue
                  : secondValue > firstValue;

                return (
                  <tr key={metric.key}>
                    <td className={firstLeads ? 'stat-leader' : ''}>
                      {firstValue.toLocaleString()}
                    </td>

                    <td>{metric.label}</td>

                    <td className={secondLeads ? 'stat-leader' : ''}>
                      {secondValue.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
          {firstPlayer && secondPlayer && (
        <div className="comparison-panel comparison-visualizations">
          <h2>Performance Visualizations</h2>
          <p>Explore individual statistical differences.</p>

          <div className="comparison-chart-grid">
            {metrics.map((metric) => {
              const chartData = [
                {
                  name: firstPlayer.display_name,
                  value: firstPlayer[metric.key],
                },
                {
                  name: secondPlayer.display_name,
                  value: secondPlayer[metric.key],
                },
              ];

              return (
                <div className="comparison-chart" key={metric.key}>
                  <h3>{metric.label}</h3>

                  <ResponsiveContainer width="100%" height={230}>
                    <BarChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#24364b"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="name"
                        stroke="#94a3b8"
                        tick={{ fontSize: 11 }}
                        interval={0}
                      />

                      <YAxis
                        stroke="#94a3b8"
                        tick={{ fontSize: 12 }}
                        allowDecimals={false}
                      />

                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#111d2d',
                          border: '1px solid #334155',
                          borderRadius: '8px',
                          color: '#e2e8f0',
                        }}
                        itemStyle={{ color: '#e2e8f0' }}
                        cursor={{ fill: '#ffffff08' }}
                      />

                      <Bar
                        dataKey="value"
                        name={metric.label}
                        radius={[6, 6, 0, 0]}
                        maxBarSize={65}
                      >
                        <Cell fill="#3b82f6" />
                        <Cell fill="#a78bfa" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}