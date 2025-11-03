import React from 'react';
import { OptimizationSuggestion } from '../types';
import { Icon } from './ui/Icon';

interface OptimizationSuggestionCardProps {
    suggestion: OptimizationSuggestion;
    onAccept: () => void;
    onDecline: () => void;
}

const OptimizationSuggestionCard: React.FC<OptimizationSuggestionCardProps> = ({ suggestion, onAccept, onDecline }) => {
    return (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-white dark:bg-gray-800 shadow-lg rounded-lg flex items-center p-3 gap-4 animate-fade-in-up border dark:border-gray-700 max-w-lg w-full">
            <div className="flex-shrink-0">
                <div className="w-10 h-10 rounded-full bg-teal-100 dark:bg-teal-900 flex items-center justify-center">
                    <Icon name="wand" className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                </div>
            </div>
            <div className="flex-grow">
                <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">Heso'dan bir optimizasyon önerisi:</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{suggestion.message}</p>
            </div>
            <div className="flex-shrink-0 flex gap-2">
                <button 
                    onClick={onAccept}
                    className="px-3 py-1.5 text-sm bg-green-500 text-white rounded-md hover:bg-green-600"
                >
                    Uygula
                </button>
                <button 
                    onClick={onDecline}
                    className="px-3 py-1.5 text-sm bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500"
                >
                    Reddet
                </button>
            </div>
        </div>
    );
};

export default OptimizationSuggestionCard;