import { GoogleGenAI, Type, Chat } from "@google/genai";
import { AiSolution, TimetableStaticData, PlannerDataState, ChatMessage, Course, Instructor, ImportedData, AiSuggestion, Constraint, Assignment, Section, StrategicPlan, OptimizationSuggestion, ResilienceAnalysis, SimulationState } from '../types';

// Per guidelines, create a new instance before making an API call to ensure it uses the most up-to-date API key.
const getClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

const modelName = 'gemini-2.5-flash';

const solutionSchema = {
    type: Type.OBJECT,
    properties: {
        assignments: {
            type: Type.ARRAY,
            description: "List of placed course sections.",
            items: {
                type: Type.OBJECT,
                properties: {
                    sectionId: { type: Type.STRING, description: "The ID of the course section." },
                    roomId: { type: Type.STRING, description: "The ID of the room." },
                    timeslotId: { type: Type.STRING, description: "The ID of the starting timeslot." },
                },
                required: ["sectionId", "roomId", "timeslotId"],
            },
        },
        unassignedSectionIds: {
            type: Type.ARRAY,
            description: "List of section IDs that could not be assigned.",
            items: {
                type: Type.STRING
            },
        },
    },
    required: ["assignments", "unassignedSectionIds"],
};

const strategicPlanSchema = {
    type: Type.ARRAY,
    description: "A step-by-step strategic plan to guide the user.",
    items: {
        type: Type.OBJECT,
        properties: {
            title: { type: Type.STRING, description: "A short, descriptive title for the step in Turkish." },
            description: { type: Type.STRING, description: "A one-sentence description of the step's goal in Turkish." },
            sectionIds: {
                type: Type.ARRAY,
                description: "A list of unassigned section IDs that belong to this strategic step.",
                items: { type: Type.STRING }
            }
        },
        required: ["title", "description", "sectionIds"]
    }
};

const placementSuggestionSchema = {
    type: Type.ARRAY,
    description: "Top 3 best placements from the provided list. The list can have fewer than 3 items if not enough good options are found.",
    items: {
        type: Type.OBJECT,
        properties: {
            roomId: { type: Type.STRING },
            timeslotId: { type: Type.STRING }
        },
        required: ["roomId", "timeslotId"]
    }
};

const importedDataSchema = {
    type: Type.OBJECT,
    properties: {
        departments: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: { id: { type: Type.STRING }, name: { type: Type.STRING } },
                required: ['id', 'name'],
            }
        },
        studentGroups: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: { id: { type: Type.STRING }, name: { type: Type.STRING }, departmentId: { type: Type.STRING } },
                required: ['id', 'name', 'departmentId'],
            }
        },
        instructors: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: { id: { type: Type.STRING }, name: { type: Type.STRING }, departmentId: { type: Type.STRING } },
                required: ['id', 'name', 'departmentId'],
            }
        },
        rooms: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    capacity: { type: Type.INTEGER },
                    features: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ['id', 'name', 'capacity', 'features'],
            }
        },
        courses: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.STRING },
                    code: { type: Type.STRING },
                    name: { type: Type.STRING },
                    departmentId: { type: Type.STRING },
                },
                required: ['id', 'code', 'name', 'departmentId'],
            }
        },
        sections: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.STRING },
                    courseId: { type: Type.STRING },
                    instructorId: { type: Type.STRING },
                    studentGroupId: { type: Type.STRING },
                    studentCount: { type: Type.INTEGER },
                    requiredFeatures: { type: Type.ARRAY, items: { type: Type.STRING } },
                    duration: { type: Type.INTEGER },
                    educationType: { type: Type.STRING, enum: ['formal', 'evening'] }
                },
                required: ['id', 'courseId', 'instructorId', 'studentCount', 'duration', 'requiredFeatures', 'educationType'],
            }
        },
    },
};

const suggestionSchema = {
    type: Type.OBJECT,
    properties: {
        type: { type: Type.STRING, enum: ['PLACE_UNASSIGNED', 'OPTIMIZE_ROOM_CAPACITY', 'RESOLVE_CONFLICT'] },
        message: { type: Type.STRING, description: "A human-readable message explaining the suggestion." },
        payload: {
            type: Type.OBJECT,
            properties: {
                sectionId: { type: Type.STRING },
                currentAssignmentId: { type: Type.STRING, description: "The ID of the assignment to be moved. Only for OPTIMIZE types." },
                targetRoomId: { type: Type.STRING },
                targetTimeslotId: { type: Type.STRING },
            },
             required: ["sectionId", "targetRoomId", "targetTimeslotId"],
        },
    },
     required: ["type", "message", "payload"],
};

const optimizationSuggestionSchema = {
    type: Type.OBJECT,
    properties: {
        type: { type: Type.STRING, enum: ['CLOSE_GAP', 'BREAK_UP_BLOCK'] },
        message: { type: Type.STRING, description: "A human-readable message in Turkish explaining the optimization." },
        payload: {
            type: Type.OBJECT,
            properties: {
                sourceAssignmentId: { type: Type.STRING, description: "The ID of the assignment to be moved." },
                targetRoomId: { type: Type.STRING },
                targetTimeslotId: { type: Type.STRING },
            },
            required: ["sourceAssignmentId", "targetRoomId", "targetTimeslotId"],
        },
    },
    required: ["type", "message", "payload"],
};

