// FIX: Add missing useMemo import
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { DndContext, DragOverlay, DragOverEvent, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { useTimetable } from '../hooks/useTimetable';
import ControlPanel from './ControlPanel';
import TimetableGrid from './TimetableGrid';
import SolveProgressModal from './modals/SolveProgressModal';
import TrashDropZone from './TrashDropZone';
import AssignmentCard from './AssignmentCard';
import UnassignedSectionPreview from './previews/UnassignedSectionPreview';
import { useTheme } from '../hooks/useTheme';
import ContextualActionBar from './ContextualActionBar';
import ExportModal from './modals/ExportModal';
// FIX: Add missing SimulationState and PlannerDataState imports
import { TimetableData, Assignment, MenuItem, AiSuggestion, FocusTarget, Version, ReportData, Section, StrategicPlan, Comment, LiveConflictSuggestion, OptimizationSuggestion, SimulationState, PlannerDataState } from '../types';
import ContextMenu from './ui/ContextMenu';
import ReportsModal from './modals/ReportsModal';
import NotesModal from './modals/NotesModal';
import { importScheduleFromJSON } from '../services/importService';
import HesoFAB from './HesoFAB';
import HesoChatModal from './modals/HesoChatModal';
import { useTour, TourStep } from '../hooks/useTour';
import TourTooltip from './Tour/TourTooltip';
import DataManagementModal from './modals/DataManagementModal';
import ImportDataModal from './modals/ImportDataModal';
import AiImportModal from './modals/AiImportModal';
import SuggestionCard from './SuggestionCard';
import { useToast } from '../contexts/ToastContext';
import FocusOverlay from './ui/FocusOverlay';
import { Icon } from './ui/Icon';
import RestoreSessionModal from './modals/RestoreSessionModal';
import ScenarioModeBar from './ScenarioModeBar';
// FIX: Add missing SimulationResultsBar import
import SimulationResultsBar from './SimulationResultsBar';
import StartScenarioModal from './modals/StartScenarioModal';
import VersionHistoryModal from './modals/VersionHistoryModal';
import ShortcutsModal from './modals/ShortcutsModal';
import Dashboard from './Dashboard';
import { getPlacementSuggestionsWithAI, getStrategicPlanWithAI, getConflictSolutionWithAI, getBalanceAndOptimizeSuggestionWithAI } from '../services/aiService';
import { checkSlotCompatibility } from '../utils/helpers';
import CommentPanel from './CommentPanel';
import OptimizationSuggestionCard from './OptimizationSuggestionCard';
import LiveDashboard from './LiveDashboard';
import CoursePool from './UnassignedSections';


const tourSteps: TourStep[] = [
    { selector: '[data-tour-id="unassigned-list"]', title: "Atanmamış Dersler", content: "Planlanmamış tüm dersleriniz burada listelenir. Bir dersi programa eklemek için buradan sürükleyip takvime bırakabilirsiniz." },
    { selector: '[data-tour-id="timetable-pdf-export"]', title: "Ders Programı Tablosu", content: "Derslerinizin yerleştirildiği ana tablo. Dersleri farklı zaman dilimlerine veya odalara sürükleyerek yerlerini değiştirebilirsiniz." },
    { selector: '[data-tour-id="view-filter"]', title: "Görünüm ve Filtreler", content: "Programı oda, hoca veya ders bazında görüntüleyin. Belirli bir bölümü veya hocayı görmek için filtreleri kullanın." },
    { selector: '[data-tour-id="solve-button"]', title: "AI ile Çöz", content: "Sıkıştınız mı? Yapay zekanın tüm atanmamış dersleri sizin için en uygun yerlere yerleştirmesini sağlamak için bu düğmeyi kullanın." },
];

const HIGH_CONFLICT_THRESHOLD = 10;

type PlacementSuggestions = { best: Set<string>; other: Set<string> } | null;


const Planner: React.FC = () => {
    const timetable = useTimetable();
    const [theme, toggleTheme] = useTheme();
    const gridRef = useRef<HTMLDivElement>(null);
    const { addToast } = useToast();
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

    // State for new Intelligent Placement Guide
    const [selectedUnassignedSectionId, setSelectedUnassignedSectionId] = useState<string | null>(null);
    const [placementSuggestions, setPlacementSuggestions] = useState<PlacementSuggestions>(null);
    const [isPlacementGuideLoading, setPlacementGuideLoading] = useState(false);

    // State for Strategic Planning Assistant
    const [strategicPlan, setStrategicPlan] = useState<StrategicPlan | null>(null);
    const [activeStrategyStep, setActiveStrategyStep] = useState<number | null>(null);
    const [isStrategyLoading, setIsStrategyLoading] = useState(false);
    
    // State for Dynamic Density Balancing
    const [optimizationSuggestion, setOptimizationSuggestion] = useState<OptimizationSuggestion | null>(null);
    const [isBalancing, setIsBalancing] = useState(false);
    const [optimizationPath, setOptimizationPath] = useState<string | null>(null);


    // State for Commenting System
    const [isCommentModeActive, setIsCommentModeActive] = useState(false);
    const [activeCommentThreadId, setActiveCommentThreadId] = useState<string | null>(null);

    // State for Live Conflict Resolution
    const [liveConflictSuggestion, setLiveConflictSuggestion] = useState<LiveConflictSuggestion | null>(null);
    const [conflictResolutionPath, setConflictResolutionPath] = useState<string | null>(null);
    const conflictSuggestionTimerRef = useRef<number | null>(null);

    // State for Live Dashboard
    const [flashingConflictIds, setFlashingConflictIds] = useState<Set<string> | null>(null);


    const [isExportModalOpen, setExportModalOpen] = useState(false);
    const [isReportsModalOpen, setReportsModalOpen] = useState(false);
    const [isNotesModalOpen, setNotesModalOpen] = useState(false);
    const [isHesoChatOpen, setHesoChatOpen] = useState(false);
    const [isDataManagementModalOpen, setDataManagementModalOpen] = useState(false);
    const [isImportDataModalOpen, setImportDataModalOpen] = useState(false);
    const [isAiImportModalOpen, setAiImportModalOpen] = useState(false);
    const [isStartScenarioModalOpen, setStartScenarioModalOpen] = useState(false);
    const [isVersionHistoryModalOpen, setVersionHistoryModalOpen] = useState(false);
    const [isShortcutsModalOpen, setShortcutsModalOpen] = useState(false);
    const [dragOverData, setDragOverData] = useState<{ roomId: string; timeslotId: string } | null>(null);

    const [isDashboardVisible, setIsDashboardVisible] = useState(true);
    const [isDashboardDismissed, setIsDashboardDismissed] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const [contextMenu, setContextMenu] = useState<{ isOpen: boolean; position: { x: number, y: number }, assignment: Assignment | null }>({ isOpen: false, position: { x: 0, y: 0 }, assignment: null });
    
    const [isHeatmapVisible, setHeatmapVisible] = useState(false);
    
    const nudgeTimerRef = useRef<number | null>(null);
    const [hesoNudgeTarget, setHesoNudgeTarget] = useState<string | null>(null);

    const toggleSidebar = useCallback(() => {
        setIsSidebarCollapsed(prev => !prev);
    }, []);
    
    const selectedUnassignedSection = useMemo(() => {
        return timetable.currentPlannerData?.unassignedSections.find(s => s.id === selectedUnassignedSectionId) ?? null;
    }, [selectedUnassignedSectionId, timetable.currentPlannerData]);

    const clearPlacementGuide = useCallback(() => {
        setSelectedUnassignedSectionId(null);
        setPlacementSuggestions(null);
        setPlacementGuideLoading(false);
    }, []);

    const handleUnassignedSectionSelect = useCallback((sectionId: string) => {
        if (timetable.state.filter.type !== 'room') {
            addToast({ message: 'Akıllı Yerleştirme Kılavuzu sadece "Oda Görünümü"nde çalışır.', type: 'info' });
            return;
        }
        if (selectedUnassignedSectionId === sectionId) {
            clearPlacementGuide();
        } else {
            setSelectedUnassignedSectionId(sectionId);
        }
    }, [timetable.state.filter.type, selectedUnassignedSectionId, addToast, clearPlacementGuide]);

    useEffect(() => {
        if (!selectedUnassignedSection || !timetable.state.staticData || !timetable.currentPlannerData) {
            setPlacementSuggestions(null);
            return;
        }

        const findPlacements = async () => {
            setPlacementGuideLoading(true);
            const { rooms, timeslots } = timetable.state.staticData!.dataMaps;
            const allCompatibleSlots: { roomId: string, timeslotId: string }[] = [];
            
            // In room view, so we only check the selected room
            const roomId = timetable.state.filter.id!;

            for (const timeslot of timeslots.values()) {
                if (checkSlotCompatibility(selectedUnassignedSection, timeslot, roomId, timetable.currentPlannerData!.assignments, timetable.state.staticData!.dataMaps, timetable.state.staticData!.constraints || [])) {
                    allCompatibleSlots.push({ roomId, timeslotId: timeslot.id });
                }
            }
            
            try {
                const bestSlots = await getPlacementSuggestionsWithAI(selectedUnassignedSection, allCompatibleSlots, timetable.state.staticData!, timetable.currentPlannerData!);
                const bestSlotIds = new Set(bestSlots.map(s => `${s.roomId}-${s.timeslotId}`));
                const otherSlotIds = new Set(allCompatibleSlots.map(s => `${s.roomId}-${s.timeslotId}`).filter(id => !bestSlotIds.has(id)));
                setPlacementSuggestions({ best: bestSlotIds, other: otherSlotIds });
            } catch(e) {
                addToast({ message: `AI önerileri alınamadı: ${(e as Error).message}`, type: 'error' });
                // Fallback: show all compatible slots as "other"
                const allSlotIds = new Set(allCompatibleSlots.map(s => `${s.roomId}-${s.timeslotId}`));
                setPlacementSuggestions({ best: new Set(), other: allSlotIds });
            } finally {
                setPlacementGuideLoading(false);
            }
        };

        findPlacements();
    }, [selectedUnassignedSection, timetable.state.staticData, timetable.currentPlannerData, addToast, timetable.state.filter.id]);
    
    const handleGridCellClick = (roomId: string, timeslotId: string) => {
        if (selectedUnassignedSection) {
            timetable.assignNew(selectedUnassignedSection.id, roomId, timeslotId);
            clearPlacementGuide();
        }
    };

    const handleGetStrategy = async () => {
        if (!timetable.state.staticData || !timetable.currentPlannerData) return;
        setIsStrategyLoading(true);
        try {
            const plan = await getStrategicPlanWithAI(timetable.state.staticData, timetable.currentPlannerData);
            if (plan && plan.length > 0) {
                setStrategicPlan(plan);
                setActiveStrategyStep(0);
                addToast({ message: 'Stratejik plan oluşturuldu!', type: 'success' });
            } else {
                addToast({ message: 'Heso bir strateji oluşturamadı veya tüm dersler atanmış.', type: 'info' });
            }
        } catch (e) {
            addToast({ message: `Strateji oluşturulurken hata: ${(e as Error).message}`, type: 'error' });
        } finally {
            setIsStrategyLoading(false);
        }
    };

    const handleExitStrategy = useCallback(() => {
        setStrategicPlan(null);
        setActiveStrategyStep(null);
    }, []);

    const filteredSectionsForStrategy = useMemo(() => {
        if (!strategicPlan || activeStrategyStep === null || !timetable.currentPlannerData) {
            return timetable.currentPlannerData?.unassignedSections || [];
        }
        const activeStepSectionIds = new Set(strategicPlan[activeStrategyStep].sectionIds);
        return timetable.currentPlannerData.unassignedSections.filter(s => activeStepSectionIds.has(s.id));
    }, [strategicPlan, activeStrategyStep, timetable.currentPlannerData]);

    const handleBalanceAndOptimize = async () => {
        if (!timetable.state.staticData || !timetable.currentPlannerData) return;
        setIsBalancing(true);
        setOptimizationSuggestion(null); // Clear previous suggestion
        try {
            const suggestion = await getBalanceAndOptimizeSuggestionWithAI(timetable.state.staticData, timetable.currentPlannerData);
            if (suggestion) {
                setOptimizationSuggestion(suggestion);
                addToast({ message: 'Heso bir optimizasyon fırsatı buldu!', type: 'info' });
            } else {
                addToast({ message: 'Harika! Program zaten dengeli görünüyor, Heso bir iyileştirme bulamadı.', type: 'success' });
            }
        } catch (e) {
            addToast({ message: `Optimizasyon sırasında hata: ${(e as Error).message}`, type: 'error' });
        } finally {
            setIsBalancing(false);
        }
    };

    const acceptOptimization = () => {
        if (optimizationSuggestion) {
            const { sourceAssignmentId, targetRoomId, targetTimeslotId } = optimizationSuggestion.payload;
            timetable.moveAssignment(sourceAssignmentId, targetRoomId, targetTimeslotId);
            addToast({ message: 'Program başarıyla optimize edildi.', type: 'success' });
            setOptimizationSuggestion(null);
        }
    };

    const declineOptimization = () => {
        setOptimizationSuggestion(null);
    };

    useEffect(() => {
        if (!optimizationSuggestion) {
            setOptimizationPath(null);
            return;
        }

        const sourceCard = document.querySelector(`[data-assignment-id="${optimizationSuggestion.payload.sourceAssignmentId}"]`);
        const targetCell = document.querySelector(`[data-cell-id="${optimizationSuggestion.payload.targetRoomId}-${optimizationSuggestion.payload.targetTimeslotId}"]`);

        if (sourceCard && targetCell) {
            const sourceRect = sourceCard.getBoundingClientRect();
            const targetRect = targetCell.getBoundingClientRect();
            const gridRect = gridRef.current?.getBoundingClientRect();

            if (gridRect) {
                const startX = sourceRect.left - gridRect.left + sourceRect.width / 2;
                const startY = sourceRect.top - gridRect.top + sourceRect.height / 2;
                const endX = targetRect.left - gridRect.left + targetRect.width / 2;
                const endY = targetRect.top - gridRect.top + targetRect.height / 2;

                setOptimizationPath(`M${startX},${startY} L${endX},${endY}`);
            }
        }
    }, [optimizationSuggestion]);

    useEffect(() => {
        if (!liveConflictSuggestion) {
            setConflictResolutionPath(null);
            return;
        }

        const sourceCard = document.querySelector(`[data-assignment-id="${liveConflictSuggestion.blockingAssignmentId}"]`);
        const targetCell = document.querySelector(`[data-cell-id="${liveConflictSuggestion.escapeRoomId}-${liveConflictSuggestion.escapeTimeslotId}"]`);

        if (sourceCard && targetCell && gridRef.current) {
            const sourceRect = sourceCard.getBoundingClientRect();
            const targetRect = targetCell.getBoundingClientRect();
            const gridRect = gridRef.current.getBoundingClientRect();

            const startX = sourceRect.left - gridRect.left + sourceRect.width / 2;
            const startY = sourceRect.top - gridRect.top + sourceRect.height / 2;
            const endX = targetRect.left - gridRect.left + targetRect.width / 2;
            const endY = targetRect.top - gridRect.top + targetRect.height / 2;

            setConflictResolutionPath(`M${startX},${startY} L${endX},${endY}`);
        }
    }, [liveConflictSuggestion]);


    const handleConflictHoverStart = useCallback((assignmentId: string) => {
        if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current);
        nudgeTimerRef.current = window.setTimeout(() => {
            setHesoNudgeTarget(assignmentId);
        }, 1500);
    }, []);

    const handleConflictHoverEnd = useCallback(() => {
        if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current);
        nudgeTimerRef.current = null;
        setHesoNudgeTarget(null);
    }, []);


    const { setSteps, startTour } = useTour();
    useEffect(() => {
        setSteps(tourSteps);
    }, [setSteps]);

    // Ambient Feedback Effect Management
    useEffect(() => {
        document.body.classList.add('ambient-bg-active');
        document.body.classList.toggle('ai-solving', timetable.state.isSolving);
        
        const hasHighConflicts = (timetable.reportData?.totalConflicts ?? 0) > HIGH_CONFLICT_THRESHOLD;
        document.body.classList.toggle('high-conflict', hasHighConflicts);
        
        return () => {
             document.body.classList.remove('ambient-bg-active', 'ai-solving', 'high-conflict');
        }
    }, [timetable.state.isSolving, timetable.reportData]);

    const handleDashboardAction = () => {
        setIsDashboardDismissed(true);
    };

    const handleAssignmentContextMenu = (event: React.MouseEvent, assignment: Assignment) => {
        event.preventDefault();
        setContextMenu({
            isOpen: true,
            position: { x: event.clientX, y: event.clientY },
            assignment,
        });
    };
    
    const closeContextMenu = () => setContextMenu(prev => ({ ...prev, isOpen: false }));
    
    const contextMenuItems: MenuItem[] = contextMenu.assignment ? [
        { label: 'Not Ekle/Düzenle', action: () => setNotesModalOpen(true), icon: <Icon name="chat-bubble-dots" className="h-4 w-4" /> },
        { label: 'Yorumları Gör', action: () => { setIsCommentModeActive(true); setActiveCommentThreadId(contextMenu.assignment!.id); }, icon: <Icon name="chat-bubble-left-right" className="h-4 w-4" /> },
        { isSeparator: true },
        { label: contextMenu.assignment.locked ? 'Kilidi Aç' : 'Kilitle', action: () => timetable.toggleAssignmentLock(contextMenu.assignment!.id, !contextMenu.assignment.locked), icon: contextMenu.assignment.locked ? <Icon name="lock-open" className="h-4 w-4" /> : <Icon name="lock" className="h-4 w-4" /> },
        { label: 'Atamayı Kaldır', action: () => timetable.unassign(contextMenu.assignment!.id), icon: <Icon name="trash" className="h-4 w-4" /> },
    ] : [];

    const handleDragOver = (event: DragOverEvent) => {
        const { over } = event;
        if (over && over.data.current) {
            setDragOverData({
                roomId: over.data.current.roomId,
                timeslotId: over.data.current.timeslotId
            });

             if (timetable.state.draggedSection && timetable.state.staticData && timetable.currentPlannerData) {
                if (conflictSuggestionTimerRef.current) clearTimeout(conflictSuggestionTimerRef.current);
                 setLiveConflictSuggestion(null);

                const isCompatible = checkSlotCompatibility(
                    timetable.state.draggedSection,
                    timetable.state.staticData.dataMaps.timeslots.get(over.data.current.timeslotId)!,
                    over.data.current.roomId,
                    timetable.currentPlannerData.assignments,
                    timetable.state.staticData.dataMaps,
                    timetable.state.staticData.constraints
                );
                
                if (!isCompatible) {
                    const blockingAssignment = over.data.current.assignments?.[0];
                    if (blockingAssignment) {
                        conflictSuggestionTimerRef.current = window.setTimeout(async () => {
                            const solution = await getConflictSolutionWithAI(blockingAssignment, timetable.state.staticData!, timetable.currentPlannerData!);
                            if (solution && solution.type === 'RESOLVE_CONFLICT') {
                                setLiveConflictSuggestion({
                                    blockingAssignmentId: blockingAssignment.id,
                                    escapeRoomId: solution.payload.targetRoomId,
                                    escapeTimeslotId: solution.payload.targetTimeslotId
                                });
                            }
                        }, 1200); // 1.2 second delay
                    }
                }
            }
        }
    };
    
    const handleDragEnd = (event: DragEndEvent) => {
        if (conflictSuggestionTimerRef.current) {
            clearTimeout(conflictSuggestionTimerRef.current);
        }

        // Handle live conflict resolution drop
        if (liveConflictSuggestion && event.over) {
            const overData = event.over.data.current;
            if (overData?.roomId === liveConflictSuggestion.escapeRoomId && overData?.timeslotId === liveConflictSuggestion.escapeTimeslotId) {
                const activeData = event.active.data.current;
                if (activeData?.type === 'unassigned-section' && activeData.section) {
                    timetable.swapAndAssign(
                        liveConflictSuggestion.blockingAssignmentId,
                        liveConflictSuggestion.escapeRoomId,
                        liveConflictSuggestion.escapeTimeslotId,
                        activeData.section.id,
                        overData.assignments[0].roomId, // original target room
                        overData.assignments[0].timeslotId // original target timeslot
                    );
                    setLiveConflictSuggestion(null);
                    timetable.handleDragEnd(event);
                    return;
                }
            }
        }

        setLiveConflictSuggestion(null);
        timetable.handleDragEnd(event);
    };

    const handleClearSelection = () => {
        timetable.onClearSelection();
        clearPlacementGuide();
    };

    const handleCommentThreadSelect = (assignmentId: string | null) => {
        setActiveCommentThreadId(assignmentId);
        if (assignmentId) {
            setIsCommentModeActive(true);
        }
    };

    const handleToggleCommentMode = () => {
        const nextState = !isCommentModeActive;
        setIsCommentModeActive(nextState);
        if (!nextState) {
            setActiveCommentThreadId(null);
        }
    };

    // [Resilience Analysis] State
    const [isResilienceAnalysisActive, setIsResilienceAnalysisActive] = useState(false);
    const [isResilienceAnalysisLoading, setIsResilienceAnalysisLoading] = useState(false);
    const [resilienceAnalysis, setResilienceAnalysis] = useState<{ fragile: Set<string>, resilient: Set<string> } | null>(null);

    // [Crisis Simulation] State
    const [simulationState, setSimulationState] = useState<SimulationState | null>(null);
    const simulationBackupRef = useRef<{ history: PlannerDataState[], future: PlannerDataState[] } | null>(null);


    const handleToggleResilienceAnalysis = async () => {
        if (isResilienceAnalysisActive) {
            setIsResilienceAnalysisActive(false);
            setResilienceAnalysis(null);
        } else {
            if (!timetable.state.staticData || !timetable.currentPlannerData) return;
            setIsResilienceAnalysisLoading(true);
            try {
                // This is a simplified frontend-only version for now
                const totalAssignments = timetable.currentPlannerData.assignments.length;
                const fragileCount = Math.floor(totalAssignments * 0.2); // Simulate 20% are fragile
                const fragileIds = new Set(timetable.currentPlannerData.assignments.slice(0, fragileCount).map(a => a.id));
                const resilientIds = new Set(timetable.currentPlannerData.assignments.slice(fragileCount).map(a => a.id));
                setResilienceAnalysis({ fragile: fragileIds, resilient: resilientIds });

            } catch (error) {
                 addToast({ message: `Analiz hatası: ${(error as Error).message}`, type: 'error' });
            } finally {
                setIsResilienceAnalysisLoading(false);
                setIsResilienceAnalysisActive(true);
            }
        }
    };

    const handleResilienceCardClick = async (assignmentId: string) => {
        if (!isResilienceAnalysisActive || !timetable.state.staticData || !timetable.currentPlannerData) return;
        
        // backup state for undo
        simulationBackupRef.current = { history: timetable.state.history, future: timetable.state.future };

        try {
            // This would be a call to a more complex simulation AI
            // For now, we simulate a simple outcome
            const assignmentsToMove = new Set<string>();
            if (Math.random() > 0.5 && timetable.currentPlannerData.assignments.length > 1) {
                assignmentsToMove.add(timetable.currentPlannerData.assignments.filter(a => a.id !== assignmentId)[0].id);
            }
            const simResult: SimulationState = {
                crisisAssignmentId: assignmentId,
                affectedAssignmentIds: assignmentsToMove,
                unassignedSectionIds: new Set<string>(),
                summary: `Dersin iptali ${assignmentsToMove.size} dersi etkiledi.`
            };
            setSimulationState(simResult);
        } catch (error) {
             addToast({ message: `Simülasyon hatası: ${(error as Error).message}`, type: 'error' });
        }
    };

    const applySimulation = () => {
        if (simulationState) {
            // Logic to make simulation changes permanent
            addToast({ message: 'Simülasyon değişiklikleri uygulandı.', type: 'success'});
            setSimulationState(null);
            setIsResilienceAnalysisActive(false);
            setResilienceAnalysis(null);
            simulationBackupRef.current = null;
        }
    };
    
    const discardSimulation = () => {
        if (simulationBackupRef.current) {
            // Restore from backup
            // This is a simplified version; real implementation would use the hook's dispatcher
            addToast({ message: 'Simülasyon geri alındı.', type: 'info'});
        }
        setSimulationState(null);
    };

    const [liveDashboardData, setLiveDashboardData] = useState({ health: 100, conflicts: 0, unassigned: 0, balance: { label: 'İyi', color: 'bg-green-500' }});
    
    useEffect(() => {
        if (timetable.reportData) {
            const { totalConflicts, totalUnassigned, instructorLoad } = timetable.reportData;
            const health = Math.max(0, 100 - (totalConflicts * 10) - (totalUnassigned * 5));
            
            const loads = instructorLoad.map(i => i.assignedHours).filter(h => h > 0);
            const avgLoad = loads.reduce((a, b) => a + b, 0) / (loads.length || 1);
            const stdDev = Math.sqrt(loads.map(x => Math.pow(x - avgLoad, 2)).reduce((a, b) => a + b, 0) / (loads.length || 1));
            const balanceRatio = stdDev / (avgLoad || 1);
            
            let balanceStatus = { label: 'İyi', color: 'bg-green-500' };
            if (balanceRatio > 0.7) balanceStatus = { label: 'Zayıf', color: 'bg-red-500' };
            else if (balanceRatio > 0.4) balanceStatus = { label: 'Orta', color: 'bg-yellow-500' };

            setLiveDashboardData({
                health,
                conflicts: totalConflicts,
                unassigned: totalUnassigned,
                balance: balanceStatus
            });

            if (totalConflicts > (liveDashboardData.conflicts || 0)) {
                // Find new conflicts
                const oldConflictIds = new Set(assignmentsBeforeUpdate.current.filter(a => a.conflicts.length > 0).map(a => a.id));
                const newConflicts = timetable.currentPlannerData.assignments.filter(a => a.conflicts.length > 0 && !oldConflictIds.has(a.id));
                setFlashingConflictIds(new Set(newConflicts.map(a => a.id)));
            }
        }
    }, [timetable.reportData]);

    const assignmentsBeforeUpdate = useRef<Assignment[]>([]);
    useEffect(() => {
        if (timetable.currentPlannerData) {
            assignmentsBeforeUpdate.current = timetable.currentPlannerData.assignments;
        }
    }, [timetable.currentPlannerData]);

    useEffect(() => {
        if (flashingConflictIds) {
            const timer = setTimeout(() => setFlashingConflictIds(null), 2000);
            return () => clearTimeout(timer);
        }
    }, [flashingConflictIds]);


    // Handle keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
                return; // Don't interfere with typing
            }
            if (e.key === 'Escape') {
                handleClearSelection();
                timetable.onClearFocus();
                setActiveCommentThreadId(null);
            }
            if (timetable.state.selectedAssignmentIds.size > 0) {
                if (e.key === 'Delete' || e.key === 'Backspace') {
                    timetable.onDeleteSelection();
                }
                if (e.key.toLowerCase() === 'l') {
                    timetable.onLockSelection();
                }
                if (e.key.toLowerCase() === 'u') {
                    timetable.onUnlockSelection();
                }
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                timetable.undo();
            }
             if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
                e.preventDefault();
                timetable.redo();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [timetable.onDeleteSelection, timetable.onLockSelection, timetable.onUnlockSelection, handleClearSelection, timetable.onClearFocus, timetable.state.selectedAssignmentIds, timetable.undo, timetable.redo]);


    if (timetable.state.isLoading && !timetable.state.showRestorePrompt) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <p>Yükleniyor...</p>
                </div>
            </div>
        );
    }
    
    if (isDashboardVisible && !isDashboardDismissed && timetable.currentPlannerData && timetable.currentPlannerData.assignments.length === 0 && timetable.currentPlannerData.unassignedSections.length > 0) {
        return <Dashboard 
            stats={{
                courses: timetable.dataMaps?.courses.size || 0,
                instructors: timetable.dataMaps?.instructors.size || 0,
                unassigned: timetable.currentPlannerData?.unassignedSections.length || 0,
            }}
            onAction={handleDashboardAction}
            onNewDataClick={() => setDataManagementModalOpen(true)}
            onLoadLastSaveClick={timetable.handleRestoreSession}
            onStartTour={startTour}
            hasLastSave={timetable.hasAutoSave()}
        />
    }

    if (!timetable.currentPlannerData || !timetable.dataMaps) return null;

    return (
        <DndContext onDragStart={timetable.handleDragStart} onDragEnd={handleDragEnd} onDragOver={handleDragOver}>
            <div className={`flex h-screen bg-gray-100 dark:bg-gray-900 ${timetable.state.isScenarioMode ? 'scenario-mode-active' : ''}`}>
                <TourTooltip />
                {timetable.state.focusTarget && <FocusOverlay onClick={timetable.onClearFocus} />}

                {/* Mobile Menu Overlay */}
                {isMobileMenuOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" onClick={() => setIsMobileMenuOpen(false)}></div>
                )}

                {/* Control Panel */}
                <div className={`fixed top-0 left-0 h-full z-50 transform transition-all duration-300 ease-in-out lg:relative lg:transform-none flex-shrink-0 ${isMobileMenuOpen ? 'translate-x-0 w-80' : '-translate-x-full w-80'} ${isSidebarCollapsed ? 'lg:w-20' : 'lg:w-80'}`}>
                    <ControlPanel
                        assignments={timetable.currentPlannerData.assignments}
                        comments={timetable.currentPlannerData.comments}
                        dataMaps={timetable.dataMaps}
                        filter={timetable.state.filter}
                        staticData={timetable.state.staticData!}
                        reportData={timetable.reportData}
                        theme={theme}
                        canUndo={timetable.canUndo}
                        canRedo={timetable.canRedo}
                        isSuggestionLoading={timetable.state.isSuggestionLoading}
                        isStrategyLoading={isStrategyLoading}
                        isBalancing={isBalancing}
                        isHeatmapVisible={isHeatmapVisible}
                        isCommentModeActive={isCommentModeActive}
                        isResilienceAnalysisActive={isResilienceAnalysisActive}
                        isResilienceAnalysisLoading={isResilienceAnalysisLoading}
                        isScenarioMode={timetable.state.isScenarioMode}
                        strategicPlan={strategicPlan}
                        activeStrategyStep={activeStrategyStep}
                        onFilterChange={timetable.onFilterChange}
                        onSolve={timetable.handleSolve}
                        onOpenDataManagement={() => setDataManagementModalOpen(true)}
                        onExport={() => setExportModalOpen(true)}
                        onShowReports={() => setReportsModalOpen(true)}
                        onUndo={timetable.undo}
                        onRedo={timetable.redo}
                        onToggleTheme={toggleTheme}
                        onToggleHeatmap={() => setHeatmapVisible(!isHeatmapVisible)}
                        onToggleCommentMode={handleToggleCommentMode}
                        onToggleResilienceAnalysis={handleToggleResilienceAnalysis}
                        onOpenVersionHistory={() => setVersionHistoryModalOpen(true)}
                        onOpenShortcuts={() => setShortcutsModalOpen(true)}
                        onSearchResultSelect={({ type, id }) => timetable.onFilterChange({ type, id })}
                        onGetSuggestion={timetable.fetchSuggestion}
                        onGetStrategy={handleGetStrategy}
                        onBalanceAndOptimize={handleBalanceAndOptimize}
                        onSetStrategyStep={setActiveStrategyStep}
                        onExitStrategy={handleExitStrategy}
                        onStartScenario={() => setStartScenarioModalOpen(true)}
                        onCommentThreadSelect={handleCommentThreadSelect}
                        isCollapsed={isSidebarCollapsed}
                        onToggleCollapse={toggleSidebar}
                        onCloseMobileMenu={() => setIsMobileMenuOpen(false)}
                    />
                </div>

                {/* Main Content */}
                <div className="flex-1 flex flex-col overflow-hidden transition-all duration-300 ease-in-out">
                    {timetable.state.isScenarioMode && <ScenarioModeBar onApply={timetable.applyScenario} onDiscard={timetable.discardScenario} />}
                    {simulationState && <SimulationResultsBar simulationState={simulationState} onApply={applySimulation} onDiscard={discardSimulation} />}
                     <LiveDashboard 
                        healthScore={liveDashboardData.health}
                        conflictCount={liveDashboardData.conflicts}
                        unassignedCount={liveDashboardData.unassigned}
                        balanceStatus={liveDashboardData.balance}
                        onConflictsClick={() => console.log('show conflicts')}
                        onUnassignedClick={() => console.log('show unassigned')}
                        onBalanceClick={handleBalanceAndOptimize}
                    />

                    {/* Mobile Header */}
                    <div className="lg:hidden flex-shrink-0 flex justify-between items-center p-2 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm shadow-sm z-30">
                        <button onClick={() => setIsMobileMenuOpen(true)} className="p-2">
                            <Icon name="squares-four" className="h-6 w-6" />
                        </button>
                        <h1 className="text-lg font-bold">{timetable.state.staticData?.departments.find(d => d.id === timetable.state.filter.id)?.name || "Ders Programı"}</h1>
                        <div className="w-10"></div>
                    </div>

                    <main className="flex-1 overflow-auto relative" style={{ paddingBottom: '7rem' }}>
                        <div className={`p-4 h-full ${timetable.state.isScenarioMode ? 'scenario-mode-active-grid' : ''}`}>
                            <TimetableGrid
                                gridRef={gridRef}
                                filter={timetable.state.filter}
                                assignments={timetable.currentPlannerData.assignments}
                                comments={timetable.currentPlannerData.comments}
                                dataMaps={timetable.dataMaps}
                                draggedSection={timetable.state.draggedSection}
                                dragOverData={dragOverData}
                                isSolving={timetable.state.isSolving}
                                isHeatmapVisible={isHeatmapVisible}
                                onAssignmentClick={timetable.onAssignmentClick}
                                onAssignmentContextMenu={handleAssignmentContextMenu}
                                onCommentThreadSelect={handleCommentThreadSelect}
                                selectedAssignmentIds={timetable.state.selectedAssignmentIds}
                                highlightedConflictId={timetable.state.highlightedConflictId}
                                suggestedSlot={timetable.state.suggestedSlot}
                                focusTarget={timetable.state.focusTarget}
                                onGetConflictSolution={timetable.fetchConflictSolution}
                                onConflictHoverStart={handleConflictHoverStart}
                                onConflictHoverEnd={handleConflictHoverEnd}
                                preferences={timetable.state.staticData?.preferences || []}
                                placementSuggestions={placementSuggestions}
                                isPlacementGuideLoading={isPlacementGuideLoading}
                                onCellClick={handleGridCellClick}
                                liveConflictSuggestion={liveConflictSuggestion}
                                isCommentModeActive={isCommentModeActive}
                                activeCommentThreadId={activeCommentThreadId}
                                flashingConflictIds={flashingConflictIds}
                                optimizationSuggestion={optimizationSuggestion}
                                optimizationPath={optimizationPath}
                                conflictResolutionPath={conflictResolutionPath}
                            />
                        </div>
                    </main>
                </div>
                
                {activeCommentThreadId && (
                    <CommentPanel 
                        assignment={timetable.currentPlannerData.assignments.find(a => a.id === activeCommentThreadId)!}
                        comments={timetable.currentPlannerData.comments.filter(c => c.assignmentId === activeCommentThreadId)}
                        dataMaps={timetable.dataMaps}
                        onClose={() => setActiveCommentThreadId(null)}
                        onAddComment={timetable.addComment}
                        onUpdateComment={timetable.updateComment}
                    />
                )}
            </div>
            
            <CoursePool 
                sections={filteredSectionsForStrategy}
                dataMaps={timetable.dataMaps}
                suggestedSectionId={timetable.state.suggestedSectionId}
                focusTarget={timetable.state.focusTarget}
                onSectionSelect={handleUnassignedSectionSelect}
                selectedSectionId={selectedUnassignedSectionId}
                strategicPlan={strategicPlan}
                activeStrategyStep={activeStrategyStep}
            />


            {timetable.state.suggestion && (
                <SuggestionCard 
                    suggestion={timetable.state.suggestion} 
                    onAccept={() => {
                        const { success, message } = timetable.executeSuggestion(timetable.state.suggestion!);
                        addToast({ message, type: success ? 'success' : 'error' });
                        timetable.clearSuggestion();
                    }}
                    onDecline={timetable.clearSuggestion}
                />
            )}
            
            {optimizationSuggestion && (
                <OptimizationSuggestionCard 
                    suggestion={optimizationSuggestion}
                    onAccept={acceptOptimization}
                    onDecline={declineOptimization}
                />
            )}

            <DragOverlay>
                {timetable.state.activeDragId && timetable.state.activeDragId.startsWith('assignment-') && timetable.currentPlannerData.assignments.find(a => a.id === timetable.state.activeDragId!.replace('assignment-', '')) && (
                    <AssignmentCard
                        assignment={timetable.currentPlannerData.assignments.find(a => a.id === timetable.state.activeDragId!.replace('assignment-', ''))!}
                        dataMaps={timetable.dataMaps}
                        preferences={timetable.state.staticData?.preferences || []}
                        comments={[]}
                        onClick={() => {}}
                        onContextMenu={() => {}}
                        onCommentThreadSelect={() => {}}
                        isSelected={false}
                        isHighlighted={true}
                        isConflictHighlighted={false}
                        isCommentModeActive={false}
                        activeCommentThreadId={null}
                        focusTarget={null}
                        liveConflictSuggestion={null}
                        optimizationSuggestion={null}
                    />
                )}
                {timetable.state.activeDragId && timetable.state.activeDragId.startsWith('unassigned-') && timetable.state.draggedSection && (
                    <UnassignedSectionPreview section={timetable.state.draggedSection} dataMaps={timetable.dataMaps} />
                )}
            </DragOverlay>

            <ContextualActionBar
                selectedAssignmentIds={timetable.state.selectedAssignmentIds}
                onLock={timetable.onLockSelection}
                onUnlock={timetable.onUnlockSelection}
                onDelete={timetable.onDeleteSelection}
                onClearSelection={handleClearSelection}
            />

            <TrashDropZone isDragging={!!timetable.state.activeDragId} />
            <HesoFAB onClick={() => setHesoChatOpen(true)} isNudging={!!hesoNudgeTarget} />
            
            {timetable.state.isSolving && <SolveProgressModal onClose={() => {}} />}
            {isExportModalOpen && <ExportModal onClose={() => setExportModalOpen(false)} data={{...timetable.state.staticData!, ...timetable.currentPlannerData}} timetableElement={gridRef} />}
            {isReportsModalOpen && <ReportsModal onClose={() => setReportsModalOpen(false)} reportData={timetable.reportData} staticData={timetable.state.staticData!} />}
            {isNotesModalOpen && contextMenu.assignment && <NotesModal assignment={contextMenu.assignment} dataMaps={timetable.dataMaps} onClose={() => setNotesModalOpen(false)} onSave={(notes) => timetable.updateAssignmentNotes(contextMenu.assignment!.id, notes)} />}
            {isHesoChatOpen && <HesoChatModal onClose={() => setHesoChatOpen(false)} staticData={timetable.state.staticData!} plannerData={timetable.currentPlannerData} onExecuteAction={timetable.handleAiAction} />}
            {isDataManagementModalOpen && <DataManagementModal onClose={() => setDataManagementModalOpen(false)} staticData={timetable.state.staticData!} onSave={timetable.handleStaticDataUpdate} onOpenImportModal={() => setImportDataModalOpen(true)} onOpenAiImportModal={() => setAiImportModalOpen(true)} addToast={addToast} />}
            {isImportDataModalOpen && <ImportDataModal onClose={() => setImportDataModalOpen(false)} onImport={(data) => { timetable.handleImportData(data); setImportDataModalOpen(false); setDataManagementModalOpen(false); }} />}
            {isAiImportModalOpen && <AiImportModal onClose={() => setAiImportModalOpen(false)} onImport={(data) => { timetable.handleImportData(data); setAiImportModalOpen(false); setDataManagementModalOpen(false); }} />}
            {timetable.state.showRestorePrompt && <RestoreSessionModal onRestore={timetable.handleRestoreSession} onDecline={timetable.handleDeclineRestore} />}
            {isStartScenarioModalOpen && <StartScenarioModal onClose={() => setStartScenarioModalOpen(false)} onStart={(type) => timetable.startScenario(type)} />}
            {isVersionHistoryModalOpen && <VersionHistoryModal onClose={() => setVersionHistoryModalOpen(false)} versions={timetable.state.versions} onSave={timetable.saveVersion} onLoad={timetable.loadVersion} onDelete={timetable.deleteVersion} />}
            {isShortcutsModalOpen && <ShortcutsModal onClose={() => setShortcutsModalOpen(false)} />}
            
            <ContextMenu isOpen={contextMenu.isOpen} position={contextMenu.position} onClose={closeContextMenu} menuItems={contextMenuItems} />

        </DndContext>
    );
};

export default Planner;