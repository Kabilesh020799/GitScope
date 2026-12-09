import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { fetchPullRequests } from "../containers/contributor-relation/apiUtils";
import { isGitHubPages } from "../constants/api";

export const usePullRequests = (highlightedNumber) => {
  const repoUrl = useSelector((state) => state.loginReducer.repoUrl);
  const number = isGitHubPages ? highlightedNumber : null;
  const [pullRequests, setPullRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!repoUrl) return;

    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError("");
    fetchPullRequests("", repoUrl, { number, signal })
      .then((data) => { if (!signal.aborted) setPullRequests(data); })
      .catch((error) => {
        if (!signal.aborted) setError(number && error.status === 404 ? "Pull request not found." : error.message);
      })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [repoUrl, number]);

  return { loading, error, pullRequests };
};
