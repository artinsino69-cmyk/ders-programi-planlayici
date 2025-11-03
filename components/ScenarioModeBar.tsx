import React from 'react';
import { Icon } from './ui/Icon';

interface ScenarioModeBarProps {
    onApply: () => void;
    onDiscard: () => void;
}

const ScenarioModeBar: React.FC<ScenarioModeBarProps> = ({ onApply, onDiscard }) => {
    return (
        <div className="bg-purple-600 text-white p-2 flex items-center justify-center gap-4 text-sm font-semibold shadow-lg z-50">
            <Icon name="beaker" className="h-5 w-5" />
            <span>
                Şu an <span className="font-bold underline">Senaryo Modu</span>'ndasınız. Yaptığınız değişiklikler ana programa kaydedilmeyecektir.
            </span>
            <div className="flex gap-2">
                <button 
                    onClick={onApply}
                    className="px-3 py-1 bg-green-500 text-white rounded-md hover:bg-green-600 text-xs font-bold"
                >
                    Değişiklikleri Uygula
                </button>
                <button 
                    onClick={onDiscard}
                     className="px-3 py-1 bg-red-500 text-white rounded-md hover:bg-red-600 text-xs font-bold"
                >
                    Senaryodan Çık
                </button>
            </div>
        </div>
    );
};

export default ScenarioModeBar;