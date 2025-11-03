import React from 'react';

interface FocusOverlayProps {
  onClick: () => void;
}

const FocusOverlay: React.FC<FocusOverlayProps> = ({ onClick }) => {
  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-30 z-30"
      onClick={onClick}
      aria-label="Odak modundan çık"
    ></div>
  );
};

export default FocusOverlay;