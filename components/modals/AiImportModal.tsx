import React, { useState } from 'react';
import { ImportedData } from '../../types';
import { useToast } from '../../contexts/ToastContext';
import { parseTimetableDataWithAI } from '../../services/aiService';

interface AiImportModalProps {
  onClose: () => void;
  onImport: (data: ImportedData) => void;
}

const AiImportModal: React.FC<AiImportModalProps> = ({ onClose, onImport }) => {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { addToast } = useToast();
  
  const exampleText = `Bölümler: Bilgisayar Mühendisliği, Elektrik Mühendisliği.
Hocalar: Ahmet Yılmaz (Bilgisayar Mühendisliği), Zeynep Kaya (Bilgisayar Mühendisliği), Mustafa Demir (Elektrik Mühendisliği).
Öğrenci Grupları: BM 1. Sınıf (Bilgisayar Mühendisliği).
Dersler: BM101 Programlamaya Giriş (Bilgisayar Mühendisliği), EEM202 Sinyaller ve Sistemler (Elektrik Mühendisliği).
Şubeler: 
- BM101 dersi Ahmet Yılmaz tarafından 2 saat, 50 öğrenciye BM 1. Sınıf grubuna verilecek.
- BM101 dersi Zeynep Kaya tarafından 2 saat, 50 öğrenciye BM 1. Sınıf grubuna verilecek.
- EEM202 dersi Mustafa Demir tarafından 3 saat, 40 öğrenciye projeksiyonlu bir odada verilecek.`;

  const handleImport = async () => {
    if (!text.trim()) {
      addToast({ message: 'Lütfen içe aktarılacak veriyi girin.', type: 'warning' });
      return;
    }
    setIsLoading(true);
    try {
      const importedData = await parseTimetableDataWithAI(text);
      addToast({ message: 'Veri AI ile başarıyla ayrıştırıldı!', type: 'success' });
      onImport(importedData);
    } catch (error) {
      addToast({ message: `AI ayrıştırma hatası: ${(error as Error).message}`, type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60] p-4">
        <div className="glass-panel rounded-lg shadow-xl w-full max-w-3xl h-auto max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b border-white/20 dark:border-gray-700/50">
                <h2 className="text-2xl font-bold">Metinden AI ile Veri Aktar</h2>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-3xl font-light">&times;</button>
            </div>

            <div className="flex-1 p-6 overflow-y-auto space-y-4">
                 <div className="bg-blue-500/10 border-l-4 border-blue-400 p-4 rounded-r-lg">
                    <p className="font-bold text-blue-800 dark:text-blue-200">Nasıl Kullanılır?</p>
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                        Bölüm, hoca, ders ve şube bilgilerinizi aşağıdaki metin kutusuna serbest formatta yazın veya yapıştırın. AI, bu metni analiz ederek program verilerini otomatik olarak oluşturacaktır. Ne kadar detaylı bilgi verirseniz, sonuç o kadar doğru olur.
                    </p>
                </div>
                
                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Verilerinizi buraya yapıştırın..."
                    className="w-full h-60 p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white/50 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono text-sm"
                    disabled={isLoading}
                />

                <details>
                    <summary className="cursor-pointer text-sm text-indigo-600 dark:text-indigo-400 hover:underline">Örnek Metin Formatını Göster</summary>
                    <pre className="mt-2 p-3 bg-gray-100/50 dark:bg-gray-900/50 rounded-md text-xs text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                        {exampleText}
                    </pre>
                </details>

            </div>

            <div className="p-4 border-t border-white/20 dark:border-gray-700/50 flex justify-end gap-4">
                <button onClick={onClose} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500" disabled={isLoading}>
                    İptal
                </button>
                <button onClick={handleImport} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-indigo-300 flex items-center gap-2" disabled={isLoading}>
                    {isLoading ? (
                         <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>Aktarılıyor...</span>
                        </>
                    ) : 'Verileri AI ile Aktar'}
                </button>
            </div>
        </div>
    </div>
  );
};
export default AiImportModal;