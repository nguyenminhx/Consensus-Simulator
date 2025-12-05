
import React from 'react';
import { Block, Participant } from '../types';
import { Network, GitGraph } from 'lucide-react';

interface BlockVisualProps {
  block: Block;
  participants: Participant[];
  totalBlocks: number;
  labels: {
    nonce: string;
    orphan: string;
  };
}

export const BlockVisual: React.FC<BlockVisualProps> = ({ block, participants, totalBlocks, labels }) => {
  const miner = participants.find(p => p.id === block.minerId);
  
  return (
    <div 
      className={`
        relative flex flex-col p-3 rounded-lg border-2 shadow-lg w-32 h-32 shrink-0 transition-all duration-500
        ${block.isMainChain 
          ? 'border-green-500 bg-gray-800 opacity-100 scale-100' 
          : 'border-red-500/50 bg-gray-900/50 opacity-60 scale-95 grayscale-[0.5]'
        }
      `}
    >
      {/* Connector Line Logic would be handled by parent container via SVG lines, 
          but for simple flex display we just show the block */}
      
      <div className="flex justify-between items-start mb-2">
        <span className="text-xs font-mono text-gray-400">#{block.height}</span>
        {block.isMainChain ? 
          <Network size={14} className="text-green-400" /> : 
          <GitGraph size={14} className="text-red-400" />
        }
      </div>

      <div className="flex-1 flex flex-col justify-center items-center gap-1">
        <div 
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md"
          style={{ backgroundColor: miner?.color || '#666' }}
        >
          {miner?.name.charAt(0)}
        </div>
        <span className="text-[10px] text-gray-400 truncate w-full text-center">
          {miner?.name}
        </span>
      </div>

      <div className="text-[9px] text-gray-500 font-mono text-center truncate mt-auto">
        {labels.nonce}: {block.nonce}
      </div>

      {!block.isMainChain && (
        <div className="absolute -top-2 -right-2 bg-red-900/90 text-red-200 text-[9px] px-1 rounded border border-red-500">
          {labels.orphan}
        </div>
      )}
    </div>
  );
};
