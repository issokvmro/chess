from flask import Flask, request, jsonify
from flask_cors import CORS
from engine import ChessEngine
import logging

app = Flask(__name__)
# Enable CORS for all routes, allowing requests from any origin (e.g., chrome-extension://...)
CORS(app)

# Initialize Engine Global
engine_wrapper = None

def get_engine():
    global engine_wrapper
    if engine_wrapper is None:
        try:
            engine_wrapper = ChessEngine()
            print("Stockfish Engine initialized.")
        except Exception as e:
            print(f"FAILED to initialize Stockfish: {e}")
            engine_wrapper = None
    return engine_wrapper

def restart_engine():
    global engine_wrapper
    print("Restarting Stockfish engine...")
    engine_wrapper = None
    return get_engine()

@app.route('/solve', methods=['POST'])
def solve():
    engine = get_engine()
    if not engine:
        # Try one last restart attempt
        engine = restart_engine()
        if not engine:
            return jsonify({"error": "Stockfish engine not available"}), 500

    data = request.json
    fen = data.get('fen')
    
    if not fen:
        return jsonify({"error": "No FEN provided"}), 400

    print(f"Analyzing FEN: {fen}")
    
    def analyze_attempt(current_fen):
        eng = get_engine()
        try:
            return eng.get_best_move(current_fen)
        except Exception as e:
            msg = str(e)
            if "process has crashed" in msg or "terminally" in msg:
                print(f"Engine crash detected: {e}")
                restart_engine()
                # Retry once with new engine
                return get_engine().get_best_move(current_fen)
            raise e

    try:
        # 1. Try Original FEN
        best_move = analyze_attempt(fen)
        
        # 2. If Failed, Try Swapping Active Color
        if not best_move:
            print("First attempt failed. Trying to swap Active Color...")
            parts = fen.split()
            if len(parts) >= 2:
                current_color = parts[1]
                new_color = 'b' if current_color == 'w' else 'w'
                parts[1] = new_color
                new_fen = " ".join(parts)
                print(f"Trying Swapped FEN: {new_fen}")
                best_move = analyze_attempt(new_fen)
        
        print(f"Best Move: {best_move}")
        if best_move:
            return jsonify({"best_move": best_move, "fen": fen})
        else:
            print(f"CRITICAL FAILURE: Could not solve FEN: {fen}")
            return jsonify({"error": "No move found (Invalid FEN?)"}), 404
            
    except Exception as e:
        print(f"Error analyzing (Final): {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok", "engine": engine_wrapper is not None})

if __name__ == '__main__':
    print("Starting Flask Server on port 5000...")
    # Listen on 0.0.0.0 to allow access from local network (Linux/Remote)
    app.run(host='0.0.0.0', port=5000)
