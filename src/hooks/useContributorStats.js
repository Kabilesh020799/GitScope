import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { getAllCollaborators } from "../containers/contributor-activity/apiUtils";
import { useRepositoryYears } from "./useRepositoryYears";

export const useContributorStats = (year) => {
  const repoUrl = useSelector((state) => state.loginReducer.repoUrl);
  const { years } = useRepositoryYears();
  const [collaborators, setCollaborators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!repoUrl) return;

    let active = true;
    setLoading(true);
    setError("");
    getAllCollaborators(repoUrl, year)
      .then((data) => { if (active) setCollaborators(data); })
      .catch((error) => { if (active) setError(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [repoUrl, year]);

  return { loading, collaborators, years, error };
};
