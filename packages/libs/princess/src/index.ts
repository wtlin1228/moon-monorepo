import { move, type Direction } from '@repo/movement';

export function escort(princess: string, direction: Direction): string {
  return `${move(`Princess ${princess}`, direction)} under escort`;
}
