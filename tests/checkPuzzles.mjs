// Proves the chess puzzles: the key move mates by force, and nothing else does.
// Slow, so the puzzles are shared between puzzles-1..4.test.mjs, which node
// runs side by side.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import puzzles from '../src/pages/games/chess/puzzles.json'

const mates = (chess, move) => {
  chess.move(move)
  const mate = chess.isCheckmate()
  chess.undo()
  return mate
}
const uci = (m) => m.from + m.to + (m.promotion ?? '')
// Every reply can be answered with mate next move.
function matesInTwo(chess, move) {
  chess.move(move)
  const replies = chess.moves({ verbose: true })
  const ok =
    replies.length > 0 &&
    replies.every((reply) => {
      chess.move(reply)
      const found = chess.moves({ verbose: true }).some((m) => mates(chess, m))
      chess.undo()
      return found
    })
  chess.undo()
  return ok
}

export function checkPuzzles(part, parts) {
  const mine = Object.values(puzzles).flat().filter((_, i) => i % parts === part)
  test(`chess puzzles, part ${part + 1} of ${parts}: only the key move mates`, () => {
    for (const { fen, key } of mine) {
      const chess = new Chess(fen)
      const moves = chess.moves({ verbose: true })
      const inOne = moves.filter((m) => mates(chess, m)).map(uci)
      if (inOne.length) assert.deepEqual(inOne, [key], fen)
      else assert.deepEqual(moves.filter((m) => matesInTwo(chess, m)).map(uci), [key], fen)
    }
  })
}
