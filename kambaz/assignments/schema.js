import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
  {
    _id: String,
    title: { type: String, required: true },
    description: String,
    points: { type: Number, default: 100 },
    availableDate: String,
    availableUntilDate: String,
    dueDate: String,
    course: { type: String, ref: "CourseModel", required: true },
  },
  { collection: "assignments" },
);

export default assignmentSchema;
