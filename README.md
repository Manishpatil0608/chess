# Chess Game with Reinforcement Learning AI

A full-stack chess application that supports Human vs Human matches, as well as Human vs AI matches using a custom Reinforcement Learning agent (Deep Q-Network).

## Architecture
- **Backend**: FastAPI (Python), `python-chess`, PyTorch, Hugging Face Hub inference.
- **Frontend**: React (Vite), Tailwind CSS, `react-chessboard`, `chess.js`.
- **Training**: Google Colab (PyTorch, Gym environment).

## Features
- **PVP and PVE**: Play locally against a friend or challenge the RL Agent.
- **AI Difficulty**: Choose from Easy, Medium, or Hard AI constraints.
- **Move Suggestions (Hints)**: Get instantaneous engine evaluation hints natively.
- **Board Customization**: Pick between 5 beautiful custom visual themes (Slate, Wood, Ocean, Emerald, Midnight) and instantly Flip the board orientation.
- **Match Timers**: Functional game clocks for competitive 10-minute games.
- **PGN Export**: Download a full history of your game in PGN format for standard external analysis.
- **Sound Design**: Integrated audio elements for standard moves, captures, checks, and game termination.
- **Move History & Evaluation**: Detailed local move history playback built alongside an active evaluation bar.

## Folder Structure

```
chess-ai-project/
│
├── backend/
│   ├── main.py
│   ├── chess_engine.py
│   ├── ai_model.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── ChessBoard.jsx
│   │   ├── api.js
│   │   └── index.css
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
│
└── training/
    ├── train_rl_model.ipynb
    └── chess_env.py
```

## Running the Project

### 1. Backend Server
Requires Python 3.8+.
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```
The server will start at `http://localhost:8000`.

### 2. Frontend Development Server
Requires Node 18+.
```bash
cd frontend
npm install
npm run dev
```
The UI will be accessible locally.

## Training Custom AI

1. Open `training/train_rl_model.ipynb` in Google Colab.
2. Run to completion to train a 12-channel bitboard CNN DQN model.
3. Save your generated `.pt` file or upload directly to Hugging Face.
4. Go to `backend/ai_model.py` and change `repo_id="your-hf-username/chess-rl-model"` to point to your new model.
