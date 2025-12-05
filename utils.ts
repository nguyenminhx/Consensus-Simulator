import { Block } from "./types";

export const generateId = () => Math.random().toString(36).substr(2, 9);

// Recursive function to mark the main chain based on longest chain rule (Height > Timestamp priority)
export const identifyMainChain = (blocks: Block[]): Block[] => {
  if (blocks.length === 0) return blocks;

  // 1. Find the tip(s) with the greatest height
  const maxHeight = Math.max(...blocks.map(b => b.height));
  const candidates = blocks.filter(b => b.height === maxHeight);

  // 2. Tie-breaking: If multiple tips have same height, usually the first one received (oldest timestamp) wins in this simple sim
  // In a real network, it's complex, but here we pick the one with earliest timestamp to stabilize the chain
  const tip = candidates.sort((a, b) => a.timestamp - b.timestamp)[0];

  const mainChainIds = new Set<string>();
  let current: Block | undefined = tip;

  while (current) {
    mainChainIds.add(current.id);
    // Find parent
    // eslint-disable-next-line no-loop-func
    current = blocks.find(b => b.id === current?.parentId);
  }

  return blocks.map(b => ({
    ...b,
    isMainChain: mainChainIds.has(b.id)
  }));
};

// PoS Weighted Random Selector
export const selectValidator = (validators: { id: string, stake: number }[]): string => {
  const totalStake = validators.reduce((acc, v) => acc + v.stake, 0);
  let random = Math.random() * totalStake;
  
  for (const validator of validators) {
    if (random < validator.stake) {
      return validator.id;
    }
    random -= validator.stake;
  }
  return validators[validators.length - 1].id;
};
