export function attack(who: string, weapon: string): string {
  return `${who} attacks with ${weapon}`;
}

export function block(who: string, shield: string): string {
  return `${who} blocks with ${shield}`;
}
