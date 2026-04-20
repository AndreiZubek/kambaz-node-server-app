import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  { questionId: String, value: mongoose.Schema.Types.Mixed },
  { _id: false }
);

const questionResultSchema = new mongoose.Schema(
  {
    questionId: String,
    correct: Boolean,
    pointsPossible: Number,
    pointsEarned: Number,
    submittedAnswer: mongoose.Schema.Types.Mixed,
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    _id: String,
    quiz: String,
    user: String,
    attemptNumber: { type: Number, default: 1 },
    answers: [answerSchema],
    questionResults: [questionResultSchema],
    score: { type: Number, default: 0 },
    pointsPossible: { type: Number, default: 0 },
    submittedAt: { type: String, default: () => new Date().toISOString() },
  },
  { collection: "quizAttempts" }
);

export default attemptSchema;