const constraintSchema = {
    type: Type.OBJECT,
    properties: {
        type: {
            type: Type.STRING,
            enum: [
                'INSTRUCTOR_UNAVAILABILITY', 'INSTRUCTOR_DAY_UNAVAILABILITY',
                'ROOM_UNAVAILABILITY', 'ROOM_DAY_UNAVAILABILITY',
                'ROOM_DEPARTMENT_ONLY', 'COURSE_REQUIRES_ROOM'
            ]
        },
        instructorId: { type: Type.STRING, description: "Required if type starts with INSTRUCTOR_" },
        roomId: { type: Type.STRING, description: "Required if type starts with ROOM_ or is COURSE_REQUIRES_ROOM" },
        courseId: { type: Type.STRING, description: "Required if type is COURSE_REQUIRES_ROOM" },
        departmentId: { type: Type.STRING, description: "Required if type is ROOM_DEPARTMENT_ONLY" },
        day: { type: Type.STRING, description: "Required for _DAY_UNAVAILABILITY types. e.g., 'Pazartesi'" },
        timeslotId: { type: Type.STRING, description: "Required for _UNAVAILABILITY types (not day-based)." }
    },
    required: ["type"]
};

const resilienceAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        fragileAssignmentIds: {
            type: Type.ARRAY,
            description: "List of assignment IDs that are considered fragile (have few or no alternative placements).",
            items: { type: Type.STRING }
        }
    },
    required: ["fragileAssignmentIds"]
};

const crisisSimulationSchema = {
    type: Type.OBJECT,
    properties: {
        summary: {
            type: Type.STRING,
            description: "A one-sentence summary in Turkish explaining the overall impact of the crisis."
        },
        affectedAssignmentIds: {
            type: Type.ARRAY,
            description: "List of assignment IDs that had to be moved to resolve the crisis.",
            items: { type: Type.STRING }
        },
        unassignedSectionIds: {
            type: Type.ARRAY,
            description: "List of section IDs that could not be placed on the schedule after the crisis, including the original crisis section if it couldn't be re-placed.",
            items: { type: Type.STRING }
        }
    },
    required: ["summary", "affectedAssignmentIds", "unassignedSectionIds"]
};


export const solveTimetableWithAI = async (
    staticData: TimetableStaticData,
    plannerData: PlannerDataState
): Promise<AiSolution> => {
    const ai = getClient();
    
    // Sections that need to be scheduled are the unassigned ones.
    const sectionsToAssign = plannerData.unassignedSections;
    const lockedAssignments = plannerData.assignments.filter(a => a.locked);
    
    const requestData = {
        rooms: staticData.rooms,
        instructors: staticData.instructors.map(({id, name}) => ({id, name})),
        courses: staticData.courses.map(({id, code, name}) => ({id, code, name})),
        studentGroups: staticData.studentGroups,
        timeslots: staticData.timeslots,
        sections: sectionsToAssign,
        constraints: staticData.constraints,
        preferences: staticData.preferences,
        lockedAssignments: lockedAssignments.map(a => ({
            sectionId: a.sectionId,
            roomId: a.roomId,
            timeslotId: a.timeslotId
        })),
    };

    const prompt = `
        You are a university timetable scheduling assistant. Your task is to assign the given course sections to available rooms and timeslots while respecting all constraints and trying to fulfill preferences.

        Here is the data you must use:
        - Rooms: Their capacities and available features.
        - Sections: Each needs a room. Note their student count, required features, duration in hours, and the studentGroupId they belong to.
        - Student Groups: If a section belongs to a student group, that group cannot attend two different classes at the same time.
        - Timeslots: Represents 1-hour slots. A section with duration 2 will occupy 2 consecutive timeslots starting from the assigned one.
        - Constraints (Hard Rules): These are rules that MUST be followed.
        - Preferences (Soft Rules): These are desirable but not mandatory. They have a 'weight' from 1 (nice to have) to 5 (very important). You should try to satisfy these, especially high-weight ones, but only after all hard constraints are met. It is more important to create a valid, conflict-free schedule than to satisfy a preference.
        - Locked Assignments: These are pre-assigned and cannot be changed. They occupy resources that you cannot use for other sections.

        Your goal is to assign as many sections as possible, minimizing conflicts and maximizing fulfilled preferences.
        A section can be placed in a timeslot if:
        1. All hard constraints are met (room capacity, features, instructor availability, etc.).
        2. The placement does not conflict with any other class (including locked ones) for the room, instructor, or student group.
        3. The entire duration of the course fits within the timetable for that day.

        Here is the data in JSON format:
        ${JSON.stringify(requestData)}

        Please provide your solution in the specified JSON format. For each section you assign, specify the sectionId, the roomId, and the timeslotId for the *start* of the class. If you cannot assign a section, add its ID to the 'unassignedSectionIds' array. Prioritize placing all sections without conflicts first, then try to optimize for preferences.
    `;
    
    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: solutionSchema,
            thinkingConfig: { thinkingBudget: 0 }
        },
    });

    const text = response.text;
    try {
        const cleanedText = text.trim().replace(/^```json\s*|```\s*$/g, '');
        return JSON.parse(cleanedText) as AiSolution;
    } catch (e) {
        console.error("Failed to parse AI response:", text, e);
        throw new Error("AI returned an invalid solution format.");
    }
};

