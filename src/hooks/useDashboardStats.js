import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  getCollaborators,
  getTotalCommits,
  getTotalPullRequests,
} from "../containers/dashboard/apiUtils";
import {
  addCreatedDate,
  addTotalCollaborators,
  addTotalCommits,
  setPulls,
  setSummaryRepoUrl,
} from "../containers/dashboard/reducer";
import { isGitHubPages } from "../constants/api";

export const useDashboardStats = (repoUrl) => {
  const dispatch = useDispatch();
  const summaryRepoUrl = useSelector((state) => state.commitReducer.summaryRepoUrl);
  const cached = isGitHubPages && summaryRepoUrl === repoUrl;
  const [loading, setLoading] = useState(Boolean(repoUrl && !cached));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!repoUrl || cached) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError("");
    Promise.all([getTotalCommits(repoUrl), getCollaborators(repoUrl), getTotalPullRequests(repoUrl)])
      .then(([commits, contributors, pulls]) => {
        if (!active) return;
        dispatch(addTotalCommits({ data: commits.length }));
        dispatch(addCreatedDate({ data: commits.createdYear }));
        dispatch(addTotalCollaborators({ data: contributors.length }));
        dispatch(setPulls({ data: pulls.length }));
        dispatch(setSummaryRepoUrl(repoUrl));
      })
      .catch((error) => {
        if (active) setError(error.message || "Could not load repository activity.");
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [cached, dispatch, repoUrl]);

  return { loading, error };
};
