import { useState, useEffect } from 'react';
import { getEval } from './api';

export default function EvaluationBar({ fen }) {
  const [evaluation, setEvaluation] = useState(0.0);

  useEffect(() => {
    let active = true;
    const fetchEval = async () => {
      try {
        const res = await getEval(fen);
        if (active) {
            setEvaluation(res.data.evaluation);
        }
      } catch (e) {
        // Silently fail if eval endpoint isn't ready or errors out
      }
    };
    fetchEval();
    return () => { active = false; };
  }, [fen]);

  // Map eval (-10 to 10) to a percentage (0% to 100% white)
  // Clamp values to ensure it doesn't overflow the bar
  const clamped = Math.max(-10, Math.min(10, evaluation));
  const whitePercent = 50 + (clamped / 10) * 50;
  
  return (
    <div className="w-6 md:w-8 h-full min-h-[400px] bg-slate-800 rounded-lg overflow-hidden border border-slate-700 flex flex-col justify-end relative select-none shadow-inner">
       {/* White part grows from bottom */}
       <div 
          className="w-full bg-slate-200 transition-all duration-700 ease-out"
          style={{ height: `${whitePercent}%` }}
       />
       {/* Text Overlays */}
       <div className="absolute inset-0 flex flex-col justify-between items-center py-2 pointer-events-none">
           <span className="text-[10px] font-bold text-slate-400 drop-shadow-md z-10 block">
             {evaluation < 0 ? Math.abs(evaluation).toFixed(1) : ''}
           </span>
           <span className="text-[10px] font-bold text-slate-600 drop-shadow-md z-10 block">
             {evaluation > 0 ? evaluation.toFixed(1) : ''}
           </span>
       </div>
    </div>
  );
}
