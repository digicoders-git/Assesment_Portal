import api from "./axios";

export const getPublicTalentHuntDataApi = async () => {
  const res = await api.get("/talent-hunt/public-data");
  return res.data;
};

export const registerTalentHuntApi = async (payload) => {
  const res = await api.post("/talent-hunt/register", payload);
  return res.data;
};

export const getTalentHuntRegistrationsApi = async ({
  page = 1,
  limit = 10,
  search = "",
  college = "",
  branch = "",
  year = "",
} = {}) => {
  const params = { page, limit };
  if (search?.trim()) params.search = search.trim();
  if (college && college !== "all") params.college = college;
  if (branch && branch !== "all") params.branch = branch;
  if (year && year !== "all") params.year = year;

  const res = await api.get("/talent-hunt/admin/registrations", { params });
  return res.data;
};

export const updateTalentHuntConfigApi = async (payload) => {
  const res = await api.put("/talent-hunt/admin/config", payload);
  return res.data;
};

export const deleteTalentHuntRegistrationApi = async (id) => {
  const res = await api.delete(`/talent-hunt/admin/registrations/${id}`);
  return res.data;
};
