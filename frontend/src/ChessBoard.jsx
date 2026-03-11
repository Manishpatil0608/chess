import { useState, useCallback, useEffect, useRef } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { makeMove as apiMakeMove, getAiMove, getHint } from './api';
import { playSound } from './sounds';
import { Lightbulb, ChevronLeft, ChevronRight, SkipBack, SkipForward, FlipVertical, Download } from 'lucide-react';
import EvaluationBar from './EvaluationBar';

const ChessGame = ({ mode, difficulty, themeColors, onGameOver, onMoveHistory }) => {
  const gameRef = useRef(new Chess());
  const [fen, setFen] = useState(gameRef.current.fen());
  const [isAiThinking, setIsAiThinking] = useState(false);
  const isAiThinkingRef = useRef(false);

  useEffect(() => {
    isAiThinkingRef.current = isAiThinking;
  }, [isAiThinking]);

  const [moveFrom, setMoveFrom] = useState(null);
  const [hintMove, setHintMove] = useState(null);
  const [isHintLoading, setIsHintLoading] = useState(false);
  const [currentMoveIndex, setCurrentMoveIndex] = useState(-1);
  const [reviewFen, setReviewFen] = useState(null);
  const [boardOrientation, setBoardOrientation] = useState('white');
  const [whiteTime, setWhiteTime] = useState(600); // 10 minutes (600 seconds)
  const [blackTime, setBlackTime] = useState(600);

  useEffect(() => {
    if (currentMoveIndex !== -1 || gameRef.current.isGameOver() || gameRef.current.history().length === 0) {
      return;
    }

    const interval = setInterval(() => {
      if (gameRef.current.turn() === 'w') {
        setWhiteTime((prev) => {
           if (prev <= 1) {
              clearInterval(interval);
              onGameOver(gameRef.current, 'timeout-w');
              playSound('gameover');
              return 0;
           }
           return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
           if (prev <= 1) {
              clearInterval(interval);
              onGameOver(gameRef.current, 'timeout-b');
              playSound('gameover');
              return 0;
           }
           return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentMoveIndex, onGameOver]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const flipBoard = () => {
    setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'));
  };

  const downloadPGN = () => {
    const pgn = gameRef.current.pgn();
    const blob = new Blob([pgn], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess_game_${new Date().getTime()}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const goToMove = (index) => {
     const history = gameRef.current.history();
     if (history.length === 0) return;
     
     if (index < 0) index = 0;
     if (index >= history.length - 1) {
        setReviewFen(null); // Back to latest Live
        setCurrentMoveIndex(-1);
        return;
     }

     const tempGame = new Chess();
     for(let i=0; i<=index; i++) tempGame.move(history[i]);
     
     setReviewFen(tempGame.fen());
     setCurrentMoveIndex(index);
     setHintMove(null);
  };

  const fetchHint = async () => {
    if (gameRef.current.isGameOver() || isAiThinking) return;
    setIsHintLoading(true);
    try {
      const res = await getHint();
      if (res.data.hint) {
         const from = res.data.hint.substring(0, 2);
         const to = res.data.hint.substring(2, 4);
         setHintMove({ from, to });
      }
    } catch (e) {
      console.log("Hint error", e);
    } finally {
      setIsHintLoading(false);
    }
  };

  const makeAMove = useCallback((move) => {
    try {
      const isPromotion = move.from.charAt(1) === '7' && move.to.charAt(1) === '8' || 
                          move.from.charAt(1) === '2' && move.to.charAt(1) === '1';
      const cleanMove = isPromotion ? move : { from: move.from, to: move.to };
      const result = gameRef.current.move(cleanMove);
      
      if (result) {
         setFen(gameRef.current.fen());
         onMoveHistory(gameRef.current.history({ verbose: true }));
         
         if (gameRef.current.isGameOver()) {
             playSound('gameover');
             onGameOver(gameRef.current);
         } else if (gameRef.current.inCheck()) {
             playSound('check');
         } else if (result.captured) {
             playSound('capture');
         } else {
             playSound('move');
         }
         
         return result;
      } else {
         console.warn("move() returned falsy for:", cleanMove, "FEN:", gameRef.current.fen());
      }
    } catch (e) {
      console.error("EXCEPTION in move:", move, "clean:", cleanMove, "FEN:", gameRef.current.fen(), e);
      return null;
    }
    return null;
  }, [onGameOver, onMoveHistory]);

  const triggerAIMove = async () => {
    setIsAiThinking(true);
    try {
      const res = await getAiMove(difficulty);
      const aiMoveUci = res.data.move;
      const from = aiMoveUci.substring(0, 2);
      const to = aiMoveUci.substring(2, 4);
      const promotion = aiMoveUci.length > 4 ? aiMoveUci[4] : 'q';
      const isPromotion = from.charAt(1) === '7' && to.charAt(1) === '8' || 
                          from.charAt(1) === '2' && to.charAt(1) === '1';
      makeAMove(isPromotion ? { from, to, promotion } : { from, to });
    } catch (error) {
       console.log("AI Error:", error);
    } finally {
       setIsAiThinking(false);
    }
  };

  const executePlayerMove = (sourceSquare, targetSquare, piece) => {
    if (mode === 'AI' && (gameRef.current.turn() !== 'w' || isAiThinkingRef.current)) {
        return false;
    }

    // Default to 'q' promotion unless it's a known non-pawn piece
    const minMove = {
      from: sourceSquare,
      to: targetSquare,
      promotion: piece && piece[1] ? piece[1].toLowerCase() : 'q',
    };

    const result = makeAMove(minMove);
    if (!result) {
        console.warn("executePlayerMove failed for:", minMove, "FEN:", gameRef.current.fen());
        return false;
    }

    const uciMove = `${minMove.from}${minMove.to}`;
    apiMakeMove(uciMove).catch(e => {
        console.log("Backend state error", e);
    });

    if (mode === 'AI' && !gameRef.current.isGameOver()) {
        setTimeout(() => { triggerAIMove(); }, 500);
    }

    setHintMove(null); // clear any active hint
    return true;
  };

  const onDrop = (sourceSquare, targetSquare, piece) => {
    return executePlayerMove(sourceSquare, targetSquare, piece);
  };

  const handleSquareClick = (square) => {
    // Let onDrop handle actual movement; we optionally keep this to support *both* if needed,
    // but drag-and-drop is the primary requested interaction now.
    if (currentMoveIndex !== -1 || isAiThinking) return;

    if (!moveFrom) {
       const hasPiece = gameRef.current.get(square);
       if (hasPiece && hasPiece.color === gameRef.current.turn()) {
           setMoveFrom(square);
       }
       return;
    }
    
    // Attempt move
    const pieceObj = gameRef.current.get(moveFrom);
    const pieceString = pieceObj ? pieceObj.color + pieceObj.type.toUpperCase() : 'wP';
    const moveSuccess = executePlayerMove(moveFrom, square, pieceString);

    if (!moveSuccess) {
       // If invalid, check if they clicked another piece of their own to select instead
       const hasPiece = gameRef.current.get(square);
       if (hasPiece && hasPiece.color === gameRef.current.turn()) {
           setMoveFrom(square);
       } else {
           setMoveFrom(null);
       }
    }
  };

  const handleSquareRightClick = (square) => {
    setMoveFrom(null);
  };

  // Generate 64 squares for the overlay depending on orientation
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
  
  const displayFiles = boardOrientation === 'black' ? [...files].reverse() : files;
  const displayRanks = boardOrientation === 'black' ? [...ranks].reverse() : ranks;
  const squares = displayRanks.flatMap(r => displayFiles.map(f => f + r));

  return (
    <div className="flex gap-4 items-stretch justify-center w-full max-w-[700px] h-full mx-auto">
      {/* Evaluation Side Bar */}
      <div className="hidden sm:block">
        <EvaluationBar fen={reviewFen || fen} />
      </div>

      <div className="relative flex-1 flex flex-col items-center rounded-xl overflow-hidden shadow-2xl shadow-indigo-500/20 bg-slate-800 p-4 border border-slate-700">
        
        {/* Clock Bar */}
        <div className="w-full flex justify-between items-center bg-slate-900 border border-slate-700 bg-opacity-70 px-4 py-2 rounded-lg shadow-lg mb-4 text-sm font-mono tracking-widest">
           <div className={`flex items-center gap-3 transition-colors ${gameRef.current.turn() === 'w' && currentMoveIndex === -1 && gameRef.current.history().length > 0 && !gameRef.current.isGameOver() ? 'text-emerald-400 font-bold' : 'text-slate-400 font-medium'}`}>
               <span className="w-4 h-4 rounded-full border border-slate-500 bg-slate-200"></span>
               <span>{formatTime(whiteTime)}</span>
           </div>
           
           {currentMoveIndex === -1 && !gameRef.current.isGameOver() && gameRef.current.history().length === 0 && (
              <span className="text-[10px] sm:text-xs text-indigo-400 font-sans px-2 text-center uppercase tracking-[0.2em] animate-pulse">Waiting for White</span>
           )}

           <div className={`flex items-center gap-3 transition-colors ${gameRef.current.turn() === 'b' && currentMoveIndex === -1 && !gameRef.current.isGameOver() ? 'text-emerald-400 font-bold' : 'text-slate-400 font-medium'}`}>
               <span>{formatTime(blackTime)}</span>
               <span className="w-4 h-4 rounded-full border border-slate-500 bg-slate-900 shadow-inner"></span>
           </div>
        </div>

        <div className="relative w-full aspect-square max-w-[600px]">
          {/* The interactive chessboard */}
          <Chessboard 
            id="BasicBoard" 
            position={reviewFen || fen}
          customDarkSquareStyle={{ backgroundColor: themeColors?.dark || '#334155' }}
          customLightSquareStyle={{ backgroundColor: themeColors?.light || '#94a3b8' }}
          customArrows={hintMove ? [[hintMove.from, hintMove.to, 'rgb(56, 189, 248)']] : undefined}
          animationDuration={200}
          arePiecesDraggable={true} 
          onPieceDrop={onDrop}
          boardOrientation={boardOrientation}
        />
      </div>
      
      {/* Game Controls */}
      <div className="w-full flex justify-between items-center mt-4 px-2">
         {/* Review Game Controls */}
         <div className="flex items-center gap-1 bg-slate-900 rounded-lg p-1 border border-slate-700 shadow flex-1 max-w-[200px]">
            <button onClick={() => goToMove(0)} className="p-1 hover:bg-slate-700 rounded text-slate-300 transition-colors" title="First Move">
               <SkipBack className="w-4 h-4" />
            </button>
            <button onClick={() => goToMove(currentMoveIndex === -1 ? gameRef.current.history().length - 2 : currentMoveIndex - 1)} className="p-1 hover:bg-slate-700 rounded text-slate-300 transition-colors" title="Previous Move">
               <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex-1 text-center text-xs font-mono text-slate-500">
               {currentMoveIndex === -1 ? 'LIVE' : `MOVE ${currentMoveIndex + 1}`}
            </div>
            <button onClick={() => goToMove(currentMoveIndex === -1 ? -1 : currentMoveIndex + 1)} className="p-1 hover:bg-slate-700 rounded text-slate-300 transition-colors" title="Next Move">
               <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={() => goToMove(gameRef.current.history().length - 1)} className="p-1 hover:bg-slate-700 rounded text-slate-300 transition-colors" title="Last Move">
               <SkipForward className="w-4 h-4" />
            </button>
         </div>

             <div className="flex gap-2">
                 <button 
                     onClick={flipBoard} 
                     className="flex items-center justify-center bg-slate-700 hover:bg-slate-600 text-slate-200 p-1.5 sm:p-2 rounded-lg transition-colors border border-slate-600 shadow"
                     title="Flip Board"
                 >
                     <FlipVertical className="w-4 h-4 text-emerald-400" />
                 </button>
                 <button 
                     onClick={downloadPGN} 
                     className="flex items-center justify-center bg-slate-700 hover:bg-slate-600 text-slate-200 p-1.5 sm:p-2 rounded-lg transition-colors border border-slate-600 shadow"
                     title="Download PGN"
                 >
                     <Download className="w-4 h-4 text-indigo-400" />
                 </button>
                 <button 
                     onClick={fetchHint} 
                     disabled={isHintLoading || isAiThinking || currentMoveIndex !== -1}
                     className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-slate-200 text-xs sm:text-sm font-medium px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg transition-colors border border-slate-600 shadow"
                 >
                     <Lightbulb className="w-4 h-4 text-sky-400" />
                     <span className="hidden sm:inline">{isHintLoading ? 'Thinking...' : 'Get Hint'}</span>
                 </button>
             </div>
      </div>

      {isAiThinking && (
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] flex justify-center items-center z-30 rounded-xl">
              <div className="bg-slate-800 text-white px-6 py-3 rounded-full shadow-2xl border border-indigo-500/30 flex items-center gap-3">
                 <div className="w-5 h-5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
                 <span className="font-medium tracking-wide">AI is thinking...</span>
              </div>
          </div>
      )}
      </div>
    </div>
  );
};

export default ChessGame;
