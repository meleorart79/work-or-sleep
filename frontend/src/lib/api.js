import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const http = axios.create({ baseURL: API });
const AI_TIMEOUT = 600000;

export const api = {
  curriculum: () => http.get("/curriculum").then((r) => r.data),
  notion: (id) => http.get(`/notion/${id}`).then((r) => r.data),
  generate: (id) => http.post(`/notion/${id}/generate`, {}, { timeout: AI_TIMEOUT }).then((r) => r.data),
  analyzeProof: (payload) => http.post("/proof/analyze", payload, { timeout: AI_TIMEOUT }).then((r) => r.data),
  submitQuiz: (payload) => http.post("/quiz/submit", payload).then((r) => r.data),
  completeSection: (payload) => http.post("/section/complete", payload).then((r) => r.data),
  studyPing: (seconds) => http.post("/study/ping", { seconds }).then((r) => r.data),
  dashboard: () => http.get("/dashboard").then((r) => r.data),
  buildSession: (minutes) => http.post("/session/build", { minutes }).then((r) => r.data),
  errors: () => http.get("/errors").then((r) => r.data),
  addError: (payload) => http.post("/errors", payload).then((r) => r.data),
  toggleError: (id) => http.post(`/errors/${id}/toggle`).then((r) => r.data),
  deleteError: (id) => http.delete(`/errors/${id}`).then((r) => r.data),
  generateExam: () => http.post("/exam/generate", {}, { timeout: AI_TIMEOUT }).then((r) => r.data),
  submitExam: (payload) => http.post("/exam/submit", payload, { timeout: AI_TIMEOUT }).then((r) => r.data),
  // Calendrier
  events: (start, end) => http.get("/events", { params: { start, end } }).then((r) => r.data),
  createEvent: (payload) => http.post("/events", payload).then((r) => r.data),
  updateEvent: (id, payload) => http.put(`/events/${id}`, payload).then((r) => r.data),
  deleteEvent: (id) => http.delete(`/events/${id}`).then((r) => r.data),
  // Pomodoro
  pomodoroSettings: () => http.get("/pomodoro/settings").then((r) => r.data),
  savePomodoro: (payload) => http.put("/pomodoro/settings", payload).then((r) => r.data),
  completePomodoro: (seconds) => http.post("/pomodoro/complete", { seconds }).then((r) => r.data),
  // Reset & récapitulatif
  resetProfile: () => http.post("/profile/reset").then((r) => r.data),
  recap: () => http.get("/recap").then((r) => r.data),
  session: (id) => http.get(`/session/${id}`).then((r) => r.data),
  setBlockStatus: (id, blockId, status) => http.post(`/session/${id}/block/${blockId}`, { status }).then((r) => r.data),
  // IA
  aiSettings: () => http.get("/ai/settings").then((r) => r.data),
  saveAiSettings: (p) => http.put("/ai/settings", p).then((r) => r.data),
  aiStatus: () => http.get("/ai/status").then((r) => r.data),
  aiTest: () => http.post("/ai/test", {}, { timeout: AI_TIMEOUT }).then((r) => r.data),
};
