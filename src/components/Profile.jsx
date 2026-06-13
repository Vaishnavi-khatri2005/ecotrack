import React, { useState, useEffect } from 'react';
import { Download, Upload, RefreshCw, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';

export default function Profile({ profile, setProfile, factors, setFactors, triggerToast }) {
  const [name, setName] = useState(profile.name || '');
  const [householdSize, setHouseholdSize] = useState(profile.householdSize || 1);
  const [region, setRegion] = useState(profile.region || 'US');
  const [monthlyGoal, setMonthlyGoal] = useState(profile.monthlyGoal || 300);
  
  // Local factors state
  const [localFactors, setLocalFactors] = useState(null);
  const [isSavingFactors, setIsSavingFactors] = useState(false);
  const [activeFactorTab, setActiveFactorTab] = useState('transportation');

  useEffect(() => {
    if (factors) {
      // Deep copy factors to avoid directly editing props
      setLocalFactors(JSON.parse(JSON.stringify(factors.factors)));
    }
  }, [factors]);

  const handleProfileSave = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      triggerToast('Name is required!', 'danger');
      return;
    }
    if (householdSize < 1) {
      triggerToast('Household size must be at least 1.', 'danger');
      return;
    }
    if (monthlyGoal <= 0) {
      triggerToast('Monthly target goal must be greater than 0 kg CO₂.', 'danger');
      return;
    }

    const updated = {
      name,
      householdSize: parseInt(householdSize),
      region,
      monthlyGoal: parseFloat(monthlyGoal)
    };

    api.updateProfile(updated).then((res) => {
      setProfile(res);
      triggerToast('Profile saved successfully!', 'success');
    });
  };

  const handleFactorChange = (category, type, value) => {
    if (value === '' || isNaN(value)) {
      setLocalFactors(prev => ({
        ...prev,
        [category]: {
          ...prev[category],
          [type]: {
            ...prev[category][type],
            factor: ''
          }
        }
      }));
      return;
    }

    const parsedVal = parseFloat(value);
    setLocalFactors(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [type]: {
          ...prev[category][type],
          factor: Math.max(0, parsedVal) // No negative factors
        }
      }
    }));
  };

  const handleFactorsSave = () => {
    // Validate
    for (const cat in localFactors) {
      for (const type in localFactors[cat]) {
        const val = localFactors[cat][type].factor;
        if (val === '' || isNaN(val) || val < 0) {
          triggerToast(`Invalid value for ${localFactors[cat][type].label}. Must be a non-negative number.`, 'danger');
          return;
        }
      }
    }

    setIsSavingFactors(true);
    api.updateFactors({ factorVersion: factors.factorVersion, factors: localFactors }).then((res) => {
      setFactors(res);
      setIsSavingFactors(false);
      triggerToast(`Factors updated to version ${res.factorVersion} successfully!`, 'success');
    });
  };

  const handleResetFactors = () => {
    if (window.confirm("Are you sure you want to reset all carbon emission factors to global standard defaults?")) {
      api.resetFactorsToDefault().then(res => {
        setFactors(res);
        setLocalFactors(JSON.parse(JSON.stringify(res.factors)));
        triggerToast('Factors reset to default.', 'success');
      });
    }
  };

  // Export Data
  const handleExport = () => {
    api.exportData().then(json => {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ecotrack_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      triggerToast('Backup downloaded successfully.', 'success');
    });
  };

  // Import Data
  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const contents = event.target.result;
      api.importData(contents)
        .then(() => {
          triggerToast('Data imported and restored successfully!', 'success');
          // Reload values
          api.fetchProfile().then(setProfile);
          api.fetchFactors().then(res => {
            setFactors(res);
            setLocalFactors(JSON.parse(JSON.stringify(res.factors)));
          });
          // Reset file input
          e.target.value = '';
        })
        .catch(err => {
          triggerToast(err.message, 'danger');
          e.target.value = '';
        });
    };
    reader.readAsText(file);
  };

  return (
    <div className="profile-container animate-fade-in">
      <header className="page-header">
        <h2 className="page-title text-glow-primary">Profile & Configuration</h2>
        <p className="page-subtitle">Configure baselines, tweak emission calculations, and manage your data backups.</p>
      </header>

      <div className="profile-grid">
        {/* Left Side: General Profile Setting */}
        <section className="profile-section" aria-labelledby="profile-title">
          <form className="glass-card" onSubmit={handleProfileSave}>
            <h3 id="profile-title" className="section-title">General Settings</h3>
            <p className="section-desc">Tailor baseline calculations to your local living standard.</p>
            
            <div className="form-group">
              <label htmlFor="user-name">Full Name</label>
              <input
                id="user-name"
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="household-size">Household Size (People)</label>
              <input
                id="household-size"
                type="number"
                min="1"
                className="form-control"
                value={householdSize}
                onChange={(e) => setHouseholdSize(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="user-region">Country or Region</label>
              <input
                id="user-region"
                type="text"
                className="form-control"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="e.g. US, India, Germany"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="monthly-goal">Monthly Carbon Target (kg CO₂)</label>
              <input
                id="monthly-goal"
                type="number"
                min="1"
                className="form-control"
                value={monthlyGoal}
                onChange={(e) => setMonthlyGoal(e.target.value)}
                required
              />
              <p className="help-text">Set your personal target. Standard US household average is ~1500 kg per month.</p>
            </div>

            <button type="submit" className="btn btn-primary w-full">Save Changes</button>
          </form>

          {/* Backup Section */}
          <div className="glass-card mt-6" style={{ marginTop: '1.5rem' }}>
            <h3 className="section-title">Data Portability</h3>
            <p className="section-desc">Take your carbon footprint logs with you or restore previous data backups.</p>
            
            <div className="portability-buttons">
              <button onClick={handleExport} className="btn btn-secondary w-full" aria-label="Export history to JSON file">
                <Download size={16} /> Export Backup (JSON)
              </button>
              
              <div className="import-wrapper">
                <label className="btn btn-outline w-full cursor-pointer" htmlFor="import-file">
                  <Upload size={16} /> Import Backup (JSON)
                </label>
                <input
                  id="import-file"
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  style={{ display: 'none' }}
                />
              </div>
            </div>
            
            <div className="audit-info">
              <ShieldCheck size={14} className="audit-icon" />
              <span>Includes profiles, logs, streak counts, and custom coefficients.</span>
            </div>
          </div>
        </section>

        {/* Right Side: Configurable Factors Settings */}
        <section className="profile-section" aria-labelledby="factors-title">
          <div className="glass-card factors-card">
            <div className="factors-header">
              <h3 id="factors-title" className="section-title">Calculation Coefficients</h3>
              {factors && (
                <span className="factor-version-badge" title="Emission factor version">
                  v{factors.factorVersion}
                </span>
              )}
            </div>
            <p className="section-desc">Customize carbon multipliers dynamically to reflect your exact local energy grid or commute vehicles.</p>
            
            {/* Factor Tabs */}
            <div className="factor-tabs" role="tablist">
              {localFactors && Object.keys(localFactors).map(catKey => (
                <button
                  key={catKey}
                  role="tab"
                  aria-selected={activeFactorTab === catKey}
                  className={`factor-tab-btn ${activeFactorTab === catKey ? 'active' : ''}`}
                  onClick={() => setActiveFactorTab(catKey)}
                >
                  {catKey.charAt(0).toUpperCase() + catKey.slice(1)}
                </button>
              ))}
            </div>

            {/* Factor Inputs */}
            <div className="factors-form" role="tabpanel">
              {localFactors && localFactors[activeFactorTab] && Object.keys(localFactors[activeFactorTab]).map(typeKey => {
                const item = localFactors[activeFactorTab][typeKey];
                return (
                  <div key={typeKey} className="factor-input-row">
                    <label htmlFor={`factor-${activeFactorTab}-${typeKey}`} className="factor-label">
                      {item.label}
                      <span className="factor-unit">({item.unit})</span>
                    </label>
                    <input
                      id={`factor-${activeFactorTab}-${typeKey}`}
                      type="number"
                      step="0.001"
                      min="0"
                      className="form-control factor-input-field"
                      value={item.factor}
                      onChange={(e) => handleFactorChange(activeFactorTab, typeKey, e.target.value)}
                    />
                  </div>
                );
              })}
            </div>

            <div className="factors-action-buttons">
              <button
                onClick={handleFactorsSave}
                className="btn btn-primary flex-grow"
                disabled={isSavingFactors}
              >
                {isSavingFactors ? 'Saving...' : 'Save Factors'}
              </button>
              <button
                onClick={handleResetFactors}
                className="btn btn-outline"
                title="Reset factors to standard defaults"
                aria-label="Reset factors to standard defaults"
              >
                <RefreshCw size={16} />
              </button>
            </div>
            {factors && (
              <p className="factors-updated-label text-center">
                Last updated: {new Date(factors.updatedAt).toLocaleString()}
              </p>
            )}
          </div>
        </section>
      </div>

      <style>{`
        .profile-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
        }

        @media (max-width: 900px) {
          .profile-grid {
            grid-template-columns: 1fr;
          }
        }

        .section-title {
          font-size: 1.25rem;
          margin-bottom: 0.25rem;
          color: hsl(var(--text-primary));
        }

        .section-desc {
          font-size: 0.85rem;
          color: hsl(var(--text-secondary));
          margin-bottom: 1.25rem;
        }

        .help-text {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
          margin-top: 0.25rem;
        }

        .w-full {
          width: 100%;
        }

        .mt-6 {
          margin-top: 1.5rem;
        }

        .portability-buttons {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .import-wrapper {
          position: relative;
        }

        .cursor-pointer {
          cursor: pointer;
        }

        .audit-info {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.7rem;
          color: hsl(var(--text-muted));
          margin-top: 0.75rem;
          justify-content: center;
        }

        .audit-icon {
          color: hsl(var(--primary));
        }

        /* Factors card specific styling */
        .factors-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.5rem;
        }

        .factor-version-badge {
          background: hsla(var(--primary), 0.15);
          color: hsl(var(--primary));
          border: 1px solid hsla(var(--primary), 0.3);
          font-size: 0.75rem;
          padding: 0.15rem 0.5rem;
          border-radius: 20px;
          font-weight: 700;
        }

        .factor-tabs {
          display: flex;
          gap: 0.25rem;
          overflow-x: auto;
          border-bottom: 1px solid hsl(var(--border-muted));
          margin-bottom: 1rem;
          padding-bottom: 0.25rem;
        }

        .factor-tab-btn {
          background: none;
          border: none;
          color: hsl(var(--text-secondary));
          padding: 0.4rem 0.6rem;
          cursor: pointer;
          font-size: 0.8rem;
          font-weight: 600;
          transition: all 0.2s ease;
          border-radius: 6px;
        }

        .factor-tab-btn:hover {
          background: rgba(255, 255, 255, 0.05);
          color: hsl(var(--text-primary));
        }

        .factor-tab-btn.active {
          background: hsla(var(--primary), 0.1);
          color: hsl(var(--primary));
        }

        .factors-form {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          margin-bottom: 1.5rem;
          min-height: 230px;
        }

        .factor-input-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }

        .factor-label {
          font-size: 0.875rem;
          color: hsl(var(--text-secondary));
          display: flex;
          flex-direction: column;
        }

        .factor-unit {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
        }

        .factor-input-field {
          width: 110px;
          text-align: right;
          padding: 0.4rem 0.6rem;
        }

        .factors-action-buttons {
          display: flex;
          gap: 0.75rem;
        }

        .flex-grow {
          flex-grow: 1;
        }

        .factors-updated-label {
          font-size: 0.7rem;
          color: hsl(var(--text-muted));
          margin-top: 0.75rem;
        }

        .text-center {
          text-align: center;
        }
      `}</style>
    </div>
  );
}
