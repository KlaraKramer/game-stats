import { useEffect, useState } from "react";
import api from "../api";

export default function Achievements() {
  const [earned, setEarned] = useState(new Set());
  const [badges, setBadges] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/api/achievements")
      .then(({ data }) => {
        if (!cancelled) {
          setEarned(new Set(data.achievements.map((achievement) => achievement.badge)));
          setBadges(data.badges || []);
          setSections(data.sections || []);
        }
      })
      .catch(() => {
        if (!cancelled) setEarned(new Set());
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const badgesById = Object.fromEntries(badges.map((badge) => [badge.id, badge]));

  return (
    <div>
      <h2 className="page-title">Achievements</h2>
      {loading ? (
        <p className="muted">Loading…</p>
      ) : (
        <div>
          {sections.map((section) => (
            <section className="achievement-section" key={section.title}>
              <h3 className="achievement-section-title">{section.title}</h3>
              <div className="achievement-grid">
                {section.badgeIds.map((badgeId) => {
                  const badge = badgesById[badgeId];
                  if (!badge) return null;
                  const won = earned.has(badge.id);
                  return (
                    <button
                      key={badge.id}
                      type="button"
                      className={`achievement-badge${won ? " won" : " locked"}`}
                      disabled={!won}
                      onClick={() => won && setSelected(badge)}
                      aria-label={won ? `${badge.title}, earned badge` : `${badge.title}, not yet earned`}
                    >
                      <span className={badge.percent ? "achievement-icon achievement-percent-icon" : "achievement-icon"} aria-hidden="true">{badge.icon}</span>
                      <span className="achievement-name">{badge.title}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {selected && (
        <div className="modal-backdrop" role="presentation">
          <div className="highscore-modal achievement-modal" role="dialog" aria-modal="true" aria-labelledby="achievement-title">
            <div className={selected.percent ? "achievement-modal-icon achievement-percent-icon" : "achievement-modal-icon"} aria-hidden="true">{selected.icon}</div>
            <h2 id="achievement-title">{selected.title}</h2>
            <p>{selected.description}</p>
            <button type="button" className="btn btn-primary highscore-close" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
