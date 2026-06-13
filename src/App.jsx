import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ActivityLog from './components/ActivityLog';
import Recommendations from './components/Recommendations';
import Gamification from './components/Gamification';
import Profile from './components/Profile';
import { api, calculateStreak } from './services/api';
import './App.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Data States
  const [profile, setProfile] = useState(null);
  const [factors, setFactors] = useState(null);
  const [activities, setActivities] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [streak, setStreak] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Toast State
  const [toasts, setToasts] = useState([]);

  // Fetch all initial data
  const loadAppData = () => {
    setIsLoading(true);
    
    // We run them all concurrently
    Promise.all([
      api.fetchProfile(),
      api.fetchFactors(),
      api.fetchActivities(),
      api.fetchRecommendations(),
      api.fetchAchievements()
    ]).then(([profileRes, factorsRes, activitiesRes, recommendationsRes, achievementsRes]) => {
      setProfile(profileRes);
      setFactors(factorsRes);
      setActivities(activitiesRes);
      setRecommendations(recommendationsRes);
      setAchievements(achievementsRes);
      
      // Calculate streak
      const currentStreak = calculateStreak(activitiesRes);
      setStreak(currentStreak);

      setIsLoading(false);
    }).catch(err => {
      console.error("Failed to load EcoTrack data", err);
      setIsLoading(false);
    });
  };

  useEffect(() => {
    loadAppData();
  }, []);

  // Callback whenever logs/factors change to refresh everything
  const handleDataRefresh = () => {
    Promise.all([
      api.fetchActivities(),
      api.fetchRecommendations(),
      api.fetchAchievements()
    ]).then(([activitiesRes, recommendationsRes, achievementsRes]) => {
      setActivities(activitiesRes);
      setRecommendations(recommendationsRes);
      setAchievements(achievementsRes);
      
      // Update streak
      const currentStreak = calculateStreak(activitiesRes);
      setStreak(currentStreak);
    });
  };

  // Toast trigger function
  const triggerToast = (message, type = 'success', onUndo = null) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    const newToast = { id, message, type, onUndo };
    
    setToasts(prev => [...prev, newToast]);

    // Automatically remove toast after 6 seconds (slightly longer if undo is available)
    const timeoutVal = onUndo ? 7500 : 5000;
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, timeoutVal);
  };

  const handleUndoClick = (toast) => {
    if (toast.onUndo) {
      toast.onUndo();
    }
    // Remove toast immediately
    setToasts(prev => prev.filter(t => t.id !== toast.id));
  };

  if (isLoading || !profile || !factors) {
    return (
      <div className="app-loading-screen">
        <div className="spinner-glow"></div>
        <p className="loading-text">Loading EcoTrack Environment...</p>
        <style>{`
          .app-loading-screen {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background: #090a0f;
            color: #10b981;
            font-family: 'Outfit', sans-serif;
          }
          .spinner-glow {
            width: 50px;
            height: 50px;
            border: 3px solid rgba(16, 185, 129, 0.1);
            border-radius: 50%;
            border-top-color: #10b981;
            animation: spin 1s ease-in-out infinite;
            filter: drop-shadow(0 0 10px #10b981);
            margin-bottom: 1.5rem;
          }
          .loading-text {
            font-size: 1.1rem;
            font-weight: 600;
            letter-spacing: 0.05em;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Navigation Sidebar */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} streak={streak} />

      {/* Main content grid */}
      <main className="content-area" id="main-content">
        {activeTab === 'dashboard' && (
          <Dashboard
            profile={profile}
            activities={activities}
            recommendations={recommendations}
            factors={factors}
          />
        )}
        {activeTab === 'log' && (
          <ActivityLog
            factors={factors}
            triggerToast={triggerToast}
            onActivityLogged={handleDataRefresh}
            activities={activities}
            setActivities={setActivities}
          />
        )}
        {activeTab === 'recommendations' && (
          <Recommendations
            activities={activities}
            triggerToast={triggerToast}
            onActionCompleted={handleDataRefresh}
            recommendations={recommendations}
            setRecommendations={setRecommendations}
          />
        )}
        {activeTab === 'gamification' && (
          <Gamification
            profile={profile}
            achievements={achievements}
            streak={streak}
            recommendations={recommendations}
          />
        )}
        {activeTab === 'profile' && (
          <Profile
            profile={profile}
            setProfile={setProfile}
            factors={factors}
            setFactors={setFactors}
            triggerToast={triggerToast}
          />
        )}
      </main>

      {/* Stacked Toasts Manager */}
      <div className="toast-container" role="live" aria-relevant="additions">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast ${toast.type === 'danger' ? 'toast-danger' : ''}`}>
            <span className="toast-message">{toast.message}</span>
            {toast.onUndo && (
              <button 
                onClick={() => handleUndoClick(toast)} 
                className="toast-undo-btn"
                aria-label="Undo action"
              >
                Undo
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
