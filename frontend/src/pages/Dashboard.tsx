import React from 'react';
import { useAppStore } from '../store/app-store';
import { Link } from 'react-router-dom';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const { user } = useAppStore();

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h2>Welcome back, {user?.name.split(' ')[0]}</h2>
        <p className="subtitle">Here's what's happening with your AI workflows today.</p>
      </div>

      <div className="metric-cards">
        <div className="metric-card card">
          <div className="metric-icon active-tasks">⚡</div>
          <div className="metric-info">
            <span className="metric-value">4</span>
            <span className="metric-label">Active Tasks</span>
          </div>
        </div>
        <div className="metric-card card">
          <div className="metric-icon pending">✓</div>
          <div className="metric-info">
            <span className="metric-value">3</span>
            <span className="metric-label">Pending Approvals</span>
          </div>
        </div>
        <div className="metric-card card">
          <div className="metric-icon completed">📊</div>
          <div className="metric-info">
            <span className="metric-value">12</span>
            <span className="metric-label">Completed Today</span>
          </div>
        </div>
        <div className="metric-card card">
          <div className="metric-icon docs">📄</div>
          <div className="metric-info">
            <span className="metric-value">1,204</span>
            <span className="metric-label">Knowledge Documents</span>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="quick-actions card">
          <h3>Quick Actions</h3>
          <div className="actions-grid">
            <Link to="/workspace" className="action-btn primary">
              <span className="icon">✨</span>
              <span>New AI Task</span>
            </Link>
            <Link to="/approvals" className="action-btn secondary">
              <span className="icon">✓</span>
              <span>Review Approvals</span>
            </Link>
            <Link to="/workflows" className="action-btn secondary">
              <span className="icon">⚡</span>
              <span>Browse Templates</span>
            </Link>
          </div>
        </div>

        <div className="recent-activity card">
          <h3>Recent Activity</h3>
          <div className="activity-list">
            <div className="activity-item">
              <div className="activity-icon bg-success">✓</div>
              <div className="activity-details">
                <p>Completed <strong>Draft Response for IT Procurement</strong></p>
                <span className="time">10 mins ago</span>
              </div>
            </div>
            <div className="activity-item">
              <div className="activity-icon bg-warning">!</div>
              <div className="activity-details">
                <p>Approval required for <strong>Vendor Assessment Report</strong></p>
                <span className="time">1 hour ago</span>
              </div>
            </div>
            <div className="activity-item">
              <div className="activity-icon bg-primary">G</div>
              <div className="activity-details">
                <p>System updated knowledge base with <strong>Q3 Policies</strong></p>
                <span className="time">3 hours ago</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
