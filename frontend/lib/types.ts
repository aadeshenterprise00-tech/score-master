export type BallEvent = {
  ball: number;
  runs: number;
  timestamp: string;
};

export type Innings = {
  number: number;
  battingTeam: string;
  totalRuns: number;
  wickets: number;
  oversCompleted: number;
  ballsInCurrentOver: number;
  challengeOverSelected: number | null;
  challengeOverAwarded: boolean;
  challengeOverResolved: boolean;
  challengeOverDelta: number;
  challengeOverRuns: number;
  currentOverRuns: number;
  currentOverBallEvents: BallEvent[];
};

export type MatchState = {
  matchId: string;
  title: string;
  teams: string[];
  currentInnings: number;
  innings: Innings[];
  status: "live" | "completed";
  updatedAt: string;
};
