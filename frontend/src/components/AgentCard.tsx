import React, { useState } from 'react';
import './AgentCard.css';

interface AgentCardProps {
  agentName: string;
  status: 'waiting' | 'active' | 'completed' | 'error';
  activity: string;
  timeTakenMs?: number;
  toolsUsed?: string[];
  output?: any;
}

const AgentCard: React.FC<AgentCardProps> = ({ 
  agentName, 
  status, 
  activity, 
  timeTakenMs, 
  toolsUsed, 
  output 
}) => {
  const [expanded, setExpanded] = useState(false);

  const getStatusIcon = () => {
    switch (status) {
      case 'completed': return <span className="status-icon success">✓</span>;
      case 'active': return <span className="status-pulse"></span>;
      case 'error': return <span className="status-icon error">✗</span>;
      case 'waiting': return <span className="status-icon waiting">○</span>;
    }
  };

  const getRole = (name: string) => {
    const roles: Record<string, string> = {
      coordinator: 'Lead Agent',
      researcher: 'Information Gatherer',
      writer: 'Content Creator',
      reviewer: 'Quality Assurance',
      system: 'System Process'
    };
    return roles[name] || 'Agent Worker';
  };

  const formatTime = (ms?: number) => {
    if (!ms) return '';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  return (
    <div className={`agent-card status-${status} card`}>
      <div className="agent-card-header" onClick={() => output && setExpanded(!expanded)} style={{ cursor: output ? 'pointer' : 'default' }}>
        <div className="agent-status-indicator">
          {getStatusIcon()}
        </div>
        
        <div className="agent-info">
          <div className="agent-title-row">
            <h4 className="agent-name">{agentName.charAt(0).toUpperCase() + agentName.slice(1)}</h4>
            <span className="agent-role">{getRole(agentName)}</span>
          </div>
          <p className="agent-activity">{activity}</p>
        </div>

        <div className="agent-meta">
          {timeTakenMs && <span className="agent-time">{formatTime(timeTakenMs)}</span>}
          {output && (
            <span className={`expand-icon ${expanded ? 'expanded' : ''}`}>▼</span>
          )}
        </div>
      </div>

      {toolsUsed && toolsUsed.length > 0 && (
        <div className="agent-tools">
          <span className="tools-label">Tools:</span>
          {toolsUsed.map(tool => (
            <span key={tool} className="badge badge-neutral">{tool}</span>
          ))}
        </div>
      )}

      {expanded && output && (
        <div className="agent-output">
          <pre>{JSON.stringify(output, null, 2)}</pre>
        </div>
      )}
    </div>
  );
};

export default AgentCard;
