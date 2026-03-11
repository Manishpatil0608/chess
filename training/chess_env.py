import gym
from gym import spaces
import chess
import numpy as np
import random

def board_to_tensor(board: chess.Board):
    tensor = np.zeros((12, 8, 8), dtype=np.float32)
    piece_map = board.piece_map()
    piece_idx = {
        chess.PAWN: 0, chess.KNIGHT: 1, chess.BISHOP: 2,
        chess.ROOK: 3, chess.QUEEN: 4, chess.KING: 5
    }
    for square, piece in piece_map.items():
        row = chess.square_rank(square)
        col = chess.square_file(square)
        channel = piece_idx[piece.piece_type] + (0 if piece.color == chess.WHITE else 6)
        tensor[channel][row][col] = 1.0
    return tensor

class ChessEnv(gym.Env):
    """
    Custom Environment that follows gym interface for Chess.
    Agent plays as White against a random mover (Black).
    """
    metadata = {'render.modes': ['human']}

    def __init__(self):
        super(ChessEnv, self).__init__()
        self.board = chess.Board()
        
        # State: 12 channels x 8x8 board
        self.observation_space = spaces.Box(low=0, high=1, shape=(12, 8, 8), dtype=np.float32)
        
        # Action space: 64*64 = 4096 (from square, to square)
        # Note: this is a simplification. Many actions will be illegal.
        self.action_space = spaces.Discrete(4096)

    def reset(self):
        self.board.reset()
        return board_to_tensor(self.board)

    def get_legal_actions(self):
        legal_actions = []
        for move in self.board.legal_moves:
            idx = move.from_square * 64 + move.to_square
            legal_actions.append(idx)
        return legal_actions

    def step(self, action):
        from_square = action // 64
        to_square = action % 64
        move = chess.Move(from_square, to_square)
        
        reward = 0
        done = False
        
        if move not in self.board.legal_moves:
            # Illegal move. Heavy penalty and end episode.
            reward = -0.2
            done = True
            return board_to_tensor(self.board), reward, done, {}
            
        # Execute action (White's turn)
        # Check piece captured
        if self.board.is_capture(move):
            reward += 0.1
            
        self.board.push(move)
        
        if self.board.is_checkmate():
            reward += 1.0
            done = True
            return board_to_tensor(self.board), reward, done, {}
            
        if self.board.is_check():
            reward += 0.05
            
        if self.board.is_stalemate() or self.board.is_insufficient_material() or self.board.can_claim_draw():
            done = True
            return board_to_tensor(self.board), reward, done, {}
            
        # Opponent Move (Black's turn - random move for simplicity)
        opponent_move = random.choice(list(self.board.legal_moves))
        self.board.push(opponent_move)
        
        if self.board.is_checkmate():
            reward -= 1.0 # White lost
            done = True
        elif self.board.is_stalemate() or self.board.is_game_over():
            done = True

        return board_to_tensor(self.board), reward, done, {}

    def render(self, mode='human'):
        print(self.board)
