import { TimetableStaticData, PlannerDataState, ReportData, RoomUtilization, InstructorLoad, Assignment } from '../types';
import { DAYS_OF_WEEK, HOUR_END, HOUR_START } from '../constants';

const getTimeslotsForAssignment = (assignment: Assignment, staticData: TimetableStaticData): string[] => {
    const section = staticData.dataMaps.sections.get(assignment.sectionId);
    const startTimeslot = staticData.dataMaps.timeslots.get(assignment.timeslotId);
    if (!section || !startTimeslot) return [];

    const occupiedSlots: string[] = [];
    const allTimeslots = Array.from(staticData.dataMaps.timeslots.values());

    for (let i = 0; i < section.duration; i++) {
        const currentMin = startTimeslot.startMin + i * 60;
        const currentSlot = allTimeslots.find(ts => ts.dayOfWeek === startTimeslot.dayOfWeek && ts.startMin === currentMin);
        if (currentSlot) {
            occupiedSlots.push(currentSlot.id);
        }
    }
    return occupiedSlots;
}


export const generateReport = (
  staticData: TimetableStaticData,
  plannerData: PlannerDataState
): ReportData => {
  const { assignments, unassignedSections } = plannerData;
  const { rooms, instructors, dataMaps } = staticData;

  const totalAssignments = assignments.length;
  const totalLocked = assignments.filter(a => a.locked).length;
  const totalUnassigned = unassignedSections.length;
  const totalConflicts = assignments.reduce((acc, a) => acc + (a.conflicts ? a.conflicts.length : 0), 0);
  const conflictTypeCounts: { [key: string]: number } = {};
  const weeklySlotUsage: { [timeslotId: string]: number } = {};

  assignments.forEach(a => {
      // Calculate conflict types
      a.conflicts?.forEach(c => {
          conflictTypeCounts[c.type] = (conflictTypeCounts[c.type] || 0) + 1;
      });

      // Calculate weekly slot usage
      const occupiedSlots = getTimeslotsForAssignment(a, staticData);
      occupiedSlots.forEach(slotId => {
          weeklySlotUsage[slotId] = (weeklySlotUsage[slotId] || 0) + 1;
      });
  });


  const totalWeeklyHours = (HOUR_END - HOUR_START) * DAYS_OF_WEEK.length;

  const roomUtilization: RoomUtilization[] = rooms.map(room => {
    const assignmentsInRoom = assignments.filter(a => a.roomId === room.id);
    const utilizedHours = assignmentsInRoom.reduce((acc, a) => {
        const section = dataMaps.sections.get(a.sectionId);
        return acc + (section ? section.duration : 0);
    }, 0);
    const totalHours = totalWeeklyHours;
    const utilizationRate = totalHours > 0 ? (utilizedHours / totalHours) * 100 : 0;
    
    const totalStudentHours = assignmentsInRoom.reduce((acc, a) => {
        const section = dataMaps.sections.get(a.sectionId);
        return acc + (section ? section.studentCount * section.duration : 0);
    }, 0);
    const totalCapacityHours = utilizedHours * room.capacity;
    const averageStudentFill = totalCapacityHours > 0 ? (totalStudentHours / totalCapacityHours) * 100 : 0;

    return {
      roomId: room.id,
      roomName: room.name,
      capacity: room.capacity,
      totalHours,
      utilizedHours,
      utilizationRate,
      averageStudentFill,
    };
  });

  const instructorLoad: InstructorLoad[] = instructors.map(instructor => {
    const assignedHours = assignments.reduce((acc, a) => {
        const section = dataMaps.sections.get(a.sectionId);
        if (section && section.instructorId === instructor.id) {
            return acc + section.duration;
        }
        return acc;
    }, 0);
    
    return {
      instructorId: instructor.id,
      instructorName: instructor.name,
      assignedHours,
    };
  });

  return {
    totalAssignments,
    totalLocked,
    totalUnassigned,
    totalConflicts,
    roomUtilization,
    instructorLoad,
    conflictTypeCounts,
    weeklySlotUsage,
  };
};