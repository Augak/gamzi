import type { ComponentType } from 'react';

export type GameResult = { hints: number; moves: number };
export type GameProps = { seed: string; onWin: (result: GameResult) => void };
export type GameComponent = ComponentType<GameProps>;
export type GameInfo = { id: string; title: string; Game: GameComponent };
export type Difficulty = 'Chill' | 'Classic' | 'Spicy';
export type WinRecord = {
  gameId: string;
  gameTitle: string;
  wonAt: number;
  hints: number;
  moves: number;
  difficulty: Difficulty;
  seed: string;
};
export type SaveData = {
  wins: WinRecord[];
  gamesPlayed: number;
  challengesShared: number;
  seenTutorials: string[];
  unlockedAwards: string[];
};
