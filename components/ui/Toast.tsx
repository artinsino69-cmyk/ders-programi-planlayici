import React, { useEffect } from 'react';
import { Icon } from './Icon';

export interface ToastProps {
  id?: number;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
  onDismiss: () => void;
}

const toastConfig = {
  success: {
    icon: 'info' as const,
    bg: 'bg-green-500',
  },
  error: {
    icon: 'error' as const,
    bg: 'bg-red-500',
  },
  info: {
    icon: 'info' as const,
    bg: 'bg-blue-500',
  },
  warning: {
    icon: 'warning' as const,
    bg: 'bg-yellow-500',
  },
};

const Toast: React.FC<ToastProps> = ({ message, type, duration = 3000, onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, duration);

    return () => {
      clearTimeout(timer);
    };
  }, [duration, onDismiss]);

  const config = toastConfig[type];

  return (
    <div
      className={`flex items-center text-white p-4 rounded-md shadow-lg ${config.bg} animate-fade-in-right`}
    >
      <Icon name={config.icon} className="h-6 w-6 mr-3 flex-shrink-0" />
      <span className="flex-grow">{message}</span>
      <button onClick={onDismiss} className="ml-4 p-1 rounded-full hover:bg-black/20 focus:outline-none focus:ring-2 focus:ring-white">
        &times;
      </button>
    </div>
  );
};

export default Toast;
