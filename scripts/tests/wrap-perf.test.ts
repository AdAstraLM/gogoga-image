import { test } from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { Text } from "@codemirror/state";
import { findBlocks, setVideos, wrapEnd, wrapEnds } from "../../src/core/blocks";
import { blockPositions, docLine, expanded, wrapLayout } from "../../src/core/doc-layout";

const HEADING_RE = /^\s{0,3}#{1,6}(\s|$)/;
const LIST_ITEM_RE = /^\s*([-*+]|\d{1,9}[.)])\s/;

function naiveWrapLayout(doc: Text, blocks: ReturnType<typeof blockPositions>) {
  const ex = expanded(doc);
  const ends = new Map<unknown, { from: number; number: number }>();
  const spacers = new Set<number>();
  const wrapLis = new Set<number>();
  const wrapGaps = new Set<number>();
  const listLines = new Set<number>();

  for (const b of blocks) {
    if (b.block.list) continue;
    const afterBlock = doc.lineAt(b.to).number + 1;
    if (b.block.meta.wrap) {
      const end = wrapEnd(ex.lines, b.block, true);
      if (end >= 0) {
        const l = docLine(doc, end);
        ends.set(b.block, { from: l.from, number: l.number });
        spacers.add(l.from);
      }
      const stop = end >= 0 ? docLine(doc, end).number - 1 : doc.lines;
      for (let n = afterBlock, k = 0; n <= stop && k < 300; n++, k++) {
        const l = doc.line(n);
        if (LIST_ITEM_RE.test(l.text)) wrapLis.add(l.from);
      }
      const next: number[] = [];
      for (let n = afterBlock; n <= doc.lines; n++) {
        const l = doc.line(n);
        if (l.text.trim() !== "") {
          for (const from of next) wrapGaps.add(from);
          break;
        }
        next.push(l.from);
      }
    }
    for (let n = afterBlock; n <= doc.lines && n < afterBlock + 300; n++) {
      const line = doc.line(n);
      if (HEADING_RE.test(line.text)) break;
      if (LIST_ITEM_RE.test(line.text)) listLines.add(line.from);
    }
  }
  return {
    ends,
    spacers: Array.from(spacers).sort((a, b) => a - b),
    wrapLis: Array.from(wrapLis).sort((a, b) => a - b),
    wrapGaps: Array.from(wrapGaps).sort((a, b) => a - b),
    listLines: Array.from(listLines).sort((a, b) => a - b),
  };
}

test("expanded 按不可变 Text 缓存，编辑或切换视频开关时失效", () => {
  const doc = Text.of([
    "![[a.png]]![[v.mp4]]",
    "",
    "![[v.mp4]]",
    "",
    '<!-- gogoga-image: {"a":"center"} -->',
  ]);
  try {
    setVideos(true);
    const ex1 = expanded(doc);
    const ex2 = expanded(doc);
    assert.equal(ex1, ex2, "同一 Text 对象复用缓存");
    assert.equal(findBlocks(ex1.lines).length, 2);

    const edited = doc.replace(doc.length, doc.length, Text.of(["\n正文"]));
    const ex3 = expanded(edited);
    assert.notEqual(ex3, ex1, "新 Text 对象重新展开");

    setVideos(false);
    const exNoVid = expanded(doc);
    assert.notEqual(exNoVid, ex1, "videosOn 变更后使缓存失效");
    assert.deepEqual(findBlocks(exNoVid.lines), []);
    assert.equal(exNoVid.lines[0], "![[a.png]]![[v.mp4]]");
    assert.equal(exNoVid.lines[3], "");

    setVideos(true);
    const exBack = expanded(doc);
    assert.notEqual(exBack, exNoVid);
    assert.equal(findBlocks(exBack.lines).length, 2);
  } finally {
    setVideos(true);
  }
});

test("wrapEnds 与逐块调用 wrapEnd 结果完全一致", () => {
  const lines = [
    "# 标题",
    "![[a.png]]",
    '<!-- gogoga-image: {"wrap":"right"} -->',
    "一段文字",
    "",
    "![[b.png]]",
    '<!-- gogoga-image: {"wrap":"left","n":1} -->',
    "第一段",
    "",
    "第二段",
    "- ![[list.png]]",
    "---",
    "![[c.png]]",
    '<!-- gogoga-image: {"wrap":"right"} -->',
    "无标题结尾",
    "![[d.png]]",
    "![[e.png]]",
    '<!-- gogoga-image: {"wrap":"left","n":1} -->',
    "末段",
    "",
    "",
  ];
  const blocks = findBlocks(lines);
  for (const tail of [false, true]) {
    const got = wrapEnds(lines, blocks, tail);
    for (const b of blocks) {
      if (b.meta.wrap && !b.list) {
        assert.equal(got.get(b), wrapEnd(lines, b, tail), `block@${b.start} tail=${tail}`);
      } else {
        assert.equal(got.has(b), false);
      }
    }
  }
});

