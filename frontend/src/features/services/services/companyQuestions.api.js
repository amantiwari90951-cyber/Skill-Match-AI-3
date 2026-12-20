import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.DEV
    ? `http://${window.location.hostname}:3000`
    : window.location.origin,
  withCredentials: true,
});

export const fetchCompanies = async () => {
  const response = await api.get("/api/company-questions/companies");
  return response.data;
};

export const fetchCompanyQuestions = async (params = {}) => {
  const response = await api.get("/api/company-questions/questions", { params });
  return response.data;
};

export const fetchCompanyQuestionDetail = async (questionId) => {
  const response = await api.get(`/api/company-questions/questions/${questionId}`);
  return response.data;
};

export const setQuestionBookmark = async (questionId, isBookmarked) => {
  if (isBookmarked) {
    const response = await api.post(`/api/company-questions/questions/${questionId}/bookmark`);
    return response.data;
  }
  const response = await api.delete(`/api/company-questions/questions/${questionId}/bookmark`);
  return response.data;
};

export const updateQuestionProgress = async (questionId, payload) => {
  const response = await api.patch(`/api/company-questions/questions/${questionId}/progress`, payload);
  return response.data;
};

export const fetchMyStudySummary = async () => {
  const response = await api.get("/api/company-questions/me/progress");
  return response.data;
};

export const fetchAdminOverview = async (status = "all") => {
  const response = await api.get("/api/company-questions/admin/overview", {
    params: { status },
  });
  return response.data;
};

export const createAdminSource = async (payload) => {
  const response = await api.post("/api/company-questions/admin/sources", payload);
  return response.data;
};

export const ingestAdminSource = async (sourceId, payload) => {
  const response = await api.post(`/api/company-questions/admin/sources/${sourceId}/ingest`, payload);
  return response.data;
};

export const refreshAdminSourceAvailability = async (sourceId) => {
  const response = await api.post(`/api/company-questions/admin/sources/${sourceId}/refresh`);
  return response.data;
};

export const updateAdminQuestion = async (questionId, payload) => {
  const response = await api.patch(`/api/company-questions/admin/questions/${questionId}`, payload);
  return response.data;
};

export const approveAdminQuestion = async (questionId) => {
  const response = await api.post(`/api/company-questions/admin/questions/${questionId}/approve`);
  return response.data;
};

export const rejectAdminQuestion = async (questionId) => {
  const response = await api.post(`/api/company-questions/admin/questions/${questionId}/reject`);
  return response.data;
};

export const archiveAdminQuestion = async (questionId) => {
  const response = await api.post(`/api/company-questions/admin/questions/${questionId}/archive`);
  return response.data;
};
