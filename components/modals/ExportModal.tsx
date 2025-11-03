import React, { useState, useRef, useEffect, useCallback } from 'react';
import { TimetableData, ExportOptions, ExportScope } from '../../types';
import { exportToCSV, exportToICS, exportToPDF, exportToPNG } from '../../services/exportService';
import { useToast } from '../../contexts/ToastContext';
import { Icon } from '../ui/Icon';
import TimetableGrid from '../TimetableGrid';

interface ExportModalProps {
  onClose: () => void;
  data: TimetableData;
  timetableElement: React.RefObject<HTMLDivElement>;
}

// A new component to handle the temporary rendering for batch PDF export
const BatchPrintContainer: React.FC<{
    data: TimetableData;
    onRendered: (element: HTMLDivElement) => void;
}> = ({ data, onRendered }) => {
    const printRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Use a short timeout to allow React to render the content before we snapshot it
        const timer = setTimeout(() => {
            if (printRef.current) {
                onRendered(printRef.current);
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [data, onRendered]);
    
    // Sort student groups by department then by name
    const sortedStudentGroups = [...data.studentGroups].sort((a, b) => {
        const deptA = data.dataMaps.departments.get(a.departmentId)?.name || '';
        const deptB = data.dataMaps.departments.get(b.departmentId)?.name || '';
        if (deptA.localeCompare(deptB) !== 0) {
            return deptA.localeCompare(deptB);
        }
        return a.name.localeCompare(b.name);
    });


    return (
        <div 
            ref={printRef} 
            style={{ 
                position: 'absolute', 
                left: '-9999px', 
                top: 0, 
                backgroundColor: 'white', 
                padding: '20px', 
                width: '1123px' // A4 width in pixels at 96 DPI for landscape
            }}
            className="dark-theme-override"
        >
           <style>{`
                .dark-theme-override { color: black !important; }
                .dark-theme-override .dark\\:bg-gray-800\\/50 { background-color: white !important; }
                .dark-theme-override .dark\\:bg-gray-900\\/80 { background-color: #f3f4f6 !important; }
                .dark-theme-override .dark\\:text-gray-200 { color: #1f2937 !important; }
                .dark-theme-override .dark\\:text-gray-300 { color: #374151 !important; }
                .dark-theme-override .dark\\:text-gray-400 { color: #6b7280 !important; }
                .dark-theme-override .dark\\:border-gray-600 { border-color: #e5e7eb !important; }
                .dark-theme-override .dark\\:text-gray-900 { color: #111827 !important; }
                .dark-theme-override .dark\\:text-gray-700 { color: #374151 !important; }

                .printable-page {
                    page-break-before: always;
                    padding: 20px;
                }
                .printable-page:first-child {
                    page-break-before: auto;
                }
           `}</style>
            {sortedStudentGroups.map(group => (
                 <div key={group.id} className="printable-page">
                    <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px', textAlign: 'center' }}>
                       {data.dataMaps.departments.get(group.departmentId)?.name} - {group.name} Haftalık Ders Programı
                    </h2>
                    <div style={{height: '1400px'}}>
                        <TimetableGrid
                            filter={{ type: 'studentGroup', id: group.id }}
                            assignments={data.assignments}
                            dataMaps={data.dataMaps}
                            // Provide default/null values for non-essential props
                            comments={[]}
                            draggedSection={null}
                            dragOverData={null}
                            isSolving={false}
                            isHeatmapVisible={false}
                            isCommentModeActive={false}
                            activeCommentThreadId={null}
                            flashingConflictIds={null}
                            onAssignmentClick={() => {}}
                            onAssignmentContextMenu={() => {}}
                            onCommentThreadSelect={() => {}}
                            selectedAssignmentIds={new Set()}
                            highlightedConflictId={null}
                            suggestedSlot={null}
                            focusTarget={null}
                            preferences={data.preferences}
                            placementSuggestions={null}
                            isPlacementGuideLoading={false}
                            onCellClick={() => {}}
                            liveConflictSuggestion={null}
                            optimizationSuggestion={null}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
};


const ExportModal: React.FC<ExportModalProps> = ({ onClose, data, timetableElement }) => {
  const [scope, setScope] = useState<ExportScope>('all');
  const [scopeId, setScopeId] = useState<string | undefined>(undefined);
  const [isBatchPrinting, setIsBatchPrinting] = useState(false);
  const { addToast } = useToast();

  const handleExport = (format: 'csv' | 'ics' | 'pdf' | 'png') => {
    if ((scope !== 'all' && !scopeId)) {
        addToast({ message: 'Lütfen dışa aktarma için bir öğe seçin.', type: 'warning' });
        return;
    }

    const options: ExportOptions = { scope, scopeId };
    try {
        if (format === 'csv') exportToCSV(data, options);
        if (format === 'ics') exportToICS(data, options);
        if (format === 'pdf' && timetableElement.current) {
            exportToPDF(timetableElement.current, options, addToast);
        } else if (format === 'png' && timetableElement.current) {
            exportToPNG(timetableElement.current, options, addToast);
        } else if (format === 'pdf' || format === 'png') {
             addToast({ message: 'Dışa aktarma için program referansı bulunamadı.', type: 'error' });
             return;
        }
        
        if (format !== 'pdf' && format !== 'png') {
            addToast({ message: `${format.toUpperCase()} olarak dışa aktarıldı.`, type: 'success' });
        }
        onClose();
    } catch (e) {
        addToast({ message: `Dışa aktarma başarısız: ${(e as Error).message}`, type: 'error' });
    }
  };
  
   const handleBatchPdfExport = () => {
        addToast({ message: 'Toplu PDF oluşturuluyor, bu işlem biraz zaman alabilir...', type: 'info' });
        setIsBatchPrinting(true);
    };

    const onPrintContainerRendered = useCallback((element: HTMLDivElement) => {
        exportToPDF(element, { scope: 'all' }, addToast).finally(() => {
            setIsBatchPrinting(false);
            onClose();
        });
    }, [addToast, onClose]);

  const exportOptions = [
    {
        format: 'png' as const,
        label: "Görüntü (.png)",
        description: "Hızlı paylaşım için programın anlık görüntüsü.",
        icon: "photo",
        color: "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300",
    },
    {
        format: 'pdf' as const,
        label: "Belge (.pdf)",
        description: "Yazdırmak veya resmi paylaşım için idealdir.",
        icon: "clipboard-copy",
        color: "bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300",
    },
    {
        format: 'csv' as const,
        label: "Excel (.csv)",
        description: "Verileri Excel veya Google E-Tablolar'da düzenleyin.",
        icon: "table-cells",
        color: "bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300",
    },
    {
        format: 'ics' as const,
        label: "Takvim (.ics)",
        description: "Google/Outlook Takvim gibi uygulamalara ekleyin.",
        icon: "save",
        color: "bg-yellow-100 dark:bg-yellow-900/50 text-yellow-700 dark:text-yellow-300",
    }
  ];
  
  const renderScopeSelector = () => {
    let items: {id: string, name: string}[] = [];
    switch(scope) {
        case 'department': items = data.departments; break;
        case 'instructor': items = data.instructors; break;
        case 'room': items = data.rooms; break;
        case 'studentGroup': items = data.studentGroups; break;
        default: return null;
    }
    return (
        <select
            value={scopeId || ''}
            onChange={e => setScopeId(e.target.value)}
            className="w-full p-2 border border-gray-300/50 dark:border-gray-600/50 rounded-md mt-2 bg-white/50 dark:bg-gray-700/50"
        >
            <option value="">Seçiniz...</option>
            {items.sort((a,b) => a.name.localeCompare(b.name)).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
    );
  };

  return (
    <>
    {isBatchPrinting && <BatchPrintContainer data={data} onRendered={onPrintContainerRendered} />}
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 animate-fade-in-scale">
      <div className="glass-panel rounded-lg p-6 shadow-xl w-full max-w-2xl">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Dışa Aktar</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">&times;</button>
        </div>
        
        <div className="space-y-4 mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tekil Dışa Aktarma</label>
            <select value={scope} onChange={e => {setScope(e.target.value as ExportScope); setScopeId(undefined);}} className="w-full p-2 border border-gray-300/50 dark:border-gray-600/50 rounded-md bg-white/50 dark:bg-gray-700/50">
                <option value="all">Tüm Program</option>
                <option value="department">Bölüm</option>
                <option value="instructor">Öğretim Görevlisi</option>
                <option value="room">Oda</option>
                <option value="studentGroup">Öğrenci Grubu</option>
            </select>
            {renderScopeSelector()}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exportOptions.map(option => (
                <button 
                    key={option.format} 
                    onClick={() => handleExport(option.format)}
                    className="flex items-center p-4 border dark:border-gray-700/50 rounded-lg hover:bg-gray-50/50 dark:hover:bg-gray-700/50 hover:shadow-md transition-all duration-200 text-left"
                >
                    <div className={`p-3 rounded-full mr-4 ${option.color}`}>
                        <Icon name={option.icon} className="h-6 w-6"/>
                    </div>
                    <div>
                        <p className="font-semibold text-gray-800 dark:text-gray-200">{option.label}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{option.description}</p>
                    </div>
                </button>
            ))}
        </div>
        
         <div className="my-6 border-t border-dashed dark:border-gray-600/50"></div>
            
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Toplu Dışa Aktarma</label>
            <button 
                onClick={handleBatchPdfExport}
                className="w-full flex items-center p-4 border dark:border-gray-700/50 rounded-lg hover:bg-gray-50/50 dark:hover:bg-gray-700/50 hover:shadow-md transition-all duration-200 text-left bg-indigo-50 dark:bg-indigo-900/30"
            >
                <div className={`p-3 rounded-full mr-4 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300`}>
                    <Icon name="clipboard-copy" className="h-6 w-6"/>
                </div>
                <div>
                    <p className="font-semibold text-gray-800 dark:text-gray-200">Tüm Öğrenci Grupları (Toplu PDF)</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Tüm öğrenci gruplarının programlarını tek bir, çok sayfalı PDF belgesi olarak oluşturur.</p>
                </div>
            </button>
        </div>


        <div className="mt-6 flex justify-end">
            <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">Kapat</button>
        </div>
      </div>
    </div>
    </>
  );
};

export default ExportModal;