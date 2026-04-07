import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ schedules: 0, subjects: 0, teachers: 0, rooms: 0 });
  const [recentSchedules, setRecentSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sched, subj, teach, room] = await Promise.all([
          api.get('/schedules'),
          api.get('/subjects'),
          api.get('/teachers'),
          api.get('/rooms'),
        ]);
        setStats({
          schedules: sched.data.length,
          subjects: subj.data.length,
          teachers: teach.data.length,
          rooms: room.data.length,
        });
        setRecentSchedules(sched.data.slice(0, 6));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const formatTime = (t) => {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayH = hour % 12 === 0 ? 12 : hour % 12;
    return `${displayH}:${m} ${ampm}`;
  };

  const dayColors = {
    Monday: '#6366f1', Tuesday: '#8b5cf6', Wednesday: '#ec4899',
    Thursday: '#f59e0b', Friday: '#10b981', Saturday: '#3b82f6', Sunday: '#ef4444'
  };

  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good Morning' : now.getHours() < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">{greeting}, {user?.full_name?.split(' ')[0]}! 👋</h1>
          <p className="page-subtitle">Here's an overview of your class scheduling system</p>
        </div>
        <div className="header-date">
          <span>{now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-blue">
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-number">{loading ? '—' : stats.schedules}</div>
            <div className="stat-label">Total Schedules</div>
          </div>
        </div>
        <div className="stat-card stat-purple">
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-number">{loading ? '—' : stats.subjects}</div>
            <div className="stat-label">Subjects</div>
          </div>
        </div>
        <div className="stat-card stat-green">
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-number">{loading ? '—' : stats.teachers}</div>
            <div className="stat-label">Teachers</div>
          </div>
        </div>
        <div className="stat-card stat-orange">
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9,22 9,12 15,12 15,22"/>
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-number">{loading ? '—' : stats.rooms}</div>
            <div className="stat-label">Rooms</div>
          </div>
        </div>
      </div>

      <div className="dashboard-bottom">
        <div className="recent-card">
          <div className="card-header">
            <h3>Recent Schedules</h3>
            <span className="badge">{stats.schedules} total</span>
          </div>
          {loading ? (
            <div className="loading-state">Loading schedules...</div>
          ) : recentSchedules.length === 0 ? (
            <div className="empty-state">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <p>No schedules yet. Add your first schedule!</p>
            </div>
          ) : (
            <div className="schedule-list">
              {recentSchedules.map((s) => (
                <div className="schedule-item" key={s.id}>
                  <div className="schedule-day" style={{ backgroundColor: `${dayColors[s.day_of_week]}22`, color: dayColors[s.day_of_week] }}>
                    {s.day_of_week.slice(0, 3)}
                  </div>
                  <div className="schedule-details">
                    <div className="schedule-subject">{s.subject_name}</div>
                    <div className="schedule-meta">{formatTime(s.time_start)} – {formatTime(s.time_end)} • {s.room_name}</div>
                  </div>
                  <div className="schedule-section">{s.section}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="info-card">
          <div className="card-header">
            <h3>Quick Info</h3>
          </div>
          <div className="info-list">
            <div className="info-item">
              <div className="info-dot dot-blue"></div>
              <div>
                <div className="info-label">Logged in as</div>
                <div className="info-value">{user?.full_name}</div>
              </div>
            </div>
            <div className="info-item">
              <div className="info-dot dot-purple"></div>
              <div>
                <div className="info-label">Role</div>
                <div className="info-value capitalize">{user?.role}</div>
              </div>
            </div>
            <div className="info-item">
              <div className="info-dot dot-green"></div>
              <div>
                <div className="info-label">System Status</div>
                <div className="info-value" style={{ color: '#10b981' }}>● Online</div>
              </div>
            </div>
          </div>
          <div className="tip-box">
            <div className="tip-title">💡 Tip</div>
            <div className="tip-text">Use the Schedules page to view the full weekly calendar view of all class schedules.</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
