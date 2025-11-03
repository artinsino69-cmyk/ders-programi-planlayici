import { Department, Instructor, Room, Course, Section, ImportedData, EducationType, TimetableData, StudentGroup } from '../types';
import { generateUUID } from '../utils/helpers';

declare const Papa: any;

type CsvFileMap = {
    departments?: File;
    instructors?: File;
    rooms?: File;
    courses?: File;
    sections?: File;
    studentGroups?: File;
};

export const importScheduleFromJSON = (file: File): Promise<TimetableData> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const result = event.target?.result;
                if (typeof result !== 'string') {
                    throw new Error('Dosya okunamadı.');
                }
                const data = JSON.parse(result) as TimetableData;
                // Basic validation
                if (!data.assignments || !data.unassignedSections || !data.departments || !data.courses) {
                    throw new Error('Geçersiz dosya formatı. Gerekli alanlar eksik.');
                }
                resolve(data);
            } catch (e) {
                reject(new Error(`JSON ayrıştırma hatası: ${(e as Error).message}`));
            }
        };
        reader.onerror = () => {
            reject(new Error('Dosya okunurken bir hata oluştu.'));
        };
        reader.readAsText(file);
    });
};


const parseFile = <T>(file: File): Promise<T[]> => {
    return new Promise((resolve, reject) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results: { data: T[], errors: any[] }) => {
                if (results.errors.length > 0) {
                    reject(new Error(`CSV ayrıştırma hatası: ${results.errors[0].message}`));
                } else {
                    resolve(results.data);
                }
            },
            error: (error: Error) => {
                reject(error);
            }
        });
    });
};

