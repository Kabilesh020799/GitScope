import React, { useState } from "react";
import WordMap from "../../components/word-map";
import "./style.scss";
import YearSelector from "../../components/year-selector";
import BarChart from "../../components/bar-chart";
import { useNavigate } from "react-router-dom";
import { useCommentData } from "../../hooks/useCommentData";

const CommentActivity = () => {
  const [year, setYear] = useState(new Date().getUTCFullYear());
  const navigate = useNavigate();
  const { comments, years, loading, error } = useCommentData(year);
  const positive = comments?.extractPositiveWords || {};
  const negative = comments?.extractNegativeWords || {};
  const hasSentiment = Object.keys(positive).length > 0 || Object.keys(negative).length > 0;

  const renderWordMapSection = (title, words, classKey) =>
    words?.length ? (
      <div className={`wordmaps-${classKey}`}>
        <h2>{title}</h2>
        <WordMap words={words} classKey={classKey} />
      </div>
    ) : null;

  const renderBarChartSection = (label, data, classKey) =>
    Object.keys(data || {}).length ? (
      <div className="barcharts-block">
        <span>{label}</span>
        <BarChart data={data} classKey={classKey} />
      </div>
    ) : null;

  return (
    <div className="comment-activity">
      <header className="comment-activity-header">
        <div><p className="analytics-eyebrow">Language signals</p>
        <h1 className="heading">Comment sentiment</h1>
        <p>Explore the words used in issue and pull request discussions.</p></div>
        <button className="commit-activity-btn" onClick={() => navigate("/dashboard")}>
          <span aria-hidden="true">←</span> Dashboard
        </button>
      </header>
      <div className="comment-activity-contents">
        <YearSelector years={years} selectedYear={year} onSelectYear={setYear} />
        {loading ? (
          <p role="status">Analyzing comments…</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : (
          <>
            {comments?.truncated && <p>Showing a sample of {comments.commentCount.toLocaleString()} comments from {year}.</p>}
            {hasSentiment ? (
              <>
                <div className="wordmaps">
                  {renderWordMapSection("Positive words used", Object.keys(positive), "positive")}
                  {renderWordMapSection("Negative words used", Object.keys(negative), "negative")}
                </div>
                <div className="barcharts">
                  <h2>Most frequently used words</h2>
                  <div className="barcharts-contents">
                    {renderBarChartSection("Positive Words", positive, "positive")}
                    {renderBarChartSection("Negative Words", negative, "negative")}
                  </div>
                </div>
              </>
            ) : (
              <div className="comment-empty"><strong>No sentiment data</strong><span>No matches were found in the comments analyzed for {year}.</span></div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default CommentActivity;
