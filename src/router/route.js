import React, { Suspense, useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import routes from "./routesInfo";
import { CircularProgress } from "@mui/material";
import { useDispatch, useSelector } from "react-redux";
import { isGitHubPages } from "../constants/api";
import { addRepoUrl } from "../containers/login/reducer";
import { resetDashboard } from "../containers/dashboard/reducer";
import { findPublicRepository } from "../containers/login/apiCall";
import { constructGitUrl, parseRepositoryUrl, setStorage } from "../utils/common-utils";

class RouteErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="route-loading">
        <div>
          <p role="alert">Could not open this view.</p>
          <button type="button" onClick={() => window.location.reload()}>Reload GitScope</button>
        </div>
      </div>
    );
  }
}

const MainRoute = () => {
  const repoUrl = useSelector((state) => state.loginReducer.repoUrl);
  const { pathname, search } = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [linkError, setLinkError] = useState(null);
  const guestAnalytics = isGitHubPages && routes.some(({ id, route }) => (
    id !== "login" && id !== "search" && `/${route}` === pathname
  ));
  const repoParam = new URLSearchParams(search).get("repo");
  const linkedRepo = guestAnalytics ? parseRepositoryUrl(repoParam) : "";

  useEffect(() => {
    if (!linkedRepo || linkedRepo === repoUrl) return;

    const controller = new AbortController();
    const { signal } = controller;
    setLinkError(null);
    findPublicRepository(linkedRepo, signal).then((canonicalUrl) => {
      if (signal.aborted) return;
      const params = new URLSearchParams(search);
      params.set("repo", constructGitUrl(canonicalUrl));
      setStorage("repo-url", canonicalUrl);
      if (canonicalUrl !== repoUrl) {
        dispatch(resetDashboard());
        dispatch(addRepoUrl({ data: canonicalUrl }));
      }
      navigate({ pathname, search: `?${params}` }, { replace: true });
    }).catch((error) => {
      if (!signal.aborted) setLinkError({ repository: linkedRepo, message: error.message });
    });
    return () => controller.abort();
  }, [dispatch, linkedRepo, navigate, pathname, repoUrl, search]);

  if (guestAnalytics) {
    if (repoParam !== null && !linkedRepo) return <Navigate to="/search" replace />;
    if (linkedRepo && linkedRepo !== repoUrl) {
      if (linkError?.repository === linkedRepo) {
        return <div className="route-loading"><div><p role="alert">{linkError.message}</p><Link to="/search">Choose a repository</Link></div></div>;
      }
      return <div className="route-loading" role="status" aria-label="Opening repository"><CircularProgress /></div>;
    }
    if (repoParam === null && repoUrl) {
      const params = new URLSearchParams(search);
      params.set("repo", constructGitUrl(repoUrl));
      return <Navigate to={{ pathname, search: `?${params}` }} replace />;
    }
  }

  return (
    <RouteErrorBoundary key={pathname}>
      <Suspense fallback={
        <div className="route-loading" role="status" aria-label="Loading page">
          <CircularProgress size={48} color="inherit" />
        </div>
      }>
        <Routes>
          {routes.map(({ id, route, component }) => (
            <Route
              key={id}
              path={route}
              element={isGitHubPages && id !== "search" && (id === "login" || !repoUrl)
                ? <Navigate to="/search" replace />
                : component}
            />
          ))}
          <Route path="*" element={<Navigate to="/search" />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
};

export default MainRoute;