export const processImportedFiles = async (files: CsvFileMap): Promise<ImportedData> => {
    const importedData: ImportedData = {};

    // 1. Departments
    const departmentMap = new Map<string, string>(); // name -> id
    if (files.departments) {
        const rawDepartments = await parseFile<{ name: string }>(files.departments);
        importedData.departments = rawDepartments.map(d => {
            if (!d.name) throw new Error("Bölümler dosyasında 'name' sütunu eksik veya boş.");
            const newId = generateUUID();
            departmentMap.set(d.name.trim().toLowerCase(), newId);
            return { id: newId, name: d.name.trim() };
        });
    }

    // 2. Student Groups
    const studentGroupMap = new Map<string, string>(); // name -> id
    if (files.studentGroups) {
        if (!files.departments) throw new Error("Öğrenci gruplarını içe aktarmak için bölümleri de sağlamalısınız.");
        const rawStudentGroups = await parseFile<{ name: string; department_name: string }>(files.studentGroups);
        importedData.studentGroups = rawStudentGroups.map(sg => {
            if (!sg.name || !sg.department_name) throw new Error("Öğrenci Grupları dosyasında 'name' veya 'department_name' sütunu eksik.");
            const departmentId = departmentMap.get(sg.department_name.trim().toLowerCase());
            if (!departmentId) throw new Error(`Öğrenci grubu '${sg.name}' için belirtilen bölüm '${sg.department_name}' bulunamadı.`);
            const newId = generateUUID();
            studentGroupMap.set(sg.name.trim().toLowerCase(), newId);
            return { id: newId, name: sg.name.trim(), departmentId };
        });
    }

    // 3. Instructors
    const instructorMap = new Map<string, string>(); // name -> id
    if (files.instructors) {
        if (!files.departments) throw new Error("Hocaları içe aktarmak için bölümleri de sağlamalısınız.");
        const rawInstructors = await parseFile<{ name: string; department_name: string }>(files.instructors);
        importedData.instructors = rawInstructors.map(i => {
             if (!i.name || !i.department_name) throw new Error("Hocalar dosyasında 'name' veya 'department_name' sütunu eksik.");
            const departmentId = departmentMap.get(i.department_name.trim().toLowerCase());
            if (!departmentId) throw new Error(`Hoca '${i.name}' için belirtilen bölüm '${i.department_name}' bulunamadı.`);
            const newId = generateUUID();
            instructorMap.set(i.name.trim().toLowerCase(), newId);
            return { id: newId, name: i.name.trim(), departmentId };
        });
    }

    // 4. Courses
    const courseMap = new Map<string, string>(); // code -> id
    if (files.courses) {
        if (!files.departments) throw new Error("Dersleri içe aktarmak için bölümleri de sağlamalısınız.");
        const rawCourses = await parseFile<{ code: string; name: string; department_name: string; color?: string }>(files.courses);
        importedData.courses = rawCourses.map(c => {
             if (!c.code || !c.name || !c.department_name) throw new Error("Dersler dosyasında 'code', 'name', veya 'department_name' sütunu eksik.");
            const departmentId = departmentMap.get(c.department_name.trim().toLowerCase());
            if (!departmentId) throw new Error(`Ders '${c.code}' için belirtilen bölüm '${c.department_name}' bulunamadı.`);
            const newId = generateUUID();
            courseMap.set(c.code.trim().toLowerCase(), newId);
            return { id: newId, code: c.code.trim(), name: c.name.trim(), departmentId, color: c.color?.trim() };
        });
    }

    // 5. Rooms
    if (files.rooms) {
        const rawRooms = await parseFile<{ name: string; capacity: string; features?: string }>(files.rooms);
        importedData.rooms = rawRooms.map(r => {
            if (!r.name || !r.capacity) throw new Error("Odalar dosyasında 'name' veya 'capacity' sütunu eksik.");
            const capacity = parseInt(r.capacity, 10);
            if (isNaN(capacity)) throw new Error(`Oda '${r.name}' için kapasite değeri geçersiz: '${r.capacity}'.`);
            const features = r.features ? r.features.split(',').map(f => f.trim()).filter(Boolean) : [];
            return { id: generateUUID(), name: r.name.trim(), capacity, features };
        });
    }
    
    // 6. Sections
    if (files.sections) {
        if (!files.courses || !files.instructors) throw new Error("Şubeleri içe aktarmak için dersleri ve hocaları da sağlamalısınız.");
        const rawSections = await parseFile<{ course_code: string; instructor_name: string; student_group_name?: string; student_count: string; duration: string; required_features?: string; education_type?: string }>(files.sections);
        importedData.sections = rawSections.map(s => {
            if (!s.course_code || !s.instructor_name || !s.student_count || !s.duration) {
                throw new Error("Şubeler dosyasında gerekli sütunlardan biri eksik ('course_code', 'instructor_name', 'student_count', 'duration').");
            }
            const courseId = courseMap.get(s.course_code.trim().toLowerCase());
            if (!courseId) throw new Error(`Şube için belirtilen ders kodu '${s.course_code}' bulunamadı.`);
            const instructorId = instructorMap.get(s.instructor_name.trim().toLowerCase());
            if (!instructorId) throw new Error(`Şube için belirtilen hoca '${s.instructor_name}' bulunamadı.`);

            let studentGroupId: string | undefined;
            if (s.student_group_name) {
                if (!files.studentGroups) throw new Error("Şubelerde 'student_group_name' kullanmak için öğrenci gruplarını da içe aktarmalısınız.");
                studentGroupId = studentGroupMap.get(s.student_group_name.trim().toLowerCase());
                if (!studentGroupId) throw new Error(`Şube için belirtilen öğrenci grubu '${s.student_group_name}' bulunamadı.`);
            }

            const studentCount = parseInt(s.student_count, 10);
            const duration = parseInt(s.duration, 10);
            if (isNaN(studentCount) || isNaN(duration)) throw new Error(`Şube '${s.course_code}/${s.instructor_name}' için öğrenci sayısı veya süre geçersiz.`);

            const requiredFeatures = s.required_features ? s.required_features.split(',').map(f => f.trim()).filter(Boolean) : [];
            const educationType = (s.education_type === 'evening' ? 'evening' : 'formal') as EducationType;

            return { id: generateUUID(), courseId, instructorId, studentGroupId, studentCount, duration, requiredFeatures, educationType };
        });
    }

    return importedData;
};