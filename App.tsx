
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Play, Pause, RefreshCw, Cpu, Coins, 
  AlertTriangle, Info, Settings, GitFork, Languages
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';

import { 
  Block, Participant, Miner, Validator, ConsensusMode, LogEntry 
} from './types';
import { 
  INITIAL_MINERS, INITIAL_VALIDATORS, COLORS, TARGET_BLOCK_TIME_MS, TICK_RATE_MS 
} from './constants';
import { generateId, identifyMainChain, selectValidator } from './utils';
import { Tooltip } from './components/Tooltip';
import { BlockVisual } from './components/BlockVisual';
import { TRANSLATIONS, Language } from './translations';

const App: React.FC = () => {
  // --- State ---
  const [language, setLanguage] = useState<Language>('en');
  const [mode, setMode] = useState<ConsensusMode>(ConsensusMode.PoW);
  const [isRunning, setIsRunning] = useState(false);
  const [miners, setMiners] = useState<Miner[]>(INITIAL_MINERS);
  const [validators, setValidators] = useState<Validator[]>(INITIAL_VALIDATORS);
  
  // Chain State
  const [blocks, setBlocks] = useState<Block[]>([
    { id: 'genesis', parentId: null, minerId: 'system', height: 0, timestamp: Date.now(), nonce: 0, isMainChain: true }
  ]);
  
  // Simulation Metrics
  const [difficulty, setDifficulty] = useState(100); // Inverse probability for PoW
  const [latencyEnabled, setLatencyEnabled] = useState(false); // Simulate network partition/delay
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  // Refs for simulation loop to avoid stale closures
  const blocksRef = useRef(blocks);
  const minersRef = useRef(miners);
  const validatorsRef = useRef(validators);
  const modeRef = useRef(mode);
  const difficultyRef = useRef(difficulty);
  const latencyRef = useRef(latencyEnabled);
  const lastBlockTimeRef = useRef(Date.now());
  const languageRef = useRef(language);

  // Keep refs synced
  useEffect(() => { blocksRef.current = blocks; }, [blocks]);
  useEffect(() => { minersRef.current = miners; }, [miners]);
  useEffect(() => { validatorsRef.current = validators; }, [validators]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { difficultyRef.current = difficulty; }, [difficulty]);
  useEffect(() => { latencyRef.current = latencyEnabled; }, [latencyEnabled]);
  useEffect(() => { languageRef.current = language; }, [language]);

  const t = TRANSLATIONS[language];

  const addLog = (message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    setLogs(prev => [{ id: generateId(), timestamp: Date.now(), message, type }, ...prev].slice(0, 50));
  };

  // --- Core Simulation Logic ---

  const findTip = useCallback(() => {
    const mainChainBlocks = blocksRef.current.filter(b => b.isMainChain);
    return mainChainBlocks[mainChainBlocks.length - 1];
  }, []);

  const createBlock = (minerId: string, nonce: number = 0) => {
    const tip = findTip();
    const currentT = TRANSLATIONS[languageRef.current]; // Use ref to get current language in callback

    // Fork Simulation: If latency is enabled, 30% chance we build off the parent of the tip (creating a fork) 
    // instead of the tip itself, assuming we haven't seen the tip yet.
    let parentId = tip.id;
    let height = tip.height + 1;

    if (latencyRef.current && Math.random() < 0.3 && tip.parentId) {
      parentId = tip.parentId;
      height = tip.height; // Same height as tip
      addLog(currentT.logLatency, 'warning');
    }

    const newBlock: Block = {
      id: generateId(),
      parentId,
      minerId,
      height,
      timestamp: Date.now(),
      nonce,
      isMainChain: false // Will be recalculated
    };

    // Calculate Longest Chain
    const allBlocks = [...blocksRef.current, newBlock];
    const resolvedBlocks = identifyMainChain(allBlocks);
    
    // Update Participant Stats
    if (modeRef.current === ConsensusMode.PoW) {
      const updatedMiners = minersRef.current.map(m => 
        m.id === minerId ? { ...m, blocksFound: m.blocksFound + 1, currentNonce: 0 } : m
      );
      setMiners(updatedMiners);
    } else {
      const updatedValidators = validatorsRef.current.map(v => 
        v.id === minerId ? { ...v, blocksFound: v.blocksFound + 1 } : v
      );
      setValidators(updatedValidators);
    }

    setBlocks(resolvedBlocks);

    const role = modeRef.current === ConsensusMode.PoW ? currentT.miner : currentT.validator;
    addLog(currentT.logBlockFound(role, minerId, height), 'success');

    // Difficulty Adjustment (PoW Only)
    if (modeRef.current === ConsensusMode.PoW) {
      const timeSinceLast = Date.now() - lastBlockTimeRef.current;
      lastBlockTimeRef.current = Date.now();
      
      // Simple adjustment algorithm
      if (timeSinceLast < TARGET_BLOCK_TIME_MS * 0.5) {
        // Too fast, harder
        setDifficulty(prev => Math.min(prev * 1.2, 10000));
        addLog(currentT.logDiffIncrease, 'info');
      } else if (timeSinceLast > TARGET_BLOCK_TIME_MS * 1.5) {
        // Too slow, easier
        setDifficulty(prev => Math.max(prev * 0.8, 10));
        addLog(currentT.logDiffDecrease, 'info');
      }
    }
  };

  const tick = useCallback(() => {
    if (modeRef.current === ConsensusMode.PoW) {
      // PoW Logic: Each miner tries to guess based on hashRate
      let winnerId: string | null = null;
      
      // Update visual nonce "mining" effect
      const updatedMiners = minersRef.current.map(m => ({
        ...m,
        currentNonce: m.currentNonce + Math.floor(Math.random() * 100)
      }));
      setMiners(updatedMiners);

      for (const miner of minersRef.current) {
        // Probability formula: HashRate / Difficulty
        // Higher difficulty = Lower chance
        const chance = miner.hashRate / difficultyRef.current;
        if (Math.random() < chance) {
          winnerId = miner.id;
          break; // First one wins in this tick (simplification)
        }
      }

      if (winnerId) {
        createBlock(winnerId, Math.floor(Math.random() * 100000));
      }

    } else {
      // PoS Logic: Deterministic interval but weighted random
      const timeSinceLast = Date.now() - lastBlockTimeRef.current;
      if (timeSinceLast > TARGET_BLOCK_TIME_MS) {
        const winnerId = selectValidator(validatorsRef.current);
        createBlock(winnerId);
        lastBlockTimeRef.current = Date.now();
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning) {
      interval = setInterval(tick, TICK_RATE_MS);
    }
    return () => clearInterval(interval);
  }, [isRunning, tick]);

  // --- Handlers ---

  const handleReset = () => {
    setIsRunning(false);
    setBlocks([{ id: 'genesis', parentId: null, minerId: 'system', height: 0, timestamp: Date.now(), nonce: 0, isMainChain: true }]);
    setLogs([]);
    setDifficulty(100);
    setMiners(INITIAL_MINERS);
    setValidators(INITIAL_VALIDATORS);
    lastBlockTimeRef.current = Date.now();
  };

  const handleUpdateParticipant = (id: string, field: 'hashRate' | 'stake', value: number) => {
    if (mode === ConsensusMode.PoW) {
      setMiners(prev => prev.map(m => m.id === id ? { ...m, [field]: value } : m));
    } else {
      setValidators(prev => prev.map(v => v.id === id ? { ...v, [field]: value } : v));
    }
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'vi' : 'en');
  };

  // --- Derived Stats for UI ---
  const currentParticipants = mode === ConsensusMode.PoW ? miners : validators;
  const mainChainLength = blocks.filter(b => b.isMainChain).length;
  const orphanCount = blocks.length - mainChainLength;

  // Chart Data
  const chartData = currentParticipants.map(p => ({
    name: p.name,
    wins: p.blocksFound,
    power: mode === ConsensusMode.PoW ? (p as Miner).hashRate : (p as Validator).stake,
    fill: p.color
  }));

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col md:flex-row overflow-hidden">
      
      {/* Sidebar / Controls */}
      <aside className="w-full md:w-80 bg-gray-900 border-r border-gray-800 flex flex-col h-[40vh] md:h-screen overflow-y-auto z-10 shadow-xl">
        <div className="p-6 border-b border-gray-800">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2 mb-1">
              <Cpu className="text-blue-500" />
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
                {t.title}
              </h1>
            </div>
            <button 
              onClick={toggleLanguage}
              className="p-1.5 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-colors border border-gray-700"
              title={t.switchLang}
            >
              <Languages size={18} />
            </button>
          </div>
          <p className="text-xs text-gray-500">{t.subtitle}</p>
        </div>

        <div className="p-4 space-y-6">
          {/* Mode Switcher */}
          <div className="bg-gray-800 p-1 rounded-lg flex text-sm font-medium">
            <button
              onClick={() => { setMode(ConsensusMode.PoW); handleReset(); }}
              className={`flex-1 py-2 rounded-md transition-all ${mode === ConsensusMode.PoW ? 'bg-blue-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
            >
              {t.pow}
            </button>
            <button
              onClick={() => { setMode(ConsensusMode.PoS); handleReset(); }}
              className={`flex-1 py-2 rounded-md transition-all ${mode === ConsensusMode.PoS ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
            >
              {t.pos}
            </button>
          </div>

          {/* Simulation Controls */}
          <div className="space-y-4">
            <div className="flex gap-2">
              <button
                onClick={() => setIsRunning(!isRunning)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded font-bold transition-colors ${isRunning ? 'bg-red-500/20 text-red-400 border border-red-500 hover:bg-red-500/30' : 'bg-green-500/20 text-green-400 border border-green-500 hover:bg-green-500/30'}`}
              >
                {isRunning ? <><Pause size={16} /> {t.pause}</> : <><Play size={16} /> {t.start}</>}
              </button>
              <button
                onClick={handleReset}
                className="p-2 bg-gray-800 rounded hover:bg-gray-700 border border-gray-700 transition-colors"
                title={t.reset}
              >
                <RefreshCw size={16} />
              </button>
            </div>

            <div className="flex items-center justify-between bg-gray-800/50 p-3 rounded border border-gray-700">
              <div className="flex items-center gap-2 text-sm">
                <GitFork size={16} className="text-orange-400" />
                <span>{t.simulateLatency}</span>
              </div>
              <button 
                onClick={() => setLatencyEnabled(!latencyEnabled)}
                className={`w-10 h-5 rounded-full relative transition-colors ${latencyEnabled ? 'bg-orange-500' : 'bg-gray-600'}`}
              >
                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${latencyEnabled ? 'left-6' : 'left-1'}`} />
              </button>
            </div>
             {latencyEnabled && <p className="text-xs text-orange-400">{t.latencyWarning}</p>}
          </div>

          {/* Participant Settings */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
              {mode === ConsensusMode.PoW ? <Settings size={14} /> : <Coins size={14} />}
              {mode === ConsensusMode.PoW ? t.minerHashrate : t.validatorStake}
            </h3>
            
            <div className="space-y-4">
              {currentParticipants.map((p) => (
                <div key={p.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span style={{color: p.color}} className="font-bold">{p.name}</span>
                    <span className="text-gray-400">
                      {mode === ConsensusMode.PoW ? `${(p as Miner).hashRate} H/s` : `${(p as Validator).stake} Coins`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={mode === ConsensusMode.PoW ? (p as Miner).hashRate : (p as Validator).stake}
                    onChange={(e) => handleUpdateParticipant(p.id, mode === ConsensusMode.PoW ? 'hashRate' : 'stake', parseInt(e.target.value))}
                    className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>
              ))}
            </div>
          </div>
          
          {/* Info Box */}
           <div className="bg-blue-900/20 border border-blue-800 p-3 rounded text-xs text-blue-200 space-y-2">
              <div className="flex items-start gap-2">
                <Info size={14} className="mt-0.5 shrink-0" />
                <p>
                  {mode === ConsensusMode.PoW 
                    ? t.infoPoW 
                    : t.infoPoS}
                </p>
              </div>
              {mode === ConsensusMode.PoW && (
                <div className="flex items-center justify-between pt-2 border-t border-blue-800/50">
                   <span>{t.difficulty}:</span>
                   <span className="font-mono font-bold">{Math.round(difficulty)}</span>
                </div>
              )}
           </div>

        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-[60vh] md:h-screen overflow-hidden relative">
        
        {/* Top Header / Stats */}
        <header className="h-16 bg-gray-900/80 backdrop-blur border-b border-gray-800 flex items-center px-6 justify-between shrink-0">
          <div className="flex items-center gap-6">
            <div className="flex flex-col">
               <span className="text-xs text-gray-500 uppercase">{t.blockHeight}</span>
               <span className="text-xl font-mono font-bold">{mainChainLength}</span>
            </div>
            <div className="flex flex-col">
               <span className="text-xs text-gray-500 uppercase">{t.orphans}</span>
               <span className="text-xl font-mono font-bold text-red-400">{orphanCount}</span>
            </div>
          </div>

          {/* Visualization of Longest Chain Rule */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-gray-800 rounded-full border border-gray-700">
             <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
             <span className="text-xs font-medium">{t.longestChainActive}</span>
          </div>
        </header>

        {/* Blockchain Visualizer Area */}
        <section className="flex-1 bg-gray-950 relative overflow-hidden flex flex-col">
           {/* Visualizer Scroll Container */}
           <div className="flex-1 overflow-x-auto overflow-y-hidden p-8 flex items-center min-h-[300px]">
              <div className="flex gap-4 items-center pl-[50%] md:pl-10 pr-10">
                {blocks.sort((a,b) => a.height - b.height || a.timestamp - b.timestamp).map(block => (
                   <Tooltip key={block.id} content={`${t.block} #${block.height} | ${t.minedBy} ${currentParticipants.find(p => p.id === block.minerId)?.name || t.system}`}>
                      <div className={block.parentId && block.parentId !== blocks.find(b => b.isMainChain && b.height === block.height -1)?.id && !block.isMainChain ? "mt-32 ml-[-8rem]" : ""}>
                        <BlockVisual 
                          block={block} 
                          participants={currentParticipants} 
                          totalBlocks={blocks.length}
                          labels={{ nonce: t.nonce, orphan: t.orphan }}
                        />
                      </div>
                   </Tooltip>
                ))}
              </div>
           </div>
        </section>

        {/* Bottom Panel: Analytics & Logs */}
        <section className="h-1/3 bg-gray-900 border-t border-gray-800 flex flex-col md:flex-row overflow-hidden shrink-0">
          
          {/* Charts */}
          <div className="w-full md:w-1/2 p-4 border-b md:border-b-0 md:border-r border-gray-800 flex flex-col">
             <h3 className="text-xs font-semibold text-gray-400 uppercase mb-2">{t.consensusDistribution}</h3>
             <div className="flex-1 flex gap-4">
                <ResponsiveContainer width="50%" height="100%">
                   <PieChart>
                     <Pie data={chartData} dataKey="power" nameKey="name" cx="50%" cy="50%" innerRadius={25} outerRadius={40}>
                       {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                     </Pie>
                     <RechartsTooltip contentStyle={{backgroundColor: '#1f2937', border: 'none', fontSize: '12px'}} />
                     <Legend verticalAlign="bottom" height={20} iconSize={8} wrapperStyle={{fontSize: '10px'}} />
                   </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 flex flex-col justify-center items-center">
                  <span className="text-xs text-gray-500 mb-1">
                    {mode === ConsensusMode.PoW ? t.blocksVsHashrate : t.blocksVsStake}
                  </span>
                  <ResponsiveContainer width="100%" height="80%">
                    <BarChart data={chartData} layout="vertical">
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" width={60} tick={{fontSize: 10}} interval={0} />
                      <RechartsTooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{backgroundColor: '#1f2937', border: 'none'}} />
                      <Bar dataKey="wins" fill="#8884d8" radius={[0, 4, 4, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
             </div>
          </div>

          {/* Logs */}
          <div className="w-full md:w-1/2 p-4 flex flex-col bg-black/20">
            <h3 className="text-xs font-semibold text-gray-400 uppercase mb-2 flex justify-between">
              <span>{t.systemEvents}</span>
              {latencyEnabled && <span className="text-orange-400 flex items-center gap-1"><AlertTriangle size={10} /> {t.latencyOn}</span>}
            </h3>
            <div className="flex-1 overflow-y-auto space-y-1 pr-2 font-mono text-xs">
              {logs.map(log => (
                <div key={log.id} className={`flex gap-2 animate-fade-in ${
                  log.type === 'error' ? 'text-red-400' : 
                  log.type === 'warning' ? 'text-orange-400' : 
                  log.type === 'success' ? 'text-green-400' : 'text-gray-400'
                }`}>
                  <span className="text-gray-600">[{new Date(log.timestamp).toLocaleTimeString().split(' ')[0]}]</span>
                  <span>{log.message}</span>
                </div>
              ))}
              {logs.length === 0 && <span className="text-gray-600 italic">{t.simulationReady}</span>}
            </div>
          </div>

        </section>

      </main>
    </div>
  );
};

export default App;
