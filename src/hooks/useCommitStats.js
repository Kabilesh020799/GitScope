import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { getAllCommits } from "../containers/commit-activity/apiUtils";
import { useRepositoryYears } from "./useRepositoryYears";

export const useCommitStats = (year) => {
  const repoUrl = useSelector((state) => state.loginReducer.repoUrl);
  const { years } = useRepositoryYears();
  const [result, setResult] = useState({ commits: [], truncated: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!repoUrl) return;

    const controller = new AbortController();
    const { signal } = controller;
    const since = new Date(Date.UTC(year, 0, 1)).toISOString();
    const until = new Date(Date.UTC(year, 11, 31, 23, 59, 59)).toISOString();

    setLoading(true);
    setError("");
    getAllCommits(`since=${encodeURIComponent(since)}&until=${encodeURIComponent(until)}`, repoUrl, signal)
      .then((data) => { if (!signal.aborted) setResult(data); })
      .catch((error) => { if (!signal.aborted) setError(error.message); })
      .finally(() => { if (!signal.aborted) setLoading(false); });

    return () => controller.abort();
  }, [year, repoUrl]);

  return { years, ...result, loading, error };
};
