import React from 'react';
import FilterPanel from './FilterPanel';
import GlobalSearch from './GlobalSearch';
import { DataMaps, Filter, Section, TimetableStaticData, MenuItem, ReportData, Assignment, StrategicPlan, Comment } from '../types';
import { Icon } from './ui/Icon';
import { useTour } from '../hooks/useTour';
import ControlCenter from './ui/ControlCenter';
import NotificationCenter from './ui/NotificationCenter';
import Tooltip from './ui/Tooltip';

interface StrategyPanelProps {
    plan: StrategicPlan;
    activeStepIndex: number;
    assignments: Assignment[];
    onStepClick: (index: number) => void;
    onExit: () => void;
}

const StrategyPanel: React.FC<StrategyPanelProps> = ({ plan, activeStepIndex, assignments, onStepClick, onExit }) => {
    const assignedSectionIds = new Set(assignments.map(a => a.sectionId));

    return (
        <div className="bg-white/50 dark:bg-gray-700/50 p-3 rounded-lg shadow-inner space-y-3 animate-fade-in-up">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                    <Icon name="brain" className="h-5 w-5"/>
                    <span>Stratejik Plan</span>
                </h3>
                <button onClick={onExit} className="text-xs text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 font-semibold">Çık</button>
            </div>
            {plan.map((step, index) => {
                const total = step.sectionIds.length;
                const completed = step.sectionIds.filter(id => assignedSectionIds.has(id)).length;
                const progress = total > 0 ? (completed / total) * 100 : 100;
                const isActive = index === activeStepIndex;
                
                return (
                    <button 
                        key={index} 
                        onClick={() => onStepClick(index)}
                        className={`strategy-step w-full text-left p-3 rounded-lg border-2 transition-all duration-200 ${isActive ? 'bg-indigo-50 dark:bg-indigo-900/50 border-indigo-400 dark:border-indigo-600 active' : 'bg-white/50 dark:bg-gray-800/50 border-transparent hover:border-gray-300 dark:hover:border-gray-600'}`}
                    >
                        <div className="flex justify-between items-center mb-1">
                            <p className={`font-semibold text-sm ${isActive ? 'text-indigo-800 dark:text-indigo-200' : 'text-gray-700 dark:text-gray-200'}`}>{index + 1}. {step.title}</p>
                            <p className="text-xs font-mono text-gray-500 dark:text-gray-400">{completed}/{total}</p>
                        </div>
                        <p className={`text-xs mb-2 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400'}`}>{step.description}</p>
                        <div className="progress-bar w-full h-1.5 rounded-full">
                            <div className="progress-bar-fill bg-indigo-500 h-1.5 rounded-full" style={{ width: `${progress}%` }}></div>
                        </div>
                    </button>
                );
            })}
        </div>
    );
};


