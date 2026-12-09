export const isGitHubPages = process.env.REACT_APP_GITHUB_PAGES === 'true';
export const API_BASE_URL = (process.env.REACT_APP_API_URL || '').replace(/\/+$/, '');

export const ENDPOINTS = {
  repos: `${API_BASE_URL}/api/repos`,
  login: `${API_BASE_URL}/login`,
};
