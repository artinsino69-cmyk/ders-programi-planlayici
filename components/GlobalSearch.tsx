import React, { useState, useEffect, useRef } from 'react';
import { TimetableStaticData } from '../types';
import { useDebounce } from '../hooks/useDebounce';
import { Icon } from './ui/Icon';

type SearchResultItem = {
    id: string;
    name: string;
    type: 'course' | 'instructor' | 'room' | 'studentGroup';
    secondaryInfo?: string;
};

interface SearchResults {
    courses: SearchResultItem[];
    instructors: SearchResultItem[];
    rooms: SearchResultItem[];
    studentGroups: SearchResultItem[];
}

interface GlobalSearchProps {
    staticData: TimetableStaticData;
    onSelect: (result: { type: SearchResultItem['type'], id: string }) => void;
}

const GlobalSearch: React.FC<GlobalSearchProps> = ({ staticData, onSelect }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<SearchResults | null>(null);
    const [isFocused, setIsFocused] = useState(false);
    const debouncedSearchTerm = useDebounce(searchTerm, 300);
    const searchContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (debouncedSearchTerm.length < 2) {
            setResults(null);
            return;
        }

        const lowercasedTerm = debouncedSearchTerm.toLowerCase();
        
        const filteredCourses = staticData.courses
            .filter(c => c.name.toLowerCase().includes(lowercasedTerm) || c.code.toLowerCase().includes(lowercasedTerm))
            .map(c => ({ id: c.id, name: c.name, type: 'course' as const, secondaryInfo: c.code }));

        const filteredInstructors = staticData.instructors
            .filter(i => i.name.toLowerCase().includes(lowercasedTerm))
            .map(i => ({ id: i.id, name: i.name, type: 'instructor' as const, secondaryInfo: staticData.departments.find(d => d.id === i.departmentId)?.name }));

        const filteredRooms = staticData.rooms
            .filter(r => r.name.toLowerCase().includes(lowercasedTerm))
            .map(r => ({ id: r.id, name: r.name, type: 'room' as const, secondaryInfo: `Kapasite: ${r.capacity}` }));
        
        const filteredStudentGroups = staticData.studentGroups
            .filter(sg => sg.name.toLowerCase().includes(lowercasedTerm))
            .map(sg => ({ id: sg.id, name: sg.name, type: 'studentGroup' as const, secondaryInfo: staticData.departments.find(d => d.id === sg.departmentId)?.name }));

        setResults({
            courses: filteredCourses,
            instructors: filteredInstructors,
            rooms: filteredRooms,
            studentGroups: filteredStudentGroups,
        });

    }, [debouncedSearchTerm, staticData]);

    const handleSelect = (result: SearchResultItem) => {
        onSelect({ type: result.type, id: result.id });
        setSearchTerm('');
        setResults(null);
        setIsFocused(false);
    };
    
    // Close results when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setIsFocused(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const hasResults = results && (results.courses.length > 0 || results.instructors.length > 0 || results.rooms.length > 0 || results.studentGroups.length > 0);

    return (
        <div className="relative" ref={searchContainerRef}>
            <div className="relative">
                <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                    type="text"
                    placeholder="Ders, hoca, oda ara..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onFocus={() => setIsFocused(true)}
                    className="w-full p-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                 {searchTerm && (
                    <button onClick={() => { setSearchTerm(''); setResults(null); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                       &times;
                    </button>
                )}
            </div>

            {isFocused && (
                <div className="absolute top-full mt-2 w-full bg-white dark:bg-gray-800 rounded-md shadow-lg border dark:border-gray-700 z-20 max-h-80 overflow-y-auto">
                    {debouncedSearchTerm.length < 2 ? (
                        <div className="p-4 text-sm text-gray-500 dark:text-gray-400">Aramak için en az 2 karakter girin.</div>
                    ) : hasResults ? (
                        <div>
                            {Object.entries(results).map(([type, items]) => {
                                // FIX: Cast `items` to `SearchResultItem[]` to resolve type errors. The type inference for `Object.entries` is not strong enough here.
                                const typedItems = items as SearchResultItem[];
                                if (typedItems.length === 0) return null;
                                const typeLabels = {
                                    courses: 'Dersler',
                                    instructors: 'Hocalar',
                                    rooms: 'Odalar',
                                    studentGroups: 'Öğrenci Grupları',
                                };
                                return (
                                    <div key={type}>
                                        <h4 className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 px-4 pt-3 pb-1">{typeLabels[type as keyof typeof typeLabels]}</h4>
                                        <ul>
                                            {typedItems.map(item => (
                                                <li key={item.id}>
                                                    <button onClick={() => handleSelect(item)} className="w-full text-left px-4 py-2 hover:bg-indigo-50 dark:hover:bg-indigo-900/50">
                                                        <p className="font-semibold text-gray-800 dark:text-gray-200">{item.name}</p>
                                                        {item.secondaryInfo && <p className="text-sm text-gray-500 dark:text-gray-400">{item.secondaryInfo}</p>}
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-4 text-sm text-gray-500 dark:text-gray-400">Sonuç bulunamadı.</div>
                    )}
                </div>
            )}
        </div>
    );
};

export default GlobalSearch;