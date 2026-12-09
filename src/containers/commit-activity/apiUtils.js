import api from "../../requests";
import { isGitHubPages } from "../../constants/api";
import { constructGitUrl, getLinkPage, mapWithConcurrency } from "../../utils/common-utils";

export const GUEST_COMMIT_PAGES = 12;

const getAllCommits = async (filter, repoUrl, signal) => {
  const fetchPage = (page) => api.get(
    constructGitUrl(repoUrl, `commits?per_page=100&${filter}&page=${page}`),
    { signal }
  );

  try {
    const first = await fetchPage(1);
    const commits = await first.json();
    const links = first.headers.get("Link");
    const lastPage = getLinkPage(links, "last");
    const limit = isGitHubPages ? GUEST_COMMIT_PAGES : Infinity;

    if (lastPage) {
      const pageCount = Math.min(lastPage, limit);
      const pages = Array.from({ length: pageCount - 1 }, (_, index) => index + 2);
      const batches = await mapWithConcurrency(pages, async (page) => {
        const response = await fetchPage(page);
        return response.json();
      }, 3);
      return { commits: commits.concat(...batches), truncated: lastPage > pageCount };
    }

    let next = getLinkPage(links, "next");
    while (next && next <= limit) {
      const response = await fetchPage(next);
      commits.push(...await response.json());
      next = getLinkPage(response.headers.get("Link"), "next");
    }
    return { commits, truncated: Boolean(next) };
  } catch (error) {
    if (error.status === 409) return { commits: [], truncated: false };
    throw error;
  }
};

export { getAllCommits };
