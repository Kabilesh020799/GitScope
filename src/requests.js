import { API_BASE_URL, isGitHubPages } from "./constants/api";
import { getStorage } from "./utils/common-utils";

export class ApiError extends Error {
  constructor(message, response, details) {
    super(message);
    this.name = "ApiError";
    this.status = response.status;
    this.rateLimitRemaining = response.headers.get("x-ratelimit-remaining");
    this.rateLimitReset = response.headers.get("x-ratelimit-reset");
    this.details = details;
  }
}

const request = async (url, options = {}, guestBase = "https://api.github.com/repos") => {
  if (isGitHubPages && options.method !== "GET") {
    throw new Error("Guest access supports read-only repository requests.");
  }

  const token = isGitHubPages ? null : getStorage("token");
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/vnd.github+json");
  if (isGitHubPages) headers.delete("Authorization");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const base = isGitHubPages ? guestBase : `${API_BASE_URL}/api/github`;
  const response = await fetch(`${base}/${String(url).replace(/^\/+/, "")}`, {
    ...options,
    ...(isGitHubPages ? { credentials: "omit" } : {}),
    headers,
  });

  if (!response.ok) {
    const body = await response.clone().json().catch(() => null);
    const limited = response.status === 429 || response.headers.get("x-ratelimit-remaining") === "0";
    if (isGitHubPages && limited) {
      const reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;
      const retry = reset > Date.now() ? ` Try again after ${new Date(reset).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", timeZoneName: "short" })}.` : " Try again later.";
      throw new ApiError(`GitHub’s guest request limit was reached.${retry}`, response, body);
    }
    const message =
      body?.message ||
      (limited
        ? "GitHub API rate limit exceeded. Please try again later."
        : `GitHub request failed (${response.status})`);
    throw new ApiError(message, response, body);
  }
  return response;
};

const api = {
  get: (url, options = {}) => request(url, { ...options, method: "GET" }),
  searchPublicPullRequests: (query, signal) => request(
    `issues?${new URLSearchParams({ q: query, per_page: "1" })}`,
    { method: "GET", signal },
    "https://api.github.com/search"
  ),
  post: (url, options = {}) => request(url, { ...options, method: "POST" }),
  put: (url, options = {}) => request(url, { ...options, method: "PUT" }),
  delete: (url, options = {}) => request(url, { ...options, method: "DELETE" }),
};

export default api;
