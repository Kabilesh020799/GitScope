import api from "../../requests";
import { constructGitUrl, getStorage, mapWithConcurrency } from "../../utils/common-utils";
import { isGitHubPages } from "../../constants/api";

export const GUEST_PULL_REQUESTS = 12;

const fetchAllPullRequests = async (
  repoUrl,
  filter = "",
  page = 1,
  accumulator = [],
  signal
) => {
  const url = constructGitUrl(
    repoUrl,
    `pulls?per_page=100&${filter ? `${filter}` : ""}&page=${page}`
  );
  const response = await api.get(url, { signal });
  const linkHeader = response.headers.get("Link");
  const nextPage = linkHeader?.includes('rel="next"');
  const data = await response.json();
  const all = [...accumulator, ...data];

  return nextPage ? fetchAllPullRequests(repoUrl, filter, page + 1, all, signal) : all;
};

const enrichPullRequests = async (repoUrl, pullRequests, signal) => {
  return mapWithConcurrency(
    pullRequests,
    async (pr) => {
      try {
        const reviewsRes = await api.get(
          constructGitUrl(repoUrl, `pulls/${pr.number}/reviews?per_page=100`), { signal }
        );
        const reviews = await reviewsRes.json();

        return {
          ...pr,
          reviews,
          pullUrl: `${repoUrl}/pull/${pr?.number}`,
        };
      } catch (err) {
        if (isGitHubPages || signal?.aborted) throw err;
        console.error(`Failed to fetch reviews for PR #${pr.number}`, err);
        return { ...pr, reviews: [], pullUrl: `${repoUrl}/pull/${pr?.number}` };
      }
    },
    isGitHubPages ? 3 : 6
  );
};

const fetchPullRequests = async (filter, repoUrlParam, { signal, number } = {}) => {
  const repoUrl = repoUrlParam || getStorage("repo-url");
  if (isGitHubPages) {
    const endpoint = number
      ? `pulls/${number}`
      : `pulls?state=all&sort=updated&direction=desc&per_page=${GUEST_PULL_REQUESTS}`;
    const response = await api.get(constructGitUrl(repoUrl, endpoint), { signal });
    const data = await response.json();
    return enrichPullRequests(repoUrl, number ? [data] : data, signal);
  }

  const rawPulls = await fetchAllPullRequests(repoUrl, filter, 1, [], signal);
  return enrichPullRequests(repoUrl, rawPulls, signal);
};

export { fetchAllPullRequests, fetchPullRequests };
