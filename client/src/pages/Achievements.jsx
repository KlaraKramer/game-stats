import { useEffect, useState } from "react";
import api from "../api";

const BADGES = [
  {
    id: "play-each-game",
    title: "Play each game once",
    icon: "🎮",
    description: "Enter a score in every game at least once.",
  },
  {
    id: "7-day-streak",
    title: "7-day streak",
    icon: "🔥",
    description: "Enter game scores on 7 consecutive days across any of the games.",
  },
  {
    id: "30-day-streak",
    title: "30-day streak",
    icon: "🏆",
    description: "Enter game scores on 30 consecutive days across any of the games.",
  },
  {
    id: "chronophoto-3000",
    title: "3000+ points in ChronoPhoto",
    icon: "⏱️",
    description: "Score at least 3000 points in ChronoPhoto on one day.",
  },
  {
    id: "geopaint-45",
    title: "45+ points in GeoPaint",
    icon: "🎨",
    description: "Score at least 45 points in GeoPaint on one day.",
  },
  {
    id: "wordle-2-rows",
    title: "2+ rows to spare in Wordle",
    icon: "🟩",
    description: "Finish Wordle with at least 2 rows to spare on one day.",
  },
  {
    id: "wordle-3-rows",
    title: "3+ rows to spare in Wordle",
    icon: "🟨",
    description: "Finish Wordle with at least 3 rows to spare on one day.",
  },
  {
    id: "wordle-4-rows",
    title: "4+ rows to spare in Wordle",
    icon: "🟦",
    description: "Finish Wordle with at least 4 rows to spare on one day.",
  },
  {
    id: "wordle-1-try",
    title: "Wordle guessed in 1 try",
    icon: "🏆",
    description: "Finish Wordle with exactly 5 rows to spare on one day.",
  },
  {
    id: "extraplot-3000",
    title: "3000+ points in Extraplot",
    icon: "📈",
    description: "Score at least 3000 points in Extraplot on one day.",
  },
  {
    id: "extraplot-4000",
    title: "4000+ points in Extraplot",
    icon: "📊",
    description: "Score at least 4000 points in Extraplot on one day.",
  },
  {
    id: "extraplot-4500",
    title: "4500+ points in Extraplot",
    icon: "🏆",
    description: "Score at least 4500 points in Extraplot on one day.",
  },
  {
    id: "worldwarp-5",
    title: "5/5 correct in WorldWarp",
    icon: "🌐",
    description: "Score exactly 5 points in WorldWarp on one day.",
  },
  {
    id: "geomoment-40",
    title: "40+ points in GeoMoment",
    icon: "🖼️",
    description: "Score at least 40 points in GeoMoment on one day.",
  },
  {
    id: "geomoment-45",
    title: "45+ points in GeoMoment",
    icon: "🌄",
    description: "Score at least 45 points in GeoMoment on one day.",
  },
  {
    id: "geomoment-47",
    title: "47+ points in GeoMoment",
    icon: "🏆",
    description: "Score at least 47 points in GeoMoment on one day.",
  },
  {
    id: "georoute-perfect",
    title: "Perfect route in GeoRoute",
    icon: "🧭",
    description: "Have exactly 0 unnecessary guesses in GeoRoute on one day.",
  },
  {
    id: "georankle-world-500",
    title: "500+ points in GeoRankle World",
    icon: "🥇",
    description: "Score at least 500 points in GeoRankle World on one day.",
  },
  {
    id: "georankle-world-600",
    title: "600+ points in GeoRankle World",
    icon: "🥉",
    description: "Score at least 600 points in GeoRankle World on one day.",
  },
  {
    id: "georankle-world-700",
    title: "700+ points in GeoRankle World",
    icon: "🥈",
    description: "Score at least 700 points in GeoRankle World on one day.",
  },
  {
    id: "georankle-world-800",
    title: "800+ points in GeoRankle World",
    icon: "🥈",
    description: "Score at least 800 points in GeoRankle World on one day.",
  },
  {
    id: "georankle-world-900",
    title: "900+ points in GeoRankle World",
    icon: "🥇",
    description: "Score at least 900 points in GeoRankle World on one day.",
  },
  {
    id: "georankle-europe-800",
    title: "800+ points in GeoRankle Europe",
    icon: "🥈",
    description: "Score at least 800 points in GeoRankle Europe on one day.",
  },
  {
    id: "georankle-europe-900",
    title: "900+ points in GeoRankle Europe",
    icon: "🥇",
    description: "Score at least 900 points in GeoRankle Europe on one day.",
  },
  {
    id: "geosize-30",
    title: "30+ points in GeoSize",
    icon: "📏",
    description: "Score at least 30 points in GeoSize on one day.",
  },
  {
    id: "geosize-40",
    title: "40+ points in GeoSize",
    icon: "📐",
    description: "Score at least 40 points in GeoSize on one day.",
  },
  {
    id: "geodecide-15",
    title: "15/15 correct in GeoDecide",
    icon: "✅",
    description: "Score exactly 15 points in GeoDecide on one day.",
  },
  {
    id: "geodle-10",
    title: "Less than 10 guesses in Geodle",
    icon: "🔢",
    description: "Use fewer than 10 guesses in Geodle on one day.",
  },
  {
    id: "geodle-7",
    title: "Less than 7 guesses in Geodle",
    icon: "🎯",
    description: "Use fewer than 7 guesses in Geodle on one day.",
  },
  {
    id: "geodle-5",
    title: "Less than 5 guesses in Geodle",
    icon: "🏹",
    description: "Use fewer than 5 guesses in Geodle on one day.",
  },
  {
    id: "geodle-3",
    title: "Less than 3 guesses in Geodle",
    icon: "⚡",
    description: "Use fewer than 3 guesses in Geodle on one day.",
  },
  {
    id: "mapquiz-70",
    title: "70% accuracy in the World Map Quiz",
    icon: "70%",
    percent: true,
    description: "Score at least 70% in the World Map Quiz on one day.",
  },
  {
    id: "mapquiz-80",
    title: "80% accuracy in the World Map Quiz",
    icon: "80%",
    percent: true,
    description: "Score at least 80% in the World Map Quiz on one day.",
  },
  {
    id: "mapquiz-90",
    title: "90% accuracy in the World Map Quiz",
    icon: "90%",
    percent: true,
    description: "Score at least 90% in the World Map Quiz on one day.",
  },
  {
    id: "mapquiz-95",
    title: "95% accuracy in the World Map Quiz",
    icon: "95%",
    percent: true,
    description: "Score at least 95% in the World Map Quiz on one day.",
  },
  {
    id: "mapquiz-100",
    title: "100% accuracy in the World Map Quiz",
    icon: "100%",
    percent: true,
    description: "Score 100% in the World Map Quiz on one day.",
  },
  {
    id: "accentle-7000",
    title: "7000+ points in Accentle",
    icon: "🗣️",
    description: "Score at least 7000 points in Accentle on one day.",
  },
  {
    id: "chronophoto-4000",
    title: "4000+ points in ChronoPhoto",
    icon: "⏱️",
    description: "Score at least 4000 points in ChronoPhoto on one day.",
  },
  {
    id: "chronophoto-perfect",
    title: "Perfect score in ChronoPhoto",
    icon: "🎯",
    description: "Score exactly 5000 points in ChronoPhoto on one day.",
  },
  {
    id: "geopaint-47",
    title: "47+ points in GeoPaint",
    icon: "🎨",
    description: "Score at least 47 points in GeoPaint on one day.",
  },
  {
    id: "geopaint-49",
    title: "49+ points in GeoPaint",
    icon: "🖌️",
    description: "Score at least 49 points in GeoPaint on one day.",
  },
  {
    id: "geopaint-perfect",
    title: "Perfect score in GeoPaint",
    icon: "🏆",
    description: "Score exactly 50 points in GeoPaint on one day.",
  },
];

