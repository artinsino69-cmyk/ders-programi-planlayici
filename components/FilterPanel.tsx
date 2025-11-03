import React from 'react';
import { Filter, FilterType, TimetableStaticData } from '../types';

interface FilterPanelProps {
  filter: Filter;
  staticData: TimetableStaticData;
  onFilterChange: (filter: Filter) => void;
}

const FilterPanel: React.FC<FilterPanelProps> = ({ filter, staticData, onFilterChange }) => {
    const handleFilterTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onFilterChange({ type: e.target.value as FilterType, id: null });
    };

    const handleFilterIdChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onFilterChange({ ...filter, id: e.target.value || null });
    };

    const renderFilterOptions = () => {
        if (filter.type === 'none') return null;

        let options: { id: string, name: string }[] = [];
        switch(filter.type) {
            case 'department': options = staticData.departments; break;
            case 'instructor': options = staticData.instructors; break;
            case 'room': options = staticData.rooms; break;
            case 'course': options = staticData.courses.map(c => ({id: c.id, name: `${c.code} - ${c.name}`})); break;
            case 'studentGroup': options = staticData.studentGroups; break;
        }

        return (
            <select
                value={filter.id || ''}
                onChange={handleFilterIdChange}
                className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-900 dark:text-gray-200"
            >
                <option value="">Tümünü Göster</option>
                {options.sort((a,b) => a.name.localeCompare(b.name)).map(opt => <option key={opt.id} value={opt.id}>{opt.name}</option>)}
            </select>
        );
    };


  return (
    <div className="bg-white/50 dark:bg-gray-700/50 p-4 rounded-lg shadow-sm space-y-4" data-tour-id="view-filter">
       <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Program Görüntüle</label>
        <select
          value={filter.type}
          onChange={handleFilterTypeChange}
          className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-900 dark:text-gray-200 mb-2"
        >
          <option value="none">Filtre Tipi Seç</option>
          <option value="room">Odaya Göre</option>
          <option value="instructor">Hocaya Göre</option>
          <option value="course">Derse Göre</option>
          <option value="studentGroup">Öğrenci Grubuna Göre</option>
          <option value="department">Bölüme Göre</option>
        </select>
        {renderFilterOptions()}
      </div>
    </div>
  );
};

export default FilterPanel;