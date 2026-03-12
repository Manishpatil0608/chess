from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import logging
import os

from chess_engine import ChessEngine
from ai_model import ChessAI

# Configure logging
logging.basicConfig(level=logging.INFO)

app = FastAPI(title="Chess AI API")

# CORS — allow the Render frontend URL and localhost for development
allowed_origins = [
    "http://localhost:5173",
    "http://localhost:4173",
]
frontend_url = os.environ.get("FRONTEND_URL")
if frontend_url:
    allowed_origins.append(frontend_url.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = ChessEngine()
ai_agent = ChessAI(repo_id="Manish-0608/chess-model", filename="model.pt")

class MoveRequest(BaseModel):
    move: str

@app.get("/")
def read_root():
    return {"status": "ok", "message": "Chess AI Backend is running."}

@app.post("/start")
def start_game():
    state = engine.reset()
    return {"message": "Game started", "state": state}

@app.post("/move")
def make_move(request: MoveRequest):
    success, result = engine.make_move(request.move)
    if not success:
        raise HTTPException(status_code=400, detail=result)
    return {"message": "Move successful", "state": result}

@app.get("/ai-move")
def get_ai_move(difficulty: str = "Hard"):
    if engine.board.is_game_over():
        raise HTTPException(status_code=400, detail="Game is already over")
        
    ai_move = ai_agent.predict_move(engine.board, difficulty)
    if ai_move:
        success, state = engine.make_move(ai_move)
        if success:
            return {"move": ai_move, "state": state}
        else:
            raise HTTPException(status_code=500, detail="AI attempted illegal move")
    else:
        raise HTTPException(status_code=400, detail="No legal moves available")

@app.get("/hint")
def get_hint():
    if engine.board.is_game_over():
        raise HTTPException(status_code=400, detail="Game is already over")
    
    # Use Hard difficulty for the best possible hint
    best_move = ai_agent.predict_move(engine.board, "Hard")
    if best_move:
        return {"hint": best_move}
    else:
        raise HTTPException(status_code=400, detail="No legal moves available")

@app.get("/state")
def get_state():
    return engine.get_state()

class AnalyzeRequest(BaseModel):
    fen: str

@app.post("/analyze")
def analyze_position(request: AnalyzeRequest):
    try:
        import chess
        board = chess.Board(request.fen)
        eval_score = ai_agent.evaluate_position(board)
        return {"evaluation": eval_score}
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid FEN string")