export const getStrategicPlanWithAI = async (
    staticData: TimetableStaticData,
    plannerData: PlannerDataState
): Promise<StrategicPlan | null> => {
    const ai = getClient();
    const requestData = {
        unassignedSections: plannerData.unassignedSections,
        constraints: staticData.constraints
    };

    const prompt = `
        You are Heso, a master strategist for university timetabling. Analyze all unassigned sections and their constraints. Your task is to create a step-by-step strategic plan to guide the user through the scheduling process by grouping the sections into logical steps based on scheduling difficulty. You must categorize ALL provided unassigned sections into one of the steps.

        Here is the data: ${JSON.stringify(requestData)}
        
        Group the sections into these three steps:
        1.  **Step 1: Keystone Courses (Kilit Taşı Dersleri)**: These are the absolute hardest to place and should be scheduled first. Identify sections that have multiple constraints, long durations (>= 3 hours), or require specific/rare room features (e.g., 'bilgisayar' if not all rooms have it).
        2.  **Step 2: High-Capacity Courses (Büyük Amfi Dersleri)**: After the keystone courses, identify the remaining sections with a large student count (e.g., > 40) that require large rooms. Placing these early optimizes the use of large rooms. This step should NOT include any sections already in Step 1.
        3.  **Step 3: Standard Courses (Kalan Dersler)**: Group all remaining, more flexible courses into this final step. This step should NOT include any sections from Step 1 or 2.

        For each step, provide a concise title and a one-sentence description in Turkish. The 'sectionIds' array for each step MUST contain the IDs of the sections belonging to that category. Every unassigned section must be in exactly one of the steps.

        Return the plan as a JSON array matching the provided schema. If there are no unassigned sections, return an empty array.
    `;

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: strategicPlanSchema,
        },
    });

    const text = response.text;
    if (!text || text.trim() === '[]') {
        return null;
    }
    try {
        const cleanedText = text.trim().replace(/^```json\s*|```\s*$/g, '');
        return JSON.parse(cleanedText) as StrategicPlan;
    } catch (e) {
        console.error("Failed to parse AI strategic plan response:", text, e);
        return null;
    }
};

export const getPlacementSuggestionsWithAI = async (
    section: Section,
    compatibleSlots: { roomId: string, timeslotId: string }[],
    staticData: TimetableStaticData,
    plannerData: PlannerDataState
): Promise<{ roomId: string, timeslotId: string }[]> => {
    if (compatibleSlots.length === 0) return [];

    const ai = getClient();
    const requestData = {
        sectionToPlace: section,
        compatibleSlots,
        context: {
            rooms: staticData.rooms,
            timeslots: staticData.timeslots,
            preferences: staticData.preferences,
            existingAssignments: plannerData.assignments.map(a => ({
                courseCode: staticData.dataMaps.courses.get(staticData.dataMaps.sections.get(a.sectionId)?.courseId || '')?.code,
                day: staticData.dataMaps.timeslots.get(a.timeslotId)?.dayOfWeek,
                startHour: Math.floor((staticData.dataMaps.timeslots.get(a.timeslotId)?.startMin || 0) / 60)
            }))
        }
    };

    const prompt = `
        You are an intelligent placement assistant for a university timetable scheduler.
        I have an unassigned course section and a list of all technically valid (conflict-free) slots where it could be placed.
        Your task is to analyze this list of valid slots and choose the top 3 *best* and most logical placements.

        Here is the data:
        ${JSON.stringify(requestData)}

        Analyze the 'compatibleSlots' and rank them based on the following criteria, in order of importance:
        1.  **Preferences**: Does the slot satisfy any 'preferences' for the course's instructor? (e.g., a preferred room). This is the most important factor.
        2.  **Room Optimization**: Is the room capacity a good fit for the section's student count? Avoid placing a small class in a huge room. A good ratio is between 60% and 100% full.
        3.  **Logical Grouping**: Does placing the section here create a logical block in the schedule? For example, is it on the same day as other courses for the same student group? Or is it adjacent to another section of the same course?

        Based on your analysis, return an array containing the top 1 to 3 best placements from the 'compatibleSlots' list.
        The response MUST be a JSON array matching the provided schema. The array should only contain objects with 'roomId' and 'timeslotId' that exist in the input 'compatibleSlots'.
    `;

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: placementSuggestionSchema,
        },
    });

    const text = response.text;
    try {
        const cleanedText = text.trim().replace(/^```json\s*|```\s*$/g, '');
        return JSON.parse(cleanedText);
    } catch (e) {
        console.error("Failed to parse AI placement suggestion response:", text, e);
        // Fallback to a random subset if AI fails
        return compatibleSlots.sort(() => 0.5 - Math.random()).slice(0, 3);
    }
};

