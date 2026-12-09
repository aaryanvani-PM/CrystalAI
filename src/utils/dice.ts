export function rollDice(seed: number, count: number) {
  if (!Number.isInteger(seed) || seed < 1 || seed > 0xffffffff || !Number.isInteger(count) || count < 1 || count > 100) throw new Error('Invalid dice simulation input.');
  const faces: number[] = []; let next = seed >>> 0;
  for (let i = 0; i < count; i++) {
    let value: number;
    do { next ^= next << 13; next ^= next >>> 17; next ^= next << 5; next >>>= 0; value = next; } while (value >= 4294967292);
    faces.push(value % 6 + 1);
  }
  return { seed: next, faces };
}
