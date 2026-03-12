const mongoose = require("mongoose");

const ballEventSchema = new mongoose.Schema(
  {
    ball: Number,
    runs: Number,
    timestamp: String
  },
  { _id: false }
);

const inningsSchema = new mongoose.Schema(
  {
    number: Number,
    battingTeam: String,
    totalRuns: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    oversCompleted: { type: Number, default: 0 },
    ballsInCurrentOver: { type: Number, default: 0 },
    challengeOverSelected: { type: Number, default: null },
    challengeOverAwarded: { type: Boolean, default: false },
    challengeOverResolved: { type: Boolean, default: false },
    challengeOverDelta: { type: Number, default: 0 },
    challengeOverRuns: { type: Number, default: 0 },
    currentOverRuns: { type: Number, default: 0 },
    currentOverBallEvents: { type: [ballEventSchema], default: [] }
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    matchId: { type: String, unique: true, index: true },
    title: String,
    teams: [String],
    currentInnings: { type: Number, default: 1 },
    innings: [inningsSchema],
    status: { type: String, default: "live" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Match", matchSchema);
