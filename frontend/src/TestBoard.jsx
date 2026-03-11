import { useState } from "react";
import { Chessboard } from "react-chessboard";

export default function TestBoard() {
  const [msg, setMsg] = useState("No interaction yet");

  return (
    <div style={{ padding: 40 }}>
      <h1>Minimal Test Board</h1>
      <div style={{ color: "red", fontSize: 24, marginBottom: 20 }}>
        STATUS: {msg}
      </div>
      <div style={{ width: 400 }}>
        <Chessboard 
           onPieceDrop={(source, target) => {
              setMsg(`Drop ${source} -> ${target}`);
              return true;
           }}
           onSquareClick={(sq) => setMsg(`Clicked ${sq}`)}
        />
      </div>
    </div>
  );
}
