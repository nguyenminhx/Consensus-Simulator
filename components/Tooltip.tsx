import React from 'react';

interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children }) => {
  return (
    <div className="group relative flex flex-col items-center">
      {children}
      <div className="absolute bottom-full mb-2 hidden w-48 flex-col items-center group-hover:flex z-50">
        <span className="relative z-10 p-2 text-xs leading-none text-white whitespace-normal bg-gray-900 shadow-lg rounded-md border border-gray-700 text-center">
          {content}
        </span>
        <div className="w-3 h-3 -mt-2 rotate-45 bg-gray-900 border-r border-b border-gray-700"></div>
      </div>
    </div>
  );
};