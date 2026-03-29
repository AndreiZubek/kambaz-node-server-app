import { v4 as uuidv4 } from "uuid";

export default function AssignmentsDao(db) {
  function findAssignmentsByCourse(courseId) {
    return db.assignments.filter(
      (assignment) => assignment.course === courseId,
    );
  }

  function findAssignmentById(assignmentId) {
    return db.assignments.find((assignment) => assignment._id === assignmentId);
  }

  function createAssignment(assignment) {
    const newAssignment = {
      _id: uuidv4(),
      ...assignment,
    };
    db.assignments = [...db.assignments, newAssignment];
    return newAssignment;
  }

  function updateAssignment(assignmentId, assignmentUpdates) {
    const assignment = findAssignmentById(assignmentId);
    if (!assignment) {
      return null;
    }
    Object.assign(assignment, assignmentUpdates);
    return assignment;
  }

  function deleteAssignment(assignmentId) {
    const assignmentExists = db.assignments.some(
      (assignment) => assignment._id === assignmentId,
    );
    db.assignments = db.assignments.filter(
      (assignment) => assignment._id !== assignmentId,
    );
    return assignmentExists;
  }

  return {
    findAssignmentsByCourse,
    findAssignmentById,
    createAssignment,
    updateAssignment,
    deleteAssignment,
  };
}
