import React, { useState, useRef, useEffect } from 'react';
import { MenuItem } from '../../types';

interface ControlCenterProps {
    trigger: (isOpen: boolean) => React.ReactNode;
    items: MenuItem[];
    stats: {
        unassigned: number;
        conflicts: number;
    }
}

const ControlCenter: React.FC<ControlCenterProps> = ({ trigger, items, stats }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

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

    const handleItemClick = (action: () => void) => {
        action();
        setIsOpen(false);
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <div onClick={() => setIsOpen(prev => !prev)}>
                {trigger(isOpen)}
            </div>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 origin-top-right bg-white dark:bg-gray-800 rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-30 animate-fade-in-scale">
                    <div className="p-4">
                         <div className="grid grid-cols-2 gap-4 text-center mb-4">
                            <div className="bg-yellow-50 dark:bg-yellow-900/50 p-3 rounded-lg">
                                <p className="text-2xl font-bold text-yellow-800 dark:text-yellow-300">{stats.unassigned}</p>
                                <p className="text-xs text-yellow-600 dark:text-yellow-400 font-medium">Atanmamış</p>
                            </div>
                            <div className="bg-red-50 dark:bg-red-900/50 p-3 rounded-lg">
                                <p className="text-2xl font-bold text-red-800 dark:text-red-300">{stats.conflicts}</p>
                                <p className="text-xs text-red-600 dark:text-red-400 font-medium">Çakışma</p>
                            </div>
                        </div>
                        
                        <div className="space-y-1">
                            {items.map((item, index) => {
                                if (item.isSeparator) {
                                    return <div key={`sep-${index}`} className="h-px bg-gray-200 dark:bg-gray-700 my-2"></div>;
                                }
                                return (
                                    <button
                                        key={index}
                                        onClick={() => handleItemClick(item.action)}
                                        disabled={item.disabled}
                                        className="w-full flex items-center gap-4 text-left p-3 rounded-md text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {item.icon && <span className="flex-shrink-0 w-6 h-6 text-gray-500 dark:text-gray-400 flex items-center justify-center">{item.icon}</span>}
                                        <div className="flex-grow">
                                            <p className="font-semibold text-sm">{item.label}</p>
                                            {item.description && <p className="text-xs text-gray-500 dark:text-gray-400">{item.description}</p>}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ControlCenter;