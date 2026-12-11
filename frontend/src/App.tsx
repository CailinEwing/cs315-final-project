
import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  ChevronDown,
  LayoutDashboard,
  Search,
  Shield,
  Trophy,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import './app.css'
import { API_BASE } from './comparisonApi'
import PlayerComparison from './PlayerComparison'
type Position = 'All' | 'QB' | 'RB' | 'WR' | 'TE'

type Player = {
  name: string
  team: string
  position: Exclude<Position, 'All'>
  games: number
  passingYards: number
  passingTDs: number
  rushingYards: number
  receivingYards: number
  touchdowns: number
}

type ApiPlayer = {
  display_name: string
  teams?: string | string[] | null
  games?: number | null
  passing_yards?: number | null
  passing_tds?: number | null
  rushing_yards?: number | null
  rushing_tds?: number | null
  receiving_yards?: number | null
  receiving_tds?: number | null
}

type ApiResponse = {
  count: number
  position: string
  season: number
  players: ApiPlayer[]
}

function App() {
  const [activeSection, setActiveSection] = useState(
    window.location.hash.slice(1) || 'dashboard'
  )

  useEffect(() => {
    function updateSection() {
      setActiveSection(
        window.location.hash.slice(1) || 'dashboard'
      )
    }

    window.addEventListener('hashchange', updateSection)

    return () =>
      window.removeEventListener('hashchange', updateSection)
  }, [])

  const sectionNames: Record<string, string> = {
    dashboard: 'Dashboard',
    players: 'Players',
    statistics: 'Statistics',
    comparison: 'Compare Players',
  }

  const [position, setPosition] = useState<Position>('All')
  const [search, setSearch] = useState('')
  const [season, setSeason] = useState('2024')
  const [players, setPlayers] = useState<Player[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  // Load player statistics from the Flask API
  useEffect(() => {
    let cancelled = false

    async function loadPlayers() {
      setIsLoading(true)
      setError('')

      try {
        const positionsToFetch: Exclude<Position, 'All'>[] =
          position === 'All' ? ['QB', 'RB', 'WR', 'TE'] : [position]

        const responses = await Promise.all(
          positionsToFetch.map(async (selectedPosition) => {
            const response = await fetch(
              `${API_BASE}/players?position=${selectedPosition}&season=${season}`
            )

            if (!response.ok) {
              throw new Error(`API request failed for ${selectedPosition}`)
            }

            return (await response.json()) as ApiResponse
          })
        )

        const loadedPlayers: Player[] = responses.flatMap((data) =>
          data.players.map((player) => {
            const passingYards = player.passing_yards ?? 0
            const passingTDs = player.passing_tds ?? 0
            const rushingTDs = player.rushing_tds ?? 0
            const receivingTDs = player.receiving_tds ?? 0

            const team = Array.isArray(player.teams)
              ? player.teams.join(', ')
              : player.teams ?? '—'

            return {
              name: player.display_name,
              team,
              position: data.position as Exclude<Position, 'All'>,
              games: player.games ?? 0,
              passingYards,
              passingTDs,
              rushingYards: player.rushing_yards ?? 0,
              receivingYards: player.receiving_yards ?? 0,
              touchdowns: passingTDs + rushingTDs + receivingTDs,
            }
          })
        )

        if (!cancelled) {
          setPlayers(loadedPlayers)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to load player data.'
          )
          setPlayers([])
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadPlayers()

    return () => {
      cancelled = true
    }
  }, [position, season])

  // Apply the search filter to the loaded players
  const filteredPlayers = useMemo(() => {
    return players.filter((player) => {
      const matchesPosition =
        position === 'All' || player.position === position

      const matchesSearch =
        player.name.toLowerCase().includes(search.toLowerCase()) ||
        player.team.toLowerCase().includes(search.toLowerCase())

      return matchesPosition && matchesSearch
    })
  }, [players, position, search])

  // Find the top five quarterbacks by passing yards
  const chartPlayers = filteredPlayers
    .filter((player) => player.position === 'QB')
    .sort((a, b) => b.passingYards - a.passingYards)
    .slice(0, 5)
    .map((player) => ({
      name: player.name.split(' ').slice(-1)[0],
      yards: player.passingYards,
    }))

  const topPasser = players
    .filter((player) => player.position === 'QB')
    .sort((a, b) => b.passingYards - a.passingYards)[0]

  const totalPlayers = filteredPlayers.length

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Trophy size={22} /></div>
          <div>
            <div className="brand-name">GRIDIRON</div>
            <div className="brand-subtitle">ANALYTICS</div>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="navigation">
          <a className={activeSection === "dashboard" ? "nav-item active" : "nav-item"} href="#dashboard">
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </a>
          <a className={activeSection === "players" ? "nav-item active" : "nav-item"} href="#players">
            <Users size={18} />
            <span>Players</span>
          </a>
          <a className={activeSection === "statistics" ? "nav-item active" : "nav-item"} href="#statistics">
            <BarChart3 size={18} />
            <span>Statistics</span>
          </a>

          <a className={activeSection === "comparison" ? "nav-item active" : "nav-item"} href="#comparison">
            <ArrowLeftRight size={18} />
            <span>Compare Players</span>
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="season-badge">
            <div className="season-icon"><Shield size={18} /></div>
            <div>
              <strong>NFL SEASON</strong>
              <span>{season} Regular Season</span>
            </div>
          </div>
          <div className="sidebar-version">GRIDIRON ANALYTICS <span>v1.0</span></div>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> {sectionNames[activeSection] || 'Dashboard'}</div>
          <div className="topbar-right">
            <span className="live-indicator">
              <i /> {isLoading ? 'LOADING DATA' : error ? 'API ERROR' : 'LIVE DATABASE'}
            </span>
            <div className="avatar">GA</div>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow">PRO FOOTBALL • DATA CENTER</div>
              <h1>League Overview</h1>
              <p>Explore player performance and NFL statistics.</p>
            </div>

            <label className="season-select">
              <span>SEASON</span>
              <select
                value={season}
                onChange={(event) => setSeason(event.target.value)}
              >
                <option value="2022">2022</option>
                <option value="2023">2023</option>
                <option value="2024">2024</option>
              </select>
              <ChevronDown size={15} />
            </label>
          </section>

          {error && (
            <div className="empty-chart">
              Could not load data: {error}. Make sure Flask is running on port 5000.
            </div>
          )}

          <section className="stat-cards">
            <article className="stat-card">
              <div className="stat-card-top">
                <span>PLAYERS SHOWN</span>
                <div className="stat-icon blue"><Users size={19} /></div>
              </div>
              <div className="stat-number">{isLoading ? '...' : totalPlayers}</div>
              <div className="stat-footnote">Matching current filters</div>
            </article>

            <article className="stat-card">
              <div className="stat-card-top">
                <span>POSITIONS</span>
                <div className="stat-icon purple"><Shield size={19} /></div>
              </div>
              <div className="stat-number">{position === 'All' ? 4 : 1}</div>
              <div className="stat-footnote">Offensive position groups</div>
            </article>

            <article className="stat-card">
              <div className="stat-card-top">
                <span>TOP PASSER</span>
                <div className="stat-icon green"><Activity size={19} /></div>
              </div>
              <div className="stat-number stat-name">
                {topPasser ? topPasser.name : '—'}
              </div>
              <div className="stat-footnote">
                {topPasser
                  ? `${topPasser.passingYards.toLocaleString()} passing yards`
                  : 'Select All or QB to view'}
                {topPasser && <span className="positive"><ArrowUpRight size={13} /> Leader</span>}
              </div>
            </article>

            <article className="stat-card">
              <div className="stat-card-top">
                <span>DATA STATUS</span>
                <div className="stat-icon orange"><BarChart3 size={19} /></div>
              </div>
              <div className="stat-number stat-name">
                {isLoading ? 'Loading' : error ? 'Error' : 'Connected'}
              </div>
              <div className="stat-footnote">
                {error ? 'Check Flask API' : 'Flask API connected'}
              </div>
            </article>
          </section>

          <section className="chart-panel" id="statistics">
            <div className="panel-heading">
              <div>
                <h2>Passing Leaders</h2>
                <p>Passing yards by quarterback • {season} season</p>
              </div>
              <div className="chart-legend"><span /> PASSING YARDS</div>
            </div>

            {isLoading ? (
              <div className="empty-chart">Loading player statistics...</div>
            ) : chartPlayers.length > 0 ? (
              <div className="chart-area">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartPlayers} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#253247" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#8d9bb0', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#8d9bb0', fontSize: 11 }} />
                    <Tooltip
                      cursor={{ fill: '#1a2a40' }}
                      contentStyle={{ background: '#111d2e', border: '1px solid #2b3b52', borderRadius: 8, color: '#fff' }}
                    />
                    <Bar dataKey="yards" name="Passing yards" fill="#4b91ed" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-chart">
                Select “All” or “QB” to view passing leaders.
              </div>
            )}
          </section>

          <section className="players-panel" id="players">
            <div className="panel-heading players-heading">
              <div>
                <h2>Player Statistics</h2>
                <p>Browse player performance for the selected season.</p>
              </div>
              <div className="player-count">{filteredPlayers.length} PLAYERS</div>
            </div>

            <div className="table-controls">
              <div className="search-box">
                <Search size={17} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search players or teams..."
                />
              </div>
              <div className="position-filters">
                {(['All', 'QB', 'RB', 'WR', 'TE'] as Position[]).map((item) => (
                  <button
                    key={item}
                    className={position === item ? 'filter-button selected' : 'filter-button'}
                    onClick={() => setPosition(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>PLAYER</th>
                    <th>POS</th>
                    <th>TEAM</th>
                    <th>GP</th>
                    <th>PASS YDS</th>
                    <th>RUSH YDS</th>
                    <th>REC YDS</th>
                    <th>TDS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlayers.map((player) => (
                    <tr key={`${player.name}-${player.position}`}>
                      <td className="player-cell">
                        <div className="player-avatar">
                          {player.name.split(' ').map((part) => part[0]).join('')}
                        </div>
                        <strong>{player.name}</strong>
                      </td>
                      <td><span className="position-tag">{player.position}</span></td>
                      <td className="team-cell">{player.team}</td>
                      <td>{player.games}</td>
                      <td>{player.passingYards ? player.passingYards.toLocaleString() : '—'}</td>
                      <td>{player.rushingYards ? player.rushingYards.toLocaleString() : '—'}</td>
                      <td>{player.receivingYards ? player.receivingYards.toLocaleString() : '—'}</td>
                      <td className="td-cell">{player.touchdowns}</td>
                    </tr>
                  ))}

                  {!isLoading && filteredPlayers.length === 0 && (
                    <tr>
                      <td colSpan={8} className="no-results">
                        No players match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>Showing {filteredPlayers.length} database players</span>
              <span>{season} NFL statistics • Flask API</span>
            </div>
          </section>

          <section id="comparison">
            <PlayerComparison />
          </section>

          <footer className="footer">
            <span>GRIDIRON ANALYTICS</span>
            <span>Built for the game. Powered by data.</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