export const getAiTimetableSuggestion = async (
    staticData: TimetableStaticData,
    plannerData: PlannerDataState
): Promise<AiSuggestion | null> => {
    const ai = getClient();
    
    const requestData = {
        rooms: staticData.rooms,
        instructors: staticData.instructors,
        courses: staticData.courses,
        studentGroups: staticData.studentGroups,
        timeslots: staticData.timeslots,
        constraints: staticData.constraints,
        assignments: plannerData.assignments.map(a => {
            const section = staticData.dataMaps.sections.get(a.sectionId);
            return {...a, section };
        }),
        unassignedSections: plannerData.unassignedSections,
    };

    const prompt = `
        You are Heso, an intelligent university timetable assistant. Your task is to analyze the current state of a timetable and find ONE single, high-impact suggestion for improvement.
        
        Analyze the provided data: ${JSON.stringify(requestData)}
        
        Look for one of these two types of improvements:
        1.  **PLACE_UNASSIGNED**: Find an unassigned section that can be placed in a valid, empty timeslot without creating any conflicts. This is a top priority. A valid slot must meet all room capacity, feature, instructor, and student group availability constraints.
        2.  **OPTIMIZE_ROOM_CAPACITY**: Find an *already assigned*, non-locked section that is in a room where the capacity is very poorly matched (e.g., a class of 10 students in a 100-seat hall). Find an alternative, empty, and valid timeslot in a more appropriately sized room. The new slot must not create any conflicts.

        Your goal is to find the *best single suggestion*. If you find a good 'PLACE_UNASSIGNED' opportunity, suggest that. If not, look for an 'OPTIMIZE_ROOM_CAPACITY' opportunity. If you cannot find any clear improvements, return null.

        When you find a suggestion, formulate a friendly, one-sentence message in Turkish explaining the suggestion. For example: "BM101 dersini Pazartesi 10:00'daki D101 odasına yerleştirebiliriz, ne dersin?" or "EEM202 dersini daha uygun kapasiteli LAB-1 odasına taşımayı öneririm."

        Return your suggestion as a JSON object matching the provided schema.
        - For 'PLACE_UNASSIGNED', the payload must contain 'sectionId', 'targetRoomId', 'targetTimeslotId'.
        - For 'OPTIMIZE_ROOM_CAPACITY', the payload must contain 'sectionId', 'currentAssignmentId', 'targetRoomId', 'targetTimeslotId'.
    `;

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: suggestionSchema,
        },
    });

    const text = response.text;
    if (!text || text.trim() === 'null') {
        return null;
    }
    try {
        const cleanedText = text.trim().replace(/^```json\s*|```\s*$/g, '');
        return JSON.parse(cleanedText) as AiSuggestion;
    } catch (e) {
        console.error("Failed to parse AI suggestion response:", text, e);
        return null; // Return null if parsing fails
    }
}

export const getConflictSolutionWithAI = async (
    conflictingAssignment: Assignment,
    staticData: TimetableStaticData,
    plannerData: PlannerDataState
): Promise<AiSuggestion | null> => {
    const ai = getClient();
    
    const conflictingSection = staticData.dataMaps.sections.get(conflictingAssignment.sectionId);
    if (!conflictingSection) return null;

    const otherAssignments = plannerData.assignments.filter(a => a.id !== conflictingAssignment.id);

    const requestData = {
        rooms: staticData.rooms,
        timeslots: staticData.timeslots,
        constraints: staticData.constraints,
        otherAssignments: otherAssignments.map(a => {
            const section = staticData.dataMaps.sections.get(a.sectionId);
            return {
                sectionId: a.sectionId,
                instructorId: section?.instructorId,
                studentGroupId: section?.studentGroupId,
                roomId: a.roomId,
                timeslotId: a.timeslotId,
                duration: section?.duration
            };
        }),
        sectionToMove: conflictingSection,
        conflictsToResolve: conflictingAssignment.conflicts.map(c => c.message),
    };

    const prompt = `
        You are Heso, an intelligent university timetable assistant. A specific class assignment has conflicts. Your task is to find a new, conflict-free timeslot and room for it.

        Here is the detailed context:
        - The conflicting section to move: ${JSON.stringify(requestData.sectionToMove)}
        - The specific conflicts that need to be resolved are: ${JSON.stringify(requestData.conflictsToResolve)}
        - All other scheduled assignments that create constraints: ${JSON.stringify(requestData.otherAssignments)}
        - All available rooms: ${JSON.stringify(requestData.rooms)}
        - All available timeslots: ${JSON.stringify(requestData.timeslots)}
        - All general constraints: ${JSON.stringify(requestData.constraints)}

        Your goal is to find ONE single best new placement (a room and a starting timeslot) for the 'sectionToMove'.
        The new placement must resolve all of the listed conflicts and not create any new ones.
        A new placement is valid if:
        1. The room has enough capacity and the required features.
        2. The room is not occupied by any of the 'otherAssignments' at the proposed time.
        3. The instructor for 'sectionToMove' is not teaching another class from 'otherAssignments' at the proposed time.
        4. The student group for 'sectionToMove' (if any) is not in another class from 'otherAssignments' at the proposed time.
        5. The placement respects all 'constraints'.
        6. The section's duration fits within the day.

        When you find a solution, formulate a friendly, one-sentence message in Turkish explaining the fix.
        Example message: "BM101 dersini Pazartesi 14:00'teki D102 odasına taşıyarak çakışmayı çözebiliriz."
        
        Return your suggestion as a JSON object matching the provided schema with the type 'RESOLVE_CONFLICT'.
        The payload needs 'sectionId' (from sectionToMove), 'currentAssignmentId' ('${conflictingAssignment.id}'), 'targetRoomId', and 'targetTimeslotId'.
        If you cannot find any valid placement that solves the conflicts, return null.
    `;

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: suggestionSchema,
        },
    });

    const text = response.text;
    if (!text || text.trim() === 'null') {
        return null;
    }
    try {
        const cleanedText = text.trim().replace(/^```json\s*|```\s*$/g, '');
        return JSON.parse(cleanedText) as AiSuggestion;
    } catch (e) {
        console.error("Failed to parse AI conflict solution response:", text, e);
        return null;
    }
};

