// FIX: Provide full content for mockApi.ts
// FIX: Corrected import to use PlannerDataState instead of PlannerState
// FIX: Corrected import path
import { TimetableStaticData, PlannerDataState, Day, DataMaps, Timeslot, Constraint, StudentGroup, Preference, Comment } from '../types';
import { DAYS_OF_WEEK, HOUR_START, HOUR_END, SLOT_DURATION_MINUTES } from '../constants';

const departments = [
    { id: 'dep1', name: 'Bilgisayar Mühendisliği' },
    { id: 'dep2', name: 'Elektrik-Elektronik Mühendisliği' },
];
const instructors = [
    { id: 'inst1', name: 'Ahmet Yılmaz', departmentId: 'dep1' },
    { id: 'inst2', name: 'Zeynep Kaya', departmentId: 'dep1' },
    { id: 'inst3', name: 'Mustafa Demir', departmentId: 'dep2' },
];
const rooms = [
    { id: 'room1', name: 'D101', capacity: 50, features: ['projeksiyon'] },
    { id: 'room2', name: 'D102', capacity: 30, features: ['projeksiyon', 'bilgisayar'] },
    { id: 'room3', name: 'LAB-1', capacity: 25, features: ['bilgisayar'] },
];
const courses = [
    { id: 'course1', code: 'BM101', name: 'Programlamaya Giriş', departmentId: 'dep1', color: '#3b82f6' }, // Blue
    { id: 'course2', code: 'BM203', name: 'Veri Yapıları', departmentId: 'dep1', color: '#10b981' }, // Green
    { id: 'course3', code: 'EEM101', name: 'Devre Analizi', departmentId: 'dep2', color: '#f97316' }, // Orange
];
const studentGroups: StudentGroup[] = [
    { id: 'sg1', name: 'BM 1. Sınıf', departmentId: 'dep1' },
    { id: 'sg2', name: 'BM 2. Sınıf', departmentId: 'dep1' },
    { id: 'sg3', name: 'EEM 1. Sınıf', departmentId: 'dep2' },
];
const sections = [
    { id: 'sec1', courseId: 'course1', instructorId: 'inst1', studentGroupId: 'sg1', studentCount: 45, requiredFeatures: ['projeksiyon'], duration: 2, educationType: 'formal' as const },
    { id: 'sec2', courseId: 'course1', instructorId: 'inst1', studentGroupId: 'sg1', studentCount: 48, requiredFeatures: ['projeksiyon'], duration: 2, educationType: 'formal' as const },
    { id: 'sec3', courseId: 'course2', instructorId: 'inst2', studentGroupId: 'sg2', studentCount: 28, requiredFeatures: ['projeksiyon', 'bilgisayar'], duration: 3, educationType: 'formal' as const },
    { id: 'sec4', courseId: 'course3', instructorId: 'inst3', studentGroupId: 'sg3', studentCount: 25, requiredFeatures: [], duration: 2, educationType: 'formal' as const },
    { id: 'sec5', courseId: 'course1', instructorId: 'inst2', studentGroupId: 'sg1', studentCount: 30, requiredFeatures: ['projeksiyon'], duration: 2, educationType: 'evening' as const },
];

function generateTimeslots(): Timeslot[] {
    const timeslots: Timeslot[] = [];
    let idCounter = 1;
    for (const day of DAYS_OF_WEEK) {
        for (let hour = HOUR_START; hour < HOUR_END; hour++) {
            const startMin = hour * 60;
            const endMin = startMin + SLOT_DURATION_MINUTES;
            timeslots.push({ id: `ts${idCounter++}`, dayOfWeek: day, startMin, endMin });
        }
    }
    return timeslots;
}

const timeslots = generateTimeslots();

const initialAssignments = [
    { id: 'assign1', sectionId: 'sec1', roomId: 'room1', timeslotId: 'ts1', locked: false, conflicts: [] }, // Pazartesi 08:00
    { id: 'assign2', sectionId: 'sec4', roomId: 'room2', timeslotId: 'ts3', locked: true, conflicts: [] }, // Pazartesi 10:00
];

const constraints: Constraint[] = [
    { id: 'const1', type: 'INSTRUCTOR_UNAVAILABILITY', instructorId: 'inst1', timeslotId: 'ts57' } // inst1, Cuma 08:00 unavailable
];

const preferences: Preference[] = [
    { id: 'pref1', type: 'INSTRUCTOR_ROOM_PREFERENCE', entityId: 'inst2', preferredId: 'room3', weight: 4 },
];

const initialComments: Comment[] = [
    { id: 'comment1', assignmentId: 'assign2', author: 'Simülasyon Hoca', content: 'Bu dersin saati bana pek uymuyor.', timestamp: Date.now() - 100000, type: 'comment' },
    { id: 'comment2', assignmentId: 'assign2', author: 'Simülasyon Hoca', content: 'Dersi öğleden sonraya alabilir miyiz?', timestamp: Date.now() - 50000, type: 'request', status: 'new' },
];


const dataMaps: DataMaps = {
    departments: new Map(departments.map(i => [i.id, i])),
    courses: new Map(courses.map(i => [i.id, i])),
    instructors: new Map(instructors.map(i => [i.id, i])),
    rooms: new Map(rooms.map(i => [i.id, i])),
    sections: new Map(sections.map(i => [i.id, i])),
    timeslots: new Map(timeslots.map(i => [i.id, i])),
    studentGroups: new Map(studentGroups.map(i => [i.id, i])),
};

// FIX: Corrected return type to use PlannerDataState
export const fetchMockData = (): Promise<{ staticData: TimetableStaticData, plannerData: PlannerDataState }> => {
  return new Promise(resolve => {
    setTimeout(() => {
        const assignedSectionIds = new Set(initialAssignments.map(a => a.sectionId));
        const unassignedSections = sections.filter(s => !assignedSectionIds.has(s.id));

        const staticData: TimetableStaticData = {
            departments,
            instructors,
            rooms,
            courses,
            sections,
            studentGroups,
            timeslots,
            preferences,
            constraints,
            dataMaps,
        };

        // FIX: Corrected type to use PlannerDataState
        const plannerData: PlannerDataState = {
            assignments: initialAssignments,
            unassignedSections,
            comments: initialComments,
        };
        
        resolve({ staticData, plannerData });
    }, 500);
  });
};
