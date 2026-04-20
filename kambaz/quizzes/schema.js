import mongoose from "mongoose";

const choiceSchema = new mongoose.Schema(
  { _id: String, text: String, isCorrect: Boolean },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    _id: String,
    type: { type: String, enum: ["MULTIPLE_CHOICE", "TRUE_FALSE", "FILL_BLANK"], default: "MULTIPLE_CHOICE" },
    title: String,
    question: String,
    points: { type: Number, default: 1 },
    choices: [choiceSchema],
    correctAnswer: Boolean,
    correctAnswers: [String],
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    _id: String,
    title: { type: String, default: "Unnamed Quiz" },
    description: { type: String, default: "" },
    course: String,
    published: { type: Boolean, default: false },
    quizType: { type: String, default: "GRADED_QUIZ" },
    assignmentGroup: { type: String, default: "QUIZZES" },
    shuffleAnswers: { type: Boolean, default: true },
    timeLimit: { type: Number, default: 20 },
    multipleAttempts: { type: Boolean, default: false },
    howManyAttempts: { type: Number, default: 1 },
    showCorrectAnswers: { type: String, default: "Immediately" },
    accessCode: { type: String, default: "" },
    oneQuestionAtATime: { type: Boolean, default: true },
    webcamRequired: { type: Boolean, default: false },
    lockQuestionsAfterAnswering: { type: Boolean, default: false },
    dueDate: String,
    availableDate: String,
    availableUntilDate: String,
    points: { type: Number, default: 0 },
    questions: [questionSchema],
  },
  { collection: "quizzes" }
);

export default quizSchema;
