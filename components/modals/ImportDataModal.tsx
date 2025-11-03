import React, { useState } from 'react';
import { ImportedData } from '../../types';
import { Icon } from '../ui/Icon';
import { processImportedFiles } from '../../services/importService';
import { useToast } from '../../contexts/ToastContext';

// PapaParse is loaded from index.html
declare const Papa: any;

interface ImportDataModalProps {
  onClose: () => void;
  onImport: (data: ImportedData) => void;
}

type DataType = 'departments' | 'instructors' | 'rooms' | 'courses' | 'sections' | 'studentGroups';

const fileInputs: { id: DataType; label: string; template: string, headers: string[] }[] = [
    { id: 'departments', label: 'Bölümler', template: `"name"\n"Bilgisayar Mühendisliği"`, headers: ['name'] },
    { id: 'studentGroups', label: 'Öğrenci Grupları', template: `"name","department_name"\n"BM 1. Sınıf","Bilgisayar Mühendisliği"`, headers: ['name', 'department_name'] },
    { id: 'instructors', label: 'Hocalar', template: `"name","department_name"\n"Ahmet Yılmaz","Bilgisayar Mühendisliği"`, headers: ['name', 'department_name'] },
    { id: 'rooms', label: 'Odalar', template: `"name","capacity","features"\n"D101","50","projeksiyon"\n"LAB-1","25","projeksiyon,bilgisayar"`, headers: ['name', 'capacity', 'features'] },
    { id: 'courses', label: 'Dersler', template: `"code","name","department_name","color"\n"BM101","Programlamaya Giriş","Bilgisayar Mühendisliği","#3b82f6"`, headers: ['code', 'name', 'department_name', 'color'] },
    { id: 'sections', label: 'Şubeler (Ders Grupları)', template: `"course_code","instructor_name","student_group_name","student_count","duration","required_features","education_type"\n"BM101","Ahmet Yılmaz","BM 1. Sınıf","45","2","projeksiyon","formal"`, headers: ['course_code', 'instructor_name', 'student_group_name', 'student_count', 'duration', 'required_features', 'education_type'] },
];

const ImportDataModal: React.FC<ImportDataModalProps> = ({ onClose, onImport }) => {
    const [files, setFiles] = useState<Record<DataType, File | null>>({
        departments: null,
        instructors: null,
        rooms: null,
        courses: null,
        sections: null,
        studentGroups: null,
    });
    const [isLoading, setIsLoading] = useState(false);
    const { addToast } = useToast();
    
    const handleFileChange = (id: DataType, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        setFiles(prev => ({ ...prev, [id]: file }));
    };

    const handleDownloadTemplate = (id: DataType) => {
        const item = fileInputs.find(i => i.id === id);
        if (!item) return;
        
        const csv = Papa.unparse([item.headers.reduce((acc, h) => ({...acc, [h]: ''}), {})], {header: false, columns: item.headers});

        const blob = new Blob(["\uFEFF" + item.template], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${id}_sablon.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleImportClick = async () => {
        setIsLoading(true);
        try {
            const fileMap = Object.entries(files)
                .filter(([, file]) => file !== null)
                .reduce((acc, [key, file]) => ({ ...acc, [key]: file }), {});
            
            if (Object.keys(fileMap).length === 0) {
                 addToast({ message: 'Lütfen en az bir dosya seçin.', type: 'warning' });
                 return;
            }

            const importedData = await processImportedFiles(fileMap as any);
            onImport(importedData);
        } catch (error) {
            console.error("Import error:", error);
            addToast({ message: `İçe aktarma hatası: ${(error as Error).message}`, type: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60] p-4">
            <div className="glass-panel rounded-lg shadow-xl w-full max-w-2xl h-auto max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center p-4 border-b border-white/20 dark:border-gray-700/50">
                    <h2 className="text-2xl font-bold">Verileri CSV'den İçe Aktar</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-3xl font-light">&times;</button>
                </div>

                <div className="flex-1 p-6 overflow-y-auto space-y-4">
                    <div className="bg-yellow-500/10 border-l-4 border-yellow-400 p-4 rounded-r-lg">
                        <p className="font-bold text-yellow-800 dark:text-yellow-200">Önemli Uyarı</p>
                        <p className="text-sm text-yellow-700 dark:text-yellow-300">
                            İçe aktarma işlemi mevcut tüm verileri (dersler, atamalar vb.) silecek ve yenileriyle değiştirecektir. Bu işlem geri alınamaz.
                        </p>
                    </div>

                    {fileInputs.map(({ id, label }) => (
                        <div key={id}>
                            <label className="block text-sm font-medium mb-1">{label}</label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="file"
                                    accept=".csv"
                                    onChange={(e) => handleFileChange(id, e)}
                                    className="w-full text-sm text-gray-500 dark:text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50/80 dark:file:bg-indigo-800/50 file:text-indigo-700 dark:file:text-indigo-200 hover:file:bg-indigo-100/80 dark:hover:file:bg-indigo-700/50"
                                />
                                <button
                                    onClick={() => handleDownloadTemplate(id)}
                                    className="text-xs px-2 py-1 bg-gray-200/80 dark:bg-gray-600/80 rounded-md hover:bg-gray-300/80 dark:hover:bg-gray-500/80 whitespace-nowrap"
                                >
                                    Şablonu İndir
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="p-4 border-t border-white/20 dark:border-gray-700/50 flex justify-end gap-4">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500" disabled={isLoading}>
                        İptal
                    </button>
                    <button onClick={handleImportClick} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-indigo-300 flex items-center gap-2" disabled={isLoading}>
                        {isLoading ? (
                             <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                <span>Aktarılıyor...</span>
                            </>
                        ) : 'Verileri İçe Aktar'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ImportDataModal;