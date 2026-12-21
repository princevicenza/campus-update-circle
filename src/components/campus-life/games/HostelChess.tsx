import { RotateCcw } from 'lucide-react';
import { useState } from 'react';

type Piece =
  | 'wP' | 'wR' | 'wN' | 'wB' | 'wQ' | 'wK'
  | 'bP' | 'bR' | 'bN' | 'bB' | 'bQ' | 'bK'
  | null;

const UNICODE: Record<Exclude<Piece, null>, string> = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};

const PIECE_VAL: Record<string, number> = {
  P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100,
};

function initialBoard(): Piece[] {
  return [
    'bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR',
    'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP',
    null, null, null, null, null, null, null, null,
    null, null, null, null, null, null, null, null,
    null, null, null, null, null, null, null, null,
    null, null, null, null, null, null, null, null,
    'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP',
    'wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR',
  ];
}

function getLegalMoves(board: Piece[], idx: number): number[] {
  const p = board[idx];
  if (!p) return [];
  const color = p[0];
  const type = p[1];
  const r = Math.floor(idx / 8);
  const c = idx % 8;
  const moves: number[] = [];

  const inBounds = (nr: number, nc: number) => nr >= 0 && nr < 8 && nc >= 0 && nc < 8;
  const addRay = (dr: number, dc: number) => {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const target = board[nr * 8 + nc];
      if (!target) {
        moves.push(nr * 8 + nc);
      } else {
        if (target[0] !== color) moves.push(nr * 8 + nc);
        break;
      }
      nr += dr;
      nc += dc;
    }
  };

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    if (inBounds(r + dir, c) && !board[(r + dir) * 8 + c]) {
      moves.push((r + dir) * 8 + c);
      if (r === startRow && !board[(r + dir * 2) * 8 + c]) {
        moves.push((r + dir * 2) * 8 + c);
      }
    }
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc)) {
        const t = board[(r + dir) * 8 + (c + dc)];
        if (t && t[0] !== color) moves.push((r + dir) * 8 + (c + dc));
      }
    }
  } else if (type === 'N') {
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr * 8 + nc]?.[0] !== color) {
        moves.push(nr * 8 + nc);
      }
    }
  } else if (type === 'B') {
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([dr, dc]) => addRay(dr, dc));
  } else if (type === 'R') {
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => addRay(dr, dc));
  } else if (type === 'Q') {
    [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) =>
      addRay(dr, dc),
    );
  } else if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && board[nr * 8 + nc]?.[0] !== color) {
          moves.push(nr * 8 + nc);
        }
      }
    }
  }

  return moves;
}

export function HostelChessGame({ onWin }: { onWin: () => void }) {
  const [board, setBoard] = useState<Piece[]>(() => initialBoard());
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState('Your move (White). Tap a piece to see legal squares.');
  const [over, setOver] = useState(false);

  const legalForSelected = selected !== null ? getLegalMoves(board, selected) : [];

  function handleSquareClick(idx: number) {
    if (over) return;
    const piece = board[idx];

    if (selected !== null && legalForSelected.includes(idx)) {
      const next = [...board];
      const captured = next[idx];
      next[idx] = next[selected];
      next[selected] = null;
      // Pawn promotion
      if (next[idx] === 'wP' && Math.floor(idx / 8) === 0) next[idx] = 'wQ';

      setSelected(null);

      if (captured === 'bK') {
        setBoard(next);
        setOver(true);
        setStatus('CHECKMATE! You defeated Hostel Chess AI!');
        onWin();
        return;
      }

      // AI (Black) picks best capture or random legal move
      const aiMoves: Array<{ from: number; to: number; score: number }> = [];
      for (let i = 0; i < 64; i++) {
        if (next[i]?.[0] === 'b') {
          for (const to of getLegalMoves(next, i)) {
            const target = next[to];
            const score = target ? PIECE_VAL[target[1]] * 10 : Math.random();
            aiMoves.push({ from: i, to, score });
          }
        }
      }

      if (aiMoves.length === 0) {
        setBoard(next);
        setOver(true);
        setStatus('You win — AI has no legal moves!');
        onWin();
        return;
      }

      aiMoves.sort((a, b) => b.score - a.score);
      const pick = aiMoves[0];
      const aiCap = next[pick.to];
      next[pick.to] = next[pick.from];
      next[pick.from] = null;
      if (next[pick.to] === 'bP' && Math.floor(pick.to / 8) === 7) next[pick.to] = 'bQ';

      setBoard(next);
      if (aiCap === 'wK') {
        setOver(true);
        setStatus('Hostel AI captured your King! Reset to play again.');
      } else {
        setStatus('Your move (White).');
      }
      return;
    }

    if (piece?.[0] === 'w') {
      setSelected(idx);
    } else {
      setSelected(null);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-white">Hostel Chess Blitz</h3>
          <p className="text-xs text-slate-400">{status}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setBoard(initialBoard());
            setSelected(null);
            setOver(false);
            setStatus('New Chess match! Your move (White).');
          }}
          className="rounded-lg border border-border p-1.5 text-slate-300 hover:bg-white/10"
          aria-label="Reset Chess"
        >
          <RotateCcw className="size-4" />
        </button>
      </div>

      <div className="mx-auto grid max-w-xs grid-cols-8 overflow-hidden rounded-xl border border-border">
        {board.map((piece, idx) => {
          const r = Math.floor(idx / 8);
          const c = idx % 8;
          const dark = (r + c) % 2 === 1;
          const isSel = selected === idx;
          const isLegal = legalForSelected.includes(idx);

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleSquareClick(idx)}
              className={`relative flex aspect-square items-center justify-center text-xl transition ${
                isSel
                  ? 'bg-primary text-primary-foreground'
                  : dark
                    ? 'bg-[#1e293b]'
                    : 'bg-[#334155]'
              }`}
            >
              {isLegal && (
                <span className="absolute size-2.5 rounded-full bg-secondary/80" />
              )}
              {piece && (
                <span className={piece[0] === 'w' ? 'text-white drop-shadow' : 'text-amber-300'}>
                  {UNICODE[piece]}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
