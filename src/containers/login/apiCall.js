import { constructGitUrl, extractRepoName, getHeaders, getStorage, parseRepositoryUrl } from "../../utils/common-utils";
import { ENDPOINTS } from "../../constants/api";
import api from "../../requests";


const addRepository = async (repoUrl, bearerToken) => {
  try {
    const token = bearerToken || getStorage("token");
    if (!token) throw new Error("Please sign in before adding a repository");
    const response = await fetch(ENDPOINTS.repos, {
      method: "POST",
      headers: getHeaders(token),
      body: JSON.stringify({
        name: extractRepoName(repoUrl),
        url: repoUrl,
      }),
    });
    if (!response.ok) {
      const err = await response.text();
      throw new Error(err || "Failed to add repository");
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Add repo failed", error);
    throw error;
  }
};

const fetchRepos = async (bearerToken) => {
  try {
    const token = bearerToken || getStorage("token");
    if (!token) return [];
    const res = await fetch(ENDPOINTS.repos, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      throw new Error((await res.text()) || "Failed to fetch repositories");
    }
    const data = await res.json();
    return data;
  } catch (err) {
    console.error("Failed to fetch repos", err);
    return [];
  }
};

const findPublicRepository = async (input, signal) => {
  const repositoryUrl = parseRepositoryUrl(input);
  if (!repositoryUrl) {
    throw new Error("Enter a GitHub repository as owner/repository or paste its repository URL.");
  }

  try {
    const response = await api.get(constructGitUrl(repositoryUrl), { signal });
    const { full_name: fullName } = await response.json();
    return `https://github.com/${fullName}`;
  } catch (error) {
    if (error.status === 404) {
      throw new Error("Public repository not found. Check the owner and repository name.");
    }
    throw error;
  }
};

export { addRepository, fetchRepos, findPublicRepository };
