import { useDispatch } from "react-redux";
import { addRepository, findPublicRepository } from "../containers/login/apiCall";
import { addRepoUrl } from "../containers/login/reducer";
import { getStorage, setStorage } from "../utils/common-utils";
import { useNavigate } from "react-router-dom";
import { isGitHubPages } from "../constants/api";
import { resetDashboard } from "../containers/dashboard/reducer";

export const useRepoActions = (bearerToken) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const createAndSelectRepo = async (repo) => {
    if (isGitHubPages) {
      const publicUrl = await findPublicRepository(repo);
      dispatch(resetDashboard());
      selectExistingRepo(publicUrl);
      return;
    }

    const token = bearerToken || getStorage("token");
    if (!token) {
      navigate("/login");
      return;
    }
    setStorage("repo-url", repo);
    await addRepository(repo, token);
    dispatch(addRepoUrl({ data: repo }));
    navigate("/dashboard");
  };

  const selectExistingRepo = (url) => {
    setStorage("repo-url", url);
    dispatch(addRepoUrl({ data: url }));
    navigate("/dashboard");
  };

  return {
    createAndSelectRepo,
    selectExistingRepo,
  };
};