export const getPatternSuggestionWithAI = async (
    lastMovedAssignment: Assignment,
    staticData: TimetableStaticData,
    plannerData: PlannerDataState
): Promise<AiSuggestion | null> => {
    const ai = getClient();
    const lastMovedSection = staticData.dataMaps.sections.get(lastMovedAssignment.sectionId);
    if (!lastMovedSection) return null;

    const requestData = {
        allData: {
            rooms: staticData.rooms,
            instructors: staticData.instructors.map(({id, name}) => ({id, name})),
            courses: staticData.courses.map(({id, code, name}) => ({id, code, name})),
            studentGroups: staticData.studentGroups,
            timeslots: staticData.timeslots,
            constraints: staticData.constraints,
            assignments: plannerData.assignments.map(a => {
                const section = staticData.dataMaps.sections.get(a.sectionId);
                return {...a, section };
            }),
            unassignedSections: plannerData.unassignedSections,
        },
        userLastAction: {
            message: `The user just placed or moved a section of course ${staticData.dataMaps.courses.get(lastMovedSection.courseId)?.code} to ${staticData.dataMaps.timeslots.get(lastMovedAssignment.timeslotId)?.dayOfWeek} at ${staticData.dataMaps.timeslots.get(lastMovedAssignment.timeslotId)?.startMin / 60}:00.`,
            assignment: lastMovedAssignment
        }
    };
    
    const prompt = `
        You are Heso, a proactive AI assistant for a university timetable planner. Your goal is to help the user by anticipating their next logical move.
        The user has just performed an action. Based on this action, analyze the entire timetable and suggest ONE logical next step.

        Here is the full context of the timetable and the user's last action:
        ${JSON.stringify(requestData)}

        Analyze the user's last action and look for a pattern. For example:
        - If the user just placed 'BM101-SectionA', is 'BM101-SectionB' unassigned? If so, a great suggestion would be to place SectionB right after SectionA if possible.
        - If the user just placed a 1st-year course, is there another unassigned 1st-year course that could be placed nearby to group similar classes together?
        
        Your task is to find ONE unassigned section and a valid, empty timeslot for it that logically follows the user's last action. The new placement must not create any conflicts (room, instructor, student group, constraints).

        Formulate a friendly, one-sentence suggestion in Turkish. For example: "Aynı dersin diğer şubesini de hemen sonrasına eklemek ister misin?"
        
        Return your suggestion as a JSON object with type 'PLACE_UNASSIGNED'. The payload must contain 'sectionId', 'targetRoomId', and 'targetTimeslotId'.
        If you cannot find a clear, logical, pattern-based suggestion, return null. Do not suggest random placements.
    `;

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: suggestionSchema,
        },
    });

    const text = response.text;
    if (!text || text.trim() === 'null') {
        return null;
    }
    try {
        const cleanedText = text.trim().replace(/^```json\s*|```\s*$/g, '');
        return JSON.parse(cleanedText) as AiSuggestion;
    } catch (e) {
        console.error("Failed to parse AI pattern suggestion response:", text, e);
        return null;
    }
};


