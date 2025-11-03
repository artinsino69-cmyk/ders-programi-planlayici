import React, { useState } from 'react';
import { Section, DataMaps, FocusTarget, StrategicPlan } from '../types';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { getCourseColor } from '../utils/helpers';
import Tooltip from './ui/Tooltip';
import { Icon } from './ui/Icon';

// This component is for one draggable item in the pool
const PoolItem: React.FC<{
  section: Section;
  dataMaps: DataMaps;
  isSuggested: boolean;
  focusTarget: FocusTarget;
  onSectionSelect: (sectionId: string) => void;
  isSelected: boolean;
}> = ({ section, dataMaps, isSuggested, focusTarget, onSectionSelect, isSelected }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `unassigned-${section.id}`,
    data: { type: 'unassigned-section', section },
  });

  const course = dataMaps.courses.get(section.courseId);
  const instructor = dataMaps.instructors.get(section.instructorId);
  const { bg, border } = getCourseColor(section.courseId, dataMaps);

  const isFocusActive = !!focusTarget;
  const isFocused = isFocusActive && focusTarget.type === 'course' && section.courseId === focusTarget.id;

  const style = {
    transform: CSS.Translate.toString(transform),
    zIndex: isDragging ? 100 : (isFocused ? 40 : 'auto'),
    backgroundColor: bg,
    borderColor: border,
    opacity: isDragging ? 0.5 : 1,
  };

  const tooltipContent = (
    <div className="text-left">
        <p><strong>Ders:</strong> {course?.name}</p>
        <p><strong>Hoca:</strong> {instructor?.name}</p>
        <p><strong>Süre:</strong> {section.duration} saat</p>
        {isSelected && <p className="mt-2 text-indigo-300">Akıllı yerleştirme aktif</p>}
    </div>
  );

  return (
    <Tooltip content={tooltipContent} position="top">
        <div
            ref={setNodeRef}
            style={style}
            {...listeners}
            {...attributes}
            onClick={() => onSectionSelect(section.id)}
            className={`flex-shrink-0 w-36 h-full p-2 rounded-md shadow-sm cursor-grab active:cursor-grabbing border-l-4 transition-all duration-200 flex flex-col justify-between
                ${isSuggested ? 'animate-pulse-border-green' : ''}
                ${isSelected ? 'ring-2 ring-offset-2 ring-indigo-500' : ''}
                ${isFocusActive && !isFocused ? 'opacity-30 grayscale' : ''}
            `}
        >
            <div>
                <p className="font-bold text-sm text-gray-800 dark:text-gray-900">{course?.code}</p>
                <p className="text-xs text-gray-600 dark:text-gray-700 truncate">{instructor?.name}</p>
            </div>
            <div className="text-right text-xs text-gray-700 dark:text-gray-800 font-semibold">{section.duration} saat</div>
        </div>
    </Tooltip>
  );
};


// Main Course Pool component that replaces UnassignedSections
const CoursePool: React.FC<{
  sections: Section[];
  dataMaps: DataMaps;
  suggestedSectionId: string | null;
  focusTarget: FocusTarget;
  onSectionSelect: (sectionId: string) => void;
  selectedSectionId: string | null;
  strategicPlan: StrategicPlan | null;
  activeStrategyStep: number | null;
}> = ({ sections, dataMaps, suggestedSectionId, focusTarget, onSectionSelect, selectedSectionId, strategicPlan, activeStrategyStep }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const getHeaderText = () => {
      if (strategicPlan && activeStrategyStep !== null) {
          const step = strategicPlan[activeStrategyStep];
          const total = step.sectionIds.length;
          const remaining = sections.length;
          return `${step.title} (${remaining}/${total})`;
      }
      return `Ders Havuzu (${sections.length})`;
  };
    
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 transition-transform duration-300 ease-in-out" style={{ transform: isExpanded ? 'translateY(0)' : `translateY(calc(100% - 3rem))` }} data-tour-id="unassigned-list">
        <div className="glass-panel rounded-t-lg shadow-2xl max-h-[240px] flex flex-col">
            <button 
                onClick={() => setIsExpanded(!isExpanded)} 
                className="w-full h-12 px-4 flex justify-between items-center text-left flex-shrink-0"
                aria-expanded={isExpanded}
                aria-controls="course-pool-content"
            >
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                    {getHeaderText()}
                </h3>
                <Icon name={isExpanded ? "arrow-down" : "arrow-up"} className="h-5 w-5 text-gray-600 dark:text-gray-400" />
            </button>

            <div id="course-pool-content" className="px-4 pb-4 flex-grow overflow-hidden">
                <div className="flex items-center space-x-3 h-full overflow-x-auto pb-2">
                    {sections.length > 0 ? (
                        sections.map(section => (
                            <PoolItem 
                                key={section.id} 
                                section={section} 
                                dataMaps={dataMaps}
                                isSuggested={section.id === suggestedSectionId} 
                                focusTarget={focusTarget}
                                onSectionSelect={onSectionSelect}
                                isSelected={section.id === selectedSectionId}
                            />
                        ))
                    ) : (
                        <div className="w-full text-center text-gray-500 dark:text-gray-400">
                            <p>{strategicPlan ? "Bu adımdaki tüm dersler atandı!" : "Atanmamış ders bulunmuyor."}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    </div>
  );
};

export default CoursePool;