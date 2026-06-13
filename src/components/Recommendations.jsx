import React, { useState, useEffect } from 'react';
import { Leaf, Award, CheckCircle, ArrowRight, Zap, Flame, Compass, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

export default function Recommendations({ activities, triggerToast, onActionCompleted, recommendations, setRecommendations }) {
  const [activeTab, setActiveTab] = useState('all'); // all | active | completed
  const [hotspotCategory, setHotspotCategory] = useState(null);
  const [hotspotPercent, setHotspotPercent] = useState(0);

  // Compute Carbon Hotspot
  useEffect(() => {
    if (activities && activities.length > 0) {
      const totals = {
        transportation: 0,
        electricity: 0,
        food: 0,
        shopping: 0,
        waste: 0
      };

      let grandTotal = 0;
      activities.forEach(act => {
        if (totals[act.category] !== undefined) {
          totals[act.category] += act.co2;
          grandTotal += act.co2;
        }
      });

      if (grandTotal > 0) {
        let maxCat = 'transportation';
        let maxVal = 0;

        for (const cat in totals) {
          if (totals[cat] > maxVal) {
            maxVal = totals[cat];
            maxCat = cat;
          }
        }

        setHotspotCategory(maxCat);
        setHotspotPercent(Math.round((maxVal / grandTotal) * 100));
      } else {
        setHotspotCategory(null);
        setHotspotPercent(0);
      }
    } else {
      setHotspotCategory(null);
      setHotspotPercent(0);
    }
  }, [activities]);

  const handleStatusChange = (id, newStatus) => {
    api.updateRecommendationStatus(id, newStatus)
      .then((updatedRec) => {
        setRecommendations(prev => prev.map(r => r.id === id ? updatedRec : r));
        
        if (newStatus === 'active') {
          triggerToast('Action committed! Track your progress on the dashboard.', 'success');
        } else if (newStatus === 'completed') {
          triggerToast(`Fantastic! You completed the action and reduced emissions!`, 'success');
        } else if (newStatus === 'pending') {
          triggerToast('Action removed from active commitments.', 'warning');
        }

        if (onActionCompleted) onActionCompleted();
      })
      .catch(err => triggerToast(err.message, 'danger'));
  };

  // Get Sorted Recommendations based on Hotspot
  const getSortedRecommendations = () => {
    if (!recommendations) return [];

    let filtered = recommendations;
    
    // Apply status tab filters
    if (activeTab === 'active') {
      filtered = recommendations.filter(r => r.status === 'active');
    } else if (activeTab === 'completed') {
      filtered = recommendations.filter(r => r.status === 'completed');
    }

    if (!hotspotCategory) return filtered;

    // Sort: Hotspot category matches first, then others
    return [...filtered].sort((a, b) => {
      // If we are looking at active/completed, hotspot sort is secondary to timestamp, but let's keep it primary for 'all'
      const aIsHotspot = a.category === hotspotCategory && a.status === 'pending';
      const bIsHotspot = b.category === hotspotCategory && b.status === 'pending';
      
      if (aIsHotspot && !bIsHotspot) return -1;
      if (!aIsHotspot && bIsHotspot) return 1;
      
      // Default: sort by impact (High -> Medium -> Low)
      const impactOrder = { High: 3, Medium: 2, Low: 1 };
      return (impactOrder[b.impact] || 0) - (impactOrder[a.impact] || 0);
    });
  };

  const sortedRecs = getSortedRecommendations();

  // Calculations for summary metrics
  const activeCommittedCount = recommendations.filter(r => r.status === 'active').length;
  const completedCount = recommendations.filter(r => r.status === 'completed').length;
  const potentialSavings = recommendations
    .filter(r => r.status === 'active')
    .reduce((sum, r) => sum + r.estimatedReduction, 0);
  const realizedSavings = recommendations
    .filter(r => r.status === 'completed')
    .reduce((sum, r) => sum + r.estimatedReduction, 0);

  return (
    <div className="recommendations-container animate-fade-in">
      <header className="page-header">
        <h2 className="page-title text-glow-primary">Personalized Reductions</h2>
        <p className="page-subtitle">Personalized reduction plans priority-sorted by your highest emission sources.</p>
      </header>

      {/* Hotspot Alert Banner */}
      {hotspotCategory && (
        <section className="glass-card hotspot-banner animate-fade-in" aria-label="Carbon Hotspot Alert">
          <div className="banner-content">
            <AlertCircle size={28} className="banner-icon text-glow-secondary" />
            <div className="banner-text">
              <h3 className="banner-title">Carbon Hotspot Detected</h3>
              <p className="banner-description">
                Your highest emission category is <strong className="hotspot-badge">{hotspotCategory}</strong>, accounting for <strong>{hotspotPercent}%</strong> of your carbon footprint this month. Prioritize the recommendations marked with a <span className="banner-inner-glow">🔥 Priority</span> badge to optimize your reductions!
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Stats row */}
      <section className="metrics-grid" style={{ marginTop: hotspotCategory ? '1.5rem' : '0' }} aria-label="Reduction Stats">
        <div className="glass-card metric-card">
          <h4 className="metric-label">Active Commitments</h4>
          <p className="metric-val text-glow-secondary">{activeCommittedCount}</p>
          <span className="metric-sub">Pending completion</span>
        </div>
        <div className="glass-card metric-card">
          <h4 className="metric-label">Committed Reduction Rate</h4>
          <p className="metric-val text-glow-primary">-{potentialSavings.toFixed(1)} <span className="metric-unit">kg/mo</span></p>
          <span className="metric-sub">Potential monthly savings</span>
        </div>
        <div className="glass-card metric-card">
          <h4 className="metric-label">Completed Reductions</h4>
          <p className="metric-val text-glow-accent">-{realizedSavings.toFixed(1)} <span className="metric-unit">kg/mo</span></p>
          <span className="metric-sub">Active ongoing savings achieved</span>
        </div>
      </section>

      {/* Tab selectors */}
      <div className="recommendations-tabs-row">
        <div className="rec-tabs" role="tablist">
          <button
            role="tab"
            aria-selected={activeTab === 'all'}
            className={`rec-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            All Suggestions
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'active'}
            className={`rec-tab-btn ${activeTab === 'active' ? 'active' : ''}`}
            onClick={() => setActiveTab('active')}
          >
            Committed ({activeCommittedCount})
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'completed'}
            className={`rec-tab-btn ${activeTab === 'completed' ? 'active' : ''}`}
            onClick={() => setActiveTab('completed')}
          >
            Completed ({completedCount})
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      <section className="recommendations-grid" aria-label="Suggestions List">
        {sortedRecs.length === 0 ? (
          <div className="glass-card empty-recs text-center w-full">
            <Compass size={40} className="empty-rec-icon" />
            <p>No actions found in this tab.</p>
            {activeTab === 'active' && <p className="help-text">Check the "All Suggestions" tab and click "Commit" on recommendations you want to pursue.</p>}
            {activeTab === 'completed' && <p className="help-text">Work on your active commitments and mark them completed to see them here.</p>}
          </div>
        ) : (
          sortedRecs.map(rec => {
            const isHotspot = hotspotCategory === rec.category && rec.status === 'pending';
            return (
              <article key={rec.id} className={`glass-card recommendation-card rec-status-${rec.status} ${isHotspot ? 'hotspot-border' : ''}`}>
                
                {/* Priority Glow Badge */}
                {isHotspot && (
                  <span className="hotspot-badge-tag animate-pulse">
                    🔥 Priority Action
                  </span>
                )}

                <div className="card-top">
                  <span className={`badge badge-${rec.category}`}>
                    {rec.category.toUpperCase()}
                  </span>
                  <div className="card-badges">
                    <span className={`difficulty-badge diff-${rec.difficulty.toLowerCase()}`}>
                      {rec.difficulty}
                    </span>
                    <span className="impact-badge">
                      Impact: {rec.impact}
                    </span>
                  </div>
                </div>

                <div className="card-middle">
                  <h4 className="rec-title">{rec.title}</h4>
                  <p className="rec-description">{rec.description}</p>
                </div>

                <div className="card-impact-metrics">
                  <div className="impact-metric-row">
                    <Zap size={14} className="flash-icon" />
                    <span>Est. CO₂ Reduction:</span>
                    <strong className="reduction-value">-{rec.estimatedReduction} kg/month</strong>
                  </div>
                </div>

                <div className="card-actions">
                  {rec.status === 'pending' && (
                    <button
                      onClick={() => handleStatusChange(rec.id, 'active')}
                      className="btn btn-secondary w-full"
                    >
                      Commit to Action <ArrowRight size={16} />
                    </button>
                  )}
                  {rec.status === 'active' && (
                    <div className="active-actions-row">
                      <button
                        onClick={() => handleStatusChange(rec.id, 'completed')}
                        className="btn btn-primary flex-grow"
                      >
                        <CheckCircle size={16} /> Complete Action
                      </button>
                      <button
                        onClick={() => handleStatusChange(rec.id, 'pending')}
                        className="btn btn-outline"
                        title="Cancel commitment"
                        aria-label="Cancel commitment"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                  {rec.status === 'completed' && (
                    <div className="completed-label-container w-full">
                      <span className="completed-glow-text">
                        <Award size={16} /> Completed & Saving Carbon!
                      </span>
                      <button
                        onClick={() => handleStatusChange(rec.id, 'active')}
                        className="btn btn-outline btn-xs"
                        style={{ marginTop: '0.5rem', padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                      >
                        Re-open Action
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>

      <style>{`
        .hotspot-banner {
          background: linear-gradient(135deg, rgba(6, 182, 212, 0.08) 0%, rgba(20, 24, 33, 0.7) 100%);
          border-color: rgba(6, 182, 212, 0.25);
        }

        .banner-content {
          display: flex;
          gap: 1rem;
          align-items: flex-start;
        }

        .banner-text {
          flex: 1;
        }

        .banner-title {
          font-size: 1.1rem;
          color: hsl(var(--secondary));
          margin-bottom: 0.15rem;
        }

        .banner-description {
          font-size: 0.85rem;
          line-height: 1.45;
          color: hsl(var(--text-secondary));
        }

        .hotspot-badge {
          text-transform: uppercase;
          color: hsl(var(--secondary));
          background: rgba(6, 182, 212, 0.15);
          padding: 0.05rem 0.35rem;
          border-radius: 4px;
        }

        .banner-inner-glow {
          color: #f97316;
          font-weight: 700;
        }

        .metric-unit {
          font-size: 0.9rem;
          color: hsl(var(--text-muted));
        }

        .recommendations-tabs-row {
          margin-bottom: 1.5rem;
          border-bottom: 1px solid hsl(var(--border-muted));
          padding-bottom: 0.25rem;
        }

        .rec-tabs {
          display: flex;
          gap: 0.5rem;
        }

        .rec-tab-btn {
          background: none;
          border: none;
          color: hsl(var(--text-secondary));
          padding: 0.5rem 1rem;
          font-weight: 600;
          cursor: pointer;
          font-size: 0.9rem;
          transition: all 0.2s ease;
          border-radius: 6px;
        }

        .rec-tab-btn:hover {
          background: rgba(255, 255, 255, 0.05);
          color: hsl(var(--text-primary));
        }

        .rec-tab-btn.active {
          background: hsla(var(--primary), 0.1);
          color: hsl(var(--primary));
        }

        .recommendations-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 1.25rem;
        }

        .recommendation-card {
          display: flex;
          flex-direction: column;
          position: relative;
          min-height: 280px;
          justify-content: space-between;
        }

        .recommendation-card.hotspot-border {
          border-color: rgba(6, 182, 212, 0.4);
          box-shadow: 0 0 15px rgba(6, 182, 212, 0.08);
        }

        .hotspot-badge-tag {
          position: absolute;
          top: -10px;
          right: 15px;
          background: linear-gradient(135deg, #f97316 0%, #ef4444 100%);
          color: white;
          font-size: 0.65rem;
          font-weight: 800;
          padding: 0.15rem 0.5rem;
          border-radius: 20px;
          letter-spacing: 0.03em;
          box-shadow: 0 0 10px rgba(249, 115, 22, 0.3);
          text-transform: uppercase;
        }

        .card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
        }

        .card-badges {
          display: flex;
          gap: 0.35rem;
        }

        .difficulty-badge {
          font-size: 0.7rem;
          font-weight: 700;
          padding: 0.1rem 0.35rem;
          border-radius: 4px;
          text-transform: uppercase;
        }

        .difficulty-badge.diff-easy {
          background: rgba(16, 185, 129, 0.1);
          color: #10b981;
        }
        .difficulty-badge.diff-medium {
          background: rgba(245, 158, 11, 0.1);
          color: #f59e0b;
        }
        .difficulty-badge.diff-hard {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
        }

        .impact-badge {
          font-size: 0.7rem;
          background: rgba(255,255,255,0.05);
          color: hsl(var(--text-secondary));
          padding: 0.1rem 0.35rem;
          border-radius: 4px;
          font-weight: 600;
        }

        .card-middle {
          margin-bottom: 1rem;
          flex-grow: 1;
        }

        .rec-title {
          font-size: 1.1rem;
          font-weight: 700;
          margin-bottom: 0.4rem;
          line-height: 1.25;
        }

        .rec-description {
          font-size: 0.85rem;
          color: hsl(var(--text-secondary));
          line-height: 1.4;
        }

        .card-impact-metrics {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 8px;
          padding: 0.6rem 0.75rem;
          margin-bottom: 1.25rem;
          font-size: 0.8rem;
          color: hsl(var(--text-secondary));
        }

        .impact-metric-row {
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }

        .flash-icon {
          color: hsl(var(--secondary));
        }

        .reduction-value {
          margin-left: auto;
          color: hsl(var(--primary));
          font-weight: 700;
        }

        .active-actions-row {
          display: flex;
          gap: 0.5rem;
          width: 100%;
        }

        .completed-label-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          background: rgba(16, 185, 129, 0.05);
          border: 1px dashed rgba(16, 185, 129, 0.2);
          padding: 0.5rem;
          border-radius: 8px;
        }

        .completed-glow-text {
          color: hsl(var(--primary));
          font-weight: 700;
          font-size: 0.85rem;
          display: flex;
          align-items: center;
          gap: 0.35rem;
          text-shadow: 0 0 10px rgba(16, 185, 129, 0.2);
        }

        .empty-recs {
          padding: 4rem 2rem;
        }

        .empty-rec-icon {
          color: hsl(var(--text-muted));
          margin-bottom: 0.75rem;
        }

        .animate-pulse {
          animation: pulse 2s infinite ease-in-out;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1) translateY(-10px); }
          50% { opacity: 0.85; transform: scale(1.03) translateY(-10px); }
        }
      `}</style>
    </div>
  );
}
