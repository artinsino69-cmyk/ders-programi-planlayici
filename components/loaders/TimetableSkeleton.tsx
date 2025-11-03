import React from 'react';

const TimetableSkeleton: React.FC = () => {
  return (
    <div className="bg-white p-4 rounded-lg shadow-sm animate-pulse">
      <div className="grid" style={{ gridTemplateColumns: '60px repeat(5, 1fr)' }}>
        {/* Header */}
        <div className="h-10 bg-gray-200 rounded m-1"></div>
        <div className="h-10 bg-gray-200 rounded m-1"></div>
        <div className="h-10 bg-gray-200 rounded m-1"></div>
        <div className="h-10 bg-gray-200 rounded m-1"></div>
        <div className="h-10 bg-gray-200 rounded m-1"></div>
        <div className="h-10 bg-gray-200 rounded m-1"></div>

        {/* Rows */}
        {Array.from({ length: 10 }).map((_, i) => (
          <React.Fragment key={i}>
            <div className="h-12 bg-gray-200 rounded m-1"></div>
            <div className="h-12 bg-gray-100 rounded m-1"></div>
            <div className="h-12 bg-gray-100 rounded m-1"></div>
            <div className="h-12 bg-gray-100 rounded m-1"></div>
            <div className="h-12 bg-gray-100 rounded m-1"></div>
            <div className="h-12 bg-gray-100 rounded m-1"></div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default TimetableSkeleton;