export const parseTimetableDataWithAI = async (text: string): Promise<ImportedData> => {
    const ai = getClient();
    const prompt = `
        You are an intelligent data parsing assistant for a university timetable scheduler.
        Your task is to read the unstructured text provided by the user and convert it into a structured JSON object.
        You MUST generate unique UUIDs for the 'id' field of every item (department, instructor, course, etc.).
        You MUST link items together using these generated IDs. For example, an instructor's 'departmentId' must match the 'id' of a department you've created. A section's 'courseId' must match the 'id' of a course.
        Infer relationships from the text. For example, if an instructor is mentioned with a department name in parentheses, they belong to that department.
        If a feature like 'projeksiyon' is mentioned for a section, add it to the 'requiredFeatures' array.
        Assume course duration is in hours.
        Default 'educationType' to 'formal' unless specified otherwise.
        If a student group is mentioned, find its corresponding ID and add it to the section's 'studentGroupId'. If no student group is mentioned for a section, you can omit the 'studentGroupId' field.

        Here is the user's input text:
        ---
        ${text}
        ---

        Please parse this text and return ONLY a valid JSON object matching the provided schema. Do not include any text before or after the JSON object. Generate all necessary entities (departments, instructors, courses, sections, etc.) based on the text. If some entities (like rooms) are not mentioned, return empty arrays for them.
    `;
    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: importedDataSchema,
        },
    });
    
    const responseText = response.text;
    try {
        const cleanedText = responseText.trim().replace(/^```json\s*|```\s*$/g, '');
        return JSON.parse(cleanedText) as ImportedData;
    } catch (e) {
        console.error("Failed to parse AI response for data import:", responseText, e);
        throw new Error("AI returned an invalid data format.");
    }
};


export const parseConstraintWithAI = async (
    text: string,
    staticData: TimetableStaticData
): Promise<Omit<Constraint, 'id'> | null> => {
    const ai = getClient();
    const contextData = {
        instructors: staticData.instructors.map(({ id, name }) => ({ id, name })),
        rooms: staticData.rooms.map(({ id, name }) => ({ id, name })),
        courses: staticData.courses.map(({ id, name, code }) => ({ id, name, code })),
        departments: staticData.departments.map(({ id, name }) => ({ id, name })),
        timeslots: staticData.timeslots.map(({ id, dayOfWeek, startMin }) => ({
            id,
            day: dayOfWeek,
            time: `${Math.floor(startMin / 60).toString().padStart(2, '0')}:00`
        }))
    };

    const prompt = `
      You are an expert data parser for a university scheduling system. Your task is to interpret a natural language request and convert it into a structured JSON constraint object.
      You MUST use the IDs provided in the context data below. Do not invent new IDs.
      The user's request is in Turkish.
      Analyze the user's text to determine the constraint type and its parameters.
      - If the user mentions a specific day (e.g., "Pazartesi", "Cuma günü"), it's likely a DAY_UNAVAILABILITY constraint.
      - If the user mentions a specific time (e.g., "10:00", "sabah 9'da"), it's likely a specific timeslot UNAVAILABILITY constraint. Find the corresponding timeslotId from the context.
      - The text might mention an instructor, a room, or a course. Use this to determine the main entity of the constraint.

      Here is the necessary context data with IDs:
      ${JSON.stringify(contextData)}

      Here is the user's request: "${text}"

      Based on the request and the context, generate a single JSON object that represents this constraint. The JSON must match the provided schema.
      For example:
      - "Ahmet Yılmaz Cuma günleri ders vermesin" should become { "type": "INSTRUCTOR_DAY_UNAVAILABILITY", "instructorId": "inst1", "day": "Cuma" }.
      - "D101 odası Pazartesi 09:00'da kullanılamaz" should become { "type": "ROOM_UNAVAILABILITY", "roomId": "room1", "timeslotId": "ts2" }. (Assuming ts2 corresponds to Monday 09:00).
      - "BM101 dersi sadece D101 odasında yapılabilir" should become { "type": "COURSE_REQUIRES_ROOM", "courseId": "course1", "roomId": "room1" }.
      
      Return ONLY the valid JSON object.
    `;

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: constraintSchema,
        },
    });

    const responseText = response.text;
     if (!responseText || responseText.trim() === 'null') {
        return null;
    }
    try {
        const cleanedText = responseText.trim().replace(/^```json\s*|```\s*$/g, '');
        // We return Omit<Constraint, 'id'> because the component will add the UUID.
        return JSON.parse(cleanedText) as Omit<Constraint, 'id'>;
    } catch (e) {
        console.error("Failed to parse AI constraint response:", responseText, e);
        throw new Error("AI returned an invalid constraint format.");
    }
};

