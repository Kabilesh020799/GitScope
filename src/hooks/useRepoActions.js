import { useDispatch } from "react-redux";
import { addRepository } from "../containers/login/apiCall";
import { addRepoUrl } from "../containers/login/reducer";
import { constructGitUrl, getStorage, setStorage } from "../utils/common-utils";
import { useNavigate } from "react-router-dom";
import { isGitHubPages } from "../constants/api";
import api from "../requests";
import { resetDashboard } from "../containers/dashboard/reducer";

const findPublicRepository = async (input) => {
  const match = /^(?:https?:\/\/github\.com\/)?([a-z0-9-]+)\/([a-z0-9_.-]+)\/?$/i.exec(input);
  if (!match || ["", ".", ".."].includes(match[2].replace(/\.git$/, ""))) {
    throw new Error("Enter a GitHub repository as owner/repository or paste its repository URL.");
  }

  const repositoryUrl = `https://github.com/${match[1]}/${match[2]}`;
  try {
    const response = await api.get(constructGitUrl(repositoryUrl));
    const { full_name: fullName } = await response.json();
    return `https://github.com/${fullName}`;
  } catch (error) {
    if (error.status === 404) {
      throw new Error("Public repository not found. Check the owner and repository name.");
    }
    throw error;
  }
};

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