const SECTIONS = [
  {
    title: "General",
    badgeIds: ["7-day-streak", "30-day-streak", "play-each-game"],
  },
  {
    title: "GeoPaint",
    badgeIds: ["geopaint-45", "geopaint-47", "geopaint-49", "geopaint-perfect"],
  },
  {
    title: "ChronoPhoto",
    badgeIds: ["chronophoto-3000", "chronophoto-4000", "chronophoto-perfect"],
  },
  {
    title: "Wordle",
    badgeIds: ["wordle-2-rows", "wordle-3-rows", "wordle-4-rows", "wordle-1-try"],
  },
  {
    title: "Extraplot",
    badgeIds: ["extraplot-3000", "extraplot-4000", "extraplot-4500"],
  },
  {
    title: "Geographido WorldWarp",
    badgeIds: ["worldwarp-5"],
  },
  {
    title: "GeoMoment",
    badgeIds: ["geomoment-40", "geomoment-45", "geomoment-47"],
  },
  {
    title: "GeoRoute",
    badgeIds: ["georoute-perfect"],
  },
  {
    title: "GeoRankle World",
    badgeIds: ["georankle-world-500", "georankle-world-600", "georankle-world-700", "georankle-world-800", "georankle-world-900"],
  },
  {
    title: "GeoRankle Europe",
    badgeIds: ["georankle-europe-800", "georankle-europe-900"],
  },
  {
    title: "GeoSize",
    badgeIds: ["geosize-30", "geosize-40"],
  },
  {
    title: "GeoDecide",
    badgeIds: ["geodecide-15"],
  },
  {
    title: "Geodle",
    badgeIds: ["geodle-10", "geodle-7", "geodle-5", "geodle-3"],
  },
  {
    title: "Geotrivia World Map Quiz",
    badgeIds: ["mapquiz-70", "mapquiz-80", "mapquiz-90", "mapquiz-95", "mapquiz-100"],
  },
  {
    title: "Accentle",
    badgeIds: ["accentle-7000"],
  },
];

export default function Achievements() {
  const [earned, setEarned] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/api/achievements")
      .then(({ data }) => {
        if (!cancelled) {
          setEarned(new Set(data.achievements.map((achievement) => achievement.badge)));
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

  return (
    <div>
      <h2 className="page-title">Achievements</h2>
      {loading ? (
        <p className="muted">Loading…</p>
      ) : (
        <div>
          {SECTIONS.map((section) => (
            <section className="achievement-section" key={section.title}>
              <h3 className="achievement-section-title">{section.title}</h3>
              <div className="achievement-grid">
                {section.badgeIds.map((badgeId) => {
                  const badge = BADGES.find((item) => item.id === badgeId);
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
