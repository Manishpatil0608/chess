import chess
import numpy as np

class ChessEngine:
    def __init__(self):
        self.board = chess.Board()

    def get_state(self):
        """Returns the current state of the board."""
        return {
            "fen": self.board.fen(),
            "is_game_over": self.board.is_game_over(),
            "is_check": self.board.is_check(),
            "is_checkmate": self.board.is_checkmate(),
            "is_stalemate": self.board.is_stalemate(),
            "turn": "white" if self.board.turn == chess.WHITE else "black",
        }

    def make_move(self, move_uci: str):
        """Attempts to make a move from UCI string format (e.g., 'e2e4')."""
        try:
            move = chess.Move.from_uci(move_uci)
            if move in self.board.legal_moves:
                self.board.push(move)
                return True, self.get_state()
            else:
                return False, "Illegal move"
        except Exception as e:
            return False, str(e)

    def reset(self):
        self.board.reset()
        return self.get_state()

    def get_legal_moves(self):
        return [move.uci() for move in self.board.legal_moves]

def board_to_tensor(board: chess.Board):
    """
    Converts a chess.Board to an 8x8x12 tensor representation.
    12 channels: 6 for white pieces (P, N, B, R, Q, K), 6 for black.
    """
    tensor = np.zeros((12, 8, 8), dtype=np.float32)
    piece_map = board.piece_map()

    # Define channel indices mapping
    piece_idx = {
        chess.PAWN: 0,
        chess.KNIGHT: 1,
        chess.BISHOP: 2,
        chess.ROOK: 3,
        chess.QUEEN: 4,
        chess.KING: 5
    }

    for square, piece in piece_map.items():
        row = chess.square_rank(square)
        col = chess.square_file(square)
        # 0-5 for White, 6-11 for Black
        channel = piece_idx[piece.piece_type] + (0 if piece.color == chess.WHITE else 6)
        tensor[channel][row][col] = 1.0

    return tensor
