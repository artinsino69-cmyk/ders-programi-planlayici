import React, { useState } from 'react';

interface ImportCsvModalProps {
  onClose: () => void;
  onImport: (file: File) => void;
}

const ImportCsvModal: React.FC<ImportCsvModalProps> = ({ onClose, onImport }) => {
  const [file, setFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };

  const handleImportClick = () => {
    if (file) {
      onImport(file);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 shadow-xl w-full max-w-md">
        <h2 className="text-2xl font-bold mb-4">CSV'den İçe Aktar</h2>
        <p className="text-gray-600 mb-6">Ders, hoca ve oda verilerinizi içeren bir CSV dosyası seçin.</p>
        <div>
          <input 
            type="file" 
            accept=".csv"
            onChange={handleFileChange}
            className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
          />
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">İptal</button>
          <button onClick={handleImportClick} disabled={!file} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-indigo-300">İçe Aktar</button>
        </div>
      </div>
    </div>
  );
};

export default ImportCsvModal;
