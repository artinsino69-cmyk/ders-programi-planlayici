import React, { useEffect, useRef } from 'react';
// FIX: Import MenuItem from the central types file.
import { MenuItem } from '../../types';

interface ContextMenuProps {
  isOpen: boolean;
  position: { x: number; y: number };
  onClose: () => void;
  menuItems: MenuItem[];
}

const ContextMenu: React.FC<ContextMenuProps> = ({ isOpen, position, onClose, menuItems }) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      // Prevent chaining context menus, or default browser menu appearing over ours
      const preventDefault = (e: MouseEvent) => e.preventDefault();
      document.addEventListener('contextmenu', preventDefault, { capture: true });
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('contextmenu', preventDefault, { capture: true });
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-white dark:bg-gray-800 rounded-md shadow-lg border dark:border-gray-700 p-1 min-w-[200px] animate-fade-in-scale"
      style={{ top: position.y, left: position.x }}
      onContextMenu={(e) => e.preventDefault()} // Prevent default menu inside our custom one
    >
      <ul>
        {menuItems.map((item, index) => {
          // FIX: Used an if/else block to correctly narrow the discriminated union type `MenuItem`. This ensures properties like `action` and `label` are only accessed on the correct type within the map function, resolving TypeScript errors.
          if (item.isSeparator) {
            return <li key={`sep-${index}`} className="h-px bg-gray-200 dark:bg-gray-600 my-1"></li>;
          } else {
            return (
              <li key={index}>
                <button
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  disabled={item.disabled}
                  className="w-full flex items-center gap-3 text-left px-3 py-1.5 text-sm rounded-md text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {item.icon && <span className="w-4 h-4 text-gray-500 dark:text-gray-400">{item.icon}</span>}
                  <span>{item.label}</span>
                </button>
              </li>
            );
          }
        })}
      </ul>
    </div>
  );
};

export default ContextMenu;