// FIX: Import React to resolve 'React' not found error for React.ReactNode
import React from 'react';

export type Day = 'Pazartesi' | 'Salı' | 'Çarşamba' | 'Perşembe' | 'Cuma';
export type FilterType = 'none' | 'department' | 'instructor' | 'room' | 'course' | 'studentGroup';
export type EducationType = 'formal' | 'evening';

export interface Department {
    id: string;
    name: string;
}

export interface StudentGroup {
    id: string;
    name: string;
    departmentId: string;
}

export interface Instructor {
    id: string;
    name: string;
    departmentId: string;
}

export interface Room {
    id: string;
    name: string;
    capacity: number;
    features: string[];
}

export interface Course {
    id: string;
    code: string;
    name: string;
    departmentId: string;
    color?: string;
}

export interface Section {
    id: string;
    courseId: string;
    instructorId: string;
    studentGroupId?: string;
    studentCount: number;
    requiredFeatures: string[];
    duration: number; // in hours
    educationType: EducationType;
}

export interface Timeslot {
    id: string;
    dayOfWeek: Day;
    startMin: number; // minutes from start of the day
    endMin: number;
}

export interface Assignment {
    id: string;
    sectionId: string;
    roomId: string;
    timeslotId: string;
    locked: boolean;
    conflicts: Conflict[];
    notes?: string;
}

export interface Conflict {
    type: 'room_conflict' | 'instructor_conflict' | 'student_group_conflict' | 'capacity_conflict' | 'feature_conflict' | 'constraint_conflict';
    message: string;
    conflictingEntityId?: string; // e.g., the ID of the other assignment in a conflict
}

export interface Constraint {
    id: string;
    type: 'INSTRUCTOR_UNAVAILABILITY' | 'INSTRUCTOR_DAY_UNAVAILABILITY' | 'ROOM_UNAVAILABILITY' | 'ROOM_DAY_UNAVAILABILITY' | 'ROOM_DEPARTMENT_ONLY' | 'COURSE_REQUIRES_ROOM';
    instructorId?: string;
    roomId?: string;
    courseId?: string;
    departmentId?: string;
    day?: Day;
    timeslotId?: string;
}

export interface Preference {
    id: string;
    type: 'INSTRUCTOR_ROOM_PREFERENCE' | 'COURSE_TIME_PREFERENCE';
    entityId: string; // instructorId or courseId
    preferredId: string; // roomId or timeslotId
    weight: number; // 1 to 5
}


export interface DataMaps {
    departments: Map<string, Department>;
    instructors: Map<string, Instructor>;
    rooms: Map<string, Room>;
    courses: Map<string, Course>;
    sections: Map<string, Section>;
    timeslots: Map<string, Timeslot>;
    studentGroups: Map<string, StudentGroup>;
}

export interface TimetableStaticData {
    departments: Department[];
    instructors: Instructor[];
    rooms: Room[];
    courses: Course[];
    sections: Section[];
    studentGroups: StudentGroup[];
    timeslots: Timeslot[];
    constraints: Constraint[];
    preferences: Preference[];
    dataMaps: DataMaps;
}

export interface Comment {
    id: string;
    assignmentId: string;
    author: string;
    content: string;
    timestamp: number;
    type: 'comment' | 'request';
    status?: 'new' | 'reviewing' | 'approved' | 'rejected';
}


export interface PlannerDataState {
    assignments: Assignment[];
    unassignedSections: Section[];
    comments: Comment[];
}


// FIX: Corrected TimetableData to include dataMaps, as it's passed around with it in the app.
export type TimetableData = TimetableStaticData & PlannerDataState;
export type ImportedData = Partial<Omit<TimetableData, 'assignments' | 'unassignedSections' | 'timeslots' | 'dataMaps' | 'comments'>>;

export interface AiSolution {
    assignments: {
        sectionId: string;
        roomId: string;
        timeslotId: string;
    }[];
    unassignedSectionIds: string[];
}

export interface AiAction {
    isAction: true;
    actionType: 'MOVE_ASSIGNMENT' | 'UNASSIGN_ASSIGNMENT' | 'LOCK_ASSIGNMENT' | 'UNLOCK_ASSIGNMENT';
    payload: {
        courseCode: string;
        targetRoomName?: string;
        targetDay?: Day;
        targetStartHour?: number;
    }
}

export interface ChatMessage {
    id: string;
    role: 'user' | 'model';
    content: string;
    isTyping?: boolean;
}

export interface ExportOptions {
    scope: ExportScope;
    scopeId?: string;
}
export type ExportScope = 'all' | 'department' | 'instructor' | 'room' | 'studentGroup';

export interface Filter {
    type: FilterType;
    id: string | null;
}

export interface RoomUtilization {
    roomId: string;
    roomName: string;
    capacity: number;
    totalHours: number;
    utilizedHours: number;
    utilizationRate: number; // percentage
    averageStudentFill: number; // percentage
}

export interface InstructorLoad {
    instructorId: string;
    instructorName: string;
    assignedHours: number;
}

export interface ReportData {
    totalAssignments: number;
    totalLocked: number;
    totalUnassigned: number;
    totalConflicts: number;
    roomUtilization: RoomUtilization[];
    instructorLoad: InstructorLoad[];
    conflictTypeCounts: { [key: string]: number };
    weeklySlotUsage: { [timeslotId: string]: number };
}

export interface MenuItem {
    label?: string;
    description?: string;
    action?: () => void;
    icon?: React.ReactNode;
    isSeparator?: boolean;
    disabled?: boolean;
}

export type FocusTarget = { type: 'course', id: string } | null;

export interface AiSuggestion {
    type: 'PLACE_UNASSIGNED' | 'OPTIMIZE_ROOM_CAPACITY' | 'RESOLVE_CONFLICT';
    message: string;
    payload: {
        sectionId: string;
        currentAssignmentId?: string;
        targetRoomId: string;
        targetTimeslotId: string;
    };
}

export interface Version {
    id: string;
    timestamp: number;
    description: string;
    plannerState: PlannerDataState;
    staticDataState: TimetableStaticData;
}

export interface StrategicPlanStep {
    title: string;
    description: string;
    sectionIds: string[];
}
export type StrategicPlan = StrategicPlanStep[];

export interface LiveConflictSuggestion {
    blockingAssignmentId: string;
    escapeRoomId: string;
    escapeTimeslotId: string;
}

export interface OptimizationSuggestion {
    type: 'CLOSE_GAP' | 'BREAK_UP_BLOCK';
    message: string;
    payload: {
        sourceAssignmentId: string;
        targetRoomId: string;
        targetTimeslotId: string;
    };
}

export interface ResilienceAnalysis {
    fragileAssignmentIds: Set<string>;
    resilientAssignmentIds: Set<string>;
}

export interface SimulationState {
    crisisAssignmentId: string;
    affectedAssignmentIds: Set<string>; // Moved assignments
    unassignedSectionIds: Set<string>; // Newly unassigned sections
    summary: string;
}