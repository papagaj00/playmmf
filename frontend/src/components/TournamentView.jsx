import { useState } from "react";
import { Trophy } from "lucide-react";
import LoadingState from "./LoadingState";
import { api } from "../api";
import { TEAM_LOGOS, teamInitials } from "../teamLogos";
import { getGroupResults } from "../tournamentResults";

const GROUPS = {
    "Skupina A": ["3A", "FC Gooners 4A", "6B8", "SH Bumass 7A8", "AFS Alpacas 2A", "FC Fibula 5A8", "FC Tortas 2B"],
    "Skupina B": ["Gladiators 4B (A)", "Gladiators 4B (B)", "8A8", "FC Six Seven 5B8", "FC Bang Bros 1A", "FC Bohové 1B", "AC Bez Práce 6A8"],
};

const QUARTER_RADIUS = 112;
const SEMIFINAL_RADIUS = 72;
const FINAL_RADIUS = 22;

const QUARTERFINAL_LAYOUT = [
    { angle: 225, entrantAngles: [202.5, 247.5] },
    { angle: 135, entrantAngles: [112.5, 157.5] },
    { angle: 315, entrantAngles: [292.5, 337.5] },
    { angle: 45, entrantAngles: [22.5, 67.5] },
];

const SEMIFINAL_LAYOUT = [
    { angle: 180, arcStart: 225, arcEnd: 135, sweep: 0 },
    { angle: 0, arcStart: 315, arcEnd: 405, sweep: 1 },
];

function getWinner(market) {
    return market?.outcomes?.find((outcome) => outcome.id === market.resolved_outcome_id) || null;
}

function getPolarPoint(radius, angle) {
    const radians = (angle * Math.PI) / 180;
    return {
        x: 180 + radius * Math.cos(radians),
        y: 180 + radius * Math.sin(radians),
    };
}

function getEntrantPoint(angle) {
    return getPolarPoint(146, angle);
}

