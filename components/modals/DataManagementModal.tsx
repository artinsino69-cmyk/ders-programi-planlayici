import React, { useState, useMemo } from 'react';
import { TimetableStaticData, Department, Instructor, Room, Course, Section, Constraint, EducationType, Timeslot, StudentGroup, Day, Preference } from '../../types';
import { Icon } from '../ui/Icon';
import { generateUUID } from '../../utils/helpers';
import { DAYS_OF_WEEK, HOUR_START, HOUR_END } from '../../constants';
import { useToast } from '../../contexts/ToastContext';
import { parseConstraintWithAI } from '../../services/aiService';

type EditableData = Omit<TimetableStaticData, 'dataMaps' | 'timeslots'>;

interface DataManagementModalProps {
    onClose: () => void;
    staticData: TimetableStaticData;
    onSave: (newData: EditableData) => void;
    onOpenImportModal: () => void;
    onOpenAiImportModal: () => void;
    addToast: (options: { message: string; type: 'success' | 'error' | 'info' | 'warning' }) => void;
}

type Tab = 'departments' | 'instructors' | 'rooms' | 'courses' | 'sections' | 'studentGroups' | 'constraints' | 'preferences';
type PendingDeletions = { [key in Tab]?: Set<string> };

const inputClass = "p-1 rounded bg-white/50 dark:bg-gray-600/50 border border-gray-300 dark:border-gray-500 w-full text-sm";
const selectClass = "p-1 rounded bg-white/50 dark:bg-gray-600/50 border border-gray-300 dark:border-gray-500 w-full text-sm";
const buttonClass = "p-1.5 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-500";


const DataManagementModal: React.FC<DataManagementModalProps> = ({ onClose, staticData, onSave, onOpenImportModal, onOpenAiImportModal, addToast }) => {
    const [activeTab, setActiveTab] = useState<Tab>('departments');
    const [data, setData] = useState<EditableData>({
        departments: JSON.parse(JSON.stringify(staticData.departments)),
        instructors: JSON.parse(JSON.stringify(staticData.instructors)),
        rooms: JSON.parse(JSON.stringify(staticData.rooms)),
        courses: JSON.parse(JSON.stringify(staticData.courses)),
        sections: JSON.parse(JSON.stringify(staticData.sections)),
        studentGroups: JSON.parse(JSON.stringify(staticData.studentGroups)),
        constraints: JSON.parse(JSON.stringify(staticData.constraints)),
        preferences: JSON.parse(JSON.stringify(staticData.preferences)),
    });
    const [pendingDeletions, setPendingDeletions] = useState<PendingDeletions>({});
    const [searchTerms, setSearchTerms] = useState<{[key in Tab]?: string}>({});
    const [aiConstraintText, setAiConstraintText] = useState('');
    const [isAiParsing, setIsAiParsing] = useState(false);
    const [selectedIds, setSelectedIds] = useState<{ [key in Tab]?: Set<string> }>({});


    const handleSave = () => {
        let finalData = { ...data };
        for (const key in pendingDeletions) {
            const tab = key as Tab;
            const idsToDelete = pendingDeletions[tab];
            if (idsToDelete && idsToDelete.size > 0) {
                // Create a temporary copy to modify
                let currentItems = [...(finalData as any)[tab]];
                // Filter out the items marked for deletion
                (finalData as any)[tab] = currentItems.filter((item: any) => !idsToDelete.has(item.id));
            }
        }
        onSave(finalData);
        onClose();
    };

    const handleAddSectionToCourse = (courseId: string) => {
         if (data.instructors.length > 0) {
            const newItemId = generateUUID();
            setData(d => ({...d, sections: [...d.sections, {id: newItemId, courseId: courseId, instructorId: data.instructors[0].id, studentCount: 25, requiredFeatures: [], duration: 1, educationType: 'formal'}]}));
        } else {
             addToast({ message: 'Şube eklemek için önce en az bir hoca eklemelisiniz.', type: 'warning' });
        }
    };
    
    const handleAddConstraint = (category: 'instructor' | 'room' | 'course') => {
        let newConstraint: Constraint | null = null;
        switch (category) {
            case 'instructor':
                if (data.instructors.length === 0) {
                    addToast({ message: 'Hoca kısıtlaması eklemek için önce hoca eklemelisiniz.', type: 'warning' });
                    return;
                }
                newConstraint = { id: generateUUID(), type: 'INSTRUCTOR_DAY_UNAVAILABILITY', instructorId: data.instructors[0].id, day: 'Pazartesi' };
                break;
            case 'room':
                 if (data.rooms.length === 0) {
                    addToast({ message: 'Oda kısıtlaması eklemek için önce oda eklemelisiniz.', type: 'warning' });
                    return;
                }
                newConstraint = { id: generateUUID(), type: 'ROOM_DAY_UNAVAILABILITY', roomId: data.rooms[0].id, day: 'Pazartesi' };
                break;
            case 'course':
                if (data.courses.length === 0 || data.rooms.length === 0) {
                     addToast({ message: 'Ders kısıtlaması eklemek için önce ders ve oda eklemelisiniz.', type: 'warning' });
                    return;
                }
                newConstraint = { id: generateUUID(), type: 'COURSE_REQUIRES_ROOM', courseId: data.courses[0].id, roomId: data.rooms[0].id };
                break;
        }
        if (newConstraint) {
            setData(prev => ({ ...prev, constraints: [...prev.constraints, newConstraint!] }));
        }
    };

    const handleAiConstraintAdd = async () => {
        if (!aiConstraintText.trim()) {
            addToast({ message: 'Lütfen bir kısıtlama metni girin.', type: 'warning' });
            return;
        }
        setIsAiParsing(true);
        try {
            const parsedConstraint = await parseConstraintWithAI(aiConstraintText, staticData);
            if (parsedConstraint) {
                const newConstraint: Constraint = { ...parsedConstraint, id: generateUUID() } as Constraint;
                setData(prev => ({...prev, constraints: [newConstraint, ...prev.constraints]}));
                addToast({ message: 'AI kısıtlamayı başarıyla ekledi!', type: 'success' });
                setAiConstraintText('');
            } else {
                 addToast({ message: 'AI metinden bir kısıtlama çıkaramadı.', type: 'info' });
            }
        } catch (error) {
             addToast({ message: `AI hatası: ${(error as Error).message}`, type: 'error' });
        } finally {
            setIsAiParsing(false);
        }
    };

    const handleAddItem = (tab: Tab) => {
        const newItemId = generateUUID();
        switch (tab) {
            case 'departments':
                setData(d => ({ ...d, departments: [...d.departments, { id: newItemId, name: 'Yeni Bölüm' }] }));
                break;
            case 'instructors':
                if (data.departments.length > 0) {
                    setData(d => ({ ...d, instructors: [...d.instructors, { id: newItemId, name: 'Yeni Hoca', departmentId: data.departments[0].id }] }));
                }
                break;
            case 'rooms':
                setData(d => ({...d, rooms: [...d.rooms, {id: newItemId, name: 'Yeni Oda', capacity: 30, features: []}]}));
                break;
            case 'courses':
                 if (data.departments.length > 0) {
                    setData(d => ({...d, courses: [...d.courses, {id: newItemId, code: 'DERS101', name: 'Yeni Ders', departmentId: data.departments[0].id, color: '#cccccc'}]}));
                 }
                break;
            case 'studentGroups':
                 if (data.departments.length > 0) {
                    setData(d => ({...d, studentGroups: [...d.studentGroups, {id: newItemId, name: 'Yeni Öğrenci Grubu', departmentId: data.departments[0].id}]}));
                 }
                break;
            case 'sections':
                if (data.courses.length > 0) handleAddSectionToCourse(data.courses[0].id);
                else addToast({ message: 'Şube eklemek için önce en az bir ders eklemelisiniz.', type: 'warning' });
                break;
            case 'constraints':
                handleAddConstraint('instructor');
                break;
            case 'preferences':
                if (data.instructors.length > 0 && data.rooms.length > 0) {
                     setData(d => ({...d, preferences: [...d.preferences, {id: newItemId, type: 'INSTRUCTOR_ROOM_PREFERENCE', entityId: data.instructors[0].id, preferredId: data.rooms[0].id, weight: 3}]}));
                } else {
                    addToast({ message: 'Tercih eklemek için önce hoca ve oda eklemelisiniz.', type: 'warning' });
                }
                break;
        }
    };
    
    const handleUpdateItem = <T extends keyof EditableData>(tab: T, id: string, field: string, value: any) => {
         setData(prev => ({
            ...prev,
            [tab]: prev[tab].map((item: any) => item.id === id ? { ...item, [field]: value } : item)
        }));
    };

    const handleConstraintTypeChange = (id: string, newType: Constraint['type']) => {
        setData(prev => ({
            ...prev,
            constraints: prev.constraints.map(c => {
                if (c.id === id) {
                    const defaultTimeslot = staticData.timeslots.find(ts => ts.dayOfWeek === 'Pazartesi' && ts.startMin === HOUR_START * 60) || staticData.timeslots[0];
                    switch (newType) {
                        case 'INSTRUCTOR_DAY_UNAVAILABILITY':
                            return { id: c.id, type: newType, instructorId: 'instructorId' in c ? c.instructorId : data.instructors[0].id, day: 'Pazartesi' };
                        case 'INSTRUCTOR_UNAVAILABILITY':
                            return { id: c.id, type: newType, instructorId: 'instructorId' in c ? c.instructorId : data.instructors[0].id, timeslotId: defaultTimeslot.id };
                        case 'ROOM_DAY_UNAVAILABILITY':
                            return { id: c.id, type: newType, roomId: 'roomId' in c ? c.roomId : data.rooms[0].id, day: 'Pazartesi' };
                        case 'ROOM_UNAVAILABILITY':
                             return { id: c.id, type: newType, roomId: 'roomId' in c ? c.roomId : data.rooms[0].id, timeslotId: defaultTimeslot.id };
                        case 'ROOM_DEPARTMENT_ONLY':
                            return { id: c.id, type: newType, roomId: 'roomId' in c ? c.roomId : data.rooms[0].id, departmentId: data.departments[0].id };
                        case 'COURSE_REQUIRES_ROOM':
                             return { id: c.id, type: newType, courseId: 'courseId' in c ? c.courseId : data.courses[0].id, roomId: 'roomId' in c ? c.roomId : data.rooms[0].id };
                    }
                }
                return c;
            })
        }));
    };

    const handlePreferenceTypeChange = (id: string, newType: Preference['type']) => {
        setData(prev => ({
            ...prev,
            preferences: prev.preferences.map(p => {
                if (p.id === id) {
                    switch (newType) {
                        case 'INSTRUCTOR_ROOM_PREFERENCE':
                            return { id, type: newType, entityId: data.instructors[0]?.id, preferredId: data.rooms[0]?.id, weight: 3 };
                        case 'COURSE_TIME_PREFERENCE':
                            const defaultTimeslot = staticData.timeslots.find(ts => ts.dayOfWeek === 'Pazartesi' && ts.startMin === HOUR_START * 60) || staticData.timeslots[0];
                            return { id, type: newType, entityId: data.courses[0]?.id, preferredId: defaultTimeslot.id, weight: 3 };
                    }
                }
                return p;
            })
        }));
    };
    
    const handleDeleteItem = (tab: Tab, id: string) => {
        const idsToDelete = new Set([id]);
        handleDeleteSelected(tab, idsToDelete);
    };

    const handleDeleteSelected = (tab: Tab, idsToDelete: Set<string>) => {
        if (!idsToDelete || idsToDelete.size === 0) return;

        let dependencyMessages: string[] = [];
        let cascadedDeletions: PendingDeletions = {};

        const calculateDependencies = (initialIds: Set<string>, initialTab: Tab) => {
            const toDelete: Required<Omit<PendingDeletions, 'preferences'>> & { preferences: Set<string> } = {
                departments: new Set(), instructors: new Set(), rooms: new Set(), courses: new Set(),
                sections: new Set(), studentGroups: new Set(), constraints: new Set(), preferences: new Set(),
            };
            toDelete[initialTab] = new Set(initialIds);

            let changed = true;
            while(changed) {
                changed = false;
                const prevTotal = Array.from(Object.values(toDelete)).reduce((sum, s) => sum + s.size, 0);

                // Dept -> Instructors, Courses, StudentGroups
                data.instructors.forEach(i => { if (toDelete.departments.has(i.departmentId)) toDelete.instructors.add(i.id) });
                data.courses.forEach(c => { if (toDelete.departments.has(c.departmentId)) toDelete.courses.add(c.id) });
                data.studentGroups.forEach(sg => { if (toDelete.departments.has(sg.departmentId)) toDelete.studentGroups.add(sg.id) });

                // Course/Instructor/Group/Room -> Sections
                data.sections.forEach(s => {
                    if (toDelete.courses.has(s.courseId) || toDelete.instructors.has(s.instructorId) || (s.studentGroupId && toDelete.studentGroups.has(s.studentGroupId))) {
                        toDelete.sections.add(s.id);
                    }
                });
                
                // Constraints
                data.constraints.forEach(c => {
                    if (('instructorId' in c && toDelete.instructors.has(c.instructorId)) ||
                        ('roomId' in c && toDelete.rooms.has(c.roomId)) ||
                        ('courseId' in c && toDelete.courses.has(c.courseId)) ||
                        ('departmentId' in c && toDelete.departments.has(c.departmentId))) {
                        toDelete.constraints.add(c.id);
                    }
                });

                // Preferences
                data.preferences.forEach(p => {
                    if ((p.type === 'INSTRUCTOR_ROOM_PREFERENCE' && (toDelete.instructors.has(p.entityId) || toDelete.rooms.has(p.preferredId))) ||
                        (p.type === 'COURSE_TIME_PREFERENCE' && toDelete.courses.has(p.entityId))) {
                        toDelete.preferences.add(p.id);
                    }
                });
                
                 if (Array.from(Object.values(toDelete)).reduce((sum, s) => sum + s.size, 0) > prevTotal) {
                    changed = true;
                }
            }
            return toDelete;
        };

        cascadedDeletions = calculateDependencies(idsToDelete, tab);
        
        const typeLabels: Record<string, string> = {
            departments: 'bölüm', instructors: 'hoca', rooms: 'oda', courses: 'ders',
            sections: 'şube', studentGroups: 'öğrenci grubu', constraints: 'kısıtlama', preferences: 'tercih'
        };
        for (const key in cascadedDeletions) {
            const currentTab = key as Tab;
            const set = cascadedDeletions[currentTab];
            if (set && set.size > 0 && currentTab !== tab) {
                dependencyMessages.push(`${set.size} ${typeLabels[currentTab]}`);
            }
        }

        let message = `Seçili ${idsToDelete.size} öğeyi silmek istediğinizden emin misiniz?`;
        if (dependencyMessages.length > 0) {
            message += `\n\nBu işlem, bağlantılı olan şu öğeleri de silecektir:\n- ${dependencyMessages.join('\n- ')}`;
        }

        if (!window.confirm(message)) return;

        setPendingDeletions(prev => {
            const newPending = { ...prev };
            for(const key in cascadedDeletions) {
                const tabKey = key as Tab;
                const idsToAdd = cascadedDeletions[tabKey];
                if (idsToAdd && idsToAdd.size > 0) {
                     const currentSet = new Set(newPending[tabKey] || []);
                     idsToAdd.forEach(id => currentSet.add(id));
                     newPending[tabKey] = currentSet;
                }
            }
            return newPending;
        });

        setSelectedIds(prev => {
            const newSelections = { ...prev };
            delete newSelections[tab];
            return newSelections;
        });
    };


    const handleUndoDelete = (tab: Tab, id: string) => {
        setPendingDeletions(prev => {
            const newSet = new Set(prev[tab]);
            newSet.delete(id);
            if (newSet.size === 0) {
                const newDeletions = { ...prev };
                delete newDeletions[tab];
                return newDeletions;
            }
            return { ...prev, [tab]: newSet };
        });
    };

    const handleDuplicateCourse = (courseId: string) => {
        const originalCourse = data.courses.find(c => c.id === courseId);
        if (!originalCourse) return;
        const newCourseId = generateUUID();
        const newCourse: Course = { ...originalCourse, id: newCourseId, name: `${originalCourse.name} (Kopya)`, code: `${originalCourse.code}-KOPYA` };
        const originalSections = data.sections.filter(s => s.courseId === courseId);
        const newSections: Section[] = originalSections.map(s => ({ ...s, id: generateUUID(), courseId: newCourseId }));
        setData(prev => ({ ...prev, courses: [...prev.courses, newCourse], sections: [...prev.sections, ...newSections] }));
        addToast({ message: 'Ders ve şubeleri başarıyla kopyalandı.', type: 'success' });
    };

    const sectionsByCourse = useMemo(() => {
        return data.sections.reduce((acc, section) => {
            const courseId = section.courseId;
            if (!acc[courseId]) acc[courseId] = [];
            acc[courseId].push(section);
            return acc;
        }, {} as Record<string, Section[]>);
    }, [data.sections]);

    const filteredData = useMemo(() => {
        const searchTerm = (searchTerms[activeTab] || '').toLowerCase();
        if (!searchTerm) return (data as any)[activeTab];
        return (data as any)[activeTab].filter((item: any) => 
            (item.name && item.name.toLowerCase().includes(searchTerm)) ||
            (item.code && item.code.toLowerCase().includes(searchTerm))
        );
    }, [data, activeTab, searchTerms]);
    
    const handleToggleSelect = (tab: Tab, id: string) => {
        setSelectedIds(prev => {
            const newSet = new Set(prev[tab]);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            return { ...prev, [tab]: newSet };
        });
    };

    const handleToggleSelectAll = (tab: Tab) => {
        setSelectedIds(prev => {
            const currentSelection = prev[tab] || new Set();
            const allVisibleIds = new Set(filteredData.map((item: any) => item.id));
            if (Array.from(currentSelection).every(id => allVisibleIds.has(id)) && currentSelection.size === allVisibleIds.size) {
                const newSelections = { ...prev };
                delete newSelections[tab];
                return newSelections;
            } else {
                return { ...prev, [tab]: allVisibleIds };
            }
        });
    };
    
    const isDeleted = (tab: Tab, id: string) => pendingDeletions[tab]?.has(id) ?? false;
    const currentSelection = selectedIds[activeTab] || new Set();

    const renderTabContent = () => {
        const currentData = filteredData;
        const allVisibleIds = new Set(currentData.map((item: any) => item.id));
        const allSelected = currentSelection.size > 0 && Array.from(allVisibleIds).every(id => currentSelection.has(id));
        const someSelected = currentSelection.size > 0 && !allSelected;

        const ListHeader = () => (
             <div className="flex items-center p-2 bg-gray-100/50 dark:bg-gray-700/50 rounded-md text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                <div className="w-8 flex-shrink-0 flex items-center justify-center">
                    <input type="checkbox"
                        checked={allSelected}
                        ref={input => { if (input) input.indeterminate = someSelected; }}
                        onChange={() => handleToggleSelectAll(activeTab)}
                        className="rounded"
                    />
                </div>
                <div className="flex-grow">
                    {activeTab === 'departments' && 'Bölüm Adı'}
                    {activeTab === 'instructors' && <div className="grid grid-cols-10 gap-2"><div className="col-span-6">Hoca Adı</div><div className="col-span-4">Bölüm</div></div>}
                    {activeTab === 'rooms' && <div className="grid grid-cols-10 gap-2"><div className="col-span-4">Oda Adı</div><div className="col-span-2">Kapasite</div><div className="col-span-4">Özellikler</div></div>}
                    {activeTab === 'courses' && <div className="grid grid-cols-10 gap-2"><div className="col-span-2">Kod</div><div className="col-span-4">Ders Adı</div><div className="col-span-3">Bölüm</div><div className="col-span-1">Renk</div></div>}
                    {activeTab === 'studentGroups' && <div className="grid grid-cols-10 gap-2"><div className="col-span-6">Grup Adı</div><div className="col-span-4">Bölüm</div></div>}
                </div>
                <div className="w-12 flex-shrink-0 text-center">Eylemler</div>
            </div>
        );


        switch (activeTab) {
            case 'departments':
                return <>
                    <ListHeader />
                    {currentData.map((item: Department) => (
                    <div key={item.id} className={`flex items-center p-2 border-b border-white/20 dark:border-gray-700/50 transition-opacity ${isDeleted(activeTab, item.id) ? 'opacity-40 bg-red-500/10' : 'hover:bg-gray-50/50 dark:hover:bg-gray-700/50'}`}>
                        <div className="w-8 flex-shrink-0 flex items-center justify-center"><input type="checkbox" checked={currentSelection.has(item.id)} onChange={() => handleToggleSelect(activeTab, item.id)} className="rounded"/></div>
                        <div className="flex-grow"><input type="text" value={item.name} onChange={e => handleUpdateItem(activeTab, item.id, 'name', e.target.value)} className={inputClass} disabled={isDeleted(activeTab, item.id)} /></div>
                        <div className="w-12 flex-shrink-0 flex items-center justify-center">{isDeleted(activeTab, item.id) ? <button onClick={() => handleUndoDelete(activeTab, item.id)} title="Geri Al"><Icon name="undo" className="h-4 w-4 text-blue-500"/></button> : <button onClick={() => handleDeleteItem(activeTab, item.id)} className={buttonClass}><Icon name="trash" className="h-4 w-4"/></button>}</div>
                    </div>
                ))}</>;
            case 'instructors':
                return <>
                    <ListHeader />
                    {currentData.map((item: Instructor) => (
                    <div key={item.id} className={`flex items-center p-2 border-b border-white/20 dark:border-gray-700/50 transition-opacity ${isDeleted(activeTab, item.id) ? 'opacity-40 bg-red-500/10' : 'hover:bg-gray-50/50 dark:hover:bg-gray-700/50'}`}>
                        <div className="w-8 flex-shrink-0 flex items-center justify-center"><input type="checkbox" checked={currentSelection.has(item.id)} onChange={() => handleToggleSelect(activeTab, item.id)} className="rounded"/></div>
                        <div className="flex-grow grid grid-cols-10 gap-2">
                           <input type="text" value={item.name} onChange={e => handleUpdateItem(activeTab, item.id, 'name', e.target.value)} className={`${inputClass} col-span-6`} disabled={isDeleted(activeTab, item.id)}/>
                           <select value={item.departmentId} onChange={e => handleUpdateItem(activeTab, item.id, 'departmentId', e.target.value)} className={`${selectClass} col-span-4`} disabled={isDeleted(activeTab, item.id)}>
                               {data.departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                           </select>
                        </div>
                        <div className="w-12 flex-shrink-0 flex items-center justify-center">{isDeleted(activeTab, item.id) ? <button onClick={() => handleUndoDelete(activeTab, item.id)} title="Geri Al"><Icon name="undo" className="h-4 w-4 text-blue-500"/></button> : <button onClick={() => handleDeleteItem(activeTab, item.id)} className={buttonClass}><Icon name="trash" className="h-4 w-4"/></button>}</div>
                    </div>
                ))}</>;
             case 'rooms':
                 return <>
                    <ListHeader />
                    {currentData.map((item: Room) => (
                    <div key={item.id} className={`flex items-center p-2 border-b border-white/20 dark:border-gray-700/50 transition-opacity ${isDeleted(activeTab, item.id) ? 'opacity-40 bg-red-500/10' : 'hover:bg-gray-50/50 dark:hover:bg-gray-700/50'}`}>
                        <div className="w-8 flex-shrink-0 flex items-center justify-center"><input type="checkbox" checked={currentSelection.has(item.id)} onChange={() => handleToggleSelect(activeTab, item.id)} className="rounded"/></div>
                        <div className="flex-grow grid grid-cols-10 gap-2">
                           <input type="text" value={item.name} onChange={e => handleUpdateItem(activeTab, item.id, 'name', e.target.value)} className={`${inputClass} col-span-4`} disabled={isDeleted(activeTab, item.id)} />
                           <input type="number" value={item.capacity} onChange={e => handleUpdateItem(activeTab, item.id, 'capacity', parseInt(e.target.value, 10) || 0)} className={`${inputClass} col-span-2`} disabled={isDeleted(activeTab, item.id)} />
                           <input type="text" placeholder="Özellikler (virgülle ayır)" value={item.features.join(', ')} onChange={e => handleUpdateItem(activeTab, item.id, 'features', e.target.value.split(',').map(f => f.trim()).filter(Boolean))} className={`${inputClass} col-span-4`} disabled={isDeleted(activeTab, item.id)} />
                        </div>
                        <div className="w-12 flex-shrink-0 flex items-center justify-center">{isDeleted(activeTab, item.id) ? <button onClick={() => handleUndoDelete(activeTab, item.id)} title="Geri Al"><Icon name="undo" className="h-4 w-4 text-blue-500"/></button> : <button onClick={() => handleDeleteItem(activeTab, item.id)} className={buttonClass}><Icon name="trash" className="h-4 w-4"/></button>}</div>
                    </div>
                 ))}</>;
            case 'courses':
                return <>
                    <ListHeader />
                    {currentData.map((item: Course) => (
                    <div key={item.id} className={`flex items-center p-2 border-b border-white/20 dark:border-gray-700/50 transition-opacity ${isDeleted(activeTab, item.id) ? 'opacity-40 bg-red-500/10' : 'hover:bg-gray-50/50 dark:hover:bg-gray-700/50'}`}>
                        <div className="w-8 flex-shrink-0 flex items-center justify-center"><input type="checkbox" checked={currentSelection.has(item.id)} onChange={() => handleToggleSelect(activeTab, item.id)} className="rounded"/></div>
                        <div className="flex-grow grid grid-cols-10 gap-2 items-center">
                            <input type="text" value={item.code} onChange={e => handleUpdateItem(activeTab, item.id, 'code', e.target.value)} className={`${inputClass} col-span-2`} disabled={isDeleted(activeTab, item.id)} />
                            <input type="text" value={item.name} onChange={e => handleUpdateItem(activeTab, item.id, 'name', e.target.value)} className={`${inputClass} col-span-4`} disabled={isDeleted(activeTab, item.id)} />
                            <select value={item.departmentId} onChange={e => handleUpdateItem(activeTab, item.id, 'departmentId', e.target.value)} className={`${selectClass} col-span-3`} disabled={isDeleted(activeTab, item.id)}>
                                {data.departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                            <input type="color" value={item.color || '#ffffff'} onChange={e => handleUpdateItem(activeTab, item.id, 'color', e.target.value)} className={`${inputClass} col-span-1 h-8 p-0`} disabled={isDeleted(activeTab, item.id)} />
                        </div>
                        <div className="w-12 flex-shrink-0 flex items-center justify-center">
                             {isDeleted(activeTab, item.id) 
                               ? <button onClick={() => handleUndoDelete(activeTab, item.id)} title="Geri Al"><Icon name="undo" className="h-4 w-4 text-blue-500"/></button> 
                               : <div className="flex"><button onClick={() => handleDuplicateCourse(item.id)} className={buttonClass} title="Dersi ve şubelerini kopyala"><Icon name="clipboard-copy" className="h-4 w-4 mx-auto"/></button><button onClick={() => handleDeleteItem(activeTab, item.id)} className={buttonClass}><Icon name="trash" className="h-4 w-4"/></button></div>
                             }
                        </div>
                    </div>
                ))}</>;
            case 'studentGroups':
                return <>
                    <ListHeader />
                    {currentData.map((item: StudentGroup) => (
                    <div key={item.id} className={`flex items-center p-2 border-b border-white/20 dark:border-gray-700/50 transition-opacity ${isDeleted(activeTab, item.id) ? 'opacity-40 bg-red-500/10' : 'hover:bg-gray-50/50 dark:hover:bg-gray-700/50'}`}>
                        <div className="w-8 flex-shrink-0 flex items-center justify-center"><input type="checkbox" checked={currentSelection.has(item.id)} onChange={() => handleToggleSelect(activeTab, item.id)} className="rounded"/></div>
                        <div className="flex-grow grid grid-cols-10 gap-2">
                           <input type="text" value={item.name} onChange={e => handleUpdateItem(activeTab, item.id, 'name', e.target.value)} className={`${inputClass} col-span-6`} disabled={isDeleted(activeTab, item.id)}/>
                           <select value={item.departmentId} onChange={e => handleUpdateItem(activeTab, item.id, 'departmentId', e.target.value)} className={`${selectClass} col-span-4`} disabled={isDeleted(activeTab, item.id)}>
                               {data.departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                           </select>
                        </div>
                        <div className="w-12 flex-shrink-0 flex items-center justify-center">{isDeleted(activeTab, item.id) ? <button onClick={() => handleUndoDelete(activeTab, item.id)} title="Geri Al"><Icon name="undo" className="h-4 w-4 text-blue-500"/></button> : <button onClick={() => handleDeleteItem(activeTab, item.id)} className={buttonClass}><Icon name="trash" className="h-4 w-4"/></button>}</div>
                    </div>
                ))}</>;
            case 'sections':
                 return data.courses.sort((a,b) => a.code.localeCompare(b.code)).map(course => (
                     <div key={course.id} className="p-3 bg-gray-100/50 dark:bg-gray-900/50 rounded-lg mb-4">
                         <div className="flex justify-between items-center mb-2">
                             <h4 className="font-bold text-indigo-700 dark:text-indigo-400">{course.code} - {course.name}</h4>
                             <button onClick={() => handleAddSectionToCourse(course.id)} className="px-2 py-1 bg-green-500 text-white rounded-md text-xs flex items-center gap-1 hover:bg-green-600">
                                 <Icon name="plus" className="h-3 w-3"/> Şube Ekle
                             </button>
                         </div>
                         <div className="space-y-2">
                            {(sectionsByCourse[course.id] || []).map(item => {
                                const deleted = isDeleted('sections', item.id);
                                return (
                                     <div key={item.id} className={`p-2 bg-gray-50/50 dark:bg-gray-700/50 rounded-md space-y-2 border-l-4 dark:border-gray-600 transition-opacity ${deleted ? 'opacity-40 line-through' : ''}`} style={{borderColor: course.color}}>
                                        <div className="grid grid-cols-[1fr_auto] gap-2 items-center">
                                             <select value={item.instructorId} onChange={e => handleUpdateItem('sections', item.id, 'instructorId', e.target.value)} className={`${selectClass}`} disabled={deleted}>
                                                {data.instructors.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                                            </select>
                                            {deleted ? <button onClick={() => handleUndoDelete('sections', item.id)} className="p-1.5 text-blue-500 hover:text-blue-700"><Icon name="undo" className="h-4 w-4"/></button> : <button onClick={() => handleDeleteItem('sections', item.id)} className={buttonClass}><Icon name="trash" className="h-4 w-4"/></button>}
                                        </div>
                                        <div className="grid grid-cols-12 gap-2 items-center">
                                            <input type="number" placeholder="Öğrenci" value={item.studentCount} onChange={e => handleUpdateItem('sections', item.id, 'studentCount', parseInt(e.target.value, 10) || 0)} className={`${inputClass} col-span-2`} disabled={deleted} />
                                            <input type="number" placeholder="Süre (saat)" value={item.duration} onChange={e => handleUpdateItem('sections', item.id, 'duration', parseInt(e.target.value, 10) || 1)} className={`${inputClass} col-span-2`} disabled={deleted} />
                                            <select value={item.educationType} onChange={e => handleUpdateItem('sections', item.id, 'educationType', e.target.value as EducationType)} className={`${selectClass} col-span-2`} disabled={deleted}>
                                                <option value="formal">Örgün</option>
                                                <option value="evening">İkinci Öğretim</option>
                                            </select>
                                            <select value={item.studentGroupId || ''} onChange={e => handleUpdateItem('sections', item.id, 'studentGroupId', e.target.value || undefined)} className={`${selectClass} col-span-3`} disabled={deleted}>
                                                <option value="">Grup Yok</option>
                                                {data.studentGroups.map(sg => <option key={sg.id} value={sg.id}>{sg.name}</option>)}
                                            </select>
                                             <input type="text" placeholder="Gerekli Özellikler" value={item.requiredFeatures.join(', ')} onChange={e => handleUpdateItem('sections', item.id, 'requiredFeatures', e.target.value.split(',').map(f => f.trim()).filter(Boolean))} className={`${inputClass} col-span-3`} disabled={deleted} />
                                        </div>
                                    </div>
                                )
                            })}
                            {(sectionsByCourse[course.id] || []).length === 0 && (
                                <p className="text-xs text-center text-gray-500 dark:text-gray-400 py-2">Bu derse ait şube bulunmuyor.</p>
                            )}
                         </div>
                     </div>
                 ));
            case 'constraints':
                const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);
                const renderConstraintEditor = (item: Constraint) => {
                     const deleted = isDeleted('constraints', item.id);
                     return (
                         <div key={item.id} className={`p-2 bg-gray-50/50 dark:bg-gray-700/50 rounded-md transition-opacity ${deleted ? 'opacity-40 line-through' : ''}`}>
                            <div className="grid grid-cols-12 gap-2 items-center">
                                {(item.type === 'INSTRUCTOR_UNAVAILABILITY' || item.type === 'INSTRUCTOR_DAY_UNAVAILABILITY') && (<><select value={item.instructorId} onChange={e => handleUpdateItem('constraints', item.id, 'instructorId', e.target.value)} className={`${selectClass} col-span-3`} disabled={deleted}>{data.instructors.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select><select value={item.type} onChange={e => handleConstraintTypeChange(item.id, e.target.value as any)} className={`${selectClass} col-span-3`} disabled={deleted}><option value="INSTRUCTOR_DAY_UNAVAILABILITY">Tüm Gün Müsait Değil</option><option value="INSTRUCTOR_UNAVAILABILITY">Belirli Saat Müsait Değil</option></select></>)}
                                {(item.type === 'ROOM_UNAVAILABILITY' || item.type === 'ROOM_DAY_UNAVAILABILITY' || item.type === 'ROOM_DEPARTMENT_ONLY') && (<><select value={item.roomId} onChange={e => handleUpdateItem('constraints', item.id, 'roomId', e.target.value)} className={`${selectClass} col-span-3`} disabled={deleted}>{data.rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select><select value={item.type} onChange={e => handleConstraintTypeChange(item.id, e.target.value as any)} className={`${selectClass} col-span-3`} disabled={deleted}><option value="ROOM_DAY_UNAVAILABILITY">Tüm Gün Müsait Değil</option><option value="ROOM_UNAVAILABILITY">Belirli Saat Müsait Değil</option><option value="ROOM_DEPARTMENT_ONLY">Sadece Bölüme Özel</option></select></>)}
                                 {item.type === 'COURSE_REQUIRES_ROOM' && (<><select value={item.courseId} onChange={e => handleUpdateItem('constraints', item.id, 'courseId', e.target.value)} className={`${selectClass} col-span-3`} disabled={deleted}>{data.courses.map(c => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</select><select value={item.type} onChange={e => handleConstraintTypeChange(item.id, e.target.value as any)} className={`${selectClass} col-span-3`} disabled={deleted}><option value="COURSE_REQUIRES_ROOM">Belirli Odada Olmalı</option></select></>)}
                                <div className="col-span-4">
                                    {(item.type === 'INSTRUCTOR_DAY_UNAVAILABILITY' || item.type === 'ROOM_DAY_UNAVAILABILITY') && (<select value={item.day} onChange={e => handleUpdateItem('constraints', item.id, 'day', e.target.value as Day)} className={`${selectClass}`} disabled={deleted}>{DAYS_OF_WEEK.map(d => <option key={d} value={d}>{d}</option>)}</select>)}
                                    {(item.type === 'INSTRUCTOR_UNAVAILABILITY' || item.type === 'ROOM_UNAVAILABILITY') && (() => { const timeslot = staticData.timeslots.find(ts => ts.id === item.timeslotId), day = timeslot?.dayOfWeek || DAYS_OF_WEEK[0], hour = timeslot ? timeslot.startMin / 60 : HOUR_START, handleTimeChange = (newDay?: Day, newHour?: number) => { const finalDay = newDay || day, finalHour = newHour !== undefined ? newHour : hour, newTimeslot = staticData.timeslots.find(ts => ts.dayOfWeek === finalDay && ts.startMin === finalHour * 60); if (newTimeslot) handleUpdateItem('constraints', item.id, 'timeslotId', newTimeslot.id);}; return (<div className="grid grid-cols-2 gap-2"><select value={day} onChange={e => handleTimeChange(e.target.value as Day, undefined)} className={`${selectClass}`} disabled={deleted}>{DAYS_OF_WEEK.map(d => <option key={d} value={d}>{d}</option>)}</select><select value={hour} onChange={e => handleTimeChange(undefined, parseInt(e.target.value, 10))} className={`${selectClass}`} disabled={deleted}>{hours.map(h => <option key={h} value={h}>{`${h.toString().padStart(2,'0')}:00`}</option>)}</select></div>);})()}
                                    {item.type === 'ROOM_DEPARTMENT_ONLY' && (<select value={item.departmentId} onChange={e => handleUpdateItem('constraints', item.id, 'departmentId', e.target.value)} className={`${selectClass}`} disabled={deleted}>{data.departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>)}
                                    {item.type === 'COURSE_REQUIRES_ROOM' && (<select value={item.roomId} onChange={e => handleUpdateItem('constraints', item.id, 'roomId', e.target.value)} className={`${selectClass}`} disabled={deleted}>{data.rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select>)}
                                </div>
                                <div className="col-span-2 flex justify-end">{deleted ? <button onClick={() => handleUndoDelete('constraints', item.id)} className="p-1.5 text-blue-500 hover:text-blue-700"><Icon name="undo" className="h-4 w-4"/></button> : <button onClick={() => handleDeleteItem('constraints', item.id)} className={buttonClass}><Icon name="trash" className="h-4 w-4"/></button>}</div>
                            </div>
                        </div>
                     );
                };
                const instructorConstraints = data.constraints.filter(c => c.type.startsWith('INSTRUCTOR'));
                const roomConstraints = data.constraints.filter(c => c.type.startsWith('ROOM'));
                const courseConstraints = data.constraints.filter(c => c.type.startsWith('COURSE'));
                return (<div className="space-y-6"><div className="p-4 bg-gray-50/50 dark:bg-gray-900/50 rounded-lg"><h4 className="font-bold mb-2">AI ile Hızlı Kısıtlama Ekle</h4><p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Örnek: "Ahmet Yılmaz Cuma günleri ders vermesin" veya "D101 odası Pazartesi 10:00-12:00 arası kullanılamaz"</p><div className="flex gap-2"><textarea value={aiConstraintText} onChange={e => setAiConstraintText(e.target.value)} placeholder="Kısıtlamanızı doğal dilde yazın..." className="flex-grow p-2 border rounded-md dark:bg-gray-700/50 dark:border-gray-600" rows={2} disabled={isAiParsing}/><button onClick={handleAiConstraintAdd} disabled={isAiParsing} className="px-3 py-1 bg-indigo-600 text-white rounded-md flex items-center gap-2 hover:bg-indigo-700 disabled:bg-indigo-400">{isAiParsing ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Icon name="sparkles" className="h-4 w-4"/>}<span>Oluştur</span></button></div></div><div><div className="flex justify-between items-center mb-2 pb-2 border-b dark:border-gray-600"><h4 className="font-bold">Hoca Kısıtlamaları</h4><button onClick={() => handleAddConstraint('instructor')} className="px-2 py-1 bg-green-500 text-white rounded-md text-xs flex items-center gap-1 hover:bg-green-600"><Icon name="plus" className="h-3 w-3"/> Ekle</button></div><div className="space-y-2">{instructorConstraints.map(renderConstraintEditor)}</div></div><div><div className="flex justify-between items-center mb-2 pb-2 border-b dark:border-gray-600"><h4 className="font-bold">Oda Kısıtlamaları</h4><button onClick={() => handleAddConstraint('room')} className="px-2 py-1 bg-green-500 text-white rounded-md text-xs flex items-center gap-1 hover:bg-green-600"><Icon name="plus" className="h-3 w-3"/> Ekle</button></div><div className="space-y-2">{roomConstraints.map(renderConstraintEditor)}</div></div><div><div className="flex justify-between items-center mb-2 pb-2 border-b dark:border-gray-600"><h4 className="font-bold">Ders Kısıtlamaları</h4><button onClick={() => handleAddConstraint('course')} className="px-2 py-1 bg-green-500 text-white rounded-md text-xs flex items-center gap-1 hover:bg-green-600"><Icon name="plus" className="h-3 w-3"/> Ekle</button></div><div className="space-y-2">{courseConstraints.map(renderConstraintEditor)}</div></div></div>);
            case 'preferences':
                const renderPreferenceEditor = (item: Preference) => {
                     const deleted = isDeleted('preferences', item.id);
                     const weightColor = `hsl(120, 60%, ${85 - item.weight * 10}%)`;
                     return (
                         <div key={item.id} className={`p-2 bg-gray-50/50 dark:bg-gray-700/50 rounded-md transition-opacity ${deleted ? 'opacity-40 line-through' : ''}`}>
                            <div className="grid grid-cols-[3fr,3fr,3fr,1fr,auto] gap-2 items-center">
                                <select value={item.type} onChange={e => handlePreferenceTypeChange(item.id, e.target.value as any)} className={`${selectClass}`} disabled={deleted}>
                                    <option value="INSTRUCTOR_ROOM_PREFERENCE">Hoca Oda Tercihi</option>
                                    <option value="COURSE_TIME_PREFERENCE">Ders Zaman Tercihi</option>
                                </select>
                                
                                {item.type === 'INSTRUCTOR_ROOM_PREFERENCE' && <>
                                    <select value={item.entityId} onChange={e => handleUpdateItem('preferences', item.id, 'entityId', e.target.value)} className={`${selectClass}`} disabled={deleted}>
                                        {data.instructors.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                                    </select>
                                    <select value={item.preferredId} onChange={e => handleUpdateItem('preferences', item.id, 'preferredId', e.target.value)} className={`${selectClass}`} disabled={deleted}>
                                        {data.rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                    </select>
                                </>}

                                {item.type === 'COURSE_TIME_PREFERENCE' && <>
                                    <select value={item.entityId} onChange={e => handleUpdateItem('preferences', item.id, 'entityId', e.target.value)} className={`${selectClass}`} disabled={deleted}>
                                        {data.courses.map(c => <option key={c.id} value={c.id}>{`${c.code} - ${c.name}`}</option>)}
                                    </select>
                                    <select value={item.preferredId} onChange={e => handleUpdateItem('preferences', item.id, 'preferredId', e.target.value)} className={`${selectClass}`} disabled={deleted}>
                                        {staticData.timeslots.map(t => <option key={t.id} value={t.id}>{`${t.dayOfWeek} ${Math.floor(t.startMin / 60)}:00`}</option>)}
                                    </select>
                                </>}
                                <div className="flex items-center gap-2">
                                     <input type="range" min="1" max="5" value={item.weight} onChange={e => handleUpdateItem('preferences', item.id, 'weight', parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-600" style={{'--thumb-color': weightColor} as any} disabled={deleted} />
                                     <span className="text-sm font-bold w-4 text-center" style={{color: weightColor}}>{item.weight}</span>
                                </div>

                                <div className="flex justify-end">{deleted ? <button onClick={() => handleUndoDelete('preferences', item.id)} className="p-1.5 text-blue-500 hover:text-blue-700"><Icon name="undo" className="h-4 w-4"/></button> : <button onClick={() => handleDeleteItem('preferences', item.id)} className={buttonClass}><Icon name="trash" className="h-4 w-4"/></button>}</div>
                            </div>
                        </div>
                     );
                };
                 return <div className="space-y-2">{data.preferences.map(renderPreferenceEditor)}</div>;
            default: return null;
        }
    }

    const tabs: {id: Tab, name: string}[] = [
        {id: 'departments', name: 'Bölümler'}, {id: 'studentGroups', name: 'Öğrenci Grupları'}, {id: 'instructors', name: 'Hocalar'},
        {id: 'courses', name: 'Dersler'}, {id: 'rooms', name: 'Odalar'}, {id: 'sections', name: 'Şubeler'}, {id: 'constraints', name: 'Kısıtlamalar'},
        {id: 'preferences', name: 'Tercihler'},
    ];
    const canAdd = (activeTab !== 'sections' && activeTab !== 'constraints') && !(activeTab === 'instructors' && data.departments.length === 0) && !(activeTab === 'courses' && data.departments.length === 0) && !(activeTab === 'studentGroups' && data.departments.length === 0);

    return (
         <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="glass-panel rounded-lg shadow-xl w-full max-w-5xl h-[90vh] flex flex-col">
                 <div className="flex justify-between items-center p-4 border-b border-white/20 dark:border-gray-700/50"><h2 className="text-2xl font-bold">Veri Yönetimi</h2><button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-3xl font-light">&times;</button></div>
                <div className="flex-1 flex overflow-hidden">
                    <nav className="w-48 border-r border-white/20 dark:border-gray-700/50 p-2 overflow-y-auto"><ul className="space-y-1">{tabs.map(tab => (<li key={tab.id}><button onClick={() => setActiveTab(tab.id)} className={`w-full text-left p-2 rounded-md text-sm font-medium ${activeTab === tab.id ? 'bg-indigo-100/80 text-indigo-700 dark:bg-indigo-900/80 dark:text-indigo-200' : 'hover:bg-gray-50/50 dark:hover:bg-gray-700/50'}`}>{tab.name}</button></li>))}</ul></nav>
                    <main className="flex-1 p-4 overflow-y-auto relative">
                         <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-semibold capitalize">{tabs.find(t=>t.id===activeTab)?.name}</h3>
                             {activeTab !== 'sections' && activeTab !== 'constraints' && (<button onClick={() => handleAddItem(activeTab)} disabled={!canAdd} title={!canAdd ? 'Önce gerekli verileri (örn: bölüm, hoca) ekleyin' : ''} className="px-3 py-1 bg-green-500 text-white rounded-md text-sm flex items-center gap-1 hover:bg-green-600 disabled:bg-gray-400"><Icon name="plus" className="h-4 w-4"/> Yeni Ekle</button>)}
                        </div>
                        {activeTab !== 'sections' && activeTab !== 'constraints' && activeTab !== 'preferences' && (<div className="relative mb-4"><Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" /><input type="search" placeholder="Listede ara..." value={searchTerms[activeTab] || ''} onChange={e => setSearchTerms(prev => ({...prev, [activeTab]: e.target.value}))} className="w-full p-2 pl-9 border rounded-md bg-white/50 dark:bg-gray-700/50 dark:border-gray-600"/></div>)}
                        <div className="space-y-2">{renderTabContent()}{filteredData && filteredData.length === 0 && (searchTerms[activeTab] || '').length > 0 && (<div className="text-center py-8 text-gray-500 dark:text-gray-400">Arama sonucu bulunamadı.</div>)}</div>
                        
                        {currentSelection.size > 0 && (
                            <div className="sticky bottom-0 left-0 right-0 mt-4 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-t dark:border-gray-700 p-2 flex items-center justify-between animate-fade-in-up">
                                <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">{currentSelection.size} öğe seçildi</span>
                                <button onClick={() => handleDeleteSelected(activeTab, currentSelection)} className="px-3 py-1 bg-red-500 text-white rounded-md text-sm flex items-center gap-1 hover:bg-red-600">
                                    <Icon name="trash" className="h-4 w-4"/> Seçilenleri Sil
                                </button>
                            </div>
                        )}
                    </main>
                </div>
                <div className="p-4 border-t border-white/20 dark:border-gray-700/50 flex justify-between items-center">
                    <div className="flex gap-2"><button onClick={onOpenImportModal} className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 flex items-center gap-2 text-sm"><Icon name="upload" className="h-4 w-4"/><span>CSV'den İçe Aktar</span></button><button onClick={onOpenAiImportModal} className="px-4 py-2 bg-indigo-500 text-white rounded-md hover:bg-indigo-600 flex items-center gap-2 text-sm"><Icon name="sparkles" className="h-4 w-4"/><span>Metinden AI ile Aktar</span></button></div>
                    <div className="flex gap-4"><button onClick={onClose} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">İptal</button><button onClick={handleSave} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Değişiklikleri Kaydet</button></div>
                </div>
            </div>
        </div>
    );
};
export default DataManagementModal;