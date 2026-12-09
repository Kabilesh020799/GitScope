import api from "../../requests";
import { isGitHubPages } from "../../constants/api";
import { constructGitUrl, getLinkPage } from "../../utils/common-utils";

const GUEST_COMMENT_PAGES = 5;
let wordLists;

const loadWordList = async (name) => {
  const response = await fetch(`${process.env.PUBLIC_URL || ""}/${name}-words.txt`);
  if (!response.ok) throw new Error("Could not load the sentiment word lists.");
  return new Set((await response.text()).toLowerCase().split(/\s+/).filter(Boolean));
};

const loadWordLists = () => {
  wordLists ||= Promise.all([loadWordList("positive"), loadWordList("negative")])
    .catch((error) => {
      wordLists = null;
      throw error;
    });
  return wordLists;
};

const getAllComments = async ({ year, repoUrl, signal }) => {
  const start = new Date(Date.UTC(year, 0, 1)).toISOString();
  const end = new Date(Date.UTC(year + 1, 0, 1)).toISOString();
  const pages = new Map();
  const fetchPage = async (page) => {
    if (!pages.has(page)) {
      const response = await api.get(constructGitUrl(repoUrl,
        `issues/comments?per_page=100&sort=created&direction=asc&since=${encodeURIComponent(start)}&page=${page}`
      ), { signal });
      pages.set(page, { comments: await response.json(), links: response.headers.get("Link") });
    }
    return pages.get(page);
  };

  const [[positive, negative], first] = await Promise.all([loadWordLists(), fetchPage(1)]);
  const lastPage = getLinkPage(first.links, "last") || 1;
  let page = 1;
  let high = lastPage;

  // The API filters by update time. Find where comments created this year begin.
  while (page < high) {
    const middle = Math.floor((page + high) / 2);
    const { comments } = await fetchPage(middle);
    if (comments.at(-1)?.created_at < start) page = middle + 1;
    else high = middle;
  }

  const extractPositiveWords = {};
  const extractNegativeWords = {};
  let commentCount = 0;
  let scanned = 0;
  const limit = isGitHubPages ? GUEST_COMMENT_PAGES : Infinity;

  while (page && scanned < limit) {
    const { comments, links } = await fetchPage(page);
    for (const { body, created_at: created } of comments) {
      if (created < start || created >= end) continue;
      commentCount += 1;
      for (const word of body?.toLowerCase().match(/[a-z]+(?:[-'][a-z]+)*/g) || []) {
        if (positive.has(word)) extractPositiveWords[word] = (extractPositiveWords[word] || 0) + 1;
        if (negative.has(word)) extractNegativeWords[word] = (extractNegativeWords[word] || 0) + 1;
      }
    }
    scanned += 1;
    page = comments.at(-1)?.created_at >= end ? null : getLinkPage(links, "next");
  }

  return { extractPositiveWords, extractNegativeWords, commentCount, truncated: Boolean(page) };
};

export { getAllComments };
