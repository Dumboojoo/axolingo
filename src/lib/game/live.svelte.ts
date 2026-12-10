/**
 * The game state for the whole app (header flame, home page), kept up to date
 * with the database: it reloads whenever a session, freeze or day changes.
 */
import { liveQuery, type Subscription } from 'dexie';
import { applyFreezes } from '#lib/db/game.ts';
import { loadGameState, type GameState } from './state.ts';

let current = $state.raw<GameState>();
let subscription: Subscription | undefined;

/** Starts watching the database (once) and saves the streak with freezes if needed. */
export function watchGame(): void {
  if (subscription || typeof indexedDB === 'undefined') return;
  void applyFreezes().catch((error) => console.error(error));
  subscription = liveQuery(() => loadGameState()).subscribe({
    next: (state) => (current = state),
    error: (error) => console.error(error)
  });
}

/** Undefined until loaded. */
export function gameState(): GameState | undefined {
  return current;
}
