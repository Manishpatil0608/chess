import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000'; // Default FastAPI port

export const api = axios.create({
  baseURL: API_BASE_URL,
});

export const startGame = () => api.post('/start');
export const makeMove = (move) => api.post('/move', { move });
export const getAiMove = (difficulty = 'Hard') => api.get('/ai-move', { params: { difficulty } });
export const getHint = () => api.get('/hint');
export const getState = () => api.get('/state');
export const getEval = (fen) => api.post('/analyze', { fen });
