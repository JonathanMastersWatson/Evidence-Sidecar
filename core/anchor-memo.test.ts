/**
 * Tests for the anchor memo format (anchor-memo.ts).
 * Run command: see canonical.test.ts.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  buildAnchorMemos,
  parseAnchorMemos,
  type AnchorMemo,
} from "./anchor-memo";
import { sha256Hex } from "./canonical";
import { merkleRoot } from "./merkle";

const ROOT = "0123456789abcdef".repeat(4);

// The single root memo exactly as settlement.ts built it at main e1c7502e.
function preFixRootMemo(merkleRootHex: string): AnchorMemo {
  return {
    Memo: {
      MemoType: Buffer.from("cvs/merkle-root", "utf8")
        .toString("hex")
        .toUpperCase(),
      MemoData: Buffer.from(`sha256:${merkleRootHex}`, "utf8")
        .toString("hex")
        .toUpperCase(),
    },
  };
}

test("two memos: root first and unchanged, leaf count second", () => {
  const memos = buildAnchorMemos(ROOT, 3);
  assert.equal(memos.length, 2);
  assert.deepEqual(memos[0], preFixRootMemo(ROOT));
  assert.deepEqual(memos[1], {
    Memo: {
      MemoType: Buffer.from("cvs/leaf-count", "utf8")
        .toString("hex")
        .toUpperCase(),
      MemoData: Buffer.from("3", "utf8").toString("hex").toUpperCase(),
    },
  });
  // Literal bytes, so the format cannot drift with the helper.
  assert.equal(memos[0]!.Memo.MemoType, "6376732F6D65726B6C652D726F6F74");
  assert.equal(memos[1]!.Memo.MemoType, "6376732F6C6561662D636F756E74");
  assert.equal(memos[1]!.Memo.MemoData, "33");
  assert.equal(buildAnchorMemos(ROOT, 1250)[1]!.Memo.MemoData, "31323530");
});

test("lookup round-trip with the count memo", () => {
  const parsed = parseAnchorMemos(buildAnchorMemos(ROOT, 1250));
  assert.deepEqual(parsed, {
    anchoredRoot: `sha256:${ROOT}`,
    anchoredLeafCount: 1250,
  });
});

test("lookup of a pre-fix anchor (root memo only): count is null, not an error", () => {
  const parsed = parseAnchorMemos([preFixRootMemo(ROOT)]);
  assert.deepEqual(parsed, {
    anchoredRoot: `sha256:${ROOT}`,
    anchoredLeafCount: null,
  });
});

test("lookup with no memos, and with an unreadable count memo", () => {
  assert.deepEqual(parseAnchorMemos(undefined), {
    anchoredRoot: null,
    anchoredLeafCount: null,
  });
  assert.deepEqual(parseAnchorMemos([]), {
    anchoredRoot: null,
    anchoredLeafCount: null,
  });
  for (const bad of ["", "0", "-3", "3.0", "03", "three", " 3"]) {
    const memos = buildAnchorMemos(ROOT, 3);
    memos[1]!.Memo.MemoData = Buffer.from(bad, "utf8")
      .toString("hex")
      .toUpperCase();
    const parsed = parseAnchorMemos(memos);
    assert.equal(parsed.anchoredRoot, `sha256:${ROOT}`);
    assert.equal(parsed.anchoredLeafCount, null, `count ${JSON.stringify(bad)}`);
  }
});

test("the root is always read from Memos[0]", () => {
  // Ledgers return MemoType in the case it was submitted; accept either.
  const memos = buildAnchorMemos(ROOT, 7);
  memos[1]!.Memo.MemoType = memos[1]!.Memo.MemoType!.toLowerCase();
  assert.equal(parseAnchorMemos(memos).anchoredLeafCount, 7);
  assert.equal(parseAnchorMemos(memos).anchoredRoot, `sha256:${ROOT}`);
});

test("build refuses a leaf count that is not a positive integer", () => {
  for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => buildAnchorMemos(ROOT, bad));
  }
});

test("[a,b,c] and [a,b,c,c] share a root and are distinguished by the anchored count", () => {
  const [a, b, c] = ["a", "b", "c"].map((x) => sha256Hex(x)) as [
    string,
    string,
    string,
  ];
  const three = [a, b, c];
  const four = [a, b, c, c];
  const rootThree = merkleRoot(three);
  const rootFour = merkleRoot(four);
  assert.equal(rootThree, rootFour); // the ambiguity the count memo resolves

  const anchoredThree = parseAnchorMemos(
    buildAnchorMemos(rootThree, three.length),
  );
  const anchoredFour = parseAnchorMemos(buildAnchorMemos(rootFour, four.length));
  assert.equal(anchoredThree.anchoredRoot, anchoredFour.anchoredRoot);
  assert.equal(anchoredThree.anchoredLeafCount, 3);
  assert.equal(anchoredFour.anchoredLeafCount, 4);
  assert.notDeepEqual(anchoredThree, anchoredFour);
});

test("settlement.ts and batcher.ts are wired to the memo builder and the stored count", () => {
  // Both need a ledger client / database to import, so the wiring is guarded
  // by source.
  const settlement = readFileSync(
    new URL("./settlement.ts", import.meta.url),
    "utf8",
  );
  assert.ok(settlement.includes("buildAnchorMemos(merkleRootHex, leafCount)"));
  assert.ok(settlement.includes("parseAnchorMemos(txJson.Memos)"));
  assert.ok(!settlement.includes("cvs:root:"));

  const batcher = readFileSync(new URL("./batcher.ts", import.meta.url), "utf8");
  assert.ok(batcher.includes("anchorRoot(root, leafCount)"));
  assert.ok(
    batcher.includes("anchorBatch(batch.batchId, batch.root, batch.count)"),
  );
  assert.ok(
    batcher.includes(
      "anchorBatch(batch.batchId, batch.merkleRoot, batch.leafCount)",
    ),
  );
});
