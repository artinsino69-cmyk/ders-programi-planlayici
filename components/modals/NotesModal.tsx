import React, { useState } from 'react';
import { Assignment, DataMaps } from '../../types';
import { Icon } from '../ui/Icon';

interface NotesModalProps {
    assignment: Assignment;
    dataMaps: DataMaps;
    onClose: () => void;
    onSave: (notes: string) => void;
}

const NotesModal: React.FC<NotesModalProps> = ({ assignment, dataMaps, onClose, onSave }) => {
    const [notes, setNotes] = useState(assignment.notes || '');

    const section = dataMaps.sections.get(assignment.sectionId);
    const course = section ? dataMaps.courses.get(section.courseId) : null;

    const handleSave = () => {
        onSave(notes);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="glass-panel rounded-lg shadow-xl w-full max-w-lg flex flex-col">
                <div className="flex justify-between items-center p-4 border-b border-white/20 dark:border-gray-700/50">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">
                        Not Ekle/Düzenle: <span className="text-indigo-600 dark:text-indigo-400">{course?.code}</span>
                    </h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-3xl font-light">&times;</button>
                </div>

                <div className="p-6">
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Bu atama için notlarınızı buraya yazın..."
                        className="w-full h-40 p-2 border border-gray-300/50 dark:border-gray-600/50 rounded-md bg-white/50 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                </div>

                <div className="p-4 border-t border-white/20 dark:border-gray-700/50 flex justify-end gap-4">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">
                        İptal
                    </button>
                    <button onClick={handleSave} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                        Kaydet
                    </button>
                </div>
            </div>
        </div>
    );
};

export default NotesModal;