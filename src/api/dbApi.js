const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Shared helper so every API call handles errors uniformly
async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

// 1. Dashboard Stats (SQL View + Stored Function)
export const fetchDashboardStats = (userId = 1) =>
  request(`/dashboard/${userId}`);

// 2. Projects (CRUD + AFTER UPDATE Trigger)
export const fetchProjects = (userId = 1) =>
  request(`/projects/${userId}`);

export const createProject = (projectData) =>
  request('/projects', {
    method: 'POST',
    body: JSON.stringify({ user_id: 1, ...projectData })
  });

export const updateProjectStatus = (projectId, status) =>
  request(`/projects/${projectId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });

export const deleteProjectFromDb = (projectId) =>
  request(`/projects/${projectId}`, { method: 'DELETE' });

// 3. Interview Prep (Stored Procedure + Transaction + Exception Handling)
export const saveInterviewSession = (sessionData) =>
  request('/interviews', {
    method: 'POST',
    body: JSON.stringify({ user_id: 1, ...sessionData })
  });

// 4. Resume ATS Score
export const saveResumeScore = (resumeData) =>
  request('/resumes', {
    method: 'POST',
    body: JSON.stringify({ user_id: 1, ...resumeData })
  });

// 5. AI Assistant Logs + Cursor Summary
export const logAiPrompt = (category, promptText) =>
  request('/ai-logs', {
    method: 'POST',
    body: JSON.stringify({ user_id: 1, category, prompt_text: promptText })
  });

export const fetchAiSummary = (userId = 1) =>
  request(`/ai-summary/${userId}`);

// 6. Theme Sync
export const syncThemeToDb = (activeTheme, userId = 1) =>
  request(`/users/${userId}/theme`, {
    method: 'PATCH',
    body: JSON.stringify({ active_theme: activeTheme })
  });
