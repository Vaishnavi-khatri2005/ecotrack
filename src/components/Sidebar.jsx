import React from 'react';
import { LayoutDashboard, PlusCircle, Leaf, Trophy, User, Calendar } from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, streak }) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'log', name: 'Log Activity', icon: PlusCircle },
    { id: 'recommendations', name: 'Recommendations', icon: Leaf },
    { id: 'gamification', name: 'Achievements', icon: Trophy },
    { id: 'profile', name: 'Profile & Settings', icon: User },
  ];

  return (
    <nav className="glass-sidebar" aria-label="Main Navigation">
      <div className="sidebar-brand">
        <span className="brand-logo" aria-hidden="true">🌱</span>
        <h1 className="brand-name">EcoTrack</h1>
      </div>

      {streak > 0 && (
        <div className="sidebar-streak-container">
          <div className="streak-container" title="Your activity logging streak">
            <span className="streak-fire" aria-hidden="true">🔥</span>
            <span>{streak} Day Streak</span>
          </div>
        </div>
      )}

      <ul className="sidebar-menu">
        {menuItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeTab === item.id;
          return (
            <li key={item.id} className="menu-item-wrapper">
              <button
                className={`menu-button ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={`Go to ${item.name}`}
              >
                <IconComponent size={20} className="menu-icon" />
                <span className="menu-text">{item.name}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="sidebar-footer">
        <p className="footer-title">Every Action Counts</p>
        <p className="footer-subtitle">Track. Reduce. Inspire.</p>
      </div>

      <style>{`
        .glass-sidebar {
          width: 260px;
          height: 100vh;
          position: fixed;
          top: 0;
          left: 0;
          background: rgba(13, 17, 24, 0.85);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-right: 1px solid hsl(var(--border-muted));
          display: flex;
          flex-direction: column;
          padding: 1.5rem;
          z-index: 100;
          transition: all 0.3s ease;
        }

        .sidebar-brand {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 2rem;
          padding: 0.5rem;
        }

        .brand-logo {
          font-size: 1.75rem;
        }

        .brand-name {
          font-size: 1.5rem;
          background: linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .sidebar-streak-container {
          margin-bottom: 1.5rem;
          padding: 0 0.5rem;
        }

        .sidebar-menu {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          flex-grow: 1;
        }

        .menu-item-wrapper {
          display: block;
        }

        .menu-button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.75rem 1rem;
          border: none;
          background: transparent;
          color: hsl(var(--text-secondary));
          border-radius: 10px;
          font-size: 1rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: left;
        }

        .menu-button:hover {
          background: rgba(255, 255, 255, 0.05);
          color: hsl(var(--text-primary));
        }

        .menu-button:focus-visible {
          outline: 2px solid hsl(var(--primary));
          outline-offset: -2px;
        }

        .menu-button.active {
          background: hsla(var(--primary), 0.12);
          color: hsl(var(--primary));
          font-weight: 600;
          border-left: 3px solid hsl(var(--primary));
          border-top-left-radius: 0;
          border-bottom-left-radius: 0;
        }

        .menu-icon {
          flex-shrink: 0;
        }

        .sidebar-footer {
          margin-top: auto;
          padding: 1rem 0.5rem;
          border-top: 1px solid hsl(var(--border-muted));
          text-align: center;
        }

        .footer-title {
          font-size: 0.85rem;
          font-weight: 600;
          color: hsl(var(--text-primary));
        }

        .footer-subtitle {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
          margin-top: 0.25rem;
        }

        @media (max-width: 1024px) {
          .glass-sidebar {
            width: 80px;
            padding: 1rem 0.5rem;
          }
          
          .brand-name, .menu-text, .sidebar-footer, .sidebar-streak-container span:last-child {
            display: none;
          }

          .sidebar-brand {
            justify-content: center;
            margin-bottom: 1.5rem;
          }

          .menu-button {
            justify-content: center;
            padding: 0.75rem;
          }

          .sidebar-streak-container {
            display: flex;
            justify-content: center;
          }
          
          .streak-container {
            padding: 0.25rem;
          }
        }

        @media (max-width: 768px) {
          .glass-sidebar {
            width: 100%;
            height: 60px;
            position: fixed;
            top: auto;
            bottom: 0;
            left: 0;
            flex-direction: row;
            justify-content: space-around;
            padding: 0;
            border-right: none;
            border-top: 1px solid hsl(var(--border-muted));
            box-shadow: 0 -8px 24px rgba(0,0,0,0.4);
            border-radius: 0;
          }

          .sidebar-brand, .sidebar-footer, .sidebar-streak-container {
            display: none;
          }

          .sidebar-menu {
            flex-direction: row;
            width: 100%;
            justify-content: space-around;
            margin: 0;
            gap: 0;
          }

          .menu-button {
            flex-direction: column;
            align-items: center;
            gap: 0.15rem;
            padding: 0.4rem 0.25rem;
            font-size: 0.65rem;
            border-radius: 0;
          }

          .menu-button.active {
            border-left: none;
            border-bottom: 3px solid hsl(var(--primary));
            background: transparent;
            color: hsl(var(--primary));
          }
          
          .menu-text {
            display: block;
          }
        }
      `}</style>
    </nav>
  );
}
