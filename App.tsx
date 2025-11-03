import React from 'react';
import Planner from './components/Planner';
import { ToastProvider } from './contexts/ToastContext';
import { TourProvider } from './contexts/TourContext';
import { useTheme } from './hooks/useTheme';

function App() {
  // Although the theme hook is initialized, there's no UI to toggle it.
  // It will set the default theme based on user's system preference.
  useTheme();

  return (
    <ToastProvider>
      <TourProvider>
        <div className="relative min-h-screen">
            <main className="relative z-10 text-gray-800 dark:text-gray-200">
                <Planner />
            </main>
        </div>
      </TourProvider>
    </ToastProvider>
  );
}

export default App;