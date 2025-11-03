import React from 'react';

interface HesoFABProps {
    onClick: () => void;
    isNudging?: boolean;
}

const HesoFAB: React.FC<HesoFABProps> = ({ onClick, isNudging }) => {
    return (
        <div className="fixed bottom-6 right-6 z-50">
             {isNudging && (
                <div className="heso-nudge-bubble absolute bottom-full right-0 mb-3 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 text-sm font-semibold py-2 px-4 rounded-lg shadow-lg whitespace-nowrap">
                    Bu çakışmayı çözmene yardım edebilirim!
                    <div className="absolute right-4 -bottom-2 w-4 h-4 bg-white dark:bg-gray-700 transform rotate-45"></div>
                </div>
            )}
            <button
                onClick={onClick}
                className={`relative bg-indigo-600 text-white rounded-full p-4 shadow-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-transform transform hover:scale-110 hover:rotate-12 ${isNudging ? 'heso-fab-nudge' : ''}`}
                aria-label="AI Asistanı Heso'yu aç"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a2 2 0 01-2-2V10a2 2 0 012-2h8zM7 8H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l4-4h2" />
                </svg>
            </button>
        </div>
    );
};

export default HesoFAB;