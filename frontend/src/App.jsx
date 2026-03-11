import { useState } from 'react';
import ChessGame from './ChessBoard';
import { startGame } from './api';
import { Bot, User, RotateCcw, Save } from 'lucide-react';

const themes = {
  Slate: { dark: '#334155', light: '#94a3b8' },
  Wood: { dark: '#b58863', light: '#f0d9b5' },
  Ocean: { dark: '#0284c7', light: '#e0f2fe' },
  Emerald: { dark: '#059669', light: '#d1fae5' },
  Midnight: { dark: '#1e1b4b', light: '#818cf8' },
};

function App() {
  const [mode, setMode] = useState(null); // 'PvP' or 'AI'
  const [difficulty, setDifficulty] = useState('Medium');
  const [theme, setTheme] = useState('Slate');
  const [history, setHistory] = useState([]);
  const [gameOver, setGameOver] = useState(null);

  const handleStartGame = async (selectedMode) => {
    try {
      await startGame();
      setMode(selectedMode);
      setHistory([]);
      setGameOver(null);
    } catch (e) {
      console.error("Failed to start game on backend", e);
      // Fallback to starting locally anyway
      setMode(selectedMode);
      setHistory([]);
      setGameOver(null);
    }
  };

  const handleGameOver = (chessInstance, reason) => {
    if (reason === 'timeout-w') {
      setGameOver('White ran out of time. Black wins!');
    } else if (reason === 'timeout-b') {
      setGameOver('Black ran out of time. White wins!');
    } else if (chessInstance.isCheckmate()) {
      setGameOver(`Checkmate! ${chessInstance.turn() === 'w' ? 'Black' : 'White'} wins.`);
    } else if (chessInstance.isDraw()) {
      setGameOver('Game over. Draw.');
    } else {
      setGameOver('Game over.');
    }
  };

  if (!mode) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4">
        <h1 className="text-5xl font-extrabold mb-8 text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
          Chess AI Agent
        </h1>
        <div className="flex gap-6 relative z-10">
          <button
            onClick={() => handleStartGame('PvP')}
            className="group flex flex-col items-center p-8 bg-slate-800 rounded-2xl hover:bg-slate-700 transition-all border border-slate-700 hover:border-indigo-500 shadow-xl hover:shadow-indigo-500/20"
          >
            <User className="w-16 h-16 mb-4 text-indigo-400 group-hover:scale-110 transition-transform" />
            <span className="text-xl font-semibold">Human vs Human</span>
            <span className="text-slate-400 mt-2 text-sm text-center">Play locally with a friend on the same device.</span>
          </button>
          <button
            onClick={() => handleStartGame('AI')}
            className="group flex flex-col items-center p-8 bg-slate-800 rounded-2xl hover:bg-slate-700 transition-all border border-slate-700 hover:border-purple-500 shadow-xl hover:shadow-purple-500/20"
          >
            <Bot className="w-16 h-16 mb-4 text-purple-400 group-hover:scale-110 transition-transform" />
            <span className="text-xl font-semibold">Human vs AI</span>
            <span className="text-slate-400 mt-2 text-sm text-center">Play against the Reinforcement Learning model.</span>
          </button>
        </div>

        <div className="mt-16 text-slate-500 max-w-lg text-center leading-relaxed">
          Powered by Deep Q-Learning & FastAPI. The AI agent evaluates millions of positions using a neural network converted from python-chess bitboards.
        </div>

        {/* Decorative elements */}
        <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[120px]"></div>
          <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-500/10 rounded-full blur-[120px]"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 font-sans">
      <div className="max-w-6xl mx-auto py-8">

        <header className="flex justify-between items-center mb-8 border-b border-slate-700 pb-4">
          <div className="flex items-center gap-6">
            <h1 className="text-3xl font-bold flex items-center gap-3">
              {mode === 'AI' ? <Bot className="text-purple-400" /> : <User className="text-indigo-400" />}
              {mode === 'AI' ? 'Human vs AI' : 'Human vs Human'}
            </h1>
            {mode === 'AI' && (
              <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                <span className="text-sm text-slate-400">Difficulty:</span>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="bg-transparent text-sm font-semibold text-purple-400 outline-none cursor-pointer"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            )}
            {/* Theme Selector - visible in both modes */}
            <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
              <span className="text-sm text-slate-400">Theme:</span>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="bg-transparent text-sm font-semibold text-sky-400 outline-none cursor-pointer"
              >
                {Object.keys(themes).map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <button
            onClick={() => setMode(null)}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 border border-slate-700"
          >
            <RotateCcw className="w-4 h-4" /> Switch Mode
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3 flex justify-center">
            <div className="w-full max-w-[650px] relative">
              <ChessGame
                mode={mode}
                difficulty={difficulty}
                themeColors={themes[theme]}
                onGameOver={handleGameOver}
                onMoveHistory={setHistory}
              />

              {gameOver && (
                <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col justify-center items-center z-20 rounded-xl">
                  <span className="text-4xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-500">
                    {gameOver}
                  </span>
                  <button
                    onClick={() => handleStartGame(mode)}
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-bold transition-all shadow-lg hover:shadow-indigo-500/30 flex items-center gap-2"
                  >
                    <RotateCcw className="w-5 h-5" /> Play Again
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-xl flex flex-col h-[650px]">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2 border-b border-slate-700 pb-2">
              <Save className="w-5 h-5 text-indigo-400" /> Move History
            </h3>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {history.length === 0 ? (
                <div className="text-slate-500 text-center mt-10 italic">No moves yet. Make your first move!</div>
              ) : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {history.reduce((result, value, index, array) => {
                    if (index % 2 === 0)
                      result.push(array.slice(index, index + 2));
                    return result;
                  }, []).map((pair, idx) => (
                    <div key={idx} className="contents">
                      <div className="bg-slate-700/50 px-3 py-1.5 rounded text-slate-300 flex justify-between">
                        <span className="text-slate-500 mr-2">{idx + 1}.</span>
                        <span className="font-mono">{pair[0].san}</span>
                      </div>
                      {pair[1] && (
                        <div className="bg-slate-700/50 px-3 py-1.5 rounded text-slate-300 flex justify-between">
                          <span className="font-mono">{pair[1].san}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Watermark Footer */}
        <div className="mt-12 text-center text-slate-500 text-sm font-medium tracking-wide">
          Developed by Manish
        </div>

      </div>
    </div>
  );
}

export default App;
