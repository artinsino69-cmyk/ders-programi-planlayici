import React from 'react';
import TimetableGrid from './TimetableGrid';
import {
    Filter,
    Assignment,
    DataMaps,
    Section,
} from '../types';

interface TimetableProps {
    filter: Filter;
    assignments: Assignment[];
    dataMaps: DataMaps | undefined;
    draggedSection: Section | null;
    isSolving: boolean;
    isHeatmapVisible: boolean;
    onAssignmentClick: (id: string) => void;
    onAssignmentContextMenu: (event: React.MouseEvent, assignment: Assignment) => void;
    selectedAssignmentIds: Set<string>;
    highlightedConflictId: string | null;
    suggestedSlot: { roomId: string, timeslotId: string } | null;
}


const Timetable: React.FC<TimetableProps> = (props) => {
    return (
        <div className="flex-grow p-4">
           <TimetableGrid {...props} />
        </div>
    );
};

export default Timetable;