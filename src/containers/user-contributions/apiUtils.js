import api from "../../requests";
import { isGitHubPages } from "../../constants/api";
import { constructGitUrl, getLinkPage } from "../../utils/common-utils";
import { fetchAllPullRequests } from "../contributor-relation/apiUtils";

const PAGE_SIZE = 100;

const fetchCommitsByUser = async (repoUrl, username, signal) => {
  const endpoint = `commits?author=${encodeURIComponent(username)}&per_page=${PAGE_SIZE}`;
  const fetchPage = (page) => api.get(constructGitUrl(repoUrl, `${endpoint}&page=${page}`), { signal });

  try {
    const first = await fetchPage(1);
    const links = first.headers.get("Link");
    const lastPage = getLinkPage(links, "last");
    if (lastPage) {
      const last = await fetchPage(lastPage);
      return PAGE_SIZE * (lastPage - 1) + (await last.json()).length;
    }
    let total = (await first.json()).length;
    let next = getLinkPage(links, "next");
    while (next) {
      const response = await fetchPage(next);
      total += (await response.json()).length;
      next = getLinkPage(response.headers.get("Link"), "next");
    }
    return total;
  } catch (error) {
    if (error.status === 409) return 0;
    throw error;
  }
};

const fetchPullRequestsByUser = async (repoUrl, username, signal) => {
  const pulls = await fetchAllPullRequests(repoUrl, "state=all", 1, [], signal);
  return pulls.filter((pr) => pr.user?.login === username).length;
};

const fetchCodeReviewsByUser = async (repoUrl, username, signal) => {
  let page = 1;
  let count = 0;
  while (page) {
    const response = await api.get(
      constructGitUrl(repoUrl, `pulls/comments?per_page=100&page=${page}`), { signal }
    );
    const comments = await response.json();
    count += comments.filter((comment) => comment.user?.login === username).length;
    page = getLinkPage(response.headers.get("Link"), "next");
  }
  return count;
};

const countGuestPullRequests = async (repoUrl, qualifier, signal) => {
  const response = await api.searchPublicPullRequests(
    `repo:${constructGitUrl(repoUrl)} is:pr ${qualifier}`, signal
  );
  const data = await response.json();
  if (data.incomplete_results) throw new Error("GitHub returned incomplete pull request totals. Try again shortly.");
  return data.total_count;
};

const fetchGitHubData = async (repoUrl, username, signal) => {
  const [commits, pullRequests, codeReviews] = await Promise.all([
    fetchCommitsByUser(repoUrl, username, signal),
    isGitHubPages
      ? countGuestPullRequests(repoUrl, `author:${username}`, signal)
      : fetchPullRequestsByUser(repoUrl, username, signal),
    isGitHubPages
      ? countGuestPullRequests(repoUrl, `reviewed-by:${username}`, signal)
      : fetchCodeReviewsByUser(repoUrl, username, signal),
  ]);

  return { commits, pullRequests, codeReviews };
};

export { fetchGitHubData };
