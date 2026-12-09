import React, { useCallback, useEffect, useState } from "react";
import RadarChart from "../../components/radar-chart";
import { fetchGitHubData } from "./apiUtils";
import {
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
} from "@mui/material";
import "./style.scss";
import { useSelector } from "react-redux";
import { getAllCollaborators } from "../contributor-activity/apiUtils";
import { useNavigate } from "react-router-dom";
import { isGitHubPages } from "../../constants/api";

const UserContributions = () => {
  const [collaborators, setCollaborators] = useState([]);
  const repoUrl = useSelector((state) => state.loginReducer.repoUrl);
  const [dropdownValue, setDropdownValue] = useState("");
  const [radarData, setRadarData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const onClickDashboard = useCallback(() => {
    navigate("/dashboard");
  }, [navigate]);

  useEffect(() => {
    setLoading(true);
    setError("");
    let active = true;
    getAllCollaborators(repoUrl)
      .then((res) => {
        if (active) {
          setCollaborators(res);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load the contributor list.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [repoUrl]);

  useEffect(() => {
    if (!dropdownValue || !repoUrl) return;

    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError("");
    setRadarData(null);
    fetchGitHubData(repoUrl, dropdownValue, signal)
      .then((data) => {
        if (!signal.aborted) {
          setRadarData([
            { axis: "Commits", value: data.commits },
            { axis: "Pull Requests", value: data.pullRequests },
            { axis: isGitHubPages ? "PRs Reviewed" : "Review Comments", value: data.codeReviews },
          ]);
        }
      })
      .catch((error) => { if (!signal.aborted) setError(error.message); })
      .finally(() => { if (!signal.aborted) setLoading(false); });

    return () => controller.abort();
  }, [dropdownValue, repoUrl]);

  return (
    <div className="user-contributions">
      <header className="user-contributions-header">
        <div><p className="analytics-eyebrow">Individual impact</p><h1 className="user-contributions-heading">Contributor profile</h1><p>Compare commits, pull requests, and code reviews for each teammate.</p></div>
        <button className="commit-activity-btn" onClick={onClickDashboard}>
          <span aria-hidden="true">←</span> Dashboard
        </button>
      </header>
      <section className="user-contributions-panel" aria-label="Contributor activity explorer">
      <FormControl className="user-contributions-dropdown">
        <InputLabel id="contributor-select-label">
          Select User
        </InputLabel>
        <Select
          labelId="contributor-select-label"
          id="contributor-select"
          label="Select User"
          onChange={(event) => setDropdownValue(event.target.value)}
          value={dropdownValue}
          disabled={!collaborators.length}
        >
          {collaborators?.map((collaborator) => (
            <MenuItem
              key={collaborator?.login}
              value={collaborator?.login}
            >
              {collaborator?.login}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      {dropdownValue ? (
        <p className="user-contributions-legend"><i aria-hidden="true" /> Activity relative to this contributor&apos;s strongest metric</p>
      ) : null}
      {error && <div className="user-contributions-error" role="alert">{error}</div>}
      {loading ? (
        <div className="user-contributions-loading" role="status">
          <CircularProgress />
          <span>Loading contributor activity…</span>
        </div>
      ) : radarData ? (
        <RadarChart data={radarData} />
      ) : !error ? <div className="user-contributions-empty"><strong>{collaborators.length ? "Select a contributor" : "No contributors found"}</strong>{collaborators.length > 0 && <span>Their activity profile will appear here.</span>}</div> : null}
      </section>
    </div>
  );
};

export default UserContributions;