interface ControlPanelProps {
    assignments: Assignment[];
    comments: Comment[];
    dataMaps: DataMaps;
    filter: Filter;
    staticData: TimetableStaticData;
    reportData: ReportData | null;
    theme: 'light' | 'dark';
    canUndo: boolean;
    canRedo: boolean;
    isSuggestionLoading: boolean;
    isStrategyLoading: boolean;
    isBalancing: boolean;
    isHeatmapVisible: boolean;
    isCommentModeActive: boolean;
    isResilienceAnalysisActive: boolean;
    isResilienceAnalysisLoading: boolean;
    isScenarioMode: boolean;
    strategicPlan: StrategicPlan | null;
    activeStrategyStep: number | null;
    isCollapsed: boolean;
    onFilterChange: (filter: Filter) => void;
    onSolve: () => void;
    onOpenDataManagement: () => void;
    onExport: () => void;
    onShowReports: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onToggleTheme: () => void;
    onToggleHeatmap: () => void;
    onToggleCommentMode: () => void;
    onToggleResilienceAnalysis: () => void;
    onOpenVersionHistory: () => void;
    onOpenShortcuts: () => void;
    onSearchResultSelect: (result: { type: 'course' | 'instructor' | 'room' | 'studentGroup', id: string }) => void;
    onGetSuggestion: () => void;
    onGetStrategy: () => void;
    onBalanceAndOptimize: () => void;
    onSetStrategyStep: (index: number) => void;
    onExitStrategy: () => void;
    onStartScenario: () => void;
    onCommentThreadSelect: (assignmentId: string) => void;
    onToggleCollapse: () => void;
    onCloseMobileMenu: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
    assignments,
    comments,
    dataMaps,
    filter,
    staticData,
    reportData,
    theme,
    canUndo,
    canRedo,
    isSuggestionLoading,
    isStrategyLoading,
    isBalancing,
    isHeatmapVisible,
    isCommentModeActive,
    isResilienceAnalysisActive,
    isResilienceAnalysisLoading,
    isScenarioMode,
    strategicPlan,
    activeStrategyStep,
    isCollapsed,
    onFilterChange,
    onSolve,
    onOpenDataManagement,
    onExport,
    onShowReports,
    onUndo,
    onRedo,
    onToggleTheme,
    onToggleHeatmap,
    onToggleCommentMode,
    onToggleResilienceAnalysis,
    onOpenVersionHistory,
    onOpenShortcuts,
    onSearchResultSelect,
    onGetSuggestion,
    onGetStrategy,
    onBalanceAndOptimize,
    onSetStrategyStep,
    onExitStrategy,
    onStartScenario,
    onCommentThreadSelect,
    onToggleCollapse,
    onCloseMobileMenu,
}) => {
    const { startTour } = useTour();

    const toolsMenuItems: MenuItem[] = [
        { label: 'Raporlar', description: 'Programın istatistiklerini görüntüle.', action: onShowReports, icon: <Icon name="chart-bar" className="h-5 w-5" /> },
        { label: 'Senaryo Modu', description: 'Mevcut programı etkilemeden dene.', action: onStartScenario, icon: <Icon name="beaker" className="h-5 w-5" />, disabled: isScenarioMode },
        { isSeparator: true },
        { label: 'Sürüm Geçmişi & Kayıt', description: 'Programın anlık durumunu kaydet/yükle.', action: onOpenVersionHistory, icon: <Icon name="save" className="h-5 w-5" />, disabled: isScenarioMode },
        { isSeparator: true },
        { 
            label: isHeatmapVisible ? 'Isı Haritasını Kapat' : 'Isı Haritası Göster', 
            description: 'Ders yoğunluğunu görselleştir.',
            action: onToggleHeatmap, 
            icon: <Icon name="fire" className={`h-5 w-5 ${isHeatmapVisible ? 'text-indigo-600 dark:text-indigo-400' : ''}`} /> 
        },
        { 
            label: isCommentModeActive ? 'Yorum Modunu Kapat' : 'Yorum Modunu Aç', 
            description: 'Program üzerine geri bildirim ekleyin.',
            action: onToggleCommentMode, 
            icon: <Icon name="chat-bubble-left-right" className={`h-5 w-5 ${isCommentModeActive ? 'text-indigo-600 dark:text-indigo-400' : ''}`} /> 
        },
        { 
            label: isResilienceAnalysisActive ? 'Analizi Kapat' : 'Dayanıklılık Analizi', 
            description: 'Programın kırılgan noktalarını bul.',
            action: onToggleResilienceAnalysis, 
            icon: isResilienceAnalysisLoading ? <div className="w-5 h-5 border-2 border-gray-500 border-t-transparent rounded-full animate-spin"></div> : <Icon name="shield-check" className={`h-5 w-5 ${isResilienceAnalysisActive ? 'text-indigo-600 dark:text-indigo-400' : ''}`} /> 
        },
        { label: 'Klavye Kısayolları', description: 'Verimliliğinizi artıracak kısayollar.', action: onOpenShortcuts, icon: <Icon name="keyboard" className="h-5 w-5" />},
        { label: 'Yardım Turu', description: 'Arayüz özelliklerini öğrenin.', action: startTour, icon: <Icon name="question-mark-circle" className="h-5 w-5" /> },
    ];
    
    const stats = {
        unassigned: reportData?.totalUnassigned ?? 0,
        conflicts: reportData?.totalConflicts ?? 0,
    };
    
    const isAiBusy = isSuggestionLoading || isStrategyLoading || isBalancing || isResilienceAnalysisLoading;

    if (isCollapsed) {
        return (
            <div className="glass-panel h-full flex flex-col justify-between items-center py-4">
                <div className="space-y-4">
                    <Tooltip content="Programı AI ile Çöz" position="right">
                        <button onClick={onSolve} disabled={isScenarioMode || isAiBusy} className="p-3 rounded-lg hover:bg-gray-50/50 dark:hover:bg-gray-700/50" >
                            <Icon name="sparkles" className="h-6 w-6 text-indigo-500" />
                        </button>
                    </Tooltip>
                    <Tooltip content="Heso'dan Öneri Al" position="right">
                         <button onClick={onGetSuggestion} disabled={isAiBusy || isScenarioMode} className="p-3 rounded-lg hover:bg-gray-50/50 dark:hover:bg-gray-700/50">
                            <Icon name="lightbulb" className={`h-6 w-6 text-purple-600 ${isSuggestionLoading ? 'animate-pulse' : ''}`}/>
                        </button>
                    </Tooltip>
                    <Tooltip content="Strateji İste" position="right">
                        <button onClick={onGetStrategy} disabled={isAiBusy || isScenarioMode || !!strategicPlan} className="p-3 rounded-lg hover:bg-gray-50/50 dark:hover:bg-gray-700/50">
                            <Icon name="brain" className={`h-6 w-6 text-purple-800 ${isStrategyLoading ? 'animate-pulse' : ''}`}/>
                        </button>
                    </Tooltip>
                     <Tooltip content="Dengele ve Optimize Et" position="right">
                        <button onClick={onBalanceAndOptimize} disabled={isAiBusy || isScenarioMode} className="p-3 rounded-lg hover:bg-gray-50/50 dark:hover:bg-gray-700/50">
                            <Icon name="wand" className={`h-6 w-6 text-teal-600 ${isBalancing ? 'animate-pulse' : ''}`}/>
                        </button>
                    </Tooltip>
                    <div className="h-px bg-gray-200 dark:bg-gray-700 mx-2"></div>
                     <ControlCenter
                        trigger={(isOpen) => (
                             <Tooltip content="Kontrol Merkezi" position="right">
                                <button className={`p-3 rounded-lg transition-colors duration-200 disabled:opacity-50 ${isOpen ? 'bg-gray-100 dark:bg-gray-600' : 'hover:bg-gray-50/50 dark:hover:bg-gray-700/50'}`}>
                                    <Icon name="squares-four" className={`h-6 w-6 transition-transform duration-300 ${isOpen ? 'rotate-45' : ''}`} />
                                </button>
                             </Tooltip>
                        )}
                        items={toolsMenuItems}
                        stats={stats}
                    />
                </div>
                 <div className="space-y-4">
                     <Tooltip content="Temayı Değiştir" position="right">
                        <button onClick={onToggleTheme} className="p-3 rounded-lg hover:bg-gray-50/50 dark:hover:bg-gray-700/50">
                            {theme === 'light' ? <Icon name="moon" className="h-6 w-6"/> : <Icon name="sun" className="h-6 w-6"/>}
                        </button>
                    </Tooltip>
                    <Tooltip content="Genişlet" position="right">
                        <button onClick={onToggleCollapse} className="p-3 rounded-lg hover:bg-gray-50/50 dark:hover:bg-gray-700/50">
                            <Icon name="arrow-right" className="h-6 w-6" />
                        </button>
                    </Tooltip>
                </div>
            </div>
        );
    }

    return (
        <div className="glass-panel rounded-lg shadow-md h-full flex flex-col">
             <div className="p-4 flex-shrink-0">
                <div className="flex justify-between items-start">
                    <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-200">Ders Programı Planlayıcı</h1>
                    <div className="flex items-center -mr-2 -mt-2">
                        <button onClick={onToggleCollapse} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 hidden lg:block" title="Paneli Daralt">
                            <Icon name="arrow-left" className="h-5 w-5" />
                        </button>
                        <button onClick={onCloseMobileMenu} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 lg:hidden" title="Menüyü Kapat">
                            <Icon name="x-mark" className="h-6 w-6"/>
                        </button>
                    </div>
                </div>
            </div>
            
            <div className="flex-grow overflow-y-auto px-4 pb-4 space-y-4">
                <GlobalSearch staticData={staticData} onSelect={onSearchResultSelect} />
                
                <div className="flex flex-wrap gap-2">
                    <button 
                        onClick={onGetSuggestion} 
                        disabled={isAiBusy || isScenarioMode}
                        className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 text-sm font-semibold flex items-center justify-center gap-2 disabled:bg-purple-400"
                    >
                        <Icon name="lightbulb" className={`h-4 w-4 ${isSuggestionLoading ? 'animate-pulse' : ''}`}/>
                        {isSuggestionLoading ? 'Analiz...' : 'Heso\'dan Öneri Al'}
                    </button>
                     <button 
                        onClick={onGetStrategy} 
                        disabled={isAiBusy || isScenarioMode || !!strategicPlan}
                        className="flex-1 px-4 py-2 bg-purple-800 text-white rounded-md hover:bg-purple-900 text-sm font-semibold flex items-center justify-center gap-2 disabled:bg-purple-500"
                    >
                        <Icon name="brain" className={`h-4 w-4 ${isStrategyLoading ? 'animate-pulse' : ''}`}/>
                        {isStrategyLoading ? 'Planlıyor...' : 'Strateji İste'}
                    </button>
                </div>
                 <div className="flex flex-wrap gap-2">
                    <button 
                        onClick={onBalanceAndOptimize} 
                        disabled={isAiBusy || isScenarioMode}
                        className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 text-sm font-semibold flex items-center justify-center gap-2 disabled:bg-teal-400"
                    >
                        <Icon name="wand" className={`h-4 w-4 ${isBalancing ? 'animate-pulse' : ''}`}/>
                        {isBalancing ? 'Optimize...' : 'Dengele ve Optimize Et'}
                    </button>
                </div>
                 <div className="flex flex-wrap gap-2">
                    <button onClick={onOpenDataManagement} className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm font-semibold flex items-center justify-center gap-2 disabled:bg-blue-400" disabled={isScenarioMode}>
                        <Icon name="table-cells" className="h-4 w-4"/>
                        <span>Veri Yönetimi</span>
                    </button>
                    <button onClick={onExport} className="flex-1 px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 text-sm font-semibold flex items-center justify-center gap-2">
                        <Icon name="upload" className="h-4 w-4" />
                        <span>Paylaş ve Dışa Aktar</span>
                    </button>
                </div>
                
                <div className="flex items-center justify-between bg-white/50 dark:bg-gray-700/50 p-2 rounded-md">
                     <div className="flex gap-1">
                        <button onClick={onUndo} disabled={!canUndo} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed" title="Geri Al"><Icon name="undo" className="h-5 w-5"/></button>
                        <button onClick={onRedo} disabled={!canRedo} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed" title="İleri Al"><Icon name="redo" className="h-5 w-5"/></button>
                    </div>
                     <div className="flex items-center gap-2">
                        <NotificationCenter 
                            comments={comments}
                            assignments={assignments}
                            dataMaps={dataMaps}
                            onNotificationClick={onCommentThreadSelect}
                        />
                        <button onClick={onToggleTheme} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600" title="Temayı Değiştir">
                            {theme === 'light' ? <Icon name="moon" className="h-5 w-5"/> : <Icon name="sun" className="h-5 w-5"/>}
                        </button>
                         <button onClick={onSolve} data-tour-id="solve-button" className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-50" disabled={isScenarioMode || isAiBusy} title="Tüm Programı AI ile Çöz">
                            <Icon name="sparkles" className="h-5 w-5 text-indigo-500" />
                        </button>
                        <ControlCenter
                            trigger={(isOpen) => (
                                 <button 
                                    className={`p-2 rounded-md transition-colors duration-200 disabled:opacity-50 ${isOpen ? 'bg-gray-100 dark:bg-gray-600' : 'hover:bg-gray-50 dark:hover:bg-gray-600'}`}
                                    title="Kontrol Merkezi"
                                    disabled={isScenarioMode || isAiBusy}
                                >
                                    <Icon name="squares-four" className={`h-5 w-5 transition-transform duration-300 ${isOpen ? 'rotate-45' : ''}`} />
                                </button>
                            )}
                            items={toolsMenuItems}
                            stats={stats}
                        />
                    </div>
                </div>

                {strategicPlan && activeStrategyStep !== null && (
                    <StrategyPanel 
                        plan={strategicPlan}
                        activeStepIndex={activeStrategyStep}
                        assignments={assignments}
                        onStepClick={onSetStrategyStep}
                        onExit={onExitStrategy}
                    />
                )}
                
                <FilterPanel 
                    filter={filter}
                    staticData={staticData}
                    onFilterChange={onFilterChange}
                />
            </div>
        </div>
    );
};

export default ControlPanel;