export enum ConsensusMode {
  PoW = 'PROOF_OF_WORK',
  PoS = 'PROOF_OF_STAKE',
}

export interface Block {
  id: string;
  parentId: string | null; // null for Genesis
  minerId: string; // ID of the Miner or Validator
  height: number;
  timestamp: number;
  nonce: number; // For PoW
  isMainChain: boolean; // For visualization of Longest Chain Rule
}

export interface Participant {
  id: string;
  name: string;
  color: string;
  blocksFound: number;
}

export interface Miner extends Participant {
  hashRate: number; // hashes per tick
  currentNonce: number;
}

export interface Validator extends Participant {
  stake: number; // Amount of coins
}

export interface SimulationStats {
  blockTime: number; // Average ms between blocks
  difficulty: number; // Current difficulty factor
  totalBlocks: number;
  forksCount: number;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}