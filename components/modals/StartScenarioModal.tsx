import React from 'react';
import { Icon } from '../ui/Icon';

interface StartScenarioModalProps {
    onClose: () => void;
    onStart: (type: 'copy' | 'blank') => void;
}

const StartScenarioModal: React.FC<StartScenarioModalProps> = ({ onClose, onStart }) => {
    
    const handleStart = (type: 'copy' | 'blank') => {
        onStart(type);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="glass-panel rounded-lg shadow-xl w-full max-w-lg text-center p-8 animate-fade-in-scale">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-purple-100/80 dark:bg-purple-900/80 mb-4">
                    <Icon name="beaker" className="h-6 w-6 text-purple-600 dark:text-purple-300" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Senaryo Modunu Başlat</h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                    Mevcut programınızı etkilemeden değişiklikleri denemek için bir senaryo başlatın. Nasıl başlamak istersiniz?
                </p>
                <div className="flex flex-col sm:flex-row justify-center gap-4">
                    <button
                        onClick={() => handleStart('copy')}
                        className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 font-semibold"
                    >
                        Mevcut Programın Kopyasıyla
                    </button>
                    <button
                        onClick={() => handleStart('blank')}
                        className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 font-semibold"
                    >
                        Boş Bir Programla
                    </button>
                </div>
                 <button onClick={onClose} className="mt-6 text-sm text-gray-500 hover:underline">İptal</button>
            </div>
        </div>
    );
};

export default StartScenarioModal;