import React, { useMemo } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Assignment, DataMaps, FocusTarget, LiveConflictSuggestion, Preference, Comment, OptimizationSuggestion } from '../types';
import { getCourseColor } from '../utils/helpers';
import { Icon } from './ui/Icon';
import Tooltip from './ui/Tooltip';

interface AssignmentCardProps {
  assignment: Assignment;
  dataMaps: DataMaps;
  preferences: Preference[];
  comments: Comment[];
  onClick: (id: string, event: React.MouseEvent) => void;
  onContextMenu: (event: React.MouseEvent, assignment: Assignment) => void;
  onCommentThreadSelect: (assignmentId: string) => void;
  isSelected: boolean;
  isHighlighted: boolean;
  isConflictHighlighted: boolean;
  isCommentModeActive: boolean;
  activeCommentThreadId: string | null;
  focusTarget: FocusTarget;
  isFlashing?: boolean;
  onGetConflictSolution?: (assignmentId: string) => void;
  onConflictHoverStart?: (assignmentId: string) => void;
  onConflictHoverEnd?: () => void;
  liveConflictSuggestion: LiveConflictSuggestion | null;
  optimizationSuggestion: OptimizationSuggestion | null;
}

const AssignmentCard: React.FC<AssignmentCardProps> = ({
  assignment,
  dataMaps,
  preferences,
  comments,
  onClick,
  onContextMenu,
  onCommentThreadSelect,
  isSelected,
  isHighlighted,
  isConflictHighlighted,
  isCommentModeActive,
  activeCommentThreadId,
  focusTarget,
  isFlashing,
  onGetConflictSolution,
  onConflictHoverStart,
  onConflictHoverEnd,
  liveConflictSuggestion,
  optimizationSuggestion,
}) => {
  const section = dataMaps.sections.get(assignment.sectionId);
  const course = section ? dataMaps.courses.get(section.courseId) : null;
  const instructor = section ? dataMaps.instructors.get(section.instructorId) : null;
  const room = dataMaps.rooms.get(assignment.roomId);

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `assignment-${assignment.id}`,
    data: {
      type: 'assignment',
      assignment,
    },
    disabled: assignment.locked || isCommentModeActive,
  });

  const { bg, border } = getCourseColor(course?.id || '', dataMaps);
  
  const isFocusActive = !!focusTarget;
  const isFocused = isFocusActive && section && focusTarget.type === 'course' && section.courseId === focusTarget.id;
  const isBlocking = liveConflictSuggestion?.blockingAssignmentId === assignment.id;
  const isOptimizationSource = optimizationSuggestion?.payload.sourceAssignmentId === assignment.id;
  const hasUnresolvedRequests = useMemo(() => comments.some(c => c.type === 'request' && c.status === 'new'), [comments]);


  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    zIndex: isDragging ? 100 : (isOptimizationSource ? 51 : (isBlocking ? 50 : (isFocused ? 40 : (isSelected ? 20 : 10)))),
    backgroundColor: bg,
    borderColor: border,
    opacity: isDragging ? 0.5 : 1,
  };

  const hasConflicts = assignment.conflicts.length > 0;
  
  const fulfilledPreference = useMemo(() => {
    if (!section) return null;
    for (const pref of preferences) {
        if (pref.type === 'INSTRUCTOR_ROOM_PREFERENCE' && pref.entityId === section.instructorId && pref.preferredId === assignment.roomId) {
            const prefInstructor = dataMaps.instructors.get(pref.entityId);
            const prefRoom = dataMaps.rooms.get(pref.preferredId);
            return `${prefInstructor?.name}'in ${prefRoom?.name} oda tercihi.`;
        }
        if (pref.type === 'COURSE_TIME_PREFERENCE' && pref.entityId === section.courseId && pref.preferredId === assignment.timeslotId) {
             const prefCourse = dataMaps.courses.get(pref.entityId);
             const prefTimeslot = dataMaps.timeslots.get(pref.preferredId);
             const time = prefTimeslot ? `${prefTimeslot.dayOfWeek} ${Math.floor(prefTimeslot.startMin / 60)}:00` : '';
             return `${prefCourse?.code} dersinin ${time} zaman tercihi.`;
        }
    }
    return null;
  }, [assignment, section, preferences, dataMaps]);

  const conflictTooltipContent = hasConflicts ? (
    <div className="text-left text-xs">
        <p className="font-bold mb-1">Çakışmalar:</p>
        <ul className="list-disc list-inside">
            {assignment.conflicts.map((c, i) => <li key={i}>{c.message}</li>)}
        </ul>
    </div>
  ) : null;

  const handleCardClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isCommentModeActive) {
          onCommentThreadSelect(assignment.id);
      } else {
          onClick(assignment.id, e);
      }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      data-assignment-id={assignment.id}
      onClick={handleCardClick}
      onContextMenu={(e) => onContextMenu(e, assignment)}
      className={`assignment-card absolute inset-1 p-2 rounded-md shadow-sm border-l-4 flex flex-col justify-between
        ${assignment.locked ? 'cursor-not-allowed' : (isCommentModeActive ? 'comment-mode-card' : 'cursor-grab active:cursor-grabbing')}
        ${isSelected ? 'ring-2 ring-offset-1 ring-blue-500 dark:ring-blue-400' : ''}
        ${isFocusActive && !isFocused ? 'opacity-30 grayscale' : (isHighlighted ? 'opacity-100' : 'opacity-70')}
        ${isConflictHighlighted ? 'animate-pulse-border' : ''}
        ${isBlocking ? 'blocking-assignment-highlight' : ''}
        ${isOptimizationSource ? 'optimization-source-highlight' : ''}
        ${activeCommentThreadId === assignment.id ? 'comment-thread-active' : ''}
        ${isFlashing ? 'conflict-flash' : ''}
      `}
    >
      <div className="flex-grow overflow-hidden">
        <p className="font-bold text-sm text-gray-800 dark:text-gray-900 truncate" title={course?.name}>
            {course?.code}
        </p>
        <p className="text-xs text-gray-600 dark:text-gray-700 truncate" title={instructor?.name}>
            {instructor?.name}
        </p>
      </div>
      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-700 mt-1">
          <span className="font-medium truncate" title={room?.name}>{room?.name}</span>
          <div className="flex items-center gap-1.5">
            {comments.length > 0 && (
                <div className="comment-indicator">
                    <Icon name="chat-bubble-left-right" className={`h-4 w-4 ${hasUnresolvedRequests ? 'text-amber-500' : 'text-gray-400'}`} />
                    {hasUnresolvedRequests && <div className="comment-indicator-badge"></div>}
                </div>
            )}
            {fulfilledPreference && (
                <Tooltip content={fulfilledPreference} position="top">
                    <Icon name="sparkles" className="h-4 w-4 text-yellow-500" />
                </Tooltip>
            )}
            {assignment.locked && <Icon name="lock" className="h-3 w-3 text-gray-500" />}
            {hasConflicts && (
              <div 
                className="flex items-center gap-1"
                onMouseEnter={onConflictHoverStart ? () => onConflictHoverStart(assignment.id) : undefined}
                onMouseLeave={onConflictHoverEnd}
              >
                <Tooltip content={conflictTooltipContent} position="top">
                    <Icon name="warning" className="h-4 w-4 text-red-500" />
                </Tooltip>
                {onGetConflictSolution && (
                   <button onClick={(e) => { e.stopPropagation(); onGetConflictSolution(assignment.id); }} className="p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10" title="Çözüm Önerisi Al">
                       <Icon name="lightbulb" className="h-4 w-4 text-purple-500" />
                   </button>
                )}
              </div>
            )}
          </div>
      </div>
    </div>
  );
};

export default AssignmentCard;