import React, { createContext, useState, useContext, ReactNode } from 'react';
import Toast, { ToastProps } from '../components/ui/Toast';

type ToastOptions = Omit<ToastProps, 'onDismiss' | 'id'>;

interface ToastContextType {
  addToast: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastProps[]>([]);

  const addToast = (options: ToastOptions) => {
    const id = Date.now();
    const newToast: ToastProps = {
      ...options,
      id,
      onDismiss: () => removeToast(id),
    };
    setToasts(currentToasts => [newToast, ...currentToasts]);
  };

  const removeToast = (id: number) => {
    setToasts(currentToasts => currentToasts.filter(toast => toast.id !== id));
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed top-5 right-5 z-[100] space-y-2 w-full max-w-sm">
        {toasts.map(toast => (
          <Toast key={toast.id} {...toast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};
