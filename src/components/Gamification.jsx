import React, { useState, useEffect } from 'react';
import { Award, Flame, Users, Calendar, Sparkles, CheckCircle2, Lock } from 'lucide-react';

export default function Gamification({ profile, achievements, streak, recommendations }) {
  const [leaderboard, setLeaderboard] = useState([]);

  // Calculate user's total carbon saved from completed recommendations
  const userSavedCo2 = recommendations
    ? recommendations
        .filter(r => r.status === 'completed')
        .reduce((sum, r) => sum + r.estimatedReduction, 0)
    : 0;

  // Generate Leaderboard
  useEffect(() => {
    // Mock users
    const mockUsers = [
      { name: "Greta S.", savedCo2: 245.5, badge: "🌳 Forest Guardian", isUser: false },
      { name: "Alex Mercer", savedCo2: 180.2, badge: "🚲 Pedal Master", isUser: false },
      { name: "Sophia Chen", savedCo2: 120.0, badge: "🥗 Vegan Pioneer", isUser: false },
      { name: "John Doe", savedCo2: 55.4, badge: "⚡ Solar Wizard", isUser: false },
      { name: "Lily Potter", savedCo2: 25.0, badge: "🌱 Seedling", isUser: false }
    ];

    // Insert user
    const userEntry = {
      name: `${profile.name || 'Eco Champion'} (You)`,
      savedCo2: parseFloat(userSavedCo2.toFixed(1)),
      badge: userSavedCo2 > 100 
        ? "🌍 Carbon Neutralizer" 
        : userSavedCo2 > 50 
        ? "🌿 Green Advocate" 
        : userSavedCo2 > 0 
        ? "🌱 Active Reducer" 
        : "🍃 Beginner",
      isUser: true
    };

    const combined = [...mockUsers, userEntry];
    // Sort descending by saved CO2
    combined.sort((a, b) => b.savedCo2 - a.savedCo2);
    setLeaderboard(combined);
  }, [profile.name, userSavedCo2]);

  const unlockedCount = achievements ? achievements.filter(a => a.unlockedAt).length : 0;
  const totalCount = achievements ? achievements.length : 0;

  return (
    <div className="gamification-container animate-fade-in">
      <header className="page-header">
        <h2 className="page-title text-glow-primary">Gamification & Badges</h2>
        <p className="page-subtitle">Earn environmental achievements, maintain streaks, and see how you stack up against the community.</p>
      </header>

      {/* Streak and Achievements Overview */}
      <section className="metrics-grid" aria-label="Achievements Overview">
        <div className="glass-card metric-card streak-big-card">
          <div className="streak-icon-side">
            <Flame size={48} className="streak-big-fire streak-fire" />
          </div>
          <div className="streak-text-side">
            <h4 className="metric-label">Logging Streak</h4>
            <p className="metric-val">{streak} <span className="metric-unit">Days</span></p>
            <span className="metric-sub">
              {streak > 0 
                ? 'Keep logging daily to lock in your streak!' 
                : 'Log an activity today to start a streak!'}
            </span>
          </div>
        </div>

        <div className="glass-card metric-card achievements-big-card">
          <div className="ach-icon-side">
            <Award size={48} className="ach-big-badge text-glow-accent" />
          </div>
          <div className="ach-text-side">
            <h4 className="metric-label">Badges Unlocked</h4>
            <p className="metric-val">{unlockedCount}<span className="metric-slash">/{totalCount}</span></p>
            <span className="metric-sub">{Math.round((unlockedCount/totalCount)*100 || 0)}% of achievements unlocked</span>
          </div>
        </div>
      </section>

      <div className="gamification-main-grid">
        {/* Achievements list */}
        <section className="glass-card" aria-labelledby="badges-section-title">
          <h3 id="badges-section-title" className="section-title">Achievements & Badges</h3>
          <p className="section-desc">Earn badges by logging activities and adopting sustainable lifestyles.</p>

          <div className="badges-list-grid">
            {achievements && achievements.map(ach => {
              const isUnlocked = !!ach.unlockedAt;
              return (
                <div key={ach.id} className={`badge-card ${isUnlocked ? 'unlocked' : 'locked'}`}>
                  <div className="badge-card-icon" aria-hidden="true">
                    {isUnlocked ? (
                      <span className="emoji-icon">{ach.icon}</span>
                    ) : (
                      <Lock className="lock-icon" size={20} />
                    )}
                  </div>
                  <div className="badge-card-details">
                    <h4 className="badge-title-text">{ach.title}</h4>
                    <p className="badge-description-text">{ach.description}</p>
                    {isUnlocked ? (
                      <span className="badge-unlocked-at">
                        Unlocked {new Date(ach.unlockedAt).toLocaleDateString()}
                      </span>
                    ) : (
                      <span className="badge-locked-tag">Locked</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Community Leaderboard */}
        <section className="glass-card" aria-labelledby="leaderboard-section-title">
          <h3 id="leaderboard-section-title" className="section-title">
            <Users size={18} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'text-bottom' }} />
            Community Leaderboard
          </h3>
          <p className="section-desc">Compare your total monthly carbon reduction (kg CO₂) against others.</p>

          <div className="table-container">
            <table className="eco-table leaderboard-table" aria-label="Leaderboard">
              <thead>
                <tr>
                  <th scope="col" style={{ width: '60px' }}>Rank</th>
                  <th scope="col">Competitor</th>
                  <th scope="col" className="text-right">CO₂ Saved</th>
                  <th scope="col">Title Badge</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((player, index) => {
                  const rank = index + 1;
                  return (
                    <tr key={player.name} className={player.isUser ? 'leaderboard-user-row' : ''}>
                      <td>
                        <span className={`rank-badge rank-${rank}`}>
                          {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank}
                        </span>
                      </td>
                      <td>
                        <div className="player-identity">
                          <span className="player-name">{player.name}</span>
                          {player.isUser && <span className="player-you-tag">You</span>}
                        </div>
                      </td>
                      <td className="text-right font-semibold">
                        {player.savedCo2} kg
                      </td>
                      <td>
                        <span className="player-title-badge">
                          {player.badge}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <style>{`
        .gamification-main-grid {
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
          gap: 1.5rem;
        }

        @media (max-width: 1100px) {
          .gamification-main-grid {
            grid-template-columns: 1fr;
          }
        }

        /* Stats adjustments */
        .streak-big-card {
          display: flex;
          align-items: center;
          gap: 1.5rem;
          background: linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(20, 24, 33, 0.7) 100%);
          border-color: rgba(239, 68, 68, 0.2);
        }

        .streak-big-fire {
          color: #f97316;
          filter: drop-shadow(0 0 8px #ef4444);
        }

        .achievements-big-card {
          display: flex;
          align-items: center;
          gap: 1.5rem;
          background: linear-gradient(135deg, rgba(168, 85, 247, 0.08) 0%, rgba(20, 24, 33, 0.7) 100%);
          border-color: rgba(168, 85, 247, 0.2);
        }

        .metric-slash {
          font-size: 1.25rem;
          color: hsl(var(--text-muted));
        }

        /* Badges grid style */
        .badges-list-grid {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          max-height: 480px;
          overflow-y: auto;
          padding-right: 0.25rem;
        }

        .badge-card {
          display: flex;
          gap: 1rem;
          padding: 0.85rem;
          border-radius: 12px;
          border: 1px solid hsl(var(--border-muted));
          transition: all 0.2s ease;
        }

        .badge-card.unlocked {
          background: rgba(16, 185, 129, 0.02);
          border-color: rgba(16, 185, 129, 0.2);
        }

        .badge-card.unlocked:hover {
          border-color: rgba(16, 185, 129, 0.4);
          background: rgba(16, 185, 129, 0.04);
        }

        .badge-card.locked {
          background: rgba(255, 255, 255, 0.01);
          opacity: 0.6;
        }

        .badge-card-icon {
          width: 50px;
          height: 50px;
          border-radius: 10px;
          background: rgba(0, 0, 0, 0.25);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.75rem;
          flex-shrink: 0;
          border: 1px solid rgba(255,255,255,0.05);
        }

        .lock-icon {
          color: hsl(var(--text-muted));
        }

        .badge-card-details {
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .badge-title-text {
          font-size: 0.95rem;
          font-weight: 700;
          color: hsl(var(--text-primary));
        }

        .badge-description-text {
          font-size: 0.8rem;
          color: hsl(var(--text-secondary));
          margin: 0.1rem 0;
        }

        .badge-unlocked-at {
          font-size: 0.7rem;
          color: hsl(var(--primary));
          font-weight: 600;
        }

        .badge-locked-tag {
          font-size: 0.7rem;
          color: hsl(var(--text-muted));
          font-weight: 500;
        }

        /* Leaderboard table customisations */
        .leaderboard-table {
          font-size: 0.85rem;
        }

        .leaderboard-user-row {
          background: hsla(var(--primary), 0.05);
          box-shadow: inset 3px 0 0 hsl(var(--primary));
        }

        .leaderboard-user-row td {
          border-bottom: 1px solid hsla(var(--primary), 0.2);
          color: hsl(var(--text-primary));
          font-weight: 600;
        }

        .player-identity {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .player-you-tag {
          background: hsl(var(--primary));
          color: hsl(var(--bg-base));
          font-size: 0.65rem;
          font-weight: 800;
          padding: 0.05rem 0.35rem;
          border-radius: 4px;
          text-transform: uppercase;
        }

        .player-title-badge {
          font-size: 0.75rem;
          color: hsl(var(--text-secondary));
          background: rgba(255,255,255,0.04);
          padding: 0.15rem 0.4rem;
          border-radius: 4px;
          border: 1px solid rgba(255,255,255,0.05);
        }

        .rank-badge {
          font-size: 0.95rem;
          font-weight: 700;
        }

        .text-right {
          text-align: right;
        }

        .font-semibold {
          font-weight: 600;
        }

        .section-title {
          font-size: 1.25rem;
          margin-bottom: 0.25rem;
        }

        .section-desc {
          font-size: 0.85rem;
          color: hsl(var(--text-secondary));
          margin-bottom: 1.25rem;
        }
      `}</style>
    </div>
  );
}
