import React, { useState } from 'react';
import { Version } from '../../types';
import { Icon } from '../ui/Icon';

interface VersionHistoryModalProps {
    onClose: () => void;
    versions: Version[];
    onSave: (description: string) => void;
    onLoad: (versionId: string) => void;
    onDelete: (versionId: string) => void;
}

const VersionHistoryModal: React.FC<VersionHistoryModalProps> = ({ onClose, versions, onSave, onLoad, onDelete }) => {
    const [description, setDescription] = useState('');

    const handleSave = () => {
        if (description.trim()) {
            onSave(description.trim());
            setDescription('');
        }
    };
    
    const handleLoad = (versionId: string) => {
        if (window.confirm("Mevcut kaydedilmemiş değişiklikler kaybolacak. Bu sürümü yüklemek istediğinizden emin misiniz?")) {
            onLoad(versionId);
            onClose();
        }
    };
    
    const handleDelete = (versionId: string) => {
        if (window.confirm("Bu sürüm kalıcı olarak silinecek. Emin misiniz?")) {
            onDelete(versionId);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="glass-panel rounded-lg shadow-xl w-full max-w-2xl h-auto max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center p-4 border-b border-white/20 dark:border-gray-700/50">
                    <h2 className="text-2xl font-bold">Sürüm Geçmişi & Kayıt</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-3xl font-light">&times;</button>
                </div>

                <div className="p-6 space-y-4">
                    <div className="bg-gray-50/50 dark:bg-gray-900/50 p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">Yeni Sürüm Kaydet</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Mevcut program durumunu bir açıklama ile birlikte yeni bir sürüm olarak kaydedin.</p>
                        <div className="flex gap-2">
                            <input 
                                type="text"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Örn: 1. Sınıflar yerleştirildi"
                                className="flex-grow p-2 border rounded-md bg-white/50 dark:bg-gray-700/50 dark:border-gray-600"
                            />
                            <button 
                                onClick={handleSave} 
                                disabled={!description.trim()}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-md flex items-center gap-2 hover:bg-indigo-700 disabled:bg-indigo-400"
                            >
                                <Icon name="save" className="h-4 w-4"/>
                                <span>Kaydet</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex-1 px-6 pb-6 overflow-y-auto">
                    <h3 className="font-semibold mb-2">Kaydedilmiş Sürümler</h3>
                    <div className="border dark:border-gray-700/50 rounded-lg">
                        {versions.length > 0 ? (
                            <ul className="divide-y dark:divide-gray-700/50">
                                {versions.map(version => (
                                    <li key={version.id} className="p-3 flex justify-between items-center hover:bg-gray-50/50 dark:hover:bg-gray-700/50">
                                        <div>
                                            <p className="font-semibold text-gray-800 dark:text-gray-200">{version.description}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">{new Date(version.timestamp).toLocaleString()}</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button 
                                                onClick={() => handleLoad(version.id)}
                                                className="px-3 py-1 bg-green-500 text-white rounded-md text-xs hover:bg-green-600"
                                            >
                                                Yükle
                                            </button>
                                             <button 
                                                onClick={() => handleDelete(version.id)}
                                                className="p-2 rounded-md hover:bg-gray-200/50 dark:hover:bg-gray-600/50"
                                                title="Sürümü Sil"
                                            >
                                                <Icon name="trash" className="h-4 w-4 text-red-500"/>
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="text-center p-8 text-gray-500 dark:text-gray-400">
                                Henüz kaydedilmiş bir sürüm yok.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VersionHistoryModal;