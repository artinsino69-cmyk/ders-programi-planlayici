import React from 'react';

interface ShortcutsModalProps {
    onClose: () => void;
}

const shortcuts = [
    { keys: ['Ctrl', 'Z'], description: 'Son işlemi geri al' },
    { keys: ['Ctrl', 'Y'], description: 'Geri alınan işlemi yinele' },
    { keys: ['Ctrl', 'Click'], description: 'Birden fazla dersi seç/seçimi kaldır' },
    { keys: ['Delete'], description: 'Seçili derslerin atamasını kaldır' },
    { keys: ['L'], description: 'Seçili dersleri kilitle' },
    { keys: ['U'], description: 'Seçili derslerin kilidini aç' },
    { keys: ['ESC'], description: 'Tüm seçimleri/odağı temizle' },
];

const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ onClose }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="glass-panel rounded-lg shadow-xl w-full max-w-md">
                <div className="flex justify-between items-center p-4 border-b border-white/20 dark:border-gray-700/50">
                    <h2 className="text-xl font-bold">Klavye Kısayolları</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-3xl font-light">&times;</button>
                </div>

                <div className="p-6">
                    <ul className="space-y-3">
                        {shortcuts.map((shortcut, index) => (
                            <li key={index} className="flex justify-between items-center">
                                <span className="text-gray-700 dark:text-gray-300">{shortcut.description}</span>
                                <div className="flex gap-1">
                                    {shortcut.keys.map(key => (
                                        <kbd key={key} className="px-2 py-1 text-xs font-semibold text-gray-800 bg-gray-100/80 border border-gray-200 rounded-md dark:bg-gray-600/80 dark:text-gray-100 dark:border-gray-500">
                                            {key}
                                        </kbd>
                                    ))}
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
                 <div className="p-4 border-t border-white/20 dark:border-gray-700/50 flex justify-end">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">
                        Kapat
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ShortcutsModal;