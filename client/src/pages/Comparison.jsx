import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../AuthContext";

export default function Comparison() {
  const { user } = useAuth();
  const { comparisonId } = useParams();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [waitingName, setWaitingName] = useState("");
  const [usernames, setUsernames] = useState(location.state?.usernames || null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(comparisonId));

  useEffect(() => {
    if (!comparisonId) return;
    if (location.state?.usernames) {
      setLoading(false);
      return;
    }
    api
      .get(`/api/comparisons/${comparisonId}`)
      .then(({ data }) => setUsernames(data.usernames))
      .catch((err) => setError(err.response?.data?.error || "Comparison not found"))
      .finally(() => setLoading(false));
  }, [comparisonId, location.state]);

  const sendRequest = async (event) => {
    event.preventDefault();
    setError("");
    setWaitingName("");
    try {
      const { data } = await api.post("/api/comparisons/request", { username });
      setWaitingName(data.recipientName);
    } catch (err) {
      setError(err.response?.data?.error || "Could not send request");
    }
  };

  if (comparisonId) {
    if (loading) return <p className="muted">Loading comparison…</p>;
    if (error) return <p className="comparison-error">{error}</p>;

    const left = usernames?.[0] || "";
    const right = usernames?.[1] || "";
    return (
      <div className="comparison-page">
        <h2 className="page-title">Comparison</h2>
        <div className="comparison-grid">
          <section className="comparison-column">
            <h3>{left}</h3>
            <div className="comparison-empty" />
          </section>
          <section className="comparison-column">
            <h3>{right}</h3>
            <div className="comparison-empty" />
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="comparison-page">
      <h2 className="page-title">Compare to a Friend</h2>
      <form className="comparison-form" onSubmit={sendRequest}>
        <label htmlFor="friend-username">Friend&apos;s username</label>
        <input
          id="friend-username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Enter username"
          autoComplete="off"
        />
        <button className="btn btn-primary" type="submit" disabled={!username.trim()}>
          Send request
        </button>
      </form>
      {waitingName && (
        <p className="comparison-status" role="status">
          Waiting for <strong>{waitingName}</strong> to accept…
        </p>
      )}
      {error && <p className="comparison-error">{error}</p>}
    </div>
  );
}