function getArcPath(radius, startAngle, endAngle, sweep) {
    const start = getPolarPoint(radius, startAngle);
    const end = getPolarPoint(radius, endAngle);
    const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} ${sweep} ${end.x} ${end.y}`;
}

function TeamMark({ name }) {
    const logo = TEAM_LOGOS[name];
    const [imageFailed, setImageFailed] = useState(false);
    const variant = name.endsWith("(A)") ? "A" : name.endsWith("(B)") ? "B" : null;
    return (
        <span className="tournament-team-mark" title={name}>
            {logo && !imageFailed
                ? <img className="tournament-team-logo" src={logo} alt={name} onError={() => setImageFailed(true)} />
                : <span className="tournament-team-logo tournament-team-logo--fallback">{teamInitials(name)}</span>}
            {variant && <b className="tournament-team-variant">{variant}</b>}
        </span>
    );
}

function ResultsMatrix({ groupName, teams, results }) {
    return (
        <div className="standings-table-wrap">
            <table className="results-matrix">
                <thead>
                    <tr>
                        <th aria-label={`${groupName} týmy`} />
                        {teams.map((team) => <th key={team.name} title={team.name}><TeamMark name={team.name} /></th>)}
                        <th className="results-matrix__points">Body</th>
                    </tr>
                </thead>
                <tbody>
                    {teams.map((rowTeam) => (
                        <tr key={rowTeam.name}>
                            <th title={rowTeam.name}><TeamMark name={rowTeam.name} /></th>
                            {teams.map((columnTeam) => (
                                <td className={rowTeam.name === columnTeam.name ? "results-matrix__diagonal" : ""} key={columnTeam.name}>
                                    {rowTeam.name === columnTeam.name ? "" : results[rowTeam.name]?.[columnTeam.name] || "–"}
                                </td>
                            ))}
                            <td className="results-matrix__points">{rowTeam.points}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function GroupTable({ name, groupData, open, onToggle }) {
    return (
        <section className="tournament-section">
            <button className="tournament-section__toggle" type="button" onClick={onToggle} aria-expanded={open}>
                <span>{name}</span>
                <span className="tournament-section__arrow">{open ? "↑" : "↓"}</span>
            </button>
            {open && <ResultsMatrix groupName={name} teams={groupData.teams} results={groupData.results} />}
        </section>
    );
}

function PlayoffNode({ outcome, position, size, label }) {
    return (
        <span
            className={`playoff-circuit__node playoff-circuit__node--${size} ${outcome ? "playoff-circuit__node--has-team" : ""} ${outcome && size !== "entrant" ? "playoff-circuit__node--resolved" : ""}`}
            style={{ left: `${(position.x / 360) * 100}%`, top: `${(position.y / 360) * 100}%` }}
            title={outcome?.name || label}
            aria-label={outcome ? `${label}: ${outcome.name}` : `${label}, zatím bez týmu`}
        >
            {outcome ? <TeamMark name={outcome.name} /> : <span className="playoff-circuit__node-dot" aria-hidden="true" />}
        </span>
    );
}

function PlayoffFinal({ market }) {
    const winner = getWinner(market);
    const label = winner ? `Finále, vítěz ${winner.name}` : "Finále";

    return (
        <span
            className={`playoff-circuit__final ${winner ? "playoff-circuit__final--resolved" : ""}`}
            title={label}
            aria-label={label}
        >
            <Trophy size={23} strokeWidth={1.6} aria-hidden="true" />
        </span>
    );
}

function BracketLines({ quarterfinals, semifinals }) {
    const entrantLines = QUARTERFINAL_LAYOUT.flatMap((position, matchIndex) =>
        position.entrantAngles.map((angle, entrantIndex) => {
            const point = getEntrantPoint(angle);
            const arcPoint = getPolarPoint(QUARTER_RADIUS, angle);
            const team = quarterfinals[matchIndex]?.outcomes?.[entrantIndex];
            const isWinner = team?.id === quarterfinals[matchIndex]?.resolved_outcome_id;
            return (
                <line
                    className={`playoff-line ${isWinner ? "playoff-line--resolved" : ""}`}
                    x1={point.x}
                    y1={point.y}
                    x2={arcPoint.x}
                    y2={arcPoint.y}
                    key={`entrant-${matchIndex}-${entrantIndex}`}
                />
            );
        }),
    );
    const quarterfinalArcs = QUARTERFINAL_LAYOUT.map((position, index) => (
        <path
            className={`playoff-line ${getWinner(quarterfinals[index]) ? "playoff-line--resolved" : ""}`}
            d={getArcPath(QUARTER_RADIUS, position.entrantAngles[0], position.entrantAngles[1], 1)}
            key={`quarterfinal-arc-${index}`}
        />
    ));
    const quarterfinalLinks = QUARTERFINAL_LAYOUT.map((position, index) => {
        const from = getPolarPoint(QUARTER_RADIUS, position.angle);
        const to = getPolarPoint(SEMIFINAL_RADIUS, position.angle);
        return (
            <line
                className={`playoff-line ${getWinner(quarterfinals[index]) ? "playoff-line--resolved" : ""}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                key={`quarterfinal-link-${index}`}
            />
        );
    });
    const semifinalArcs = SEMIFINAL_LAYOUT.map((position, index) => (
        <path
            className={`playoff-line ${getWinner(semifinals[index]) ? "playoff-line--resolved" : ""}`}
            d={getArcPath(SEMIFINAL_RADIUS, position.arcStart, position.arcEnd, position.sweep)}
            key={`semifinal-arc-${index}`}
        />
    ));
    const finalistLinks = SEMIFINAL_LAYOUT.map((position, index) => {
        const from = getPolarPoint(SEMIFINAL_RADIUS, position.angle);
        const to = getPolarPoint(FINAL_RADIUS, position.angle);
        return (
            <line
                className={`playoff-line ${getWinner(semifinals[index]) ? "playoff-line--resolved" : ""}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                key={`final-link-${index}`}
            />
        );
    });

    return (
        <svg className="playoff-circuit__lines" viewBox="0 0 360 360" aria-hidden="true">
            <circle className="playoff-circuit__orbit" cx="180" cy="180" r="156" />
            {entrantLines}
            {quarterfinalArcs}
            {quarterfinalLinks}
            {semifinalArcs}
            {finalistLinks}
        </svg>
    );
}

function PlayoffCircuit({ markets }) {
    const playoffMarkets = markets.filter((market) => market.stage !== "group");
    const byId = (first, second) => String(first.id).localeCompare(String(second.id), undefined, { numeric: true });
    const quarterfinals = playoffMarkets.filter((market) => market.stage === "quarterfinal").sort(byId).slice(0, 4);
    const semifinals = playoffMarkets.filter((market) => market.stage === "semifinal").sort(byId).slice(0, 2);
    const final = playoffMarkets.filter((market) => market.stage === "final").sort(byId)[0];
    const entrants = QUARTERFINAL_LAYOUT.flatMap((position, matchIndex) =>
        position.entrantAngles.map((angle, entrantIndex) => ({
            ...getEntrantPoint(angle),
            team: quarterfinals[matchIndex]?.outcomes?.[entrantIndex],
            key: `${matchIndex}-${entrantIndex}`,
            matchIndex,
            entrantIndex,
        })),
    );

    return (
        <div className="playoff-circuit-wrap">
            <div className="playoff-circuit">
                <BracketLines quarterfinals={quarterfinals} semifinals={semifinals} />
                {entrants.map(({ x, y, team, key, matchIndex, entrantIndex }) => (
                    <PlayoffNode
                        key={key}
                        outcome={team}
                        size="entrant"
                        label={`Čtvrtfinále ${matchIndex + 1}, tým ${entrantIndex + 1}`}
                        position={{ x, y }}
                    />
                ))}
                {QUARTERFINAL_LAYOUT.map((position, index) => (
                    <PlayoffNode
                        key={quarterfinals[index]?.id || `quarterfinal-${index}`}
                        outcome={getWinner(quarterfinals[index])}
                        size="round"
                        label={`Čtvrtfinále ${index + 1}`}
                        position={getPolarPoint(QUARTER_RADIUS, position.angle)}
                    />
                ))}
                {SEMIFINAL_LAYOUT.map((position, index) => (
                    <PlayoffNode
                        key={semifinals[index]?.id || `semifinal-${index}`}
                        outcome={getWinner(semifinals[index])}
                        size="semifinal"
                        label={`Semifinále ${index + 1}`}
                        position={getPolarPoint(SEMIFINAL_RADIUS, position.angle)}
                    />
                ))}
                <PlayoffFinal market={final} />
            </div>
        </div>
    );
}

function PlayoffBracket({ markets, open, onToggle }) {
    return (
        <section className="tournament-section tournament-section--playoffs">
            <button className="tournament-section__toggle" type="button" onClick={onToggle} aria-expanded={open}>
                <span>Play-off</span>
                <span className="tournament-section__arrow">{open ? "↑" : "↓"}</span>
            </button>
            {open && (
                <div className="playoff-bracket">
                    <PlayoffCircuit markets={markets} />
                </div>
            )}
        </section>
    );
}

function RosterPlayer({ teamId, player, isAdmin, onChange, onRemove, onError }) {
    const [goals, setGoals] = useState(player.goals);
    const [saving, setSaving] = useState(false);

    async function saveGoals() {
        const nextGoals = Math.max(0, Number(goals) || 0);
        if (nextGoals === player.goals) return;
        setSaving(true);
        try {
            const updated = await api.updateTeamPlayer(teamId, player.id, player.name, nextGoals);
            onChange(updated);
        } catch (error) {
            setGoals(player.goals);
            onError(error.message || "Góly se nepodařilo uložit.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="roster-player">
            <span className="roster-player__number">{player.sort_order + 1}</span>
            <span>{player.name}</span>
            {isAdmin ? (
                <input
                    className="roster-player__goals-input"
                    type="number"
                    min="0"
                    step="1"
                    value={goals}
                    aria-label={`Góly hráče ${player.name}`}
                    disabled={saving}
                    onChange={(event) => setGoals(event.target.value)}
                    onBlur={saveGoals}
                />
            ) : <strong>{player.goals} g</strong>}
            {isAdmin && (
                <button className="roster-player__delete" type="button" title={`Odebrat ${player.name}`} aria-label={`Odebrat ${player.name}`} onClick={() => onRemove(player)}>
                    ×
                </button>
            )}
        </div>
    );
}

function RosterPanel({ roster, isAdmin, onRosterChange }) {
    const [addOpen, setAddOpen] = useState(false);
    const [playerName, setPlayerName] = useState("");
    const [playerGoals, setPlayerGoals] = useState(0);
    const [error, setError] = useState("");
    if (!roster) return null;
    const statusText = {
        pending: "Zatím nebyl vyhodnocen žádný zápas.",
        consistent: "Góly hráčů souhlasí s výsledky týmu.",
        mismatch: "Součet gólů hráčů nesouhlasí s výsledky týmu.",
    }[roster.goals_status];
    return (
        <div className="roster-panel">
            <div className="roster-panel__header">
                <TeamMark name={roster.name} />
                <div>
                    <h3>{roster.name}</h3>
                    <p>{roster.players.length} hráčů</p>
                </div>
                {isAdmin && (
                    <div className={`roster-goals roster-goals--${roster.goals_status}`}>
                        <strong>{roster.roster_goals}</strong><span> / {roster.team_goals} gólů</span>
                    </div>
                )}
                {isAdmin && <button className="roster-add-button" type="button" title="Přidat hráče" aria-label="Přidat hráče" onClick={() => setAddOpen((open) => !open)}>+</button>}
            </div>
            {isAdmin && <div className={`roster-status roster-status--${roster.goals_status}`} role="status">{statusText}</div>}
            {error && !addOpen && <div className="roster-panel__error" role="alert">{error}</div>}
            {isAdmin && addOpen && (
                <form className="roster-add-form" onSubmit={async (event) => {
                    event.preventDefault();
                    const name = playerName.trim();
                    if (!name) return setError("Zadej jméno hráče.");
                    try {
                        const player = await api.addTeamPlayer(roster.id, name, Math.max(0, Number(playerGoals) || 0));
                        onRosterChange({ ...roster, players: [...roster.players, player], roster_goals: roster.roster_goals + player.goals });
                        setPlayerName("");
                        setPlayerGoals(0);
                        setAddOpen(false);
                        setError("");
                    } catch (err) {
                        setError(err.message);
                    }
                }}>
                    <input value={playerName} onChange={(event) => setPlayerName(event.target.value)} placeholder="Jméno hráče" autoFocus />
                    <input type="number" min="0" step="1" value={playerGoals} onChange={(event) => setPlayerGoals(event.target.value)} aria-label="Počáteční góly" />
                    <button className="btn-small" type="submit">Přidat</button>
                    {error && <span className="roster-add-form__error">{error}</span>}
                </form>
            )}
            {roster.players.length === 0 ? (
                <div className="roster-empty">Soupiska zatím není vyplněná.</div>
            ) : (
                <div className="roster-player-list">
                    {roster.players.map((player) => <RosterPlayer key={player.id} teamId={roster.id} player={player} isAdmin={isAdmin} onError={setError} onChange={(updated) => onRosterChange({ ...roster, players: roster.players.map((item) => item.id === updated.id ? updated : item), roster_goals: roster.players.reduce((total, item) => total + (item.id === updated.id ? updated.goals : item.goals), 0) })} onRemove={async (removed) => {
                        if (!window.confirm(`Odebrat hráče ${removed.name} ze soupisky?`)) return;
                        try {
                            await api.deleteTeamPlayer(roster.id, removed.id);
                            onRosterChange({ ...roster, players: roster.players.filter((item) => item.id !== removed.id), roster_goals: roster.roster_goals - removed.goals });
                        } catch (err) {
                            setError(err.message);
                        }
                    }} />)}
                </div>
            )}
        </div>
    );
}

function RosterDirectory({ rosters, open, onToggle, selectedTeamId, onSelect, isAdmin, onRosterChange }) {
    const selectedRoster = rosters.find((roster) => roster.id === selectedTeamId);
    return (
        <section className="tournament-section tournament-section--rosters">
            <button className="tournament-section__toggle" type="button" onClick={onToggle} aria-expanded={open}>
                <span>Týmy</span>
                <span className="tournament-section__arrow">{open ? "↑" : "↓"}</span>
            </button>
            {open && (
                <div className="roster-directory">
                    <div className="roster-team-picker">
                        {rosters.map((roster) => (
                            <button
                                className={`roster-team-button ${selectedTeamId === roster.id ? "active" : ""}`}
                                type="button"
                                key={roster.id}
                                title={roster.name}
                                aria-label={`Zobrazit soupisku týmu ${roster.name}`}
                                onClick={() => onSelect(roster.id)}
                            >
                                <TeamMark name={roster.name} />
                            </button>
                        ))}
                    </div>
                    <RosterPanel roster={selectedRoster} isAdmin={isAdmin} onRosterChange={onRosterChange} />
                </div>
            )}
        </section>
    );
}

export default function TournamentView({ markets, rosters, loading, isAdmin, onRosterChange, previewMode = false }) {
    const [openGroups, setOpenGroups] = useState({ "Skupina A": false, "Skupina B": false });
    const [playoffsOpen, setPlayoffsOpen] = useState(previewMode);
    const [rosterDirectoryOpen, setRosterDirectoryOpen] = useState(false);
    const [selectedTeamId, setSelectedTeamId] = useState(null);

    if (loading) return <LoadingState label="Načítám turnaj…" />;

    if (previewMode) {
        return (
            <div className="tournament-view">
                <h2 className="section-title tournament-title">Play-off preview</h2>
                <PlayoffBracket markets={markets} open={playoffsOpen} onToggle={() => setPlayoffsOpen((open) => !open)} />
            </div>
        );
    }

    return (
        <div className="tournament-view">
            <h2 className="section-title tournament-title">Turnaj</h2>
            <RosterDirectory
                rosters={rosters}
                open={rosterDirectoryOpen}
                selectedTeamId={selectedTeamId}
                onToggle={() => setRosterDirectoryOpen((open) => !open)}
                onSelect={setSelectedTeamId}
                isAdmin={isAdmin}
                onRosterChange={onRosterChange}
            />
            <div className="tournament-groups">
                {Object.entries(GROUPS).map(([name, teamNames]) => (
                    <GroupTable
                        key={name}
                        name={name}
                        groupData={getGroupResults(markets, teamNames)}
                        open={openGroups[name]}
                        onToggle={() => setOpenGroups((current) => ({ ...current, [name]: !current[name] }))}
                    />
                ))}
            </div>
            <PlayoffBracket markets={markets} open={playoffsOpen} onToggle={() => setPlayoffsOpen((open) => !open)} />
        </div>
    );
}
