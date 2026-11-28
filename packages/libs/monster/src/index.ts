import { move, type Direction } from '@repo/movement';
import { attack } from '@repo/weapon';

export function ambush(monster: string, from: Direction, weapon: string): string[] {
  return [move(monster, from), attack(monster, weapon)];
}
