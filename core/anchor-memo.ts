/**
 * Anchor memo format for the settlement transaction. Dependency-free so it
 * can be tested and reused without a ledger client.
 *
 *   Memos[0]  MemoType "cvs/merkle-root"   MemoData "sha256:<64 hex>"
 *   Memos[1]  MemoType "cvs/leaf-count"    MemoData "<decimal count>"
 *
 * MemoType and MemoData are each the UTF-8 text, hex-encoded, upper case.
 *
 * Why the count is anchored: merkleRoot() duplicates the last node on odd
 * levels, so the leaf lists [a,b,c] and [a,b,c,c] share a root. The root
 * alone does not say how many leaves it commits to; root plus count does.
 *
 * The root memo is unchanged from anchors made before the count memo existed
 * and is always first. Those earlier anchors carry one memo; parsing them
 * yields a null leaf count, not an error.
 */

export const MEMO_TYPE_MERKLE_ROOT = "cvs/merkle-root";
export const MEMO_TYPE_LEAF_COUNT = "cvs/leaf-count";

export interface AnchorMemo {
  Memo: {
    MemoType?: string;
    MemoData?: string;
  };
}

export interface ParsedAnchorMemos {
  /** Memos[0] MemoData decoded as UTF-8, e.g. "sha256:<hex>". */
  anchoredRoot: string | null;
  /** Count from the cvs/leaf-count memo; null when absent or unreadable. */
  anchoredLeafCount: number | null;
}

function textToMemoHex(text: string): string {
  return Buffer.from(text, "utf8").toString("hex").toUpperCase();
}

function memoHexToText(hex: string): string {
  return Buffer.from(hex, "hex").toString("utf8");
}

export function buildAnchorMemos(
  merkleRootHex: string,
  leafCount: number,
): AnchorMemo[] {
  if (!Number.isSafeInteger(leafCount) || leafCount < 1) {
    throw new Error(
      `leaf count must be a positive integer, got ${String(leafCount)}`,
    );
  }
  return [
    {
      Memo: {
        MemoType: textToMemoHex(MEMO_TYPE_MERKLE_ROOT),
        MemoData: textToMemoHex(`sha256:${merkleRootHex}`),
      },
    },
    {
      Memo: {
        MemoType: textToMemoHex(MEMO_TYPE_LEAF_COUNT),
        MemoData: textToMemoHex(String(leafCount)),
      },
    },
  ];
}

export function parseAnchorMemos(
  memos: AnchorMemo[] | undefined | null,
): ParsedAnchorMemos {
  // Contract kept from before the count memo: the root is read from Memos[0].
  const rootHex = memos?.[0]?.Memo.MemoData;
  const anchoredRoot = rootHex ? memoHexToText(rootHex) : null;

  let anchoredLeafCount: number | null = null;
  const countTypeHex = textToMemoHex(MEMO_TYPE_LEAF_COUNT);
  const countMemo = memos?.find(
    (m) => m.Memo.MemoType?.toUpperCase() === countTypeHex,
  );
  const countHex = countMemo?.Memo.MemoData;
  if (countHex) {
    const text = memoHexToText(countHex);
    if (/^[1-9][0-9]*$/.test(text)) {
      const n = Number(text);
      if (Number.isSafeInteger(n)) anchoredLeafCount = n;
    }
  }
  return { anchoredRoot, anchoredLeafCount };
}
