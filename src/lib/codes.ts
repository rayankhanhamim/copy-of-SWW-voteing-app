import { randomInt } from 'crypto';

// Unambiguous uppercase alphanumeric characters (excludes 0, O, 1, I)
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 5;

export function generateRandomCodeString(length = CODE_LENGTH): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET.charAt(randomInt(0, CODE_ALPHABET.length));
  }
  return out;
}

/**
 * Generates a unique code guaranteed not to collide with any code in `existingCodes`,
 * and adds the newly generated code to the set.
 */
export function allocateUniqueCode(existingCodes: Set<string>, length = CODE_LENGTH): string {
  for (let attempt = 0; attempt < 1000; attempt++) {
    const candidate = generateRandomCodeString(length);
    if (!existingCodes.has(candidate)) {
      existingCodes.add(candidate);
      return candidate;
    }
  }
  // Fallback with 6 characters if 5-char space were ever exhausted
  while (true) {
    const candidate = generateRandomCodeString(length + 1);
    if (!existingCodes.has(candidate)) {
      existingCodes.add(candidate);
      return candidate;
    }
  }
}
