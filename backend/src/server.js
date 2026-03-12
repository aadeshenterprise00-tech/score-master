require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const Match = require("./models/Match");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

const DEFAULT_MATCH_ID = "default";
const TEAM_A = "Falcon Strikers";
const TEAM_B = "Thunder Titans";
let useMemoryStore = false;
const memoryMatches = new Map();

const makeInnings = (number, battingTeam) => ({
  number,
  battingTeam,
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
});

const makeDefaultMatch = (matchId) => ({
  matchId,
  title: "Challenge Over Premier League",
  teams: [TEAM_A, TEAM_B],
  currentInnings: 1,
  innings: [makeInnings(1, TEAM_A)],
  status: "live",
  updatedAt: new Date().toISOString()
});

async function getOrCreateMatch(matchId) {
  if (useMemoryStore) {
    if (!memoryMatches.has(matchId)) {
      memoryMatches.set(matchId, makeDefaultMatch(matchId));
    }
    return memoryMatches.get(matchId);
  }

  let match = await Match.findOne({ matchId });
  if (!match) {
    match = await Match.create(makeDefaultMatch(matchId));
  }
  return match;
}

async function saveMatch(match) {
  if (useMemoryStore) {
    match.updatedAt = new Date().toISOString();
    memoryMatches.set(match.matchId, match);
    return match;
  }

  await match.save();
  return match;
}

function resolveChallengeOver(innings) {
  if (
    innings.challengeOverSelected !== null &&
    innings.oversCompleted === innings.challengeOverSelected &&
    !innings.challengeOverResolved
  ) {
    innings.challengeOverRuns = innings.currentOverRuns;
    innings.challengeOverDelta = innings.currentOverRuns >= 10 ? 5 : -5;
    innings.totalRuns += innings.challengeOverDelta;
    innings.challengeOverAwarded = innings.currentOverRuns >= 10;
    innings.challengeOverResolved = true;
  }
}

function finishBall(innings, runs) {
  innings.totalRuns += runs;
  innings.ballsInCurrentOver += 1;
  innings.currentOverRuns += runs;
  innings.currentOverBallEvents.push({
    ball: innings.ballsInCurrentOver,
    runs,
    timestamp: new Date().toISOString()
  });

  if (innings.ballsInCurrentOver === 6) {
    innings.oversCompleted += 1;
    resolveChallengeOver(innings);
    innings.ballsInCurrentOver = 0;
    innings.currentOverRuns = 0;
    innings.currentOverBallEvents = [];
  }
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, store: useMemoryStore ? "memory" : "mongodb" });
});

app.get("/api/match/:matchId", async (req, res) => {
  const match = await getOrCreateMatch(req.params.matchId || DEFAULT_MATCH_ID);
  res.json(match);
});

app.post("/api/match/:matchId/innings/:inningsNumber/challenge-over", async (req, res) => {
  const over = Number(req.body.over);
  const inningsNumber = Number(req.params.inningsNumber);

  if (!Number.isInteger(over) || over <= 0) {
    return res.status(400).json({ error: "A valid over number is required." });
  }

  const match = await getOrCreateMatch(req.params.matchId || DEFAULT_MATCH_ID);
  const innings = match.innings.find((i) => i.number === inningsNumber);
  if (!innings) return res.status(404).json({ error: "Innings not found." });

  if (innings.challengeOverSelected !== null) {
    return res.status(409).json({ error: "Challenge over already selected for this innings." });
  }

  innings.challengeOverSelected = over;
  await saveMatch(match);
  io.emit("match:update", match);
  return res.json(match);
});

app.post("/api/match/:matchId/innings/:inningsNumber/ball", async (req, res) => {
  const runs = Number(req.body.runs || 0);
  const inningsNumber = Number(req.params.inningsNumber);
  if (!Number.isInteger(runs) || runs < 0 || runs > 7) {
    return res.status(400).json({ error: "Runs must be an integer between 0 and 7." });
  }

  const match = await getOrCreateMatch(req.params.matchId || DEFAULT_MATCH_ID);
  const innings = match.innings.find((i) => i.number === inningsNumber);
  if (!innings) return res.status(404).json({ error: "Innings not found." });

  finishBall(innings, runs);

  await saveMatch(match);
  io.emit("match:update", match);
  return res.json(match);
});

app.post("/api/match/:matchId/innings/:inningsNumber/wicket", async (req, res) => {
  const inningsNumber = Number(req.params.inningsNumber);
  const match = await getOrCreateMatch(req.params.matchId || DEFAULT_MATCH_ID);
  const innings = match.innings.find((i) => i.number === inningsNumber);
  if (!innings) return res.status(404).json({ error: "Innings not found." });
  innings.wickets += 1;

  await saveMatch(match);
  io.emit("match:update", match);
  return res.json(match);
});

app.post("/api/match/:matchId/innings/:inningsNumber/new", async (req, res) => {
  const inningsNumber = Number(req.params.inningsNumber);
  const match = await getOrCreateMatch(req.params.matchId || DEFAULT_MATCH_ID);

  if (match.innings.some((i) => i.number === inningsNumber + 1)) {
    return res.status(409).json({ error: "Next innings already exists." });
  }

  const battingTeam = inningsNumber % 2 === 1 ? match.teams[1] : match.teams[0];
  match.innings.push(makeInnings(inningsNumber + 1, battingTeam));
  match.currentInnings = inningsNumber + 1;

  await saveMatch(match);
  io.emit("match:update", match);
  return res.json(match);
});

const PORT = Number(process.env.PORT || 4000);
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/score-master";

async function start() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 2000 });
    console.log("MongoDB connected");
  } catch (error) {
    useMemoryStore = true;
    console.warn("MongoDB unavailable, using in-memory store.");
  }

  server.listen(PORT, () => {
    console.log(`Backend listening on ${PORT}`);
  });
}

start();
