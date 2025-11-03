import React from 'react';
import { Icon } from '../ui/Icon';

interface RestoreSessionModalProps {
    onRestore: () => void;
    onDecline: () => void;
}

const RestoreSessionModal: React.FC<RestoreSessionModalProps> = ({ onRestore, onDecline }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="glass-panel rounded-lg shadow-xl w-full max-w-md text-center p-8 animate-fade-in-scale">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100/80 dark:bg-blue-900/80 mb-4">
                    <Icon name="save" className="h-6 w-6 text-blue-600 dark:text-blue-300" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Kaydedilmemiş Çalışma Bulundu</h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                    Tarayıcınızda otomatik olarak kaydedilmiş bir oturum bulduk. Kaldığınız yerden devam etmek ister misiniz?
                </p>
                <div className="flex justify-center gap-4">
                    <button
                        onClick={onDecline}
                        className="px-6 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 font-semibold"
                    >
                        Yeni Başla
                    </button>
                    <button
                        onClick={onRestore}
                        className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 font-semibold"
                    >
                        Devam Et
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RestoreSessionModal;