test("wrapLayout 在随机长短文档上与原始扫描逻辑等价且按引用缓存", () => {
  let seed = 0x12345678;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  for (let trial = 0; trial < 50; trial++) {
    const lines: string[] = [];
    const total = 80 + Math.floor(rnd() * 320);
    for (let i = 0; i < total; i++) {
      const r = rnd();
      if (r < 0.08) {
        const side = rnd() < 0.5 ? "left" : "right";
        lines.push(`![[p-${i}.png|200]]`);
        if (rnd() < 0.25) lines.push("");
        const n = rnd() < 0.35 ? `,"n":${1 + Math.floor(rnd() * 4)}` : "";
        lines.push(`<!-- gogoga-image: {"wrap":"${side}"${n}} -->`);
        if (rnd() < 0.35) lines.push("");
      } else if (r < 0.12) {
        lines.push(`![[plain-${i}.png]]`);
      } else if (r < 0.15) {
        lines.push(`- ![[li-${i}.png]]`);
      } else if (r < 0.17) {
        lines.push(`![[i1-${i}.png]]![[i2-${i}.png]]`);
      } else if (r < 0.24) {
        lines.push(`## H${i}`);
      } else if (r < 0.27) {
        lines.push("---");
      } else if (r < 0.42) {
        lines.push(`${rnd() < 0.3 ? "  " : ""}- item ${i}`);
      } else if (r < 0.62) {
        lines.push("");
      } else {
        lines.push(`text ${i}`);
      }
    }
    if (rnd() < 0.5) lines.push("", "");

    const doc = Text.of(lines);
    const blocks = blockPositions(doc);
    const got = wrapLayout(doc, blocks);
    assert.equal(wrapLayout(doc, blocks), got, `trial ${trial} cache hit`);
    const exp = naiveWrapLayout(doc, blocks);

    assert.equal(got.wrapEnds.size, exp.ends.size, `trial ${trial} wrapEnds size`);
    for (const [b, v] of exp.ends) {
      assert.deepEqual(got.wrapEnds.get(b as never), v, `trial ${trial} wrapEnd mismatch`);
    }
    assert.deepEqual([...got.wrapSpacerFroms].sort((a, b) => a - b), exp.spacers, `trial ${trial} spacers`);
    assert.deepEqual([...got.wrapLiFroms].sort((a, b) => a - b), exp.wrapLis, `trial ${trial} wrapLis`);
    assert.deepEqual([...got.wrapGapFroms].sort((a, b) => a - b), exp.wrapGaps, `trial ${trial} wrapGaps`);
    assert.deepEqual(got.listLines.map((l) => l.from).sort((a, b) => a - b), exp.listLines, `trial ${trial} listLines`);
  }
});

test("11000+ 行 210 张环绕图：blockPositions + wrapLayout + 420 次 docLine 均在预算内", () => {
  for (const withHeadings of [true, false]) {
    const lines = ["# 长笔记", ""];
    for (let i = 0; i < 210; i++) {
      if (withHeadings) lines.push(`## 第 ${i + 1} 节`, "");
      lines.push(`![[p-${i}.png|200]]`);
      lines.push(`<!-- gogoga-image: {"wrap":"right"} -->`);
      for (let p = 0; p < 25; p++) {
        lines.push(`正文段落 ${i}-${p}`);
        lines.push("");
      }
    }
    if (withHeadings) lines.push("## 结语", "", "结束");
    const doc = Text.of(lines);
    assert.ok(doc.lines >= 10900);

    const t0 = performance.now();
    const blocks = blockPositions(doc);
    const layout = wrapLayout(doc, blocks);
    for (let i = 0; i < blocks.length; i++) {
      const k = blocks[i].block.end;
      docLine(doc, k);
      docLine(doc, k);
    }
    const elapsed = performance.now() - t0;
    assert.equal(blocks.length, 210);
    assert.equal(layout.wrapEnds.size, withHeadings ? 210 : 0);
    assert.ok(elapsed < 150, `withHeadings=${withHeadings} elapsed=${elapsed.toFixed(2)}ms`);
  }
});
