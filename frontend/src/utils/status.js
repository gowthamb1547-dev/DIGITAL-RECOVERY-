export const statusTransitions = {
  REGISTERED: ["ACTIVE"],
  ACTIVE: ["REPORTED_LOST", "CLOSED"],
  REPORTED_LOST: ["FOUND", "CLOSED"],
  FOUND: ["VERIFIED", "CLOSED"],
  VERIFIED: ["ACTIVE", "CLOSED"],
  CLOSED: [],
};

