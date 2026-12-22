/**
 * Reusable Bitfield-based Filter Integer Generator.
 * Uses BigInt bitwise operations so it scales beyond 32 filters without overflow.
 */

/**
 * Extracts all unique club and sub-club IDs in deterministic ascending order.
 * Sorting by ID ensures existing bit positions remain stable if new clubs are added.
 */
export function getOrderedFilterIds(clubs = []) {
  const idSet = new Set();
  for (const club of clubs) {
    if (club && club.id !== undefined && club.id !== null) {
      idSet.add(Number(club.id));
    }
    if (Array.isArray(club?.sub_clubs)) {
      for (const sub of club.sub_clubs) {
        if (sub && sub.id !== undefined && sub.id !== null) {
          idSet.add(Number(sub.id));
        }
      }
    }
  }
  return Array.from(idSet).sort((a, b) => a - b);
}

/**
 * Assigns a unique bit position (0-based) to each available filter ID.
 */
export function buildFilterBitPositions(clubs = []) {
  const orderedIds = getOrderedFilterIds(clubs);
  const positions = new Map();
  orderedIds.forEach((id, index) => {
    positions.set(id, index);
  });
  return { orderedIds, positions };
}

/**
 * Encodes selected filter IDs into a base-10 integer string using bitwise OR.
 * Returns null when all available filters are selected (so ?filters is omitted from URLs),
 * or when no filters are available.
 */
export function encodeFilterBitfield(selectedIds = [], clubs = []) {
  const { orderedIds, positions } = buildFilterBitPositions(clubs);
  if (orderedIds.length === 0) return null;

  const selectedSet = new Set(selectedIds.map(Number));
  let validSelectedCount = 0;
  let bitfield = 0n;

  for (const id of orderedIds) {
    if (selectedSet.has(id)) {
      const bitPos = positions.get(id);
      bitfield |= 1n << BigInt(bitPos);
      validSelectedCount += 1;
    }
  }

  // Omit parameter when all filters are selected
  if (validSelectedCount === orderedIds.length) {
    return null;
  }

  return bitfield.toString(10);
}

/**
 * Decodes a base-10 filter integer string back into an array of selected filter IDs.
 * Returns null if the input is missing or invalid so callers can fall back gracefully.
 */
export function decodeFilterBitfield(encodedValue, clubs = []) {
  if (encodedValue === null || encodedValue === undefined) return null;
  const trimmed = String(encodedValue).trim();
  if (!/^\d+$/.test(trimmed)) return null;

  const { orderedIds } = buildFilterBitPositions(clubs);
  if (orderedIds.length === 0) return [];

  let bitfield;
  try {
    bitfield = BigInt(trimmed);
  } catch {
    return null;
  }

  const selectedIds = [];
  for (let i = 0; i < orderedIds.length; i += 1) {
    if ((bitfield & (1n << BigInt(i))) !== 0n) {
      selectedIds.push(orderedIds[i]);
    }
  }

  return selectedIds;
}
