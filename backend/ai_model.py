import torch
import torch.nn as nn
from huggingface_hub import hf_hub_download
import chess
import random
import os
import logging
from chess_engine import board_to_tensor

logger = logging.getLogger(__name__)

# Basic DQN Architecture that matches the training module
class ChessDQN(nn.Module):
    def __init__(self):
        super(ChessDQN, self).__init__()
        self.conv_layers = nn.Sequential(
            nn.Conv2d(12, 64, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.Conv2d(64, 128, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.Flatten()
        )
        self.fc_layers = nn.Sequential(
            nn.Linear(128 * 8 * 8, 512),
            nn.ReLU(),
            nn.Linear(512, 4096) # 4096 representing all possible starting to ending square combinations (64*64)
        )

    def forward(self, x):
        x = self.conv_layers(x)
        return self.fc_layers(x)

class ChessAI:
    def __init__(self, repo_id: str = "Manish-0608/chess-model", filename: str = "model.pt"):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model = ChessDQN().to(self.device)
        self.model_loaded = False
        self.repo_id = repo_id
        self.filename = filename
        self.load_model()

    def load_model(self):
        """Attempts to load the model from the local directory or Hugging Face Hub"""
        try:
            # First, check if the model exists right next to this file!
            local_path = os.path.join(os.path.dirname(__file__), self.filename)
            
            if os.path.exists(local_path):
                logger.info(f"YAY! Found local {self.filename}. Loading directly from disk...")
                model_path = local_path
            else:
                logger.info(f"Attempting to download {self.filename} from {self.repo_id}...")
                model_path = hf_hub_download(repo_id=self.repo_id, filename=self.filename)
                
            self.model.load_state_dict(torch.load(model_path, map_location=self.device))
            self.model.eval()
            self.model_loaded = True
            logger.info("Model loaded successfully!")
        except Exception as e:
            logger.warning(f"Could not load custom model from HF natively. Falling back to random moves. Error: {e}")
            self.model_loaded = False

    def predict_move(self, board: chess.Board, difficulty: str = "Hard") -> str:
        legal_moves = list(board.legal_moves)
        if not legal_moves:
            return None
        
        # If the model didn't load properly or is just starting, fallback to random (or simple heuristic)
        if not self.model_loaded:
            return random.choice(legal_moves).uci()

        # Generate tensor
        state_tensor = board_to_tensor(board)
        state_tensor = torch.FloatTensor(state_tensor).unsqueeze(0).to(self.device) # Add batch dimension

        with torch.no_grad():
            q_values = self.model(state_tensor).squeeze()

        scored_moves = []
        for move in legal_moves:
            # Map move to index (from_square * 64 + to_square)
            move_idx = move.from_square * 64 + move.to_square
            q_val = q_values[move_idx].item()
            scored_moves.append((q_val, move))
            
        # Sort moves by Q-value in descending order
        scored_moves.sort(key=lambda x: x[0], reverse=True)

        if not scored_moves:
            return random.choice(legal_moves).uci()

        if difficulty == "Easy":
            # 50% chance of random move, else best move
            if random.random() < 0.5:
                best_move = random.choice(legal_moves)
            else:
                best_move = scored_moves[0][1]
        elif difficulty == "Medium":
            # Pick randomly from the top 3 moves (or fewer if not enough legal moves)
            top_k = min(3, len(scored_moves))
            top_moves = [m[1] for m in scored_moves[:top_k]]
            best_move = random.choice(top_moves)
        else: # Hard
            # Always pick the best perceived move
            best_move = scored_moves[0][1]
            
        return best_move.uci()

    def evaluate_position(self, board: chess.Board) -> float:
        if not self.model_loaded:
            return 0.0
            
        legal_moves = list(board.legal_moves)
        if not legal_moves:
            if board.is_checkmate():
                return -999.0 if board.turn == chess.WHITE else 999.0
            return 0.0

        state_tensor = board_to_tensor(board)
        state_tensor = torch.FloatTensor(state_tensor).unsqueeze(0).to(self.device)

        with torch.no_grad():
            q_values = self.model(state_tensor).squeeze()

        best_q = -float('inf')
        for move in legal_moves:
            move_idx = move.from_square * 64 + move.to_square
            q_val = q_values[move_idx].item()
            if q_val > best_q:
                best_q = q_val
                
        # DQN usually predicts value for the current turn. 
        # Normalize to White's perspective for the eval bar.
        # If it's Black's turn, high Q for Black means bad for White.
        eval_score = best_q if board.turn == chess.WHITE else -best_q
        
        # Clip or scale if necessary for the UI (assume range roughly -10 to 10 for standard eval)
        return float(eval_score)
