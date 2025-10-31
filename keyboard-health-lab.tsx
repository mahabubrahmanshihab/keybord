import React, { useState, useEffect, useRef } from 'react';
import { Activity, Keyboard, Zap, Clock, AlertTriangle, Check, BarChart3, TrendingUp, RotateCcw } from 'lucide-react';

export default function KeyboardHealthLab() {
  const [pressedKeys, setPressedKeys] = useState(new Set());
  const [lastKey, setLastKey] = useState(null);
  const [latencyData, setLatencyData] = useState([]);
  const [keyHoldTimes, setKeyHoldTimes] = useState({});
  const [maxSimultaneousKeys, setMaxSimultaneousKeys] = useState(0);
  const [ghostingTestMode, setGhostingTestMode] = useState(false);
  const [ghostingResults, setGhostingResults] = useState([]);
  const [keyFrequency, setKeyFrequency] = useState({});
  const [sessionStart, setSessionStart] = useState(Date.now());
  const [totalKeyPresses, setTotalKeyPresses] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [recentKeyPresses, setRecentKeyPresses] = useState([]);
  const keyDownTimestamps = useRef({});

  const keyboardLayout = [
    ['Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
    ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'Backspace'],
    ['Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
    ['CapsLock', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'Enter'],
    ['Shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'Shift'],
    ['Control', 'Meta', 'Alt', 'Space', 'Alt', 'Meta', 'Control']
  ];

  const keyMap = {
    ' ': 'Space',
    'Control': 'Control',
    'Shift': 'Shift',
    'Alt': 'Alt',
    'Meta': 'Meta',
    'Enter': 'Enter',
    'Backspace': 'Backspace',
    'Tab': 'Tab',
    'CapsLock': 'CapsLock',
    'Escape': 'Escape',
  };

  const normalizeKey = (key) => {
    if (key === ' ') return 'Space';
    if (keyMap[key]) return keyMap[key];
    return key.toUpperCase();
  };

  // Calculate WPM every second
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const oneMinuteAgo = now - 60000;
      
      // Filter key presses from last minute
      const recentPresses = recentKeyPresses.filter(t => t > oneMinuteAgo);
      setRecentKeyPresses(recentPresses);
      
      // WPM = (keypresses / 5) per minute (assuming 5 characters per word)
      const calculatedWpm = Math.round((recentPresses.length / 5));
      setWpm(calculatedWpm);
    }, 1000);

    return () => clearInterval(interval);
  }, [recentKeyPresses]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      e.preventDefault();
      const normalizedKey = normalizeKey(e.key);
      const eventTimestamp = performance.now();
      
      if (keyDownTimestamps.current[normalizedKey]) return;
      
      keyDownTimestamps.current[normalizedKey] = eventTimestamp;
      
      // Update typing stats
      setTotalKeyPresses(prev => prev + 1);
      setRecentKeyPresses(prev => [...prev, Date.now()]);
      setKeyFrequency(prev => ({
        ...prev,
        [normalizedKey]: (prev[normalizedKey] || 0) + 1
      }));
      
      setPressedKeys(prev => {
        const newSet = new Set(prev).add(normalizedKey);
        
        if (newSet.size > maxSimultaneousKeys) {
          setMaxSimultaneousKeys(newSet.size);
        }
        
        if (ghostingTestMode && newSet.size >= 3) {
          setGhostingResults(prevResults => {
            const combo = Array.from(newSet).sort().join('+');
            const exists = prevResults.find(r => r.combo === combo);
            if (!exists) {
              return [...prevResults, {
                combo,
                keys: Array.from(newSet),
                timestamp: eventTimestamp,
                success: true
              }];
            }
            return prevResults;
          });
        }
        
        return newSet;
      });
      
      requestAnimationFrame(() => {
        const renderTimestamp = performance.now();
        const latency = renderTimestamp - eventTimestamp;
        
        setLatencyData(prev => [...prev.slice(-49), {
          key: normalizedKey,
          latency: latency,
          timestamp: eventTimestamp
        }]);
        
        setLastKey({
          key: normalizedKey,
          code: e.code,
          timestamp: eventTimestamp,
          type: 'down',
          latency: latency
        });
      });
    };

    const handleKeyUp = (e) => {
      e.preventDefault();
      const normalizedKey = normalizeKey(e.key);
      const eventTimestamp = performance.now();
      
      const downTimestamp = keyDownTimestamps.current[normalizedKey];
      let holdDuration = null;
      
      if (downTimestamp) {
        holdDuration = eventTimestamp - downTimestamp;
        setKeyHoldTimes(prev => ({
          ...prev,
          [normalizedKey]: holdDuration
        }));
        delete keyDownTimestamps.current[normalizedKey];
      }
      
      setPressedKeys(prev => {
        const newSet = new Set(prev);
        newSet.delete(normalizedKey);
        return newSet;
      });
      
      setLastKey({
        key: normalizedKey,
        code: e.code,
        timestamp: eventTimestamp,
        type: 'up',
        holdDuration: holdDuration
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [ghostingTestMode, maxSimultaneousKeys]);

  const getStats = () => {
    if (latencyData.length === 0) return null;
    
    const latencies = latencyData.map(d => d.latency);
    const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length;
    const min = Math.min(...latencies);
    const max = Math.max(...latencies);
    
    return { avg, min, max, count: latencies.length };
  };

  const stats = getStats();

  const getKeyWidth = (key) => {
    if (key === 'Backspace') return 'w-20';
    if (key === 'Tab') return 'w-16';
    if (key === 'CapsLock') return 'w-20';
    if (key === 'Enter') return 'w-20';
    if (key === 'Shift') return 'w-24';
    if (key === 'Space') return 'w-80';
    if (['Control', 'Alt', 'Meta'].includes(key)) return 'w-16';
    return 'w-12';
  };

  const isKeyPressed = (key) => pressedKeys.has(key);

  const getLatencyColor = (latency) => {
    if (!latency) return 'text-gray-400';
    if (latency < 10) return 'text-green-400';
    if (latency < 20) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getRolloverRating = () => {
    if (maxSimultaneousKeys >= 10) return { text: 'NKRO (Full)', color: 'text-green-400', bg: 'bg-green-500/20' };
    if (maxSimultaneousKeys >= 6) return { text: '6KRO+', color: 'text-blue-400', bg: 'bg-blue-500/20' };
    if (maxSimultaneousKeys >= 3) return { text: '3KRO', color: 'text-yellow-400', bg: 'bg-yellow-500/20' };
    return { text: '2KRO', color: 'text-orange-400', bg: 'bg-orange-500/20' };
  };

  const rolloverRating = getRolloverRating();

  const getHeatmapColor = (key) => {
    const frequency = keyFrequency[key] || 0;
    if (frequency === 0) return 'bg-slate-700';
    
    const maxFreq = Math.max(...Object.values(keyFrequency));
    const intensity = frequency / maxFreq;
    
    if (intensity > 0.7) return 'bg-red-500';
    if (intensity > 0.5) return 'bg-orange-500';
    if (intensity > 0.3) return 'bg-yellow-500';
    if (intensity > 0.1) return 'bg-green-500';
    return 'bg-blue-500';
  };

  const getTopKeys = () => {
    return Object.entries(keyFrequency)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10);
  };

  const getSessionTime = () => {
    const elapsed = Math.floor((Date.now() - sessionStart) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const resetStats = () => {
    setKeyFrequency({});
    setTotalKeyPresses(0);
    setRecentKeyPresses([]);
    setWpm(0);
    setSessionStart(Date.now());
    setLatencyData([]);
    setMaxSimultaneousKeys(0);
    setGhostingResults([]);
  };

  const startGhostingTest = () => {
    setGhostingTestMode(true);
    setGhostingResults([]);
  };

  const stopGhostingTest = () => {
    setGhostingTestMode(false);
  };

  const topKeys = getTopKeys();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Keyboard className="w-12 h-12 text-purple-400" />
            <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
              Keyboard Health Lab
            </h1>
          </div>
          <p className="text-purple-300">Complete keyboard testing suite with typing analytics</p>
        </div>

        {/* Main Stats Grid */}
        <div className="grid grid-cols-6 gap-4 mb-6">
          {stats && (
            <>
              <div className="bg-slate-800/50 backdrop-blur rounded-lg p-4 border border-green-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-green-400" />
                  <span className="text-xs text-green-300">Avg Latency</span>
                </div>
                <div className="text-2xl font-bold text-green-400">{stats.avg.toFixed(1)}ms</div>
              </div>
              
              <div className="bg-slate-800/50 backdrop-blur rounded-lg p-4 border border-blue-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <span className="text-xs text-blue-300">Session Time</span>
                </div>
                <div className="text-2xl font-bold text-blue-400">{getSessionTime()}</div>
              </div>
            </>
          )}
          
          <div className={`bg-slate-800/50 backdrop-blur rounded-lg p-4 border border-cyan-500/20 ${rolloverRating.bg}`}>
            <div className="flex items-center gap-2 mb-2">
              <Check className="w-4 h-4 text-cyan-400" />
              <span className="text-xs text-cyan-300">Rollover</span>
            </div>
            <div className={`text-xl font-bold ${rolloverRating.color}`}>{maxSimultaneousKeys} Keys</div>
            <div className="text-xs text-cyan-300 mt-1">{rolloverRating.text}</div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur rounded-lg p-4 border border-pink-500/20">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-pink-400" />
              <span className="text-xs text-pink-300">WPM</span>
            </div>
            <div className="text-2xl font-bold text-pink-400">{wpm}</div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur rounded-lg p-4 border border-purple-500/20">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-4 h-4 text-purple-400" />
              <span className="text-xs text-purple-300">Total Keys</span>
            </div>
            <div className="text-2xl font-bold text-purple-400">{totalKeyPresses}</div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur rounded-lg p-4 border border-orange-500/20">
            <button
              onClick={resetStats}
              className="w-full h-full flex flex-col items-center justify-center gap-2 hover:bg-slate-700/50 rounded transition-all"
            >
              <RotateCcw className="w-5 h-5 text-orange-400" />
              <span className="text-xs text-orange-300">Reset Stats</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 mb-6">
          {/* Virtual Keyboard with Heatmap */}
          <div className="col-span-2 bg-slate-800/50 backdrop-blur rounded-lg p-6 border border-purple-500/20">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Keyboard Heatmap</h2>
              <div className="flex items-center gap-2 text-xs text-purple-300">
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-blue-500 rounded"></div>
                  <span>Low</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-yellow-500 rounded"></div>
                  <span>Med</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-red-500 rounded"></div>
                  <span>High</span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {keyboardLayout.map((row, rowIndex) => (
                <div key={rowIndex} className="flex gap-2 justify-center">
                  {row.map((key, keyIndex) => (
                    <button
                      key={`${rowIndex}-${keyIndex}`}
                      className={`
                        ${getKeyWidth(key)} h-12 rounded text-xs font-medium
                        transition-all duration-75 relative
                        ${isKeyPressed(key)
                          ? 'ring-2 ring-purple-400 scale-95'
                          : ''
                        }
                        ${getHeatmapColor(key)} text-white
                        border border-slate-600
                      `}
                    >
                      {key}
                      {keyFrequency[key] > 0 && (
                        <span className="absolute bottom-1 right-1 text-[8px] bg-black/50 px-1 rounded">
                          {keyFrequency[key]}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Top Keys & Stats */}
          <div className="space-y-6">
            {/* Top 10 Keys */}
            <div className="bg-slate-800/50 backdrop-blur rounded-lg p-6 border border-purple-500/20">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-5 h-5 text-purple-400" />
                <h2 className="text-lg font-semibold">Most Used Keys</h2>
              </div>
              {topKeys.length > 0 ? (
                <div className="space-y-2">
                  {topKeys.map(([key, count], i) => (
                    <div key={key} className="flex items-center gap-2">
                      <span className="text-purple-400 font-bold w-5">{i + 1}.</span>
                      <span className="font-mono bg-slate-700 px-2 py-1 rounded text-sm flex-shrink-0 min-w-[60px]">
                        {key}
                      </span>
                      <div className="flex-1 bg-slate-700 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-purple-500 to-pink-500 h-full"
                          style={{ width: `${(count / topKeys[0][1]) * 100}%` }}
                        />
                      </div>
                      <span className="text-purple-300 text-sm w-8 text-right">{count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-purple-400 text-sm">Start typing to see statistics</p>
              )}
            </div>

            {/* Live Key Events */}
            <div className="bg-slate-800/50 backdrop-blur rounded-lg p-6 border border-purple-500/20">
              <div className="flex items-center gap-2 mb-3">
                <Activity className="w-5 h-5 text-green-400" />
                <h2 className="text-base font-semibold">Live Events</h2>
              </div>
              
              {lastKey ? (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-purple-300">Key:</span>
                    <span className="font-mono text-white">{lastKey.key}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-purple-300">Event:</span>
                    <span className={`font-semibold ${lastKey.type === 'down' ? 'text-green-400' : 'text-orange-400'}`}>
                      {lastKey.type === 'down' ? '↓ DOWN' : '↑ UP'}
                    </span>
                  </div>
                  {lastKey.type === 'down' && lastKey.latency !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-purple-300">Latency:</span>
                      <span className={`font-bold ${getLatencyColor(lastKey.latency)}`}>
                        {lastKey.latency.toFixed(2)}ms
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-purple-300">Active:</span>
                    <span className="font-semibold text-white">{pressedKeys.size}</span>
                  </div>
                </div>
              ) : (
                <p className="text-purple-300 text-sm">Waiting for input...</p>
              )}
            </div>
          </div>
        </div>

        {/* Ghosting Test Panel */}
        <div className="bg-slate-800/50 backdrop-blur rounded-lg p-6 mb-6 border border-purple-500/20">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-400" />
              <h2 className="text-lg font-semibold">Ghosting & Rollover Test</h2>
            </div>
            <button
              onClick={ghostingTestMode ? stopGhostingTest : startGhostingTest}
              className={`px-4 py-2 rounded font-medium transition-all ${
                ghostingTestMode
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white'
              }`}
            >
              {ghostingTestMode ? 'Stop Test' : 'Start Ghosting Test'}
            </button>
          </div>
          
          {ghostingTestMode ? (
            <div>
              <p className="text-purple-300 text-sm mb-4">
                🎮 Press <strong>3 or more keys simultaneously</strong> to test for ghosting. Try common gaming combinations like WASD + Space + Shift.
              </p>
              
              <div className="bg-slate-900/50 rounded p-4">
                <h3 className="text-sm font-semibold text-purple-300 mb-3">Tested Combinations ({ghostingResults.length})</h3>
                {ghostingResults.length === 0 ? (
                  <p className="text-purple-400 text-sm">No combinations tested yet. Press multiple keys at once!</p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {ghostingResults.map((result, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                        <span className="font-mono text-green-400">{result.keys.length} keys:</span>
                        <span className="text-purple-200">{result.combo}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-sm text-purple-300">
              <p>
                Click "Start Ghosting Test" to test specific key combinations for ghosting issues.
              </p>
            </div>
          )}
        </div>

        {/* Latency Visualization */}
        {latencyData.length > 0 && (
          <div className="bg-slate-800/50 backdrop-blur rounded-lg p-6 border border-purple-500/20">
            <h3 className="text-sm font-semibold text-purple-300 mb-4">Latency History (Last 50 Keys)</h3>
            <div className="flex items-end justify-between h-32 gap-1">
              {latencyData.map((data, i) => {
                const height = Math.min((data.latency / 30) * 100, 100);
                const color = data.latency < 10 ? 'bg-green-500' : data.latency < 20 ? 'bg-yellow-500' : 'bg-red-500';
                
                return (
                  <div
                    key={i}
                    className={`flex-1 ${color} rounded-t transition-all duration-200`}
                    style={{ height: `${height}%`, minHeight: '4px' }}
                    title={`${data.key}: ${data.latency.toFixed(2)}ms`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between mt-2 text-xs text-purple-300">
              <span>Older</span>
              <span>← Time →</span>
              <span>Newer</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}