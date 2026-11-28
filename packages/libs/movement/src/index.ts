export type Direction = 'up' | 'down' | 'left' | 'right';

export function move(who: string, direction: Direction): string {
  return `${who} moves ${direction}`;
}
