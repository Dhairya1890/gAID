import React, { useState } from 'react';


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
    <div className="bg-surface-container-lowest border border-outline-variant rounded p-lg flex flex-col shadow-sm">
      <form onSubmit={handleSubmit} className="flex flex-col">
        <textarea
          className="w-full bg-surface-container-low border border-outline-variant rounded p-md font-body-md text-on-surface focus:outline-none focus:border-primary resize-none min-h-[120px] placeholder:text-on-surface-variant/70 mb-sm"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe your task... e.g., 'Prepare a response to procurement request #2025-0847 and check applicable policies'"
          disabled={isLoading}
        />
        <div className="flex justify-between items-center pt-xs">
          <span className="font-label-sm text-label-sm text-on-surface-variant/70">{description.length} characters</span>
          <button 
            type="submit" 
            className="bg-primary text-on-primary font-label-md text-label-md px-xl py-sm rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 border-none shadow-sm"
            disabled={!description.trim() || isLoading}
          >
            {isLoading ? (
              <span className="animate-spin material-symbols-outlined text-[18px]">progress_activity</span>
            ) : (
              <>Start Agent <span className="material-symbols-outlined text-[18px]">arrow_forward</span></>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TaskInput;
