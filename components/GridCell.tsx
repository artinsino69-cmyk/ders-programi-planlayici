import React, { useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Day, Assignment, FilterType, DataMaps, Section, LiveConflictSuggestion, OptimizationSuggestion } from '../types';

interface GridCellProps {
  day: Day;
  hour: number;
  headerId: string;
  timeslotId?: string;
  roomId?: string;
  isHighlightingActive: boolean;
  compatibleSlots: Set<string>;
  constrainedSlots: Set<string>;
  isSolving: boolean;
  animationDelay: number;
  isSuggested: boolean;
  isHeatmapVisible: boolean;
  overlappingAssignments: Assignment[];
  filterType: FilterType;
  dataMaps: DataMaps;
  draggedSection: Section | null;
  dragOverData: { roomId: string, timeslotId: string } | null;
  isBestSuggestion: boolean;
  isOtherSuggestion: boolean;
  onCellClick?: (roomId: string, timeslotId: string) => void;
  liveConflictSuggestion: LiveConflictSuggestion | null;
  optimizationSuggestion: OptimizationSuggestion | null;
}

const getHeatmapColor = (
    assignments: Assignment[], 
    filterType: FilterType, 
    roomId: string | undefined, 
    dataMaps: DataMaps
): string => {
    if (assignments.length === 0) return 'bg-green-100/60 dark:bg-green-800/20';

    if (filterType === 'room' && roomId) {
        const room = dataMaps.rooms.get(roomId);
        if (!room || room.capacity === 0) return 'bg-gray-400';

        // Use the first assignment to determine student count for simplicity
        const section = dataMaps.sections.get(assignments[0].sectionId);
        if (!section) return 'bg-gray-400';
        
        const ratio = section.studentCount / room.capacity;

        if (ratio < 0.5) return 'bg-green-200/80 dark:bg-green-700/40';
        if (ratio < 0.8) return 'bg-yellow-200/80 dark:bg-yellow-700/40';
        if (ratio <= 1) return 'bg-orange-300/80 dark:bg-orange-700/40';
        return 'bg-red-300/80 dark:bg-red-700/40'; // Over capacity
    }
    
    // For other views, just show occupied
    return 'bg-red-200/80 dark:bg-red-700/40';
};


