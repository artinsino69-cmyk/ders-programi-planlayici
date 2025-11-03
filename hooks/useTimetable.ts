import React, { useState, useReducer, useCallback, useEffect, useMemo, useRef } from 'react';
import { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
    TimetableStaticData, PlannerDataState, Assignment, Section, Filter, ReportData, AiAction, Course, Room, Timeslot, DataMaps, Constraint, ImportedData, TimetableData, AiSuggestion, FocusTarget, Version, Comment
} from '../types';
import { fetchMockData } from '../services/mockApi';
import { checkAllConflicts, generateUUID } from '../utils/helpers';
import { useToast } from '../contexts/ToastContext';
import { solveTimetableWithAI, getAiTimetableSuggestion, getConflictSolutionWithAI, getPatternSuggestionWithAI } from '../services/aiService';
import { generateReport } from '../utils/reportUtils';
import { useDebounce } from './useDebounce';


type EditableData = Omit<TimetableStaticData, 'dataMaps' | 'timeslots'>;

interface TimetableState {
    history: PlannerDataState[];
    future: PlannerDataState[];
    staticData: TimetableStaticData | null;
    versions: Version[];
    isLoading: boolean;
    isSolving: boolean;
    filter: Filter;
    selectedAssignmentIds: Set<string>;
    activeDragId: string | null;
    draggedSection: Section | null;
    highlightedConflictId: string | null;
    focusTarget: FocusTarget;
    isSuggestionLoading: boolean;
    suggestion: AiSuggestion | null;
    suggestedSectionId: string | null;
    suggestedSlot: { roomId: string, timeslotId: string } | null;
    showRestorePrompt: boolean;
    isScenarioMode: boolean;
    scenarioBackup: { history: PlannerDataState[], future: PlannerDataState[] } | null;
}

type Action =
    | { type: 'SET_INITIAL_DATA', payload: { staticData: TimetableStaticData, plannerData: PlannerDataState, versions: Version[] } }
    | { type: 'SET_STATE', payload: PlannerDataState }
    | { type: 'UPDATE_ASSIGNMENT_NOTES', payload: { assignmentId: string, notes: string } }
    | { type: 'UPDATE_STATIC_DATA', payload: EditableData }
    | { type: 'IMPORT_DATA', payload: ImportedData }
    | { type: 'REPLACE_STATE', payload: { staticData: TimetableStaticData, plannerData: PlannerDataState } }
    | { type: 'ADD_COMMENT', payload: Comment }
    | { type: 'UPDATE_COMMENT', payload: Comment }
    | { type: 'DELETE_COMMENT', payload: string }
    | { type: 'UNDO' }
    | { type: 'REDO' }
    | { type: 'SET_FILTER', payload: Filter }
    | { type: 'HANDLE_SELECTION', payload: { id: string, isMultiSelect: boolean } }
    | { type: 'CLEAR_SELECTION' }
    | { type: 'SET_DRAG_ID', payload: string | null }
    | { type: 'SET_DRAGGED_SECTION', payload: Section | null }
    | { type: 'SET_LOADING', payload: boolean }
    | { type: 'SET_SOLVING', payload: boolean }
    | { type: 'HIGHLIGHT_CONFLICT', payload: string | null }
    | { type: 'SET_FOCUS', payload: FocusTarget }
    | { type: 'SET_SUGGESTION_LOADING', payload: boolean }
    | { type: 'SET_SUGGESTION', payload: AiSuggestion | null }
    | { type: 'SHOW_RESTORE_PROMPT', payload: boolean }
    | { type: 'START_SCENARIO', payload: 'copy' | 'blank' }
    | { type: 'DISCARD_SCENARIO' }
    | { type: 'APPLY_SCENARIO' }
    | { type: 'SAVE_VERSION', payload: { description: string } }
    | { type: 'LOAD_VERSION', payload: { versionId: string } }
    | { type: 'DELETE_VERSION', payload: { versionId: string } };


