import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { getAllComments } from "../containers/comment-activity/apiUtils";
import { useRepositoryYears } from "./useRepositoryYears";

export const useCommentData = (year) => {
  const repoUrl = useSelector((state) => state.loginReducer.repoUrl);
  const { years } = useRepositoryYears();
  const [comments, setComments] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!repoUrl) return;

    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError("");
    getAllComments({ year, repoUrl, signal })
      .then((data) => { if (!signal.aborted) setComments(data); })
      .catch((error) => { if (!signal.aborted) setError(error.message); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [year, repoUrl]);

  return { comments, years, loading, error };
};
