// FIX: Provide full content for ContextualActionBar.tsx
import React from 'react';
import { Icon } from './ui/Icon';

interface ContextualActionBarProps {
  selectedAssignmentIds: Set<string>;
  onLock: () => void;
  onUnlock: () => void;
  onDelete: () => void;
  onClearSelection: () => void;
}

const ContextualActionBar: React.FC<ContextualActionBarProps> = ({
  selectedAssignmentIds,
  onLock,
  onUnlock,
  onDelete,
  onClearSelection,
}) => {
  if (selectedAssignmentIds.size === 0) {
    return null;
  }

  const buttonClass = "p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors";
  const iconClass = "h-5 w-5";

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-white dark:bg-gray-800 shadow-lg rounded-full flex items-center p-2 gap-2 animate-fade-in-up border dark:border-gray-700">
        <div className="px-4">
            <p className="font-bold text-sm text-indigo-600 dark:text-indigo-400">{selectedAssignmentIds.size} ders seçildi</p>
        </div>
        <button onClick={onLock} className={buttonClass} title="Seçilenleri Kilitle">
            <Icon name="lock" className={`${iconClass} text-gray-700 dark:text-gray-300`} />
        </button>
        <button onClick={onUnlock} className={buttonClass} title="Seçilenlerin Kilidini Aç">
            <Icon name="lock-open" className={`${iconClass} text-gray-700 dark:text-gray-300`} />
        </button>
        <button onClick={onDelete} className={buttonClass} title="Seçilenlerin Atamasını Kaldır (Delete)">
            <Icon name="trash" className={`${iconClass} text-red-600 dark:text-red-500`} />
        </button>
        <div className="h-6 w-px bg-gray-200 dark:bg-gray-600 mx-2"></div>
        <button
            onClick={onClearSelection}
            className={`${buttonClass} text-gray-500 dark:text-gray-400 text-lg font-bold leading-none`}
            title="Seçimi Temizle"
        >
            &times;
        </button>
    </div>
  );
};

export default ContextualActionBar;