const timetableReducer = (state: TimetableState, action: Action): TimetableState => {
    const currentPlannerData = state.history[state.history.length - 1];

    switch (action.type) {
        case 'SET_INITIAL_DATA':
            return {
                ...state,
                staticData: action.payload.staticData,
                history: [action.payload.plannerData],
                versions: action.payload.versions,
                isLoading: false,
            };
        case 'SET_STATE':
            if (JSON.stringify(currentPlannerData) === JSON.stringify(action.payload)) {
                return state; // No change
            }
            return {
                ...state,
                history: [...state.history, action.payload],
                future: [], // Clear future on new action
            };
         case 'UPDATE_ASSIGNMENT_NOTES': {
            if (!currentPlannerData) return state;
            const newAssignments = currentPlannerData.assignments.map(a =>
                a.id === action.payload.assignmentId ? { ...a, notes: action.payload.notes } : a
            );
             const newPlannerData = { ...currentPlannerData, assignments: newAssignments };
             return {
                ...state,
                history: [...state.history, newPlannerData],
                future: [],
            };
        }
        case 'UPDATE_STATIC_DATA': {
            const newStaticDataPartial = action.payload;
            const oldStaticData = state.staticData;
            if (!oldStaticData) return state;

            // Rebuild dataMaps
            const dataMaps: DataMaps = {
                departments: new Map(newStaticDataPartial.departments.map(i => [i.id, i])),
                courses: new Map(newStaticDataPartial.courses.map(i => [i.id, i])),
                instructors: new Map(newStaticDataPartial.instructors.map(i => [i.id, i])),
                rooms: new Map(newStaticDataPartial.rooms.map(i => [i.id, i])),
                sections: new Map(newStaticDataPartial.sections.map(i => [i.id, i])),
                studentGroups: new Map(newStaticDataPartial.studentGroups.map(i => [i.id, i])),
                timeslots: oldStaticData.dataMaps.timeslots, // timeslots are not editable
            };

            const newStaticData: TimetableStaticData = {
                ...oldStaticData,
                ...newStaticDataPartial,
                dataMaps,
            };

            // Data integrity cleanup
            const validSectionIds = new Set(newStaticData.sections.map(s => s.id));
            const validRoomIds = new Set(newStaticData.rooms.map(r => r.id));
            const validTimeslotIds = new Set(Array.from(newStaticData.dataMaps.timeslots.keys()));
            const validCourseIds = new Set(newStaticData.courses.map(c => c.id));
            const validInstructorIds = new Set(newStaticData.instructors.map(i => i.id));
            const validStudentGroupIds = new Set(newStaticData.studentGroups.map(sg => sg.id));

            // Filter sections to ensure they belong to valid courses/instructors/groups
            newStaticData.sections = newStaticData.sections.map(s => ({
                ...s,
                studentGroupId: s.studentGroupId && validStudentGroupIds.has(s.studentGroupId) ? s.studentGroupId : undefined,
            })).filter(s =>
                validCourseIds.has(s.courseId) && validInstructorIds.has(s.instructorId)
            );
            
            const currentAssignments = state.history[state.history.length - 1].assignments;

            const filteredAssignments = currentAssignments.filter(a =>
                validSectionIds.has(a.sectionId) &&
                validRoomIds.has(a.roomId) &&
                validTimeslotIds.has(a.timeslotId)
            );

            // Re-check conflicts
            const assignmentsWithConflicts = checkAllConflicts(filteredAssignments, newStaticData.dataMaps, newStaticData.constraints);

            // Find sections that are not part of any assignment and move them to unassigned
            const assignedSectionIds = new Set(filteredAssignments.map(a => a.sectionId));
            const allSections = newStaticData.sections;
            const newUnassignedSections = allSections.filter(s => !assignedSectionIds.has(s.id));
            
            const newPlannerData: PlannerDataState = {
                assignments: assignmentsWithConflicts,
                unassignedSections: newUnassignedSections,
                comments: [], // Comments are cleared on major data updates for simplicity
            };
            
            // Replace the entire history for this action, as it's a major data reset
            return {
                ...state,
                staticData: newStaticData,
                history: [newPlannerData],
                future: [],
                selectedAssignmentIds: new Set<string>(), // Clear selection after major data change
            };
        }
        case 'IMPORT_DATA': {
            const importedData = action.payload;
            const oldStaticData = state.staticData;
            if (!oldStaticData) return state;

            const newStaticData: TimetableStaticData = {
                ...oldStaticData,
                departments: importedData.departments || [],
                instructors: importedData.instructors || [],
                rooms: importedData.rooms || [],
                courses: importedData.courses || [],
                sections: importedData.sections || [],
                studentGroups: importedData.studentGroups || [],
                constraints: importedData.constraints || [],
                preferences: importedData.preferences || [],
                dataMaps: {
                    departments: new Map((importedData.departments || []).map(i => [i.id, i])),
                    courses: new Map((importedData.courses || []).map(i => [i.id, i])),
                    instructors: new Map((importedData.instructors || []).map(i => [i.id, i])),
                    rooms: new Map((importedData.rooms || []).map(i => [i.id, i])),
                    sections: new Map((importedData.sections || []).map(i => [i.id, i])),
                    studentGroups: new Map((importedData.studentGroups || []).map(i => [i.id, i])),
                    timeslots: oldStaticData.dataMaps.timeslots,
                },
            };

            const newPlannerData: PlannerDataState = {
                assignments: [], // Clear all assignments on import
                unassignedSections: newStaticData.sections,
                comments: [], // Clear comments on import
            };

            return {
                ...state,
                staticData: newStaticData,
                history: [newPlannerData],
                future: [],
                selectedAssignmentIds: new Set<string>(),
            };
        }
         case 'REPLACE_STATE':
            return {
                ...state,
                staticData: action.payload.staticData,
                history: [action.payload.plannerData],
                future: [],
                selectedAssignmentIds: new Set<string>(),
                isLoading: false,
            };
        case 'ADD_COMMENT': {
            if (!currentPlannerData) return state;
            const newPlannerData = {
                ...currentPlannerData,
                comments: [...currentPlannerData.comments, action.payload]
            };
            return { ...state, history: [...state.history, newPlannerData], future: [] };
        }
        case 'UPDATE_COMMENT': {
            if (!currentPlannerData) return state;
            const newPlannerData = {
                ...currentPlannerData,
                comments: currentPlannerData.comments.map(c => c.id === action.payload.id ? action.payload : c)
            };
            return { ...state, history: [...state.history, newPlannerData], future: [] };
        }
        case 'DELETE_COMMENT': {
            if (!currentPlannerData) return state;
            const newPlannerData = {
                ...currentPlannerData,
                comments: currentPlannerData.comments.filter(c => c.id !== action.payload)
            };
            return { ...state, history: [...state.history, newPlannerData], future: [] };
        }
        case 'UNDO':
            if (state.history.length > 1) {
                const previous = state.history[state.history.length - 1];
                const newHistory = state.history.slice(0, state.history.length - 1);
                return { ...state, history: newHistory, future: [previous, ...state.future] };
            }
            return state;
        case 'REDO':
            if (state.future.length > 0) {
                const next = state.future[0];
                const newFuture = state.future.slice(1);
                return { ...state, history: [...state.history, next], future: newFuture };
            }
            return state;
        case 'SET_FILTER':
            return { ...state, filter: action.payload };
        case 'HANDLE_SELECTION': {
            const { id, isMultiSelect } = action.payload;
            const currentSelection = state.selectedAssignmentIds;

            if (isMultiSelect) {
                const newSelection = new Set<string>(currentSelection);
                if (newSelection.has(id)) {
                    newSelection.delete(id);
                } else {
                    newSelection.add(id);
                }
                return { ...state, selectedAssignmentIds: newSelection, highlightedConflictId: null, focusTarget: null };
            } else {
                // Single click logic
                if (currentSelection.has(id) && currentSelection.size === 1) {
                    // If clicking the only selected item, deselect it.
                    return { ...state, selectedAssignmentIds: new Set<string>(), highlightedConflictId: null };
                } else {
                    // Otherwise, select only this item.
                    return { ...state, selectedAssignmentIds: new Set([id]), highlightedConflictId: null, focusTarget: null };
                }
            }
        }
        case 'CLEAR_SELECTION':
            return { ...state, selectedAssignmentIds: new Set<string>(), highlightedConflictId: null, focusTarget: null };
        case 'SET_DRAG_ID':
            return { ...state, activeDragId: action.payload };
        case 'SET_DRAGGED_SECTION':
            return { ...state, draggedSection: action.payload };
        case 'SET_LOADING':
            return { ...state, isLoading: action.payload };
        case 'SET_SOLVING':
            return { ...state, isSolving: action.payload };
        case 'HIGHLIGHT_CONFLICT':
            return { ...state, highlightedConflictId: action.payload };
        case 'SET_FOCUS':
            return { ...state, focusTarget: action.payload, selectedAssignmentIds: new Set() };
        case 'SET_SUGGESTION_LOADING':
            return { ...state, isSuggestionLoading: action.payload };
        case 'SET_SUGGESTION':
            const suggestion = action.payload;
            return {
                ...state,
                suggestion,
                suggestedSectionId: suggestion?.payload.sectionId ?? null,
                suggestedSlot: suggestion ? { roomId: suggestion.payload.targetRoomId, timeslotId: suggestion.payload.targetTimeslotId } : null
            };
        case 'SHOW_RESTORE_PROMPT':
            return { ...state, showRestorePrompt: action.payload };
        case 'START_SCENARIO': {
            if (state.isScenarioMode) return state; // Already in scenario mode
            const backup = { history: state.history, future: state.future };
            let scenarioStart: PlannerDataState;

            if (action.payload === 'copy') {
                scenarioStart = JSON.parse(JSON.stringify(currentPlannerData));
            } else { // 'blank'
                scenarioStart = {
                    assignments: [],
                    unassignedSections: state.staticData?.sections || [],
                    comments: [],
                };
            }
            return {
                ...state,
                isScenarioMode: true,
                scenarioBackup: backup,
                history: [scenarioStart],
                future: [],
                selectedAssignmentIds: new Set(),
                focusTarget: null,
            };
        }
        case 'DISCARD_SCENARIO': {
            if (!state.isScenarioMode || !state.scenarioBackup) return state;
            return {
                ...state,
                isScenarioMode: false,
                history: state.scenarioBackup.history,
                future: state.scenarioBackup.future,
                scenarioBackup: null,
            };
        }
        case 'APPLY_SCENARIO': {
            if (!state.isScenarioMode) return state;
            return {
                ...state,
                isScenarioMode: false,
                scenarioBackup: null, // Keep the current state, just exit the mode
            };
        }
        case 'SAVE_VERSION': {
            if (!state.staticData) return state;
            const newVersion: Version = {
                id: generateUUID(),
                timestamp: Date.now(),
                description: action.payload.description,
                plannerState: currentPlannerData,
                staticDataState: state.staticData,
            };
            return { ...state, versions: [newVersion, ...state.versions] };
        }
        case 'LOAD_VERSION': {
            const versionToLoad = state.versions.find(v => v.id === action.payload.versionId);
            if (!versionToLoad) return state;
            return {
                ...state,
                staticData: versionToLoad.staticDataState,
                history: [versionToLoad.plannerState],
                future: [],
                selectedAssignmentIds: new Set(),
            };
        }
        case 'DELETE_VERSION': {
            return {
                ...state,
                versions: state.versions.filter(v => v.id !== action.payload.versionId)
            };
        }
        default:
            return state;
    }
};