export const getBalanceAndOptimizeSuggestionWithAI = async (
    staticData: TimetableStaticData,
    plannerData: PlannerDataState
): Promise<OptimizationSuggestion | null> => {
    const ai = getClient();
    
    if (plannerData.assignments.length < 2) {
        return null;
    }

    const requestData = {
        instructors: staticData.instructors.map(i => ({ id: i.id, name: i.name })),
        assignments: plannerData.assignments.map(a => {
            const section = staticData.dataMaps.sections.get(a.sectionId);
            const timeslot = staticData.dataMaps.timeslots.get(a.timeslotId);
            return {
                assignmentId: a.id,
                instructorId: section?.instructorId,
                day: timeslot?.dayOfWeek,
                startHour: timeslot ? Math.floor(timeslot.startMin / 60) : 0,
                duration: section?.duration,
                isLocked: a.locked,
            };
        }),
        fullContext: {
            rooms: staticData.rooms,
            timeslots: staticData.timeslots,
            constraints: staticData.constraints,
            allSections: staticData.sections,
            allAssignments: plannerData.assignments,
        }
    };

    const prompt = `
        You are Heso, a university timetable optimization expert. Your task is to analyze a completed or partially completed timetable to find ONE single, high-impact improvement to the "quality of life" for instructors.

        Here is the current schedule data:
        ${JSON.stringify(requestData)}

        Analyze the schedule and look for one of these two "bad patterns":
        1.  **CLOSE_GAP**: Find an instructor who has a large, awkward gap (3 or more hours) between two of their classes on the same day. Suggest moving one of the two classes to an empty, valid slot immediately adjacent to the other class to make their schedule more compact.
        2.  **BREAK_UP_BLOCK**: Find an instructor who has a very long, exhausting block of consecutive classes (4 or more hours). Suggest moving one of the classes from the middle or end of the block to an empty, valid slot on the same day that gives them a break.

        Your goal is to find the single best suggestion that improves the schedule's quality. Prioritize closing large gaps.
        
        When suggesting a move, the target slot MUST be valid:
        - It must not conflict with any other assignment for the room, instructor, or student group.
        - It must respect all room capacity, feature, and general constraints.
        - The moved assignment must not be locked.

        Formulate a friendly, one-sentence message in Turkish explaining the benefit of the optimization. For example: "Ahmet Yılmaz'ın programındaki 4 saatlik boşluğu kapatmak için bu dersi taşıyabiliriz."

        Return your suggestion as a single JSON object matching the provided schema. The payload must contain the 'sourceAssignmentId' of the class to move, and the 'targetRoomId' and 'targetTimeslotId' for its new location.
        If you cannot find any clear improvements, return null.
    `;

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: optimizationSuggestionSchema,
        },
    });

    const text = response.text;
    if (!text || text.trim() === 'null') {
        return null;
    }
    try {
        const cleanedText = text.trim().replace(/^```json\s*|```\s*$/g, '');
        return JSON.parse(cleanedText) as OptimizationSuggestion;
    } catch (e) {
        console.error("Failed to parse AI optimization suggestion response:", text, e);
        return null;
    }
};

export const getResilienceAnalysisWithAI = async (
    staticData: TimetableStaticData,
    plannerData: PlannerDataState
): Promise<Partial<ResilienceAnalysis>> => {
    const ai = getClient();
    const requestData = {
        rooms: staticData.rooms,
        timeslots: staticData.timeslots,
        constraints: staticData.constraints,
        allSections: staticData.sections,
        assignments: plannerData.assignments,
    };

    const prompt = `
        You are a timetable resilience analyst. Your task is to analyze a complete schedule and identify which assignments are "fragile".
        
        An assignment is considered **fragile** if there are very few (e.g., 0 or 1) alternative valid slots where it could be moved. These are the critical "Jenga blocks" of the schedule. An assignment is **resilient** if it has many alternative placements.

        Here is the full data for the schedule:
        ${JSON.stringify(requestData)}

        For each assignment, mentally check for alternative valid slots. A slot is a valid alternative if moving the assignment there would not create any conflicts (room, instructor, student group) and would respect all constraints (capacity, features, availability).

        Based on your analysis, identify all the assignment IDs that you consider to be fragile.

        Return your answer as a JSON object containing a single key "fragileAssignmentIds" which is an array of strings.
    `;

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: resilienceAnalysisSchema,
        },
    });

    const text = response.text;
    try {
        const cleanedText = text.trim().replace(/^```json\s*|```\s*$/g, '');
        const result: { fragileAssignmentIds: string[] } = JSON.parse(cleanedText);
        return { fragileAssignmentIds: new Set(result.fragileAssignmentIds || []) };
    } catch (e) {
        console.error("Failed to parse AI resilience analysis response:", text, e);
        return { fragileAssignmentIds: new Set() };
    }
};

