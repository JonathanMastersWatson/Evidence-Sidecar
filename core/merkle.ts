import { createHash } from "node:crypto";

function h(buf: Buffer): Buffer {
  return createHash("sha256").update(buf).digest();
}

/**
 * Merkle tree over 32-byte leaves (hex strings). Odd levels duplicate the
 * last node so every node has a sibling, making inclusion proofs uniform.
 */
export function merkleRoot(leavesHex: string[]): string {
  if (leavesHex.length === 0) throw new Error("empty batch");
  let level: Buffer[] = leavesHex.map((x) => Buffer.from(x, "hex"));
  while (level.length > 1) {
    if (level.length % 2 === 1) level.push(level[level.length - 1]!);
    const next: Buffer[] = [];
    for (let i = 0; i < level.length; i += 2) {
      next.push(h(Buffer.concat([level[i]!, level[i + 1]!])));
    }
    level = next;
  }
  return level[0]!.toString("hex");
}

export function merkleProof(
  leavesHex: string[],
  leafIndex: number,
): string[] {
  if (leafIndex < 0 || leafIndex >= leavesHex.length)
    throw new Error("leaf index out of range");
  const siblings: string[] = [];
  let level: Buffer[] = leavesHex.map((x) => Buffer.from(x, "hex"));
  let idx = leafIndex;
  while (level.length > 1) {
    if (level.length % 2 === 1) level.push(level[level.length - 1]!);
    const sibIdx = idx % 2 === 0 ? idx + 1 : idx - 1;
    siblings.push(level[sibIdx]!.toString("hex"));
    const next: Buffer[] = [];
    for (let i = 0; i < level.length; i += 2) {
      next.push(h(Buffer.concat([level[i]!, level[i + 1]!])));
    }
    level = next;
    idx = Math.floor(idx / 2);
  }
  return siblings;
}

export function verifyMerkleProof(
  leafHex: string,
  leafIndex: number,
  siblingsHex: string[],
  rootHex: string,
): boolean {
  let node: Buffer = Buffer.from(leafHex, "hex");
  let idx = leafIndex;
  for (const sibHex of siblingsHex) {
    const sib = Buffer.from(sibHex, "hex");
    node =
      idx % 2 === 0
        ? h(Buffer.concat([node, sib]))
        : h(Buffer.concat([sib, node]));
    idx = Math.floor(idx / 2);
  }
  return node.toString("hex") === rootHex.toLowerCase();
}
