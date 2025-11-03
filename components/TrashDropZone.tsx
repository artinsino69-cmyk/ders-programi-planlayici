import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Icon } from './ui/Icon';

interface TrashDropZoneProps {
  isDragging: boolean;
}

const TrashDropZone: React.FC<TrashDropZoneProps> = ({ isDragging }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: 'trash-zone',
  });

  if (!isDragging) {
    return null;
  }

  return (
    <div
      ref={setNodeRef}
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center justify-center gap-2 px-6 py-4 rounded-full shadow-lg transition-all duration-200
        ${isOver ? 'bg-red-500 text-white scale-110' : 'bg-white text-gray-600'}
      `}
    >
      <Icon name="trash" className="h-6 w-6" />
      <span className="font-semibold">Atamayı Kaldır</span>
    </div>
  );
};

export default TrashDropZone;