const AUTOSAVE_KEY = 'autosave_timetable';
const VERSIONS_KEY = 'timetable_versions';

export const useTimetable = () => {
    const { addToast } = useToast();

    const [state, dispatch] = useReducer(timetableReducer, {
        history: [],
        future: [],
        staticData: null,
        versions: [],
        isLoading: true,
        isSolving: false,
        filter: { type: 'none', id: null },
        selectedAssignmentIds: new Set<string>(),
        activeDragId: null,
        draggedSection: null,
        highlightedConflictId: null,
        focusTarget: null,
        isSuggestionLoading: false,
        suggestion: null,
        suggestedSectionId: null,
        suggestedSlot: null,
        showRestorePrompt: false,
        isScenarioMode: false,
        scenarioBackup: null,
    });

    const currentPlannerData = state.history[state.history.length - 1];
    const debouncedState = useDebounce({ staticData: state.staticData, plannerData: currentPlannerData }, 1500);

    const isDefaultFilterSet = useRef(false);
    useEffect(() => {
        if (state.staticData && !isDefaultFilterSet.current) {
            if (state.staticData.rooms && state.staticData.rooms.length > 0) {
                dispatch({ type: 'SET_FILTER', payload: { type: 'room', id: state.staticData.rooms[0].id } });
                isDefaultFilterSet.current = true;
            }
        }
    }, [state.staticData]);

    // Initial load logic
    useEffect(() => {
        const savedVersionsString = localStorage.getItem(VERSIONS_KEY);
        const versions: Version[] = savedVersionsString ? JSON.parse(savedVersionsString) : [];

        if (state.isScenarioMode) return;
        
        const savedData = localStorage.getItem(AUTOSAVE_KEY);
        if (savedData) {
            dispatch({ type: 'SHOW_RESTORE_PROMPT', payload: true });
        } else {
            fetchMockData().then(({ staticData, plannerData }) => {
                const assignmentsWithConflicts = checkAllConflicts(plannerData.assignments, staticData.dataMaps, staticData.constraints);
                dispatch({ type: 'SET_INITIAL_DATA', payload: { staticData, plannerData: { ...plannerData, assignments: assignmentsWithConflicts }, versions } });
            });
        }
    }, []);
    
    // Auto-save logic
    useEffect(() => {
        if (debouncedState.staticData && debouncedState.plannerData && !state.isLoading && !state.showRestorePrompt && !state.isScenarioMode) {
            const dataToSave: TimetableData = {
                ...debouncedState.staticData,
                ...debouncedState.plannerData,
            };
            localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(dataToSave));
        }
    }, [debouncedState, state.isLoading, state.showRestorePrompt, state.isScenarioMode]);
    
    // Version history save logic
    useEffect(() => {
        if (!state.isLoading) {
             localStorage.setItem(VERSIONS_KEY, JSON.stringify(state.versions));
        }
    }, [state.versions, state.isLoading]);

    const hasAutoSave = useCallback(() => {
        return localStorage.getItem(AUTOSAVE_KEY) !== null;
    }, []);

    const loadSchedule = useCallback((data: TimetableData, showToast = true) => {
        const { assignments, unassignedSections, comments, ...staticDataRest } = data;
        
        const staticData: TimetableStaticData = {
            ...staticDataRest,
            dataMaps: {
                departments: new Map(staticDataRest.departments.map(i => [i.id, i])),
                instructors: new Map(staticDataRest.instructors.map(i => [i.id, i])),
                rooms: new Map(staticDataRest.rooms.map(i => [i.id, i])),
                courses: new Map(staticDataRest.courses.map(i => [i.id, i])),
                sections: new Map(staticDataRest.sections.map(i => [i.id, i])),
                studentGroups: new Map(staticDataRest.studentGroups.map(i => [i.id, i])),
                timeslots: new Map(staticDataRest.timeslots.map(i => [i.id, i])),
            }
        };
        const assignmentsWithConflicts = checkAllConflicts(assignments, staticData.dataMaps, staticData.constraints);
        const plannerData: PlannerDataState = { assignments: assignmentsWithConflicts, unassignedSections, comments: comments || [] };

        dispatch({ type: 'REPLACE_STATE', payload: { staticData, plannerData } });
        localStorage.removeItem(AUTOSAVE_KEY);
        if (showToast) {
            addToast({ message: 'Program başarıyla yüklendi.', type: 'success' });
        }
    }, [addToast]);

    const handleRestoreSession = useCallback(() => {
        const savedDataString = localStorage.getItem(AUTOSAVE_KEY);
        if (savedDataString) {
            try {
                const savedData = JSON.parse(savedDataString) as TimetableData;
                loadSchedule(savedData, false);
                addToast({ message: 'Önceki oturumunuz geri yüklendi.', type: 'success' });
            } catch (error) {
                 addToast({ message: 'Oturum geri yüklenemedi, yeni bir program başlatılıyor.', type: 'error' });
                 fetchMockData().then(({ staticData, plannerData }) => {
                    const assignmentsWithConflicts = checkAllConflicts(plannerData.assignments, staticData.dataMaps, staticData.constraints);
                    dispatch({ type: 'SET_INITIAL_DATA', payload: { staticData, plannerData: { ...plannerData, assignments: assignmentsWithConflicts }, versions: state.versions } });
                });
            } finally {
                localStorage.removeItem(AUTOSAVE_KEY);
                dispatch({ type: 'SHOW_RESTORE_PROMPT', payload: false });
            }
        }
    }, [state.versions, loadSchedule, addToast]);
    
    const handleDeclineRestore = useCallback(() => {
        const savedVersionsString = localStorage.getItem(VERSIONS_KEY);
        const versions: Version[] = savedVersionsString ? JSON.parse(savedVersionsString) : [];
        localStorage.removeItem(AUTOSAVE_KEY);
        dispatch({ type: 'SHOW_RESTORE_PROMPT', payload: false });
        fetchMockData().then(({ staticData, plannerData }) => {
            const assignmentsWithConflicts = checkAllConflicts(plannerData.assignments, staticData.dataMaps, staticData.constraints);
            dispatch({ type: 'SET_INITIAL_DATA', payload: { staticData, plannerData: { ...plannerData, assignments: assignmentsWithConflicts }, versions } });
        });
    }, []);

    const updatePlannerData = useCallback((newData: PlannerDataState, newAssignmentForPattern?: Assignment) => {
        if (state.staticData) {
            const assignmentsWithConflicts = checkAllConflicts(newData.assignments, state.staticData.dataMaps, state.staticData.constraints);
            const finalData = { ...newData, assignments: assignmentsWithConflicts };
            dispatch({ type: 'SET_STATE', payload: finalData });
            
            // Proactive AI suggestion
            if (newAssignmentForPattern && !state.isScenarioMode) { // No suggestions in scenario mode
                 getPatternSuggestionWithAI(newAssignmentForPattern, state.staticData, finalData).then(suggestion => {
                     if(suggestion) dispatch({ type: 'SET_SUGGESTION', payload: suggestion });
                 });
            }
        }
    }, [state.staticData, state.isScenarioMode]);

    const updateAssignmentNotes = useCallback((assignmentId: string, notes: string) => {
        dispatch({ type: 'UPDATE_ASSIGNMENT_NOTES', payload: { assignmentId, notes } });
        addToast({ message: 'Not güncellendi.', type: 'success' });
    }, [addToast]);

    const handleDragStart = useCallback((event: DragStartEvent) => {
        dispatch({ type: 'SET_DRAG_ID', payload: event.active.id as string });
        if (event.active.data.current?.type === 'unassigned-section') {
            dispatch({ type: 'SET_DRAGGED_SECTION', payload: event.active.data.current.section as Section });
        }
    }, []);
    
    const moveAssignment = useCallback((assignmentId: string, newRoomId: string, newTimeslotId: string) => {
        if (!currentPlannerData) return;
        let movedAssignment: Assignment | undefined;
        const newAssignments = currentPlannerData.assignments.map(a => {
            if (a.id === assignmentId) {
                movedAssignment = { ...a, roomId: newRoomId, timeslotId: newTimeslotId };
                return movedAssignment;
            }
            return a;
        });
        updatePlannerData({ ...currentPlannerData, assignments: newAssignments }, movedAssignment);
    }, [currentPlannerData, updatePlannerData]);

    const assignNew = useCallback((sectionId: string, roomId: string, timeslotId: string) => {
        if (!currentPlannerData) return;
        const newAssignment: Assignment = {
            id: generateUUID(),
            sectionId,
            roomId,
            timeslotId,
            locked: false,
            conflicts: [],
        };
        const newAssignments = [...currentPlannerData.assignments, newAssignment];
        const newUnassigned = currentPlannerData.unassignedSections.filter(s => s.id !== sectionId);
        updatePlannerData({ ...currentPlannerData, assignments: newAssignments, unassignedSections: newUnassigned }, newAssignment);
    }, [currentPlannerData, updatePlannerData]);

    const swapAndAssign = useCallback((
        blockingAssignmentId: string,
        escapeRoomId: string,
        escapeTimeslotId: string,
        newSectionId: string,
        targetRoomId: string,
        targetTimeslotId: string
    ) => {
        if (!currentPlannerData) return;
        
        // 1. Create the new assignment
        const newAssignment: Assignment = {
            id: generateUUID(),
            sectionId: newSectionId,
            roomId: targetRoomId,
            timeslotId: targetTimeslotId,
            locked: false,
            conflicts: [],
        };
        
        // 2. Move the blocking assignment
        const assignmentsAfterMove = currentPlannerData.assignments.map(a => 
            a.id === blockingAssignmentId 
                ? { ...a, roomId: escapeRoomId, timeslotId: escapeTimeslotId } 
                : a
        );

        // 3. Combine and update state
        const finalAssignments = [...assignmentsAfterMove, newAssignment];
        const newUnassigned = currentPlannerData.unassignedSections.filter(s => s.id !== newSectionId);
        
        updatePlannerData({ ...currentPlannerData, assignments: finalAssignments, unassignedSections: newUnassigned });
        addToast({ message: 'Çakışma akıllıca çözüldü!', type: 'success' });
    }, [currentPlannerData, updatePlannerData, addToast]);

    const unassign = useCallback((assignmentId: string) => {
        if (!currentPlannerData || !state.staticData) return;
        const assignment = currentPlannerData.assignments.find(a => a.id === assignmentId);
        const section = state.staticData.sections.find(s => s.id === assignment?.sectionId);
        if (assignment && section) {
            const newAssignments = currentPlannerData.assignments.filter(a => a.id !== assignmentId);
            const newUnassigned = [...currentPlannerData.unassignedSections, section];
            updatePlannerData({ ...currentPlannerData, assignments: newAssignments, unassignedSections: newUnassigned });
            addToast({ message: 'Atama kaldırıldı.', type: 'info' });
        }
    }, [currentPlannerData, state.staticData, updatePlannerData, addToast]);

    const handleDragEnd = useCallback((event: DragEndEvent) => {
        dispatch({ type: 'SET_DRAG_ID', payload: null });
        dispatch({ type: 'SET_DRAGGED_SECTION', payload: null });
        const { active, over } = event;
        if (!over) return;
        
        const isTrash = over.id === 'trash-zone';
        const activeDataType = active.data.current?.type;
        
        if (isTrash && activeDataType === 'assignment') {
            const assignment = active.data.current?.assignment as Assignment;
            unassign(assignment.id);
            return;
        }

        const targetRoomId = over.data.current?.roomId;
        const targetTimeslotId = over.data.current?.timeslotId;
        if (!targetRoomId || !targetTimeslotId) return;

        if (activeDataType === 'assignment') {
            const assignment = active.data.current?.assignment as Assignment;
            if (assignment.roomId !== targetRoomId || assignment.timeslotId !== targetTimeslotId) {
                moveAssignment(assignment.id, targetRoomId, targetTimeslotId);
            }
        } else if (activeDataType === 'unassigned-section') {
            const section = active.data.current?.section as Section;
            assignNew(section.id, targetRoomId, targetTimeslotId);
        }
    }, [assignNew, moveAssignment, unassign]);
    
    const toggleAssignmentsLock = useCallback((ids: Set<string>, lock: boolean) => {
        if (!currentPlannerData) return;
        const newAssignments = currentPlannerData.assignments.map(a => 
            ids.has(a.id) ? { ...a, locked: lock } : a
        );
        updatePlannerData({ ...currentPlannerData, assignments: newAssignments });
        addToast({ message: `${ids.size} ders ${lock ? 'kilitlendi' : 'kilidi açıldı'}.`, type: 'info' });
        dispatch({ type: 'CLEAR_SELECTION' });
    }, [currentPlannerData, updatePlannerData, addToast]);
    
    const unassignMultiple = useCallback((ids: Set<string>) => {
        if (!currentPlannerData || !state.staticData) return;
        const assignmentsToUnassign = currentPlannerData.assignments.filter(a => ids.has(a.id));
        const sectionsToMove = state.staticData.sections.filter(s => 
            assignmentsToUnassign.some(a => a.sectionId === s.id)
        ) || [];

        const newAssignments = currentPlannerData.assignments.filter(a => !ids.has(a.id));
        const newUnassigned = [...currentPlannerData.unassignedSections, ...sectionsToMove];
        
        updatePlannerData({ ...currentPlannerData, assignments: newAssignments, unassignedSections: newUnassigned });
        addToast({ message: `${ids.size} atama kaldırıldı.`, type: 'info' });
        dispatch({ type: 'CLEAR_SELECTION' });
    }, [currentPlannerData, state.staticData, updatePlannerData, addToast]);


    const handleSolve = async () => {
        if (!state.staticData || !currentPlannerData) return;
        dispatch({ type: 'SET_SOLVING', payload: true });
        try {
            const solution = await solveTimetableWithAI(state.staticData, currentPlannerData);
            const lockedAssignments = currentPlannerData.assignments.filter(a => a.locked);
            
            const newAssignmentsFromAI = solution.assignments.map(s => ({
                id: generateUUID(),
                sectionId: s.sectionId,
                roomId: s.roomId,
                timeslotId: s.timeslotId,
                locked: false,
                conflicts: [],
            }));

            const newUnassignedSections = state.staticData.sections.filter(s => 
                solution.unassignedSectionIds.includes(s.id)
            );
            
            updatePlannerData({
                ...currentPlannerData,
                assignments: [...lockedAssignments, ...newAssignmentsFromAI],
                unassignedSections: newUnassignedSections,
            });
            dispatch({ type: 'SAVE_VERSION', payload: { description: 'AI Çözümü Sonrası' } });
            addToast({ message: 'AI çözümü başarıyla uygulandı ve yeni bir sürüm kaydedildi!', type: 'success' });
        } catch (error) {
            console.error(error);
            addToast({ message: `AI çözümü sırasında bir hata oluştu: ${(error as Error).message}`, type: 'error' });
        } finally {
            dispatch({ type: 'SET_SOLVING', payload: false });
        }
    };

    const handleAiAction = useCallback((action: AiAction): { success: boolean; message: string } => {
        if (!state.staticData || !currentPlannerData) {
            return { success: false, message: 'Veri yüklenemediği için işlem yapılamadı.' };
        }
    
        const { dataMaps } = state.staticData;
        const { courseCode } = action.payload;
    
        const course = (Array.from(dataMaps.courses.values()) as Course[]).find((c) => c.code.toLowerCase() === courseCode.toLowerCase());
        if (!course) {
            return { success: false, message: `${courseCode} kodlu ders bulunamadı.` };
        }
    
        const courseSections = (Array.from(dataMaps.sections.values()) as Section[]).filter((s) => s.courseId === course.id);
        if (courseSections.length === 0) {
            return { success: false, message: `${courseCode} dersine ait şube bulunamadı.` };
        }
    
        const assignmentsToUpdate = currentPlannerData.assignments.filter(a => courseSections.some(s => s.id === a.sectionId));
        if (assignmentsToUpdate.length === 0 && action.actionType !== 'MOVE_ASSIGNMENT') { // Move could be from unassigned, though not implemented yet. For now, it requires an assignment.
            return { success: false, message: `${courseCode} dersi için yapılmış bir atama bulunamadı.` };
        }
        const assignmentIds = new Set(assignmentsToUpdate.map(a => a.id));
    
        switch (action.actionType) {
            case 'MOVE_ASSIGNMENT': {
                if (assignmentsToUpdate.length === 0) {
                     return { success: false, message: `${courseCode} dersi için yapılmış bir atama bulunamadı.` };
                }
                const { targetRoomName, targetDay, targetStartHour } = action.payload;
                if (!targetRoomName || !targetDay || targetStartHour === undefined) {
                    return { success: false, message: 'Taşıma işlemi için hedef oda, gün ve saat belirtilmelidir.' };
                }
    
                const targetRoom = (Array.from(dataMaps.rooms.values()) as Room[]).find((r) => r.name.toLowerCase() === targetRoomName.toLowerCase());
                if (!targetRoom) {
                    return { success: false, message: `'${targetRoomName}' adlı oda bulunamadı.` };
                }
    
                const targetTimeslot = (Array.from(dataMaps.timeslots.values()) as Timeslot[]).find(
                    (ts) => ts.dayOfWeek === targetDay && ts.startMin === targetStartHour * 60
                );
                if (!targetTimeslot) {
                    return { success: false, message: `${targetDay} günü saat ${targetStartHour}:00 için uygun bir zaman dilimi bulunamadı.` };
                }
                
                const assignmentToMove = assignmentsToUpdate[0];
                moveAssignment(assignmentToMove.id, targetRoom.id, targetTimeslot.id);
                return { success: true, message: `Tamamdır, ${course.code} dersini ${targetRoom.name} odasına, ${targetDay} ${targetStartHour}:00 saatine taşıdım.` };
            }
    
            case 'UNASSIGN_ASSIGNMENT': {
                unassignMultiple(assignmentIds);
                return { success: true, message: `Elbette, ${course.code} dersinin atamasını kaldırdım.` };
            }
    
            case 'LOCK_ASSIGNMENT': {
                toggleAssignmentsLock(assignmentIds, true);
                return { success: true, message: `${course.code} dersini kilitledim.` };
            }
    
            case 'UNLOCK_ASSIGNMENT': {
                toggleAssignmentsLock(assignmentIds, false);
                return { success: true, message: `${course.code} dersinin kilidini açtım.` };
            }
    
            default:
                return { success: false, message: 'Bilinmeyen bir eylem türü.' };
        }
    }, [state.staticData, currentPlannerData, moveAssignment, unassignMultiple, toggleAssignmentsLock]);
    
    const executeSuggestion = useCallback((suggestion: AiSuggestion): { success: boolean, message: string } => {
        if (!currentPlannerData) return { success: false, message: 'İşlem yapılamadı.' };
        const { type, payload } = suggestion;
        switch (type) {
            case 'PLACE_UNASSIGNED':
                assignNew(payload.sectionId, payload.targetRoomId, payload.targetTimeslotId);
                return { success: true, message: 'Öneri uygulandı: Ders atandı.' };
            case 'OPTIMIZE_ROOM_CAPACITY':
            case 'RESOLVE_CONFLICT':
                if (payload.currentAssignmentId) {
                    moveAssignment(payload.currentAssignmentId, payload.targetRoomId, payload.targetTimeslotId);
                    const message = type === 'RESOLVE_CONFLICT' 
                        ? 'Çakışma çözüldü: Ders taşındı.' 
                        : 'Öneri uygulandı: Ders daha uygun bir odaya taşındı.';
                    return { success: true, message };
                }
                return { success: false, message: 'Taşınacak ders bulunamadı.' };
            default:
                return { success: false, message: 'Bilinmeyen öneri türü.' };
        }
    }, [currentPlannerData, assignNew, moveAssignment]);

    const reportData = useMemo<ReportData | null>(() => {
        if (state.staticData && currentPlannerData) {
            return generateReport(state.staticData, currentPlannerData);
        }
        return null;
    }, [state.staticData, currentPlannerData]);

    const handleStaticDataUpdate = useCallback((newData: EditableData) => {
        dispatch({ type: 'UPDATE_STATIC_DATA', payload: newData });
        addToast({ message: 'Veri başarıyla güncellendi.', type: 'success' });
    }, [addToast]);
    
    const handleImportData = useCallback((importedData: ImportedData) => {
        dispatch({ type: 'IMPORT_DATA', payload: importedData });
        addToast({ message: 'Veriler başarıyla içe aktarıldı ve program sıfırlandı.', type: 'success' });
    }, [addToast]);
    
    const fetchSuggestion = useCallback(async () => {
        if (!state.staticData || !currentPlannerData) return;
        dispatch({ type: 'SET_SUGGESTION_LOADING', payload: true });
        dispatch({ type: 'SET_SUGGESTION', payload: null });
        try {
            const result = await getAiTimetableSuggestion(state.staticData, currentPlannerData);
            if (result) {
                dispatch({ type: 'SET_SUGGESTION', payload: result });
            } else {
                addToast({ message: 'Harika bir iş çıkarmışsın, Heso iyileştirme için bir öneri bulamadı!', type: 'success' });
            }
        } catch (error) {
            addToast({ message: `Öneri alınırken hata: ${(error as Error).message}`, type: 'error' });
        } finally {
            dispatch({ type: 'SET_SUGGESTION_LOADING', payload: false });
        }
    }, [state.staticData, currentPlannerData, addToast]);
    
    const fetchConflictSolution = useCallback(async (assignmentId: string) => {
        if (!state.staticData || !currentPlannerData) return;
        
        const assignment = currentPlannerData.assignments.find(a => a.id === assignmentId);
        if (!assignment) {
            addToast({ message: 'Öneri alınacak atama bulunamadı.', type: 'error' });
            return;
        }

        dispatch({ type: 'SET_SUGGESTION_LOADING', payload: true });
        dispatch({ type: 'SET_SUGGESTION', payload: null });
        try {
            const result = await getConflictSolutionWithAI(assignment, state.staticData, currentPlannerData);
            if (result) {
                dispatch({ type: 'SET_SUGGESTION', payload: result });
            } else {
                addToast({ message: 'Heso bu çakışma için bir çözüm bulamadı.', type: 'info' });
            }
        } catch (error) {
            addToast({ message: `Çözüm önerisi alınırken hata: ${(error as Error).message}`, type: 'error' });
        } finally {
            dispatch({ type: 'SET_SUGGESTION_LOADING', payload: false });
        }
    }, [state.staticData, currentPlannerData, addToast]);

    const clearSuggestion = useCallback(() => {
        dispatch({ type: 'SET_SUGGESTION', payload: null });
    }, []);

    const startScenario = useCallback((type: 'copy' | 'blank') => dispatch({ type: 'START_SCENARIO', payload: type }), []);
    const discardScenario = useCallback(() => dispatch({ type: 'DISCARD_SCENARIO' }), []);
    const applyScenario = useCallback(() => {
        dispatch({ type: 'APPLY_SCENARIO' });
        dispatch({ type: 'SAVE_VERSION', payload: { description: 'Senaryo Uygulandı' } });
        addToast({ message: 'Senaryo başarıyla ana programa uygulandı ve yeni sürüm kaydedildi.', type: 'success' });
    }, [addToast]);

    const saveVersion = useCallback((description: string) => {
        dispatch({ type: 'SAVE_VERSION', payload: { description } });
        addToast({ message: `Sürüm "${description}" olarak kaydedildi.`, type: 'success' });
    }, [addToast]);

    const loadVersion = useCallback((versionId: string) => {
        dispatch({ type: 'LOAD_VERSION', payload: { versionId } });
        addToast({ message: 'Seçilen sürüm yüklendi.', type: 'success' });
    }, [addToast]);

    const deleteVersion = useCallback((versionId: string) => {
        dispatch({ type: 'DELETE_VERSION', payload: { versionId } });
        addToast({ message: 'Sürüm silindi.', type: 'info' });
    }, [addToast]);

    const addComment = useCallback((comment: Omit<Comment, 'id' | 'timestamp' | 'author'>) => {
        const newComment: Comment = {
            ...comment,
            id: generateUUID(),
            timestamp: Date.now(),
            author: 'Planlamacı' // Hardcoded for simulation
        };
        dispatch({ type: 'ADD_COMMENT', payload: newComment });
    }, []);

    const updateComment = useCallback((comment: Comment) => {
        dispatch({ type: 'UPDATE_COMMENT', payload: comment });
    }, []);

    const deleteComment = useCallback((commentId: string) => {
        dispatch({ type: 'DELETE_COMMENT', payload: commentId });
    }, []);

    const undo = useCallback(() => dispatch({ type: 'UNDO' }), []);
    const redo = useCallback(() => dispatch({ type: 'REDO' }), []);
    
    const toggleAssignmentLock = useCallback((assignmentId: string, lock: boolean) => {
        if (!currentPlannerData) return;
        const message = `Ders ${lock ? 'kilitlendi' : 'kilidi açıldı'}.`;
        const newAssignments = currentPlannerData.assignments.map(a => 
            a.id === assignmentId ? { ...a, locked: lock } : a
        );
        updatePlannerData({ ...currentPlannerData, assignments: newAssignments });
        addToast({ message, type: 'info' });
    }, [currentPlannerData, updatePlannerData, addToast]);

    const onFilterChange = useCallback((filter: Filter) => dispatch({ type: 'SET_FILTER', payload: filter }), []);
    const onAssignmentClick = useCallback((id: string, event: React.MouseEvent) => {
        if (event.ctrlKey || event.metaKey) {
            dispatch({ type: 'HANDLE_SELECTION', payload: { id, isMultiSelect: true } });
        } else {
            const assignment = currentPlannerData?.assignments.find(a => a.id === id);
            const section = assignment ? state.staticData?.dataMaps.sections.get(assignment.sectionId) : null;
            if (section) {
                const newFocusTarget = { type: 'course' as const, id: section.courseId };
                if (state.focusTarget?.type === newFocusTarget.type && state.focusTarget?.id === newFocusTarget.id) {
                    dispatch({ type: 'SET_FOCUS', payload: null });
                } else {
                    dispatch({ type: 'SET_FOCUS', payload: newFocusTarget });
                }
            }
        }
    }, [state.focusTarget, currentPlannerData, state.staticData]);

    const onClearSelection = useCallback(() => dispatch({ type: 'CLEAR_SELECTION' }), []);
    const onClearFocus = useCallback(() => dispatch({ type: 'SET_FOCUS', payload: null }), []);
    const onLockSelection = useCallback(() => toggleAssignmentsLock(state.selectedAssignmentIds, true), [toggleAssignmentsLock, state.selectedAssignmentIds]);
    const onUnlockSelection = useCallback(() => toggleAssignmentsLock(state.selectedAssignmentIds, false), [toggleAssignmentsLock, state.selectedAssignmentIds]);
    const onDeleteSelection = useCallback(() => unassignMultiple(state.selectedAssignmentIds), [unassignMultiple, state.selectedAssignmentIds]);
    const onHighlightConflict = useCallback((id: string | null) => dispatch({ type: 'HIGHLIGHT_CONFLICT', payload: id }), []);

    return {
        state,
        currentPlannerData,
        dataMaps: state.staticData?.dataMaps,
        reportData,
        canUndo: state.history.length > 1,
        canRedo: state.future.length > 0,
        handleDragStart,
        handleDragEnd,
        handleSolve,
        handleAiAction,
        handleStaticDataUpdate,
        handleImportData,
        loadSchedule,
        hasAutoSave,
        handleRestoreSession,
        handleDeclineRestore,
        undo,
        redo,
        onFilterChange,
        onAssignmentClick,
        onClearSelection,
        onClearFocus,
        onLockSelection,
        onUnlockSelection,
        onDeleteSelection,
        unassign,
        assignNew,
        swapAndAssign,
        toggleAssignmentLock,
        moveAssignment,
        updateAssignmentNotes,
        onHighlightConflict,
        executeSuggestion,
        fetchSuggestion,
        fetchConflictSolution,
        clearSuggestion,
        startScenario,
        discardScenario,
        applyScenario,
        saveVersion,
        loadVersion,
        deleteVersion,
        addComment,
        updateComment,
        deleteComment,
    };
};