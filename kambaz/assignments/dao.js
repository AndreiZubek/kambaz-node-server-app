import { v4 as uuidv4 } from "uuid";
import model from "./model.js";

export default function AssignmentsDao(db) {
  async function findAssignmentsByCourse(courseId) {
    return model.find({ course: courseId });
  }

  async function findAssignmentById(assignmentId) {
    return model.findById(assignmentId);
  }

  async function createAssignment(assignment) {
    const newAssignment = {
      _id: uuidv4(),
      ...assignment,
    };
    return model.create(newAssignment);
  }

  async function updateAssignment(assignmentId, assignmentUpdates) {
    const assignment = await model.findById(assignmentId);
    if (!assignment) {
      return null;
    }
    return model.findByIdAndUpdate(
      assignmentId,
      { $set: assignmentUpdates },
      { new: true },
    );
  }

  async function deleteAssignment(assignmentId) {
    return model.deleteOne({ _id: assignmentId });
  }

  return {
    findAssignmentsByCourse,
    findAssignmentById,
    createAssignment,
    updateAssignment,
    deleteAssignment,
  };
}
