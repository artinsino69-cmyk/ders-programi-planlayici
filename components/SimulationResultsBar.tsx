import React from 'react';
import { SimulationState } from '../types';
import { Icon } from './ui/Icon';

interface SimulationResultsBarProps {
    simulationState: SimulationState;
    onApply: () => void;
    onDiscard: () => void;
}

const SimulationResultsBar: React.FC<SimulationResultsBarProps> = ({ simulationState, onApply, onDiscard }) => {
    return (
        <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl bg-amber-500/90 dark:bg-amber-700/90 backdrop-blur-sm text-white p-3 flex items-center justify-center gap-4 text-sm font-semibold shadow-lg z-50 animate-fade-in-up">
            <Icon name="cube-transparent" className="h-6 w-6" />
            <span className="flex-grow text-center">
                <span className="font-bold">Simülasyon Sonucu:</span> {simulationState.summary}
            </span>
            <div className="flex gap-2">
                <button 
                    onClick={onApply}
                    className="px-3 py-1 bg-green-600 text-white rounded-md hover:bg-green-700 text-xs font-bold"
                >
                    Değişiklikleri Onayla
                </button>
                <button 
                    onClick={onDiscard}
                    className="px-3 py-1 bg-red-600 text-white rounded-md hover:bg-red-700 text-xs font-bold"
                >
                    Simülasyonu Geri Al
                </button>
            </div>
        </div>
    );
};

export default SimulationResultsBar;
