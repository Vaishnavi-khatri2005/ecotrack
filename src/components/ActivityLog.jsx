import React, { useState, useEffect } from 'react';
import { Trash2, Edit2, Plus, Info, AlertTriangle, Undo2, Calendar, Clock, Sparkles } from 'lucide-react';
import { api } from '../services/api';

export default function ActivityLog({ factors, triggerToast, onActivityLogged, activities, setActivities }) {
  // Form State
  const [category, setCategory] = useState('transportation');
  const [type, setType] = useState('petrol_car');
  const [value, setValue] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().split(' ')[0].slice(0, 5));
  
  // Validation Warnings
  const [validationError, setValidationError] = useState('');
  const [validationWarning, setValidationWarning] = useState('');

  // Editing State
  const [editingId, setEditingId] = useState(null);

  // Deleted history for Undo feature
  const [lastDeletedActivity, setLastDeletedActivity] = useState(null);

  // Sync default type when category changes
  useEffect(() => {
    if (factors && factors.factors[category]) {
      const firstType = Object.keys(factors.factors[category])[0];
      setType(firstType);
    }
  }, [category, factors]);

  // Clear inputs
  const resetForm = () => {
    setValue('');
    setNotes('');
    setDate(new Date().toISOString().split('T')[0]);
    setTime(new Date().toTimeString().split(' ')[0].slice(0, 5));
    setValidationError('');
    setValidationWarning('');
    setEditingId(null);
  };

  // Live Calculations
  const getSelectedFactorObj = () => {
    if (!factors || !factors.factors[category] || !factors.factors[category][type]) {
      return { factor: 0, unit: '', label: '' };
    }
    return factors.factors[category][type];
  };

  const selectedFactorObj = getSelectedFactorObj();
  const numericValue = parseFloat(value) || 0;
  const liveCo2 = (numericValue * selectedFactorObj.factor).toFixed(3);

  // Input Validation & Warning Triggers
  const handleValueChange = (val) => {
    setValue(val);
    setValidationError('');
    setValidationWarning('');

    if (val === '') return;
    const num = parseFloat(val);

    // Negative check
    if (num < 0) {
      setValidationError('Value cannot be negative.');
      return;
    }

    // Unrealistic outlier checks
    if (category === 'transportation') {
      if (type.includes('flight') && num > 10) {
        setValidationWarning('Are you sure you want to log more than 10 flights in one go?');
      } else if (!type.includes('flight') && num > 1000) {
        setValidationWarning('Logging more than 1000 km driven/traveled is unusually high.');
      }
    } else if (category === 'electricity') {
      if (num > 1000) {
        setValidationWarning('More than 1000 kWh of electricity usage is exceptionally high for a single log.');
      }
    } else if (category === 'food') {
      if (num > 31) {
        setValidationError('Value cannot exceed 31 days in a single log.');
      } else if (num > 7) {
        setValidationWarning('Logging more than 7 days of food habits in one entry.');
      }
    } else if (category === 'shopping') {
      if (num > 50) {
        setValidationWarning('Logging purchase of more than 50 clothing/electronics items.');
      }
    } else if (category === 'waste') {
      if (num > 30) {
        setValidationWarning('Logging more than 30 bags of waste is unusually high.');
      }
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    
    if (value === '' || isNaN(value)) {
      setValidationError('Please enter a valid number.');
      return;
    }

    const numVal = parseFloat(value);
    if (numVal < 0) {
      setValidationError('Value cannot be negative.');
      return;
    }

    // Special validation boundary for food
    if (category === 'food' && numVal > 31) {
      setValidationError('Value cannot exceed 31 days.');
      return;
    }

    // Build ISO timestamp
    const timestampISO = new Date(`${date}T${time}:00`).toISOString();

    const activityData = {
      category,
      type,
      value: numVal,
      unit: selectedFactorObj.unit,
      notes: notes.trim(),
      co2: parseFloat(liveCo2),
      timestamp: timestampISO,
    };

    if (editingId) {
      // Update existing
      api.updateActivity(editingId, activityData)
        .then((updated) => {
          setActivities(prev => prev.map(a => a.id === editingId ? updated : a));
          triggerToast('Activity updated successfully!', 'success');
          resetForm();
          if (onActivityLogged) onActivityLogged();
        })
        .catch(err => triggerToast(err.message, 'danger'));
    } else {
      // Save new
      api.addActivity(activityData)
        .then((newAct) => {
          setActivities(prev => [newAct, ...prev]);
          triggerToast('Activity logged successfully!', 'success');
          resetForm();
          if (onActivityLogged) onActivityLogged();
        })
        .catch(err => triggerToast(err.message, 'danger'));
    }
  };

  const handleEditClick = (act) => {
    setEditingId(act.id);
    setCategory(act.category);
    setType(act.type);
    setValue(act.value.toString());
    setNotes(act.notes || '');
    
    // Extract date and time
    const localDateTime = new Date(act.timestamp);
    const d = localDateTime.toISOString().split('T')[0];
    const t = localDateTime.toTimeString().split(' ')[0].slice(0, 5);
    setDate(d);
    setTime(t);

    setValidationError('');
    setValidationWarning('');
    
    // Scroll form into view if mobile
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteClick = (id) => {
    api.deleteActivity(id)
      .then((deleted) => {
        setActivities(prev => prev.filter(a => a.id !== id));
        setLastDeletedActivity(deleted);
        
        // Custom undo callback
        triggerToast('Activity deleted.', 'warning', () => {
          // Restore deleted activity
          const { category, type, value, unit, notes, co2, timestamp } = deleted;
          api.addActivity({ category, type, value, unit, notes, co2, timestamp }).then((restored) => {
            setActivities(prev => [restored, ...prev].sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp)));
            if (onActivityLogged) onActivityLogged();
          });
        });

        if (onActivityLogged) onActivityLogged();
      })
      .catch(err => triggerToast(err.message, 'danger'));
  };

  return (
    <div className="activity-container animate-fade-in">
      <header className="page-header">
        <h2 className="page-title text-glow-primary">Log Daily Activities</h2>
        <p className="page-subtitle">Input your carbon footprint variables below and view immediate calculation results.</p>
      </header>

      <div className="activity-grid">
        {/* Left Side: Logging Form */}
        <section className="form-section">
          <form className="glass-card" onSubmit={handleFormSubmit}>
            <h3 className="section-title">
              {editingId ? 'Edit Carbon Log' : 'New Carbon Log'}
            </h3>
            <p className="section-desc">Record resource usage to calculate your exact carbon footprint.</p>

            {/* Category Select Buttons */}
            <div className="category-select-grid">
              {factors && Object.keys(factors.factors).map(catKey => {
                const isSelected = category === catKey;
                return (
                  <button
                    key={catKey}
                    type="button"
                    className={`category-btn ${isSelected ? `active-${catKey}` : ''}`}
                    onClick={() => {
                      if (!editingId) {
                        setCategory(catKey);
                      }
                    }}
                    disabled={editingId} // Disable category change when editing
                    title={catKey.charAt(0).toUpperCase() + catKey.slice(1)}
                  >
                    <span className="category-btn-icon">
                      {catKey === 'transportation' && '🚗'}
                      {catKey === 'electricity' && '⚡'}
                      {catKey === 'food' && '🍽️'}
                      {catKey === 'shopping' && '🛍️'}
                      {catKey === 'waste' && '♻️'}
                    </span>
                    <span className="category-btn-label">
                      {catKey.charAt(0).toUpperCase() + catKey.slice(1)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Activity Type Selector */}
            <div className="form-group mt-4">
              <label htmlFor="activity-type">Activity Type</label>
              <select
                id="activity-type"
                className="form-control"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                {factors && factors.factors[category] && 
                  Object.keys(factors.factors[category]).map(typeKey => (
                    <option key={typeKey} value={typeKey}>
                      {factors.factors[category][typeKey].label}
                    </option>
                  ))
                }
              </select>
            </div>

            {/* Value Input */}
            <div className="form-group">
              <label htmlFor="activity-value">
                Usage / Consumption Amount ({selectedFactorObj.unit})
              </label>
              <input
                id="activity-value"
                type="number"
                step="any"
                className={`form-control ${validationError ? 'error' : ''}`}
                value={value}
                onChange={(e) => handleValueChange(e.target.value)}
                placeholder={`e.g. 15 km or 50 kWh`}
                required
              />
              {validationError && (
                <p className="error-message" role="alert">
                  <AlertTriangle size={12} style={{ marginRight: '2px', display: 'inline' }} />
                  {validationError}
                </p>
              )}
              {validationWarning && (
                <p className="warning-message" role="status">
                  <Info size={12} style={{ marginRight: '2px', display: 'inline' }} />
                  {validationWarning}
                </p>
              )}
            </div>

            {/* Retroactive DateTime selectors */}
            <div className="form-row">
              <div className="form-group half">
                <label htmlFor="log-date"><Calendar size={12} /> Date</label>
                <input
                  id="log-date"
                  type="date"
                  className="form-control"
                  value={date}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="form-group half">
                <label htmlFor="log-time"><Clock size={12} /> Time</label>
                <input
                  id="log-time"
                  type="time"
                  className="form-control"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
            </div>

            {/* Notes field */}
            <div className="form-group">
              <label htmlFor="log-notes">Description / Notes</label>
              <input
                id="log-notes"
                type="text"
                className="form-control"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Commute to client site, vegetarian day, weekly grocery shopping"
              />
            </div>

            {/* Carbon Output Formula Preview */}
            <div className="live-calculation-card">
              <div className="live-co2-indicator">
                <Sparkles size={14} className="sparkle-icon" />
                <span className="live-co2-value">{liveCo2}</span>
                <span className="live-co2-unit">kg CO₂</span>
              </div>
              <div className="live-formula">
                <span className="formula-badge">
                  {value || '0'} {selectedFactorObj.unit.split('/')[1] || selectedFactorObj.unit} × {selectedFactorObj.factor} {selectedFactorObj.unit} = {liveCo2} kg
                </span>
              </div>
            </div>

            <div className="form-actions mt-4">
              <button type="submit" className="btn btn-primary flex-grow">
                {editingId ? 'Update Log' : 'Add Activity Log'}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="btn btn-outline">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Right Side: Recent Logs List */}
        <section className="logs-history-section">
          <div className="glass-card">
            <h3 className="section-title">Logging History</h3>
            <p className="section-desc">Track and audit your logged footprint events.</p>

            <div className="table-container list-container">
              {activities.length === 0 ? (
                <div className="empty-logs text-center">
                  <span className="empty-icon" aria-hidden="true">🍃</span>
                  <p>No carbon footprint logs found.</p>
                  <p className="help-text">Try adding your first activity to start tracking emissions!</p>
                </div>
              ) : (
                <div className="activities-list">
                  {activities.map(act => {
                    const isEdited = new Date(act.updatedAt) - new Date(act.createdAt) > 2000;
                    return (
                      <article key={act.id} className="activity-card-item">
                        <div className="card-item-left">
                          <span className={`category-badge-icon badge-${act.category}`}>
                            {act.category === 'transportation' && '🚗'}
                            {act.category === 'electricity' && '⚡'}
                            {act.category === 'food' && '🍽️'}
                            {act.category === 'shopping' && '🛍️'}
                            {act.category === 'waste' && '♻️'}
                          </span>
                          <div className="card-item-details">
                            <h4 className="card-details-title">
                              {factors?.factors[act.category]?.[act.type]?.label || act.type}
                            </h4>
                            <p className="card-details-date">
                              {new Date(act.timestamp).toLocaleString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                              {isEdited && <span className="edited-badge"> (edited)</span>}
                            </p>
                            {act.notes && <p className="card-details-notes">"{act.notes}"</p>}
                          </div>
                        </div>

                        <div className="card-item-right">
                          <div className="card-item-math">
                            <span className="card-value-display">
                              {act.value} {act.unit.split('/')[1] || act.unit}
                            </span>
                            <span className="card-formula-display" title="Calculation formula: Value * Factor = Total Emissions">
                              {act.value} × {factors?.factors[act.category]?.[act.type]?.factor || 0} = {act.co2} kg
                            </span>
                          </div>
                          
                          <div className="card-item-actions">
                            <button
                              onClick={() => handleEditClick(act)}
                              className="card-action-btn edit-btn"
                              title="Edit Log"
                              aria-label="Edit Log"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(act.id)}
                              className="card-action-btn delete-btn"
                              title="Delete Log"
                              aria-label="Delete Log"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <style>{`
        .activity-grid {
          display: grid;
          grid-template-columns: 1.2fr 1.8fr;
          gap: 1.5rem;
        }

        @media (max-width: 1100px) {
          .activity-grid {
            grid-template-columns: 1fr;
          }
        }

        .category-select-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 0.35rem;
          margin-bottom: 1rem;
        }

        .category-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 0.5rem 0.25rem;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid hsl(var(--border-muted));
          border-radius: 8px;
          cursor: pointer;
          color: hsl(var(--text-secondary));
          transition: all 0.2s ease;
        }

        .category-btn:hover {
          background: rgba(255, 255, 255, 0.06);
          color: hsl(var(--text-primary));
        }

        .category-btn-icon {
          font-size: 1.25rem;
          margin-bottom: 0.15rem;
        }

        .category-btn-label {
          font-size: 0.65rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.02em;
        }

        /* Category active state glows */
        .category-btn.active-transportation {
          border-color: hsl(var(--secondary));
          background: hsla(var(--secondary), 0.1);
          color: hsl(var(--secondary));
        }
        .category-btn.active-electricity {
          border-color: hsl(var(--accent));
          background: hsla(var(--accent), 0.1);
          color: hsl(var(--accent));
        }
        .category-btn.active-food {
          border-color: hsl(var(--primary));
          background: hsla(var(--primary), 0.1);
          color: hsl(var(--primary));
        }
        .category-btn.active-shopping {
          border-color: #f97316;
          background: rgba(249, 115, 22, 0.1);
          color: #f97316;
        }
        .category-btn.active-waste {
          border-color: #f43f5e;
          background: rgba(244, 63, 94, 0.1);
          color: #f43f5e;
        }

        .form-row {
          display: flex;
          gap: 0.75rem;
        }

        .form-group.half {
          flex: 1;
        }

        /* Live Calc Card */
        .live-calculation-card {
          margin-top: 1.25rem;
          background: rgba(0, 0, 0, 0.25);
          border: 1px solid hsl(var(--border-muted));
          border-radius: 8px;
          padding: 1rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
        }

        .live-co2-indicator {
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }

        .sparkle-icon {
          color: hsl(var(--secondary));
          animation: spinPulse 2s infinite linear;
        }

        .live-co2-value {
          font-family: var(--font-display);
          font-size: 2rem;
          font-weight: 800;
          line-height: 1;
          color: hsl(var(--text-primary));
        }

        .live-co2-unit {
          font-size: 0.85rem;
          font-weight: 700;
          color: hsl(var(--primary));
          align-self: flex-end;
          margin-bottom: 0.25rem;
        }

        .live-formula {
          width: 100%;
          text-align: center;
        }

        .form-actions {
          display: flex;
          gap: 0.75rem;
        }

        /* History items list */
        .list-container {
          max-height: 600px;
          overflow-y: auto;
          padding-right: 0.25rem;
        }

        .activities-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .activity-card-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid hsl(var(--border-muted));
          border-radius: 12px;
          padding: 0.75rem 1rem;
          transition: all 0.2s ease;
        }

        .activity-card-item:hover {
          border-color: hsl(var(--border-highlight));
          background: rgba(255, 255, 255, 0.04);
        }

        .card-item-left {
          display: flex;
          align-items: center;
          gap: 0.85rem;
        }

        .category-badge-icon {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          font-size: 1.15rem;
          border: 1px solid transparent;
        }

        .category-badge-icon.badge-transportation {
          border-color: hsla(var(--secondary), 0.3);
          background: hsla(var(--secondary), 0.1);
        }
        .category-badge-icon.badge-electricity {
          border-color: hsla(var(--accent), 0.3);
          background: hsla(var(--accent), 0.1);
        }
        .category-badge-icon.badge-food {
          border-color: hsla(var(--primary), 0.3);
          background: hsla(var(--primary), 0.1);
        }
        .category-badge-icon.badge-shopping {
          border-color: rgba(249, 115, 22, 0.3);
          background: rgba(249, 115, 22, 0.1);
        }
        .category-badge-icon.badge-waste {
          border-color: rgba(244, 63, 94, 0.3);
          background: rgba(244, 63, 94, 0.1);
        }

        .card-item-details {
          display: flex;
          flex-direction: column;
        }

        .card-details-title {
          font-size: 0.95rem;
          font-weight: 600;
          color: hsl(var(--text-primary));
        }

        .card-details-date {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
        }

        .edited-badge {
          font-style: italic;
          color: hsl(var(--secondary));
        }

        .card-details-notes {
          font-size: 0.75rem;
          color: hsl(var(--text-secondary));
          margin-top: 0.15rem;
          font-style: italic;
        }

        .card-item-right {
          display: flex;
          align-items: center;
          gap: 1.25rem;
        }

        .card-item-math {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
        }

        .card-value-display {
          font-size: 0.9rem;
          font-weight: 700;
          color: hsl(var(--text-primary));
        }

        .card-formula-display {
          font-size: 0.7rem;
          font-family: monospace;
          color: hsl(var(--text-muted));
          border: 1px dashed rgba(255,255,255,0.05);
          background: rgba(0,0,0,0.15);
          padding: 0.1rem 0.3rem;
          border-radius: 4px;
        }

        .card-item-actions {
          display: flex;
          gap: 0.35rem;
        }

        .card-action-btn {
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid hsl(var(--border-muted));
          border-radius: 6px;
          cursor: pointer;
          color: hsl(var(--text-secondary));
          transition: all 0.2s ease;
        }

        .card-action-btn:hover {
          color: hsl(var(--text-primary));
          background: rgba(255, 255, 255, 0.08);
        }

        .card-action-btn.edit-btn:hover {
          border-color: hsl(var(--secondary));
          color: hsl(var(--secondary));
        }

        .card-action-btn.delete-btn:hover {
          border-color: hsl(var(--danger));
          color: hsl(var(--danger));
        }

        .empty-logs {
          padding: 3rem 1.5rem;
        }

        .empty-icon {
          font-size: 2.5rem;
          margin-bottom: 0.5rem;
          display: block;
        }

        @keyframes spinPulse {
          0% { transform: scale(1) rotate(0deg); opacity: 0.8; }
          50% { transform: scale(1.15) rotate(180deg); opacity: 1; }
          100% { transform: scale(1) rotate(360deg); opacity: 0.8; }
        }

        @media (max-width: 600px) {
          .category-select-grid {
            grid-template-columns: repeat(3, 1fr);
          }
          .activity-card-item {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.75rem;
          }
          .card-item-right {
            width: 100%;
            justify-content: space-between;
            border-top: 1px solid rgba(255,255,255,0.05);
            padding-top: 0.5rem;
          }
          .card-item-math {
            align-items: flex-start;
          }
        }
      `}</style>
    </div>
  );
}
