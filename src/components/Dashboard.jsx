import React, { useState, useEffect } from 'react';
import { Leaf, Flame, ShieldAlert, Sparkles, TrendingDown, Target, Info } from 'lucide-react';

export default function Dashboard({ profile, activities, recommendations, factors }) {
  const [metrics, setMetrics] = useState({
    monthlyTotal: 0,
    dailyAverage: 0,
    peakCategory: 'None',
    peakPercent: 0,
    annualProjection: 0,
    savedCarbon: 0,
  });

  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [hoveredTrend, setHoveredTrend] = useState(null);
  const [hoveredRing, setHoveredRing] = useState(null);

  useEffect(() => {
    // 1. Calculate general stats
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed

    // Filter activities in the current month
    const thisMonthActivities = activities.filter(a => {
      const actDate = new Date(a.timestamp);
      return actDate.getFullYear() === currentYear && actDate.getMonth() === currentMonth;
    });

    const monthlyTotal = thisMonthActivities.reduce((sum, a) => sum + a.co2, 0);

    // Daily Average (number of days logged this month, or max of days elapsed)
    const daysElapsed = now.getDate();
    const dailyAverage = daysElapsed > 0 ? (monthlyTotal / daysElapsed) : 0;

    // Total savings from recommendations
    const savedCarbon = recommendations
      ? recommendations
          .filter(r => r.status === 'completed')
          .reduce((sum, r) => sum + r.estimatedReduction, 0)
      : 0;

    // Annual Projection based on past 30 days
    const past30DaysDate = new Date(Date.now() - 30 * 86400000);
    const past30DaysActivities = activities.filter(a => new Date(a.timestamp) >= past30DaysDate);
    const past30DaysTotal = past30DaysActivities.reduce((sum, a) => sum + a.co2, 0);
    const annualProjection = past30DaysTotal * 12; // Scale last 30 days to 12 months

    // Category breakdown
    const categories = ['transportation', 'electricity', 'food', 'shopping', 'waste'];
    const catTotals = { transportation: 0, electricity: 0, food: 0, shopping: 0, waste: 0 };
    
    thisMonthActivities.forEach(a => {
      if (catTotals[a.category] !== undefined) {
        catTotals[a.category] += a.co2;
      }
    });

    let peakCategory = 'None';
    let peakValue = 0;
    
    const breakdown = categories.map(cat => {
      const value = catTotals[cat];
      const percent = monthlyTotal > 0 ? Math.round((value / monthlyTotal) * 100) : 0;
      if (value > peakValue) {
        peakValue = value;
        peakCategory = cat;
      }
      return {
        category: cat,
        value: parseFloat(value.toFixed(1)),
        percent,
        color: cat === 'transportation' ? '#06b6d4' : // cyan
               cat === 'electricity' ? '#a855f7' :   // purple
               cat === 'food' ? '#10b981' :          // green
               cat === 'shopping' ? '#f97316' :      // orange
                                    '#f43f5e',       // rose (waste)
        label: cat.charAt(0).toUpperCase() + cat.slice(1)
      };
    });

    const peakPercent = monthlyTotal > 0 ? Math.round((peakValue / monthlyTotal) * 100) : 0;

    setCategoryBreakdown(breakdown);
    setMetrics({
      monthlyTotal: parseFloat(monthlyTotal.toFixed(1)),
      dailyAverage: parseFloat(dailyAverage.toFixed(1)),
      peakCategory: peakCategory !== 'None' ? peakCategory.charAt(0).toUpperCase() + peakCategory.slice(1) : 'None',
      peakPercent,
      annualProjection: parseFloat(annualProjection.toFixed(1)),
      savedCarbon: parseFloat(savedCarbon.toFixed(1)),
    });

    // 2. Generate 30 days trend data
    const trendList = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dStr = d.toISOString().split('T')[0];
      
      // Find sum of CO2 logged on this date
      const dayTotal = activities
        .filter(a => a.timestamp.split('T')[0] === dStr)
        .reduce((sum, a) => sum + a.co2, 0);

      trendList.push({
        date: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        rawDate: dStr,
        value: parseFloat(dayTotal.toFixed(1))
      });
    }
    setTrendData(trendList);

  }, [activities, recommendations]);

  // SVG Donut Math
  const radius = 50;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  let accumulatedPercent = 0;

  // SVG Trend Line Math
  const chartHeight = 160;
  const chartWidth = 500;
  const paddingX = 35;
  const paddingY = 20;

  const getTrendPoints = () => {
    if (trendData.length === 0) return '';
    const maxVal = Math.max(...trendData.map(d => d.value), 10); // avoid divide by zero, min height scale 10kg
    
    return trendData.map((d, index) => {
      const x = paddingX + (index / (trendData.length - 1)) * (chartWidth - paddingX * 2);
      const y = chartHeight - paddingY - (d.value / maxVal) * (chartHeight - paddingY * 2);
      return { x, y, value: d.value, date: d.date };
    });
  };

  const trendPoints = getTrendPoints();
  const linePath = trendPoints.length > 0
    ? `M ${trendPoints[0].x} ${trendPoints[0].y} ` + trendPoints.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')
    : '';

  const areaPath = trendPoints.length > 0
    ? `${linePath} L ${trendPoints[trendPoints.length - 1].x} ${chartHeight - paddingY} L ${trendPoints[0].x} ${chartHeight - paddingY} Z`
    : '';

  // Goal comparison color coding
  const goalPercent = profile.monthlyGoal > 0 ? Math.round((metrics.monthlyTotal / profile.monthlyGoal) * 100) : 0;
  const goalBarColorClass = goalPercent > 100 ? 'bar-red' : goalPercent > 80 ? 'bar-warning' : 'bar-green';

  return (
    <div className="dashboard-container animate-fade-in">
      <header className="page-header">
        <h2 className="page-title text-glow-primary">Welcome, {profile.name || 'Eco Champion'}</h2>
        <p className="page-subtitle">Track your environmental variables and monitor your progress toward sustainability.</p>
      </header>

      {/* Main Grid Metrics */}
      <section className="metrics-grid" aria-label="Key Footprint Metrics">
        <div className="glass-card metric-card">
          <h4 className="metric-label">This Month's Total</h4>
          <p className="metric-val text-glow-secondary">{metrics.monthlyTotal} <span className="metric-unit">kg CO₂</span></p>
          <span className="metric-sub">Current month footprint</span>
        </div>
        <div className="glass-card metric-card">
          <h4 className="metric-label">Daily Average</h4>
          <p className="metric-val text-glow-primary">{metrics.dailyAverage} <span className="metric-unit">kg/day</span></p>
          <span className="metric-sub">Average logged daily co2</span>
        </div>
        <div className="glass-card metric-card">
          <h4 className="metric-label">Peak Source</h4>
          <p className="metric-val text-glow-accent">
            {metrics.peakCategory !== 'None' ? metrics.peakCategory : 'N/A'}
          </p>
          <span className="metric-sub">
            {metrics.peakCategory !== 'None' ? `${metrics.peakPercent}% of total emissions` : 'No logs logged yet'}
          </span>
        </div>
        <div className="glass-card metric-card">
          <h4 className="metric-label">Annual Projection</h4>
          <p className="metric-val text-glow-primary">{metrics.annualProjection} <span className="metric-unit">kg/yr</span></p>
          <span className="metric-sub">Based on last 30 days logs</span>
        </div>
      </section>

      {/* Goal Target Card */}
      <section className="glass-card goal-card mb-6" style={{ marginBottom: '1.5rem' }} aria-labelledby="goal-title">
        <div className="goal-card-header">
          <h3 id="goal-title" className="goal-title-wrapper">
            <Target size={18} className="goal-icon" /> Monthly Reduction Goal
          </h3>
          <span className="goal-ratio-text">
            <strong>{metrics.monthlyTotal}</strong> / {profile.monthlyGoal} kg CO₂
          </span>
        </div>
        
        <div className="progress-bar-container">
          <div 
            className={`progress-bar ${goalBarColorClass}`}
            style={{ width: `${Math.min(goalPercent, 100)}%` }}
            role="progressbar"
            aria-valuenow={metrics.monthlyTotal}
            aria-valuemin="0"
            aria-valuemax={profile.monthlyGoal}
          />
        </div>
        
        <div className="goal-footer">
          <span>{goalPercent}% of your monthly limit reached</span>
          {goalPercent > 100 ? (
            <span className="goal-alert-text">
              <ShieldAlert size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} /> Exceeded by {(metrics.monthlyTotal - profile.monthlyGoal).toFixed(1)} kg. Try implementing more suggestions!
            </span>
          ) : (
            <span className="goal-success-text">
              🎉 Under limit! Remaining budget: {(profile.monthlyGoal - metrics.monthlyTotal).toFixed(1)} kg
            </span>
          )}
        </div>
      </section>

      {/* Analytics Charts Grid */}
      <div className="dashboard-main-grid">
        
        {/* Trend Area Chart */}
        <section className="glass-card chart-container" aria-labelledby="trend-title">
          <h3 id="trend-title" className="section-title">30-Day Footprint Trend</h3>
          <p className="section-desc font-semibold">Daily CO₂ output fluctuations over the past 30 days.</p>
          
          {activities.length === 0 ? (
            <div className="empty-chart text-center">
              <p className="help-text" style={{ paddingTop: '3rem' }}>No logging history found. Log activities to generate trend curves.</p>
            </div>
          ) : (
            <div className="svg-trend-wrapper">
              <svg 
                viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
                className="svg-chart"
                role="img"
                aria-label="Line chart showing daily carbon footprint"
              >
                <defs>
                  <linearGradient id="trendAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--secondary))" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="hsl(var(--secondary))" stopOpacity="0" />
                  </linearGradient>
                </defs>
                
                {/* Horizontal grid lines */}
                <line x1={paddingX} y1={paddingY} x2={chartWidth - paddingX} y2={paddingY} stroke="rgba(255,255,255,0.05)" />
                <line x1={paddingX} y1={chartHeight / 2} x2={chartWidth - paddingX} y2={chartHeight / 2} stroke="rgba(255,255,255,0.05)" />
                <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} stroke="rgba(255,255,255,0.1)" />
                
                {/* Filled Area */}
                {areaPath && <path d={areaPath} fill="url(#trendAreaGradient)" />}
                
                {/* Trend Line */}
                {linePath && (
                  <path 
                    d={linePath} 
                    fill="none" 
                    stroke="hsl(var(--secondary))" 
                    strokeWidth="2.5" 
                    filter="drop-shadow(0 0 4px hsla(var(--secondary), 0.3))" 
                  />
                )}
                
                {/* Dots on line */}
                {trendPoints.map((p, index) => {
                  const isHovered = hoveredTrend === index;
                  return (
                    <circle
                      key={index}
                      cx={p.x}
                      cy={p.y}
                      r={isHovered ? 5 : 2.5}
                      fill={isHovered ? "hsl(var(--primary))" : "hsl(var(--secondary))"}
                      className="svg-line-dot"
                      onMouseEnter={() => setHoveredTrend(index)}
                      onMouseLeave={() => setHoveredTrend(null)}
                      tabIndex="0"
                      aria-label={`Date: ${p.date}, Footprint: ${p.value} kg`}
                    />
                  );
                })}
              </svg>

              {/* Tooltip display */}
              <div className="trend-tooltip-box">
                {hoveredTrend !== null ? (
                  <div className="tooltip-active">
                    <span className="tooltip-date">{trendData[hoveredTrend].date}:</span>
                    <strong className="tooltip-val">{trendData[hoveredTrend].value} kg CO₂</strong>
                  </div>
                ) : (
                  <div className="tooltip-instructions">
                    <Info size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} /> Hover points to inspect daily footprint data
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Ring Category Breakdown Chart */}
        <section className="glass-card ring-chart-card" aria-labelledby="breakdown-title">
          <h3 id="breakdown-title" className="section-title">Breakdown by Category</h3>
          <p className="section-desc">Distribution of current month's emissions.</p>
          
          {metrics.monthlyTotal === 0 ? (
            <div className="empty-ring text-center">
              <span className="empty-ring-leaf" aria-hidden="true">🍃</span>
              <p className="help-text">No data logged this month.</p>
            </div>
          ) : (
            <div className="ring-chart-body">
              
              <div className="svg-ring-wrapper">
                <svg viewBox="0 0 120 120" className="svg-ring-chart" role="img" aria-label="Donut chart of categories">
                  {categoryBreakdown.map((item) => {
                    if (item.percent === 0) return null;
                    const strokeDasharray = `${(item.percent / 100) * circumference} ${circumference}`;
                    const strokeDashoffset = `${-accumulatedPercent * circumference}`;
                    accumulatedPercent += (item.percent / 100);
                    
                    const isHovered = hoveredRing === item.category;
                    return (
                      <circle
                        key={item.category}
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="transparent"
                        stroke={item.color}
                        strokeWidth={isHovered ? strokeWidth + 2 : strokeWidth}
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        transform="rotate(-90 60 60)"
                        className="svg-ring-segment"
                        onMouseEnter={() => setHoveredRing(item.category)}
                        onMouseLeave={() => setHoveredRing(null)}
                        tabIndex="0"
                        aria-label={`${item.label}: ${item.percent}%`}
                      />
                    );
                  })}
                  
                  {/* Center Text */}
                  <text x="60" y="58" textAnchor="middle" className="ring-center-value">
                    {metrics.monthlyTotal}
                  </text>
                  <text x="60" y="72" textAnchor="middle" className="ring-center-label">
                    Total kg
                  </text>
                </svg>
              </div>

              {/* Legends list */}
              <div className="ring-legend-list">
                {categoryBreakdown.map((item) => (
                  <div 
                    key={item.category} 
                    className={`legend-item ${hoveredRing === item.category ? 'highlight' : ''}`}
                    onMouseEnter={() => setHoveredRing(item.category)}
                    onMouseLeave={() => setHoveredRing(null)}
                  >
                    <span className="legend-dot" style={{ backgroundColor: item.color }} />
                    <span className="legend-name">{item.label}</span>
                    <span className="legend-percent">{item.percent}%</span>
                  </div>
                ))}
              </div>

            </div>
          )}
        </section>

      </div>

      {/* Carbon Offsets & Savings metrics banner */}
      <section className="glass-card savings-bottom-card" aria-label="Offsets and Savings">
        <div className="savings-content">
          <TrendingDown className="savings-icon" size={32} />
          <div className="savings-text">
            <h4 className="savings-title">Eco Recommendations Offsets achieved</h4>
            <p className="savings-description">
              By implementing recommendations, you are preventing <strong className="savings-highlight text-glow-primary">-{metrics.savedCarbon} kg CO₂ / month</strong> from entering the atmosphere. Let's keep it going!
            </p>
          </div>
          <div className="savings-decor" aria-hidden="true">
            <Sparkles size={24} className="decor-sparkle" />
          </div>
        </div>
      </section>

      <style>{`
        .mb-6 {
          margin-bottom: 1.5rem;
        }

        /* Goal card layout */
        .goal-card {
          background: linear-gradient(135deg, rgba(20, 24, 33, 0.8) 0%, rgba(10, 12, 16, 0.9) 100%);
        }

        .goal-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
        }

        .goal-title-wrapper {
          font-size: 1.1rem;
          color: hsl(var(--text-primary));
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .goal-icon {
          color: hsl(var(--primary));
        }

        .goal-ratio-text {
          font-size: 0.95rem;
          color: hsl(var(--text-secondary));
        }

        .progress-bar-container {
          width: 100%;
          height: 12px;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 6px;
          overflow: hidden;
          margin-bottom: 0.75rem;
          border: 1px solid rgba(255,255,255,0.03);
        }

        .progress-bar {
          height: 100%;
          border-radius: 6px;
          transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .progress-bar.bar-green {
          background: linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%);
          box-shadow: 0 0 10px hsla(var(--primary), 0.3);
        }

        .progress-bar.bar-warning {
          background: linear-gradient(90deg, #f59e0b 0%, #f97316 100%);
          box-shadow: 0 0 10px rgba(245, 158, 11, 0.3);
        }

        .progress-bar.bar-red {
          background: linear-gradient(90deg, #f43f5e 0%, #ef4444 100%);
          box-shadow: 0 0 10px rgba(239, 68, 68, 0.3);
        }

        .goal-footer {
          display: flex;
          justify-content: space-between;
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
        }

        .goal-alert-text {
          color: #ef4444;
          font-weight: 600;
        }

        .goal-success-text {
          color: hsl(var(--primary));
          font-weight: 600;
        }

        /* SVG line chart styles */
        .svg-trend-wrapper {
          display: flex;
          flex-direction: column;
          align-items: center;
          position: relative;
        }

        .svg-chart {
          width: 100%;
          height: auto;
          overflow: visible;
        }

        .trend-tooltip-box {
          margin-top: 0.5rem;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .tooltip-active {
          background: rgba(0, 0, 0, 0.4);
          border: 1px dashed rgba(255,255,255,0.1);
          padding: 0.1rem 0.6rem;
          border-radius: 4px;
          font-size: 0.8rem;
          display: flex;
          gap: 0.5rem;
        }

        .tooltip-date {
          color: hsl(var(--text-secondary));
        }

        .tooltip-val {
          color: hsl(var(--secondary));
        }

        .tooltip-instructions {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
        }

        .empty-chart, .empty-ring {
          min-height: 160px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
        }

        .empty-ring-leaf {
          font-size: 2.5rem;
          margin-bottom: 0.25rem;
        }

        /* Donut ring styling */
        .ring-chart-body {
          display: flex;
          align-items: center;
          justify-content: space-around;
          gap: 1.5rem;
          padding: 1rem 0;
        }

        .svg-ring-wrapper {
          width: 150px;
          height: 150px;
        }

        .svg-ring-chart {
          width: 100%;
          height: 100%;
          overflow: visible;
        }

        .ring-center-value {
          font-family: var(--font-display);
          font-size: 18px;
          font-weight: 800;
          fill: hsl(var(--text-primary));
        }

        .ring-center-label {
          font-size: 8px;
          font-weight: 600;
          fill: hsl(var(--text-muted));
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .ring-legend-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          flex-grow: 1;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.85rem;
          color: hsl(var(--text-secondary));
          cursor: pointer;
          transition: all 0.2s ease;
          padding: 0.15rem 0.5rem;
          border-radius: 4px;
        }

        .legend-item:hover, .legend-item.highlight {
          background: rgba(255,255,255,0.04);
          color: hsl(var(--text-primary));
        }

        .legend-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .legend-name {
          flex-grow: 1;
        }

        .legend-percent {
          font-weight: 700;
          color: hsl(var(--text-primary));
        }

        /* Savings bottom card */
        .savings-bottom-card {
          background: linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(20, 24, 33, 0.7) 100%);
          border-color: rgba(16, 185, 129, 0.2);
          margin-top: 1.5rem;
        }

        .savings-content {
          display: flex;
          align-items: center;
          gap: 1.25rem;
        }

        .savings-icon {
          color: hsl(var(--primary));
        }

        .savings-text {
          flex-grow: 1;
        }

        .savings-title {
          font-size: 1rem;
          font-weight: 700;
          color: hsl(var(--text-primary));
          margin-bottom: 0.1rem;
        }

        .savings-description {
          font-size: 0.85rem;
          color: hsl(var(--text-secondary));
          line-height: 1.4;
        }

        .savings-highlight {
          color: hsl(var(--primary));
          font-weight: 700;
        }

        .decor-sparkle {
          color: hsl(var(--secondary));
          animation: sparkleSpin 4s infinite linear;
        }

        @keyframes sparkleSpin {
          0% { transform: rotate(0) scale(1); opacity: 0.8; }
          50% { transform: rotate(180deg) scale(1.2); opacity: 1; }
          100% { transform: rotate(360deg) scale(1); opacity: 0.8; }
        }

        @media (max-width: 600px) {
          .ring-chart-body {
            flex-direction: column;
            gap: 1.5rem;
          }
          .goal-footer {
            flex-direction: column;
            gap: 0.35rem;
          }
        }
      `}</style>
    </div>
  );
}