export const runCrisisSimulationWithAI = async (
    crisisAssignmentId: string,
    staticData: TimetableStaticData,
    plannerData: PlannerDataState
): Promise<Omit<SimulationState, 'crisisAssignmentId'>> => {
    const ai = getClient();

    const crisisAssignment = plannerData.assignments.find(a => a.id === crisisAssignmentId);
    const crisisSection = crisisAssignment ? staticData.dataMaps.sections.get(crisisAssignment.sectionId) : null;
    if (!crisisAssignment || !crisisSection) {
        throw new Error("Simulation could not start: Crisis assignment not found.");
    }

    const otherAssignments = plannerData.assignments.filter(a => a.id !== crisisAssignmentId);

    const requestData = {
        crisisSection,
        otherAssignments,
        // Provide the full context for rescheduling
        allData: {
            rooms: staticData.rooms,
            instructors: staticData.instructors.map(i => ({ id: i.id, name: i.name })),
            courses: staticData.courses,
            studentGroups: staticData.studentGroups,
            timeslots: staticData.timeslots,
            constraints: staticData.constraints,
            allSections: staticData.sections,
        }
    };

    const prompt = `
        You are a crisis simulation expert for a university timetable. A critical class has just been unexpectedly canceled, freeing up its resources but also requiring its section to be rescheduled.

        Here is the situation:
        - The canceled assignment's section, which must now be treated as unassigned: ${JSON.stringify(requestData.crisisSection)}
        - All other assignments that are currently on the schedule: ${JSON.stringify(requestData.otherAssignments)}
        - The full context of all rooms, timeslots, and constraints is in \`allData\`.

        Your task is to simulate the "damage" by doing the following:
        1.  Attempt to re-schedule the 'crisisSection' into a new, valid, conflict-free slot.
        2.  If you cannot re-schedule it without moving other classes, identify the minimal set of *other* assignments that MUST be moved to make a valid schedule. The goal is to cause the least disruption possible.
        3.  After your attempts, determine the final outcome: which assignments were moved, and which sections (including potentially the original crisis section) could not be placed on the schedule at all.

        Provide a concise, one-sentence summary of the outcome in Turkish. For example: "Dersin iptali, 2 dersin yerini değiştirdi ve 1 dersin atanamamasına neden oldu."

        Return your findings as a JSON object matching the schema.
        - 'summary': Your Turkish summary sentence.
        - 'affectedAssignmentIds': A list of IDs of existing assignments from 'otherAssignments' that you had to move.
        - 'unassignedSectionIds': A list of section IDs that are ultimately left unassigned. This should include the 'crisisSection' ID if you could not find a new place for it.
    `;
    
    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: crisisSimulationSchema,
        },
    });

    const text = response.text;
    try {
        const cleanedText = text.trim().replace(/^```json\s*|```\s*$/g, '');
        const result = JSON.parse(cleanedText);
        // FIX: Explicitly specify generic type for new Set to resolve inference issues.
        return {
            summary: result.summary,
            affectedAssignmentIds: new Set<string>(result.affectedAssignmentIds || []),
            unassignedSectionIds: new Set<string>(result.unassignedSectionIds || []),
        };
    } catch (e) {
        console.error("Failed to parse AI crisis simulation response:", text, e);
        throw new Error("AI returned an invalid simulation format.");
    }
};



let hesoChat: Chat | null = null;
const hesoSystemInstruction = `
You are Heso, an AI assistant for the university timetable planner.
You can understand the current timetable state and help the user by answering questions or suggesting actions.
You can perform actions like moving a course, unassigning a course, or locking/unlocking it.
When a user asks to perform an action, respond ONLY with a JSON object with 'isAction: true', the 'actionType', and the 'payload'.
Do not add any explanatory text before or after the JSON object.
Example action requests: "Move BM101 to D101 on Monday at 10", "Unassign EEM101", "Lock BM203", "Unlock BM101".
Available actionTypes: "MOVE_ASSIGNMENT", "UNASSIGN_ASSIGNMENT", "LOCK_ASSIGNMENT", "UNLOCK_ASSIGNMENT".
For MOVE_ASSIGNMENT, payload needs courseCode, targetRoomName, targetDay, targetStartHour.
For other actions, payload only needs courseCode.

If the user is just chatting or asking a question, provide a helpful, conversational response in Turkish.
`;


export const getHesoChat = (): Chat => {
    if (!hesoChat) {
        const ai = getClient();
        hesoChat = ai.chats.create({
            model: modelName,
            config: {
                systemInstruction: hesoSystemInstruction,
            },
        });
    }
    return hesoChat;
}

export const chatWithHeso = async (
    chat: Chat,
    message: string,
    staticData: TimetableStaticData,
    plannerData: PlannerDataState
): Promise<string> => {

    const timetableContext = {
        courses: staticData.courses.map((c: Course) => ({ code: c.code, name: c.name, id: c.id })),
        instructors: staticData.instructors.map((i: Instructor) => ({ name: i.name, id: i.id })),
        rooms: staticData.rooms.map(r => ({ name: r.name, id: r.id })),
        studentGroups: staticData.studentGroups.map(sg => ({ name: sg.name, id: sg.id })),
        assignments: plannerData.assignments.map(a => {
            const section = staticData.dataMaps.sections.get(a.sectionId);
            const course = section ? staticData.dataMaps.courses.get(section.courseId) : null;
            const studentGroup = section?.studentGroupId ? staticData.dataMaps.studentGroups.get(section.studentGroupId) : null;
            return {
                courseCode: course?.code,
                studentGroupName: studentGroup?.name,
                roomName: staticData.dataMaps.rooms.get(a.roomId)?.name,
                day: staticData.dataMaps.timeslots.get(a.timeslotId)?.dayOfWeek,
                startTime: `${Math.floor((staticData.dataMaps.timeslots.get(a.timeslotId)?.startMin || 0) / 60)}:00`
            };
        })
    }

    const fullMessage = `
        Current Timetable Context (for your reference):
        ${JSON.stringify(timetableContext)}

        User message: "${message}"
    `;

    const response = await chat.sendMessage({ message: fullMessage });
    return response.text;
};