import React from 'react';
import { Section, DataMaps } from '../../types';
import { getCourseColor } from '../../utils/helpers';

// This is a purely presentational component for the drag overlay
const UnassignedSectionPreview: React.FC<{ section: Section; dataMaps: DataMaps; }> = ({ section, dataMaps }) => {
  const course = dataMaps.courses.get(section.courseId);
  const instructor = dataMaps.instructors.get(section.instructorId);
  const { bg, border } = getCourseColor(section.courseId, dataMaps);

  const style: React.CSSProperties = {
    backgroundColor: bg,
    borderColor: border,
    width: '150px', // Give it a fixed width to look consistent
  };

  return (
    <div style={style} className="p-2 rounded-md shadow-lg border-l-4 opacity-90 cursor-grabbing">
      <p className="font-bold text-sm text-gray-800 dark:text-gray-900 truncate">{course?.code}</p>
      <p className="text-xs text-gray-600 dark:text-gray-700 truncate">{instructor?.name}</p>
    </div>
  );
};
export default UnassignedSectionPreview;