const GridCell: React.FC<GridCellProps> = ({ 
    day, 
    hour, 
    headerId,
    timeslotId, 
    roomId, 
    isHighlightingActive, 
    compatibleSlots, 
    constrainedSlots,
    isSolving, 
    animationDelay, 
    isSuggested,
    isHeatmapVisible,
    overlappingAssignments,
    filterType,
    dataMaps,
    draggedSection,
    dragOverData,
    isBestSuggestion,
    isOtherSuggestion,
    onCellClick,
    liveConflictSuggestion,
    optimizationSuggestion,
 }) => {
  const { isOver, setNodeRef } = useDroppable({
    id: `cell-${roomId || headerId}-${day}-${hour}`, // Use headerId as fallback for non-room views
    data: {
      roomId,
      timeslotId,
      assignments: overlappingAssignments,
    },
    disabled: !timeslotId || !roomId,
  });

  const uniqueSlotId = `${roomId}-${timeslotId}`;
  const isCompatibleForDrag = isHighlightingActive && roomId && timeslotId && compatibleSlots.has(uniqueSlotId);
  const isIncompatibleForDrag = isHighlightingActive && !isCompatibleForDrag && roomId && timeslotId;
  const isEvening = hour >= 17;
  
  const isConstrained = useMemo(() => {
      if (!timeslotId || !headerId) return false;
      return constrainedSlots.has(`${headerId}-${timeslotId}`);
  }, [constrainedSlots, headerId, timeslotId]);

  const isPartOfPreview = useMemo(() => {
    if (!dragOverData || !draggedSection || !timeslotId || !roomId || !dataMaps?.timeslots) {
        return false;
    }

    // Preview must be in the same column (room) as the hovered cell
    if (dragOverData.roomId !== roomId) {
        return false;
    }
    
    // Check compatibility of the starting slot
    const uniqueStartSlotId = `${dragOverData.roomId}-${dragOverData.timeslotId}`;
    if (!compatibleSlots.has(uniqueStartSlotId) && !liveConflictSuggestion) { // Allow preview for conflict resolution
        return false;
    }

    const dragOverTimeslot = dataMaps.timeslots.get(dragOverData.timeslotId);
    const myTimeslot = dataMaps.timeslots.get(timeslotId);

    if (!dragOverTimeslot || !myTimeslot || dragOverTimeslot.dayOfWeek !== myTimeslot.dayOfWeek) {
        return false;
    }

    const previewStartMin = dragOverTimeslot.startMin;
    const previewEndMin = previewStartMin + draggedSection.duration * 60;
    const myStartMin = myTimeslot.startMin;

    // Check if my timeslot falls within the duration of the dragged section
    return myStartMin >= previewStartMin && myStartMin < previewEndMin;

  }, [dragOverData, draggedSection, timeslotId, roomId, compatibleSlots, dataMaps, liveConflictSuggestion]);

  let heatmapClass = '';
  if (isHeatmapVisible && !isHighlightingActive && !isBestSuggestion && !isOtherSuggestion) {
      heatmapClass = getHeatmapColor(overlappingAssignments, filterType, roomId, dataMaps);
  }

  const canBeClicked = onCellClick && roomId && timeslotId && (isBestSuggestion || isOtherSuggestion);
  const isEscapeSlot = liveConflictSuggestion?.escapeRoomId === roomId && liveConflictSuggestion?.escapeTimeslotId === timeslotId;
  const isOptimizationTarget = optimizationSuggestion?.payload.targetRoomId === roomId && optimizationSuggestion?.payload.targetTimeslotId === timeslotId;

  return (
    <div
      ref={setNodeRef}
      data-cell-id={uniqueSlotId}
      onClick={canBeClicked ? () => onCellClick(roomId, timeslotId) : undefined}
      className={`relative border-r border-b border-gray-200 dark:border-gray-600 transition-colors duration-200
        ${isOver ? 'bg-indigo-200 dark:bg-indigo-900/80 ring-2 ring-indigo-400 z-10' : ''}
        ${!isOver && isPartOfPreview ? 'bg-indigo-200/50 dark:bg-indigo-800/50' : ''}
        ${heatmapClass}
        ${!isHeatmapVisible && !isOver && !isPartOfPreview && isCompatibleForDrag ? 'bg-green-100 dark:bg-green-500/20' : ''}
        ${!isHeatmapVisible && isIncompatibleForDrag ? 'opacity-40 bg-gray-100 dark:bg-gray-800/50' : ''}
        ${!isHeatmapVisible && !isOver && !isPartOfPreview && !isCompatibleForDrag && !isIncompatibleForDrag && isEvening && !isBestSuggestion && !isOtherSuggestion ? 'evening-slot' : ''}
        ${!isHighlightingActive && isConstrained && !isBestSuggestion && !isOtherSuggestion ? 'constrained-slot' : ''}
        ${isConstrained && !isHighlightingActive ? 'cursor-not-allowed' : ''}
        ${(!timeslotId || !roomId) ? 'bg-gray-100 dark:bg-gray-900' : ''}
        ${isSuggested ? 'animate-pulse-border-green ring-2 ring-green-500' : ''}
        ${isBestSuggestion ? 'best-suggestion-slot' : ''}
        ${isOtherSuggestion ? 'compatible-suggestion-slot' : ''}
        ${isEscapeSlot ? 'escape-slot-highlight' : ''}
        ${isOptimizationTarget ? 'optimization-target-highlight' : ''}
        ${canBeClicked ? 'cursor-pointer' : ''}
      `}
      style={{ minHeight: '60px' }}
    >
        {isSolving && <div 
            className="cell-glow-animation" 
            style={{ '--animation-delay': `${animationDelay}s` } as React.CSSProperties} 
        />}
    </div>
  );
};

export default GridCell;