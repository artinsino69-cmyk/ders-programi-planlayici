import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Comment, Assignment, DataMaps } from '../../types';
import { Icon } from './Icon';

interface NotificationCenterProps {
    comments: Comment[];
    assignments: Assignment[];
    dataMaps: DataMaps;
    onNotificationClick: (assignmentId: string) => void;
}

const NotificationCenter: React.FC<NotificationCenterProps> = ({ comments, assignments, dataMaps, onNotificationClick }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const unresolvedRequests = useMemo(() => {
        return comments
            .filter(c => c.type === 'request' && c.status === 'new')
            .sort((a, b) => b.timestamp - a.timestamp);
    }, [comments]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleNotificationClick = (assignmentId: string) => {
        onNotificationClick(assignmentId);
        setIsOpen(false);
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button 
                onClick={() => setIsOpen(prev => !prev)}
                className="relative p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600"
                title="Bildirimler"
            >
                <Icon name="bell" className="h-5 w-5" />
                {unresolvedRequests.length > 0 && (
                    <span className="absolute top-1 right-1 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 justify-center items-center text-white text-[8px] font-bold">
                            {unresolvedRequests.length}
                        </span>
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 origin-top-right bg-white dark:bg-gray-800 rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-30 animate-fade-in-scale">
                    <div className="p-2">
                        <h3 className="text-sm font-semibold p-2">Yeni Değişiklik Talepleri</h3>
                        {unresolvedRequests.length > 0 ? (
                            <div className="max-h-80 overflow-y-auto">
                                {unresolvedRequests.map(comment => {
                                    const assignment = assignments.find(a => a.id === comment.assignmentId);
                                    if (!assignment) return null;
                                    const section = dataMaps.sections.get(assignment.sectionId);
                                    const course = section ? dataMaps.courses.get(section.courseId) : null;

                                    return (
                                        <button
                                            key={comment.id}
                                            onClick={() => handleNotificationClick(comment.assignmentId)}
                                            className="w-full text-left p-2 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700/50"
                                        >
                                            <p className="font-semibold text-xs">
                                                <span className="font-bold text-indigo-500">{course?.code}</span> - {comment.author}
                                            </p>
                                            <p className="text-sm truncate">{comment.content}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                {new Date(comment.timestamp).toLocaleString()}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="p-4 text-center text-sm text-gray-500">Okunmamış bildirim yok.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationCenter;