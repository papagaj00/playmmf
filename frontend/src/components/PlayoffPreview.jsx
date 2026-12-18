import TournamentView from "./TournamentView";

const PREVIEW_MARKETS = [
    {
        id: 101,
        stage: "quarterfinal",
        status: "resolved",
        result: "2:1",
        resolved_outcome_id: 1001,
        outcomes: [
            { id: 1001, name: "3A" },
            { id: 1002, name: "FC Gooners 4A" },
        ],
    },
    {
        id: 102,
        stage: "quarterfinal",
        status: "resolved",
        result: "1:3",
        resolved_outcome_id: 1004,
        outcomes: [
            { id: 1003, name: "Gladiators 4B (A)" },
            { id: 1004, name: "8A8" },
        ],
    },
    {
        id: 103,
        stage: "quarterfinal",
        status: "open",
        result: null,
        outcomes: [
            { id: 1005, name: "FC Tortas 2B" },
            { id: 1006, name: "AFS Alpacas 2A" },
        ],
    },
    {
        id: 104,
        stage: "quarterfinal",
        status: "open",
        result: null,
        outcomes: [
            { id: 1007, name: "AC Bez Práce 6A8" },
            { id: 1008, name: "FC Bohové 1B" },
        ],
    },
    {
        id: 105,
        stage: "semifinal",
        status: "open",
        result: null,
        outcomes: [
            { id: 1009, name: "3A" },
            { id: 1010, name: "8A8" },
        ],
    },
    {
        id: 106,
        stage: "semifinal",
        status: "open",
        result: null,
        outcomes: [
            { id: 1011, name: "Vítěz čtvrtfinále 3" },
            { id: 1012, name: "Vítěz čtvrtfinále 4" },
        ],
    },
    {
        id: 107,
        stage: "final",
        status: "open",
        result: null,
        outcomes: [
            { id: 1013, name: "Vítěz semifinále 1" },
            { id: 1014, name: "Vítěz semifinále 2" },
        ],
    },
];

export default function PlayoffPreview() {
    return (
        <div className="app playoff-preview">
            <header className="playoff-preview__header">
                <img src="/playmmf-logo.svg" alt="" />
                <div>
                    <strong>PlayMMF</strong>
                    <span>LOCAL BRACKET PREVIEW</span>
                </div>
                <a href="/">Zpět do aplikace</a>
            </header>
            <main className="main">
                <TournamentView
                    markets={PREVIEW_MARKETS}
                    rosters={[]}
                    loading={false}
                    isAdmin={false}
                    onRosterChange={() => {}}
                    previewMode
                />
            </main>
        </div>
    );
}
