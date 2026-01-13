from stockfish import Stockfish
import os

class ChessEngine:
    def __init__(self, stockfish_path=None, elo=3500, depth=20):
        if stockfish_path is None:
            # Try to find stockfish in the current directory or predictable locations
            possible_paths = [
                "stockfish.exe",
                "stockfish/stockfish.exe",
                "bin/stockfish.exe",
                r"C:\stockfish\stockfish.exe",
                "/usr/bin/stockfish",
                "/usr/local/bin/stockfish",
                "/usr/games/stockfish",
                "./stockfish"
            ]
            for path in possible_paths:
                if os.path.exists(path):
                    stockfish_path = path
                    break
        
        if not stockfish_path or not os.path.exists(stockfish_path):
            raise FileNotFoundError(f"Stockfish executable not found at {stockfish_path}. Please provide a valid path.")

        self.engine = Stockfish(path=stockfish_path, depth=15, parameters={"Threads": 2, "Minimum Thinking Time": 30})
        # self.engine.set_elo_rating(elo) # Removed to avoid errors and use max strength

    def get_best_move(self, fen):
        if not self.engine.is_fen_valid(fen):
            return None
        self.engine.set_fen_position(fen)
        return self.engine.get_best_move()

    def get_evaluation(self):
        return self.engine.get_evaluation()
