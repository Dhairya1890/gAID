import React, { useState } from 'react';
import './TaskInput.css';

interface TaskInputProps {
  onSubmit: (description: string) => void;
  isLoading: boolean;
}

const TaskInput: React.FC<TaskInputProps> = ({ onSubmit, isLoading }) => {
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim() && !isLoading) {
      onSubmit(description);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="task-input-container card">
      <form onSubmit={handleSubmit} className="task-form">
        <textarea
          className="task-textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe your task... e.g., 'Prepare a response to procurement request #2025-0847 and check applicable policies'"
          disabled={isLoading}
        />
        <div className="task-input-footer">
          <span className="char-count">{description.length} characters</span>
          <button 
            type="submit" 
            className="btn btn-primary submit-btn"
            disabled={!description.trim() || isLoading}
          >
            {isLoading ? (
              <span className="spinner"></span>
            ) : (
              <>Start Agent <span className="arrow">→</span></>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TaskInput;
