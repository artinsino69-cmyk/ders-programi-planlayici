import { Assignment, DataMaps, Conflict, Constraint, Section, Timeslot } from '../types';
import { HOUR_END } from '../constants';

// Helper function to lighten a hex color
const lightenColor = (hex: string, percent: number): string => {
    hex = hex.replace(/^\s*#|\s*$/g, '');
    if (hex.length === 3) {
        hex = hex.replace(/(.)/g, '$1$1');
    }
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    const newR = Math.min(255, r + (255 - r) * (percent / 100));
    const newG = Math.min(255, g + (255 - g) * (percent / 100));
    const newB = Math.min(255, b + (255 - b) * (percent / 100));

    return `#${Math.round(newR).toString(16).padStart(2, '0')}${Math.round(newG).toString(16).padStart(2, '0')}${Math.round(newB).toString(16).padStart(2, '0')}`;
};

// Helper function to get a good border color from a background color
const getBorderColor = (hex: string): string => {
    hex = hex.replace(/^\s*#|\s*$/g, '');
    if (hex.length === 3) {
        hex = hex.replace(/(.)/g, '$1$1');
    }
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    
    // Simple heuristic: darken the color
    const newR = Math.max(0, r - 40);
    const newG = Math.max(0, g - 40);
    const newB = Math.max(0, b - 40);

    return `#${Math.round(newR).toString(16).padStart(2, '0')}${Math.round(newG).toString(16).padStart(2, '0')}${Math.round(newB).toString(16).padStart(2, '0')}`;
};


// Consistent-ish color generation for courses without a custom color
const HSLtoRGB = (h: number, s: number, l: number) => {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const r = Math.round(255 * f(0));
  const g = Math.round(255 * f(8));
  const b = Math.round(255 * f(4));
  return `#${(1 << 24 | r << 16 | g << 8 | b).toString(16).slice(1)}`;
};

export const getCourseColor = (courseId: string, dataMaps: DataMaps): {bg: string, border: string} => {
    const course = dataMaps.courses.get(courseId);

    if (course?.color) {
        return {
            bg: lightenColor(course.color, 80), // Very light background
            border: course.color,
        };
    }
    
    let hash = 0;
    for (let i = 0; i < courseId.length; i++) {
        const char = courseId.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0; 
    }
    const hue = Math.abs(hash % 360);
    const pastelColor = HSLtoRGB(hue, 70, 85); // Pastel colors: high lightness, mid saturation
    const borderColor = HSLtoRGB(hue, 60, 60);

    return { bg: pastelColor, border: borderColor };
};


export const checkAllConflicts = (assignments: Assignment[], dataMaps: DataMaps, constraints: Constraint[]): Assignment[] => {
    return assignments.map(assignment => {
        const conflicts: Conflict[] = [];
        const section = dataMaps.sections.get(assignment.sectionId);
        const timeslot = dataMaps.timeslots.get(assignment.timeslotId);

        if (!section) {
            return { ...assignment, conflicts: [{ type: 'feature_conflict', message: 'Bilinmeyen ders.' }] };
        }
        if (!timeslot) {
             return { ...assignment, conflicts: [{ type: 'feature_conflict', message: 'Bilinmeyen zaman dilimi.' }] };
        }

        // 1. Room Capacity Check
        const room = dataMaps.rooms.get(assignment.roomId);
        if (room && section.studentCount > room.capacity) {
            conflicts.push({ type: 'capacity_conflict', message: `Oda kapasitesi aşıldı (${section.studentCount}/${room.capacity}).` });
        }

        // 2. Room Feature Check
        if (room) {
            for (const feature of section.requiredFeatures) {
                if (!room.features.includes(feature)) {
                    conflicts.push({ type: 'feature_conflict', message: `Odada '${feature}' özelliği yok.` });
                }
            }
        }
        
        // 3. Constraint Checks
        constraints.forEach(c => {
            // Instructor Constraints
            // FIX: Add type guard to ensure `c` has `instructorId` before accessing it.
            if ('instructorId' in c && c.instructorId === section.instructorId) {
                if (c.type === 'INSTRUCTOR_UNAVAILABILITY' && c.timeslotId === assignment.timeslotId) {
                    conflicts.push({ type: 'constraint_conflict', message: 'Hoca bu zamanda müsait değil.' });
                } else if (c.type === 'INSTRUCTOR_DAY_UNAVAILABILITY' && c.day === timeslot.dayOfWeek) {
                     conflicts.push({ type: 'constraint_conflict', message: `Hoca ${c.day} günü müsait değil.` });
                }
            }
            // Room Constraints
            if (c.type === 'ROOM_UNAVAILABILITY' && c.roomId === assignment.roomId && c.timeslotId === assignment.timeslotId) {
                conflicts.push({ type: 'constraint_conflict', message: 'Oda bu zamanda müsait değil.' });
            }
            if (c.type === 'ROOM_DAY_UNAVAILABILITY' && c.roomId === assignment.roomId && timeslot.dayOfWeek === c.day) {
                conflicts.push({ type: 'constraint_conflict', message: `Oda ${c.day} günü müsait değil.` });
            }
            if (c.type === 'ROOM_DEPARTMENT_ONLY' && c.roomId === assignment.roomId) {
                const course = dataMaps.courses.get(section.courseId);
                if (course && course.departmentId !== c.departmentId) {
                    const requiredDept = dataMaps.departments.get(c.departmentId);
                    conflicts.push({ type: 'constraint_conflict', message: `Oda sadece ${requiredDept?.name || 'belirtilen'} bölümü için.` });
                }
            }
            // Course Constraints
            if (c.type === 'COURSE_REQUIRES_ROOM' && c.courseId === section.courseId && c.roomId !== assignment.roomId) {
                const requiredRoom = dataMaps.rooms.get(c.roomId);
                conflicts.push({ type: 'constraint_conflict', message: `Ders sadece ${requiredRoom?.name || 'belirtilen'} odasında olabilir.` });
            }
        });
        
        const otherAssignments = assignments.filter(a => a.id !== assignment.id);
        
        for (const other of otherAssignments) {
            const otherSection = dataMaps.sections.get(other.sectionId);
            if (!otherSection) continue;

            const isTimeOverlap = checkTimeOverlap(assignment, other, dataMaps);

            if (isTimeOverlap) {
                const otherCourse = dataMaps.courses.get(otherSection.courseId);
                // 4. Room Conflict
                if (assignment.roomId === other.roomId) {
                    conflicts.push({ type: 'room_conflict', conflictingEntityId: other.id, message: `Oda çakışması: ${otherCourse?.code || 'Bilinmeyen'}.` });
                }
                // 5. Instructor Conflict
                if (section.instructorId === otherSection.instructorId) {
                     conflicts.push({ type: 'instructor_conflict', conflictingEntityId: other.id, message: `Hoca çakışması: ${otherCourse?.code || 'Bilinmeyen'}.` });
                }
                // 6. Student Group Conflict
                if (section.studentGroupId && section.studentGroupId === otherSection.studentGroupId) {
                    conflicts.push({ type: 'student_group_conflict', conflictingEntityId: other.id, message: `Öğrenci grubu çakışması: ${otherCourse?.code || 'Bilinmeyen'}` });
                }
            }
        }
        
        return { ...assignment, conflicts };
    });
};

const checkTimeOverlap = (a1: Assignment, a2: Assignment, dataMaps: DataMaps): boolean => {
    const ts1 = dataMaps.timeslots.get(a1.timeslotId);
    const sec1 = dataMaps.sections.get(a1.sectionId);
    const ts2 = dataMaps.timeslots.get(a2.timeslotId);
    const sec2 = dataMaps.sections.get(a2.sectionId);

    if (!ts1 || !sec1 || !ts2 || !sec2 || ts1.dayOfWeek !== ts2.dayOfWeek) {
        return false;
    }

    const start1 = ts1.startMin;
    const end1 = start1 + sec1.duration * 60;
    const start2 = ts2.startMin;
    const end2 = start2 + sec2.duration * 60;

    return start1 < end2 && start2 < end1;
};

export const checkSlotCompatibility = (
    section: Section, 
    timeslot: Timeslot,
    roomId: string,
    allAssignments: Assignment[], 
    dataMaps: DataMaps,
    constraints: Constraint[]
): boolean => {
    // 1. Room Capacity Check
    const room = dataMaps.rooms.get(roomId);
    if (!room || section.studentCount > room.capacity) {
        return false;
    }

    // 2. Room Feature Check
    for (const feature of section.requiredFeatures) {
        if (!room.features.includes(feature)) {
            return false;
        }
    }

    // 3. Constraint Check
    for (const c of constraints) {
        // Instructor
        // FIX: Add type guard to ensure `c` has `instructorId` before accessing it.
        if ('instructorId' in c && c.instructorId === section.instructorId) {
             if (c.type === 'INSTRUCTOR_UNAVAILABILITY' && c.timeslotId === timeslot.id) return false;
             if (c.type === 'INSTRUCTOR_DAY_UNAVAILABILITY' && c.day === timeslot.dayOfWeek) return false;
        }
        // Room
        if (c.type === 'ROOM_UNAVAILABILITY' && c.roomId === roomId && c.timeslotId === timeslot.id) return false;
        if (c.type === 'ROOM_DAY_UNAVAILABILITY' && c.roomId === roomId && c.day === timeslot.dayOfWeek) return false;
        if (c.type === 'ROOM_DEPARTMENT_ONLY' && c.roomId === roomId) {
            const course = dataMaps.courses.get(section.courseId);
            if (course && course.departmentId !== c.departmentId) return false;
        }
        // Course
        if (c.type === 'COURSE_REQUIRES_ROOM' && c.courseId === section.courseId && c.roomId !== roomId) return false;
    }

    // 4. Check for overlap with existing assignments
    const potentialNewAssignment: Assignment = {
        id: 'temp',
        sectionId: section.id,
        roomId,
        timeslotId: timeslot.id,
        locked: false,
        conflicts: [],
    };

    for (const existingAssignment of allAssignments) {
        const isOverlap = checkTimeOverlap(potentialNewAssignment, existingAssignment, dataMaps);

        if (isOverlap) {
            const existingSection = dataMaps.sections.get(existingAssignment.sectionId);
            if (!existingSection) continue;

            // Room Conflict
            if (existingAssignment.roomId === roomId) return false;
            // Instructor Conflict
            if (existingSection.instructorId === section.instructorId) return false;
            // Student Group Conflict
            if (section.studentGroupId && section.studentGroupId === existingSection.studentGroupId) return false;
        }
    }

    // 5. Duration check (ensure it doesn't go past the end of the day)
    const endHour = (timeslot.startMin / 60) + section.duration;
    if (endHour > HOUR_END) {
        return false;
    }
    
    return true;
};

// Helper to generate a simple UUID
export function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}