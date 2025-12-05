import { Miner, Validator } from "./types";

export const COLORS = [
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#84cc16', // Lime
];

export const INITIAL_MINERS: Miner[] = [
  { id: 'm1', name: 'Miner A', color: COLORS[0], blocksFound: 0, hashRate: 50, currentNonce: 0 },
  { id: 'm2', name: 'Miner B', color: COLORS[1], blocksFound: 0, hashRate: 30, currentNonce: 0 },
  { id: 'm3', name: 'Miner C', color: COLORS[2], blocksFound: 0, hashRate: 20, currentNonce: 0 },
];

export const INITIAL_VALIDATORS: Validator[] = [
  { id: 'v1', name: 'Validator A', color: COLORS[4], blocksFound: 0, stake: 50 }, // 50 coins
  { id: 'v2', name: 'Validator B', color: COLORS[5], blocksFound: 0, stake: 10 }, // 10 coins
  { id: 'v3', name: 'Validator C', color: COLORS[6], blocksFound: 0, stake: 40 }, // 40 coins
];

export const TARGET_BLOCK_TIME_MS = 2000; // Target 2 seconds per block for demo purposes
export const TICK_RATE_MS = 100; // Simulation updates every 100ms
