import React, { useMemo, useRef } from 'react';
import { Assignment, DataMaps, Section, Timeslot, Filter, FocusTarget, Preference, LiveConflictSuggestion, Comment, OptimizationSuggestion, Day, FilterType } from '../types';
import { DAYS_OF_WEEK, HOUR_START, HOUR_END } from '../constants';
import GridCell from './GridCell';
import AssignmentCard from './AssignmentCard';
import { checkSlotCompatibility } from '../utils/helpers';
import TimetableSkeleton from './loaders/TimetableSkeleton';
import { Icon } from './ui/Icon';

interface TimetableGridProps {
    gridRef: React.RefObject<HTMLDivElement>;
    filter: Filter;
    assignments: Assignment[];
    comments: Comment[];
    dataMaps: DataMaps | undefined;
    draggedSection: Section | null;
    dragOverData: { roomId: string, timeslotId: string } | null;
    isSolving: boolean;
    isHeatmapVisible: boolean;
    isCommentModeActive: boolean;
    activeCommentThreadId: string | null;
    flashingConflictIds: Set<string> | null;
    onAssignmentClick: (id: string, event: React.MouseEvent) => void;
    onAssignmentContextMenu: (event: React.MouseEvent, assignment: Assignment) => void;
    onCommentThreadSelect: (assignmentId: string) => void;
    selectedAssignmentIds: Set<string>;
    highlightedConflictId: string | null;
    suggestedSlot: { roomId: string, timeslotId: string } | null;
    focusTarget: FocusTarget;
    onGetConflictSolution?: (assignmentId: string) => void;
    onConflictHoverStart: (assignmentId: string) => void;
    onConflictHoverEnd: () => void;
    preferences: Preference[];
    placementSuggestions: { best: Set<string>, other: Set<string> } | null;
    isPlacementGuideLoading: boolean;
    onCellClick: (roomId: string, timeslotId: string) => void;
    liveConflictSuggestion: LiveConflictSuggestion | null;
    optimizationSuggestion: OptimizationSuggestion | null;
    optimizationPath: string | null;
    conflictResolutionPath: string | null;
}

const TimetableGrid: React.FC<TimetableGridProps> = ({
    gridRef, filter, assignments, comments, dataMaps, draggedSection, dragOverData, isSolving, isHeatmapVisible,
    isCommentModeActive, activeCommentThreadId, flashingConflictIds, onAssignmentClick, onAssignmentContextMenu, onCommentThreadSelect,
    selectedAssignmentIds, highlightedConflictId, suggestedSlot, focusTarget, onGetConflictSolution,
    onConflictHoverStart, onConflictHoverEnd, preferences, placementSuggestions, isPlacementGuideLoading,
    onCellClick, liveConflictSuggestion, optimizationSuggestion, optimizationPath, conflictResolutionPath
}) => {
    const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);

    const commentsByAssignment = useMemo(() => {
        return comments.reduce((acc, comment) => {
            if (!acc[comment.assignmentId]) {
                acc[comment.assignmentId] = [];
            }
            acc[comment.assignmentId].push(comment);
            return acc;
        }, {} as Record<string, Comment[]>);
    }, [comments]);
    
    const isDroppable = filter.type === 'room';

    const compatibleSlots = useMemo(() => {
        const slots = new Set<string>();
        if (!draggedSection || !dataMaps || !isDroppable || !filter.id) return slots;
        
        const roomId = filter.id;
        for (const timeslot of dataMaps.timeslots.values()) {
            if (checkSlotCompatibility(draggedSection, timeslot, roomId, assignments, dataMaps, dataMaps.constraints || [])) {
                slots.add(`${roomId}-${timeslot.id}`);
            }
        }
        return slots;
    }, [draggedSection, dataMaps, assignments, filter.id, isDroppable]);
    
    const constrainedSlots = useMemo(() => {
        const slots = new Set<string>();
        if (!dataMaps || !dataMaps.constraints || !filter.id) {
            return slots;
        }

        const allTimeslots = Array.from(dataMaps.timeslots.values()) as Timeslot[];

        dataMaps.constraints.forEach(c => {
            if (filter.type === 'instructor' && 'instructorId' in c && c.instructorId === filter.id) {
                if (c.type === 'INSTRUCTOR_DAY_UNAVAILABILITY') {
                    allTimeslots
                        .filter(ts => ts.dayOfWeek === c.day)
                        .forEach(ts => slots.add(`${filter.id}-${ts.id}`));
                } else if (c.type === 'INSTRUCTOR_UNAVAILABILITY') {
                    slots.add(`${filter.id}-${c.timeslotId}`);
                }
            } else if (filter.type === 'room' && 'roomId' in c && c.roomId === filter.id) {
                 if (c.type === 'ROOM_DAY_UNAVAILABILITY') {
                    allTimeslots
                        .filter(ts => ts.dayOfWeek === c.day)
                        .forEach(ts => slots.add(`${filter.id}-${ts.id}`));
                } else if (c.type === 'ROOM_UNAVAILABILITY') {
                    slots.add(`${filter.id}-${c.timeslotId}`);
                }
            }
        });
        return slots;
    }, [filter, dataMaps]);

    if (!dataMaps) {
        return <TimetableSkeleton />;
    }
    
    const { timeslots } = dataMaps;

    if (!filter.id) {
        const filterLabels: Record<FilterType, string> = {
            none: '',
            department: 'bölüm',
            instructor: 'hoca',
            room: 'oda',
            course: 'ders',
            studentGroup: 'öğrenci grubu',
        };
        const filterToSelect = filter.type !== 'none' ? filterLabels[filter.type] : 'hoca, oda veya ders';

        return (
            <div className="flex flex-col items-center justify-center h-full bg-white/50 dark:bg-gray-800/50 rounded-lg p-8 text-center backdrop-blur-sm">
                <Icon name="search" className="h-16 w-16 text-gray-400 dark:text-gray-500 mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200">Haftalık Programı Görüntüle</h3>
                <p className="text-gray-500 dark:text-gray-400 max-w-md">
                    Belirli bir {filterToSelect} seçerek haftalık ders programını görüntüleyebilirsiniz. Lütfen sol paneldeki filtreyi kullanın.
                </p>
            </div>
        );
    }
    
    const getAssignmentsForDay = (day: Day): Assignment[] => {
        return assignments.filter(a => {
            const timeslot = dataMaps.timeslots.get(a.timeslotId);
            if (!timeslot || timeslot.dayOfWeek !== day) return false;

            const section = dataMaps.sections.get(a.sectionId);
            if (!section) return false;

            switch(filter.type) {
                case 'room': return a.roomId === filter.id;
                case 'instructor': return section.instructorId === filter.id;
                case 'course': return section.courseId === filter.id;
                case 'studentGroup': return section.studentGroupId === filter.id;
                case 'department': 
                    const course = dataMaps.courses.get(section.courseId);
                    return course?.departmentId === filter.id;
                default: return false;
            }
        });
    };

    return (
        <div ref={gridRef} id="timetable-pdf-export" className="bg-white/50 dark:bg-gray-800/50 rounded-lg shadow-sm overflow-auto h-full backdrop-blur-sm relative">
             {isPlacementGuideLoading && (
                <div className="absolute inset-0 bg-white/50 dark:bg-gray-800/50 flex items-center justify-center z-30">
                    <div className="flex items-center gap-2 p-4 bg-black/70 text-white rounded-lg">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>En iyi yerler bulunuyor...</span>
                    </div>
                </div>
            )}
            <div className="grid min-w-[900px]" style={{ gridTemplateColumns: `60px repeat(${DAYS_OF_WEEK.length}, 1fr)`, gridTemplateRows: `auto repeat(${hours.length}, minmax(60px, 1fr))`}}>
                {/* Time Column Header */}
                <div className="sticky top-0 left-0 z-20 bg-gray-100/80 dark:bg-gray-900/80 backdrop-blur-sm"></div>

                {/* Day Headers */}
                {DAYS_OF_WEEK.map(day => (
                    <div key={day} className="text-center font-semibold p-2 sticky top-0 z-20 bg-gray-100/80 dark:bg-gray-900/80 backdrop-blur-sm border-b-2 border-gray-300 dark:border-gray-600">
                        {day}
                    </div>
                ))}
                
                 {/* Time labels */}
                {hours.map(hour => (
                    <div key={hour} className="text-xs text-center font-medium text-gray-500 dark:text-gray-400 border-r border-b border-gray-200 dark:border-gray-600 p-1 flex items-center justify-center sticky left-0 bg-gray-100/80 dark:bg-gray-900/80 backdrop-blur-sm z-10"
                        style={{ gridRow: hour - HOUR_START + 2 }}>
                        {`${hour.toString().padStart(2, '0')}:00`}
                    </div>
                ))}
                
                {/* Grid Cells and Assignments */}
                {DAYS_OF_WEEK.map((day, dayIndex) => {
                    const assignmentsForDay = getAssignmentsForDay(day);
                    return (
                        <div key={day} className="relative" style={{ gridColumn: dayIndex + 2, gridRow: `2 / span ${hours.length}`}}>
                             <div className="grid h-full" style={{ gridTemplateRows: `repeat(${hours.length}, 1fr)`}}>
                                {hours.map((hour, hourIndex) => {
                                    const timeslot = (Array.from(timeslots.values()) as Timeslot[]).find(ts => ts.dayOfWeek === day && ts.startMin === hour * 60);
                                    const roomId = isDroppable ? filter.id : undefined;
                                    const slotId = `${roomId}-${timeslot?.id}`;

                                    const cellStart = hour * 60;
                                    const cellEnd = cellStart + 60;
                                    const overlappingAssignments = assignmentsForDay.filter(a => {
                                        const a_timeslot = dataMaps.timeslots.get(a.timeslotId)!;
                                        const a_section = dataMaps.sections.get(a.sectionId)!;
                                        const assignmentStart = a_timeslot.startMin;
                                        const assignmentEnd = assignmentStart + a_section.duration * 60;
                                        return cellStart < assignmentEnd && assignmentStart < cellEnd;
                                    });

                                    return (
                                        <GridCell
                                            key={`${day}-${hour}`}
                                            day={day}
                                            hour={hour}
                                            headerId={filter.id!}
                                            timeslotId={timeslot?.id}
                                            roomId={roomId}
                                            isHighlightingActive={!!draggedSection}
                                            compatibleSlots={compatibleSlots}
                                            constrainedSlots={constrainedSlots}
                                            isSolving={isSolving}
                                            animationDelay={(hourIndex * 0.05) + (dayIndex * 0.02)}
                                            isSuggested={suggestedSlot?.roomId === roomId && suggestedSlot?.timeslotId === timeslot?.id}
                                            isHeatmapVisible={isHeatmapVisible}
                                            overlappingAssignments={overlappingAssignments}
                                            filterType={filter.type}
                                            dataMaps={dataMaps}
                                            draggedSection={draggedSection}
                                            dragOverData={dragOverData}
                                            isBestSuggestion={!!placementSuggestions?.best.has(slotId)}
                                            isOtherSuggestion={!!placementSuggestions?.other.has(slotId)}
                                            onCellClick={onCellClick}
                                            liveConflictSuggestion={liveConflictSuggestion}
                                            optimizationSuggestion={optimizationSuggestion}
                                        />
                                    );
                                })}
                             </div>
                             {assignmentsForDay.map(assignment => {
                                const timeslot = dataMaps.timeslots.get(assignment.timeslotId);
                                const section = dataMaps.sections.get(assignment.sectionId);
                                if (!timeslot || !section) return null;
                                
                                const rowStart = (timeslot.startMin / 60) - HOUR_START;
                                
                                return (
                                    <div key={assignment.id} className="absolute w-full pr-1" style={{ top: `${rowStart * (100 / hours.length)}%`, height: `${section.duration * (100 / hours.length)}%` }}>
                                        <AssignmentCard 
                                            assignment={assignment} 
                                            dataMaps={dataMaps}
                                            preferences={preferences}
                                            comments={commentsByAssignment[assignment.id] || []}
                                            onClick={onAssignmentClick}
                                            onContextMenu={onAssignmentContextMenu}
                                            onCommentThreadSelect={onCommentThreadSelect}
                                            isSelected={selectedAssignmentIds.has(assignment.id)}
                                            isHighlighted={true} // All visible assignments match the filter
                                            isConflictHighlighted={highlightedConflictId === assignment.id}
                                            isFlashing={flashingConflictIds?.has(assignment.id)}
                                            isCommentModeActive={isCommentModeActive}
                                            activeCommentThreadId={activeCommentThreadId}
                                            focusTarget={focusTarget}
                                            onGetConflictSolution={onGetConflictSolution}
                                            onConflictHoverStart={onConflictHoverStart}
                                            onConflictHoverEnd={onConflictHoverEnd}
                                            liveConflictSuggestion={liveConflictSuggestion}
                                            optimizationSuggestion={optimizationSuggestion}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    )
                })}
            </div>
            {optimizationPath && (
                <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ filter: 'url(#glow)'}}>
                    <path d={optimizationPath} stroke="#fbbf24" strokeWidth="3" fill="none" className="optimization-path"/>
                </svg>
            )}
            {conflictResolutionPath && (
                <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ filter: 'url(#glow)'}}>
                    <path d={conflictResolutionPath} stroke="#3b82f6" strokeWidth="3" fill="none" className="conflict-resolution-path"/>
                </svg>
            )}
        </div>
    );
};

export default TimetableGrid;