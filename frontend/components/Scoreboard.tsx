"use client";

import { useEffect, useMemo, useState } from "react";
import io, { Socket } from "socket.io-client";
import { MatchState } from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

const defaultMatch: MatchState = {
  matchId: "local",
  title: "Weekend Challenge Match",
  teams: ["Team A", "Team B"],
  currentInnings: 1,
  status: "live",
  updatedAt: new Date().toISOString(),
  innings: [
    {
      number: 1,
      battingTeam: "Team A",
      totalRuns: 0,
      wickets: 0,
      oversCompleted: 0,
      ballsInCurrentOver: 0,
      challengeOverSelected: null,
      challengeOverAwarded: false,
      challengeOverResolved: false,
      challengeOverDelta: 0,
      challengeOverRuns: 0,
      currentOverRuns: 0,
      currentOverBallEvents: []
    }
  ]
};

export default function Scoreboard() {
  const [match, setMatch] = useState<MatchState>(defaultMatch);
  const [activeInnings, setActiveInnings] = useState<number>(1);
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/match/default`)
      .then((r) => r.json())
      .then(setMatch)
      .catch(() => setMatch(defaultMatch));

    const newSocket = io(API_URL);
    newSocket.on("match:update", (updatedMatch: MatchState) => {
      setMatch(updatedMatch);
      setActiveInnings(updatedMatch.currentInnings);
    });
    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const innings = useMemo(
    () => match.innings.find((i) => i.number === activeInnings) || match.innings[0],
    [activeInnings, match.innings]
  );

  const handleAction = async (path: string, body?: Record<string, unknown>) => {
    await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    });
  };

  return (
    <main className="container">
      <section className="card heading">
        <h1>{match.title}</h1>
        <p>
          {match.teams[0]} vs {match.teams[1]} · Live Challenge Over Mode
        </p>
      </section>

      <section className="card score">
        <div className="score-row">
          <h2>{innings?.battingTeam}</h2>
          <strong>
            {innings?.totalRuns}/{innings?.wickets}
          </strong>
        </div>
        <p>
          Overs: {innings?.oversCompleted}.{innings?.ballsInCurrentOver}
        </p>
        <div className="tabs">
          {match.innings.map((item) => (
            <button
              key={item.number}
              className={item.number === activeInnings ? "tab active" : "tab"}
              onClick={() => setActiveInnings(item.number)}
            >
              Innings {item.number}
            </button>
          ))}
        </div>
      </section>

      <section className="card challenge">
        <h3>Challenge Over</h3>
        <p>Select one over manually per innings.</p>
        <p>
          Rule: score <strong>&gt;= 10</strong> runs in selected over = <strong>+5 bonus</strong>.
          Score <strong>&lt;= 10</strong> = <strong>-5 penalty</strong>.
        </p>
        <p>
          Selected over: {innings?.challengeOverSelected ?? "Not selected"} | Over runs: {innings?.challengeOverRuns} |
          Delta: {innings?.challengeOverDelta}
        </p>
        <div className="actions">
          {[1, 2, 3, 4, 5].map((over) => (
            <button
              key={over}
              disabled={!!innings?.challengeOverSelected}
              onClick={() =>
                handleAction(`/api/match/default/innings/${activeInnings}/challenge-over`, {
                  over
                })
              }
            >
              Select Over {over}
            </button>
          ))}
        </div>
      </section>

      <section className="card control">
        <h3>Ball Controls</h3>
        <div className="actions">
          {[0, 1, 2, 3, 4, 6].map((runs) => (
            <button
              key={runs}
              onClick={() =>
                handleAction(`/api/match/default/innings/${activeInnings}/ball`, {
                  runs
                })
              }
            >
              +{runs}
            </button>
          ))}
          <button onClick={() => handleAction(`/api/match/default/innings/${activeInnings}/wicket`)}>
            Wicket
          </button>
          <button onClick={() => handleAction(`/api/match/default/innings/${activeInnings}/new`)}>
            Start Next Innings
          </button>
        </div>
        <p className="tiny">Realtime updates enabled via Socket.IO {socket ? "● Connected" : "○ Disconnected"}</p>
      </section>
    </main>
  );
}
