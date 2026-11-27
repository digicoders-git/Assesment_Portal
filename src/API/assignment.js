import api from "./axios";

// 1. Get all assignable items (Colleges & Assessments with assignment state)
export const getAssignableItemsApi = async () => {
  const res = await api.get("/admin/assignment/assignable-items");
  return res.data;
};

// 2. Assign item (or reassign)
export const assignItemApi = async (payload) => {
  // payload: { userId, type: 'college'|'assessment', targetId, targetName }
  const res = await api.post("/admin/assignment/assign", payload);
  return res.data;
};

// 3. Revoke assignment
export const revokeAssignmentApi = async (assignmentId) => {
  const res = await api.delete(`/admin/assignment/revoke/${assignmentId}`);
  return res.data;
};

// 4. Get assignments for a specific user
export const getUserAssignmentsApi = async (userId) => {
  const res = await api.get(`/admin/assignment/user/${userId}`);
  return res.data;
};

// 5. Get full assignment tracking summary and audit logs
export const getAssignmentTrackingApi = async () => {
  const res = await api.get("/admin/assignment/tracking");
  return res.data;
};

// 6. Get Telecaller Stat Cards
export const getTelecallerStatsApi = async () => {
  const res = await api.get("/admin/assignment/telecaller-stats");
  return res.data;
};

// 7. Get detailed User Lead Tracking Report
export const getUserLeadReportApi = async (params) => {
  const res = await api.get("/admin/assignment/user-report", { params });
  return res.data;
};
