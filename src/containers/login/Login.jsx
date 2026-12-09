import React, { useCallback, useEffect, useState } from "react";
import LoginBackground from "./components/login-background";

import "./style.scss";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { fetchRepos } from "./apiCall";
import RepoList from "./components/repo-list";
import { useRepoActions } from "../../hooks/useRepoActions";
import { isGitHubPages } from "../../constants/api";

const Login = () => {
  const [repo, setRepo] = useState("");
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);
  const [repoError, setRepoError] = useState("");
  const [isOpeningRepo, setIsOpeningRepo] = useState(false);
  const navigate = useNavigate();

  const { bearerToken } = useSelector((state) => state.signinReducer);
  const { createAndSelectRepo, selectExistingRepo } =
    useRepoActions(bearerToken);

  const onContinue = async (event) => {
    event.preventDefault();
    if (!isGitHubPages && !bearerToken) {
      navigate("/login");
      return;
    }
    if (!repo.trim() || isOpeningRepo) return;

    setIsOpeningRepo(true);
    setRepoError("");
    try {
      await createAndSelectRepo(repo.trim());
    } catch (error) {
      setRepoError(error.message || "We couldn't open that repository.");
    } finally {
      setIsOpeningRepo(false);
    }
  };

  const handleRepoClick = useCallback(
    (url) => selectExistingRepo(url),
    [selectExistingRepo]
  );

  const [repoList, setRepoList] = useState([]);

  useEffect(() => {
    const fetchRepoList = async () => {
      setIsLoadingRepos(true);
      setRepoError("");
      try {
        const fetchedRepos = await fetchRepos(bearerToken);
        setRepoList(fetchedRepos || []);
      } catch (error) {
        setRepoError(error?.message || "We couldn't load your saved repositories.");
      } finally {
        setIsLoadingRepos(false);
      }
    };

    if (!isGitHubPages && bearerToken) fetchRepoList();
  }, [bearerToken]);

  return (
    <div className="login-container">
      <header className="login-container-header">
        <div className="brand" aria-label="GitScope home">
          <span className="brand-mark" aria-hidden="true">G</span>
          <span>GitScope</span>
        </div>
        {!isGitHubPages && !bearerToken && (
          <button
            className="repo-name-wrapper-btn"
            onClick={() => navigate("/login")}
          >
            Sign in
          </button>
        )}
      </header>
      <div className="login-container-middle">
        <LoginBackground />
      </div>
      <main className="login-container-body">
        <div className="text-container">
          <span className="eyebrow">Repository intelligence, in seconds</span>
          <h1>Understand the people and patterns behind your code.</h1>
          <p className="hero-copy">
            Turn GitHub activity into clear, useful insights for your team.
          </p>
          <form className="repo-name" onSubmit={onContinue}>
            <label htmlFor="repository-name">{isGitHubPages ? "Public GitHub repository" : "GitHub repository"}</label>
            <div className="repo-name-wrapper">
              <input
                id="repository-name"
                className="repo-name-wrapper-input"
                onChange={(e) => setRepo(e.target.value)}
                value={repo}
                placeholder="owner/repository"
                autoComplete="off"
                spellCheck="false"
                aria-describedby={isGitHubPages || !bearerToken ? "repo-access-note" : undefined}
              />
              <button
                type="submit"
                className="repo-name-wrapper-btn"
                disabled={!repo.trim() || isOpeningRepo || (!isGitHubPages && !bearerToken)}
              >
                {isOpeningRepo ? "Opening repository…" : "Analyze repository"}
              </button>
            </div>
            {(isGitHubPages || !bearerToken) && (
              <p id="repo-access-note" className="auth-note">
                {isGitHubPages ? "Enter owner/repository or paste a GitHub repository URL." : "Sign in first to analyze private or public repositories."}
              </p>
            )}
            {repoError && <p className="repo-status repo-status--error" role="alert">{repoError}</p>}
          </form>
        </div>
      </main>
      {isLoadingRepos && <p className="repo-status" role="status">Loading saved repositories…</p>}
      {repoList?.length ? (
        <RepoList repoList={repoList} onRepoSelect={handleRepoClick} />
      ) : null}
    </div>
  );
};

export default Login;
