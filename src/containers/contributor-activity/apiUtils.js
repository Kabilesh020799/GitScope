import api from "../../requests";
import { constructGitUrl } from "../../utils/common-utils";

let cachedRepository;
let cachedStats;

const loadStats = async (repoUrl) => {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await api.get(constructGitUrl(repoUrl, "stats/contributors"));
    if (response.status === 204) return [];
    if (response.status !== 202) return response.json();
    if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error("GitHub is still preparing contributor statistics. Try again shortly.");
};

const getContributorStats = (repoUrl) => {
  if (cachedRepository === repoUrl && cachedStats) return cachedStats;

  cachedRepository = repoUrl;
  const pending = loadStats(repoUrl).catch((error) => {
    if (cachedStats === pending) cachedStats = null;
    throw error;
  });
  cachedStats = pending;
  return pending;
};

const getAllCollaborators = async (repoUrl, year = "all") => {
  const stats = await getContributorStats(repoUrl);
  return stats
    .filter((contributor) => contributor.author?.login)
    .map((contributor) => {
      const weeks = year === "all"
        ? contributor.weeks
        : contributor.weeks.filter(({ w }) => new Date(w * 1000).getUTCFullYear() === year);
      return {
        login: contributor.author.login,
        totalCommits: weeks.reduce((total, week) => total + week.c, 0),
        totalAdditions: weeks.reduce((total, week) => total + week.a, 0),
        totalDeletions: weeks.reduce((total, week) => total + week.d, 0),
      };
    })
    .filter(({ totalCommits }) => totalCommits > 0)
    .sort((first, second) => second.totalCommits - first.totalCommits);
};

export { getAllCollaborators };
