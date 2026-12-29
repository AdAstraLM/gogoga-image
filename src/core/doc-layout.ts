/**
 * 基于不可变 CodeMirror Text 对象的文档展开与环绕布局缓存：
 * 同一文档状态下（且视频开关未变时），positions / buildDeco / measurePads / measureLists / docLine
 * 共用同一次 expandInline 与环绕区间扫描结果。
 */

import type { Text } from "@codemirror/state";
import { type Block, type Expanded, expandInline, findBlocks, HEADING_RE, lastLine, toReal, videosOn, wrapEnds } from "./blocks";

export interface BlockSpan {
  block: Block;
  /** 文档里的起止位置（第一张图行首 ～ 最后一行行尾，含注释；列表图从列表记号后面算起） */
  from: number;
  to: number;
}

export interface WrapLayout {
  doc: Text;
  wrapEnds: Map<Block, { from: number; number: number }>;
  wrapSpacerFroms: number[];
  wrapLiFroms: number[];
  wrapGapFroms: number[];
  listLines: { from: number; to: number }[];
}

const LIST_ITEM_RE = /^\s*([-*+]|\d{1,9}[.)])\s/;

const expandedCache = new WeakMap<Text, { videos: boolean; ex: Expanded }>();
const layoutCache = new WeakMap<readonly BlockSpan[], WrapLayout>();

export function realLines(doc: Text): string[] {
  const out: string[] = [];
  for (const line of doc.iterLines()) out.push(line);
  return out;
}

/** 按块算的行：同一行挨着的几张图展开成并排（见 expandInline）。按不可变 Text 缓存，视频开关变化时失效 */
export function expanded(doc: Text): Expanded {
  const videos = videosOn();
  const cached = expandedCache.get(doc);
  if (cached && cached.videos === videos) return cached.ex;
  const ex = expandInline(realLines(doc));
  expandedCache.set(doc, { videos, ex });
  return ex;
}

export function docLineFrom(doc: Text, ex: Expanded, k: number) {
  return doc.line(Math.min(doc.lines, toReal(ex, k) + 1));
}

/** 展开后第 k 行对应文档里哪一行 */
export function docLine(doc: Text, k: number) {
  return docLineFrom(doc, expanded(doc), k);
}

export function blockPositions(doc: Text): BlockSpan[] {
  const ex = expanded(doc);
  return findBlocks(ex.lines).map((block) => ({
    block,
    from: doc.line(ex.map[block.start] + 1).from + (block.imgs[0].prefix?.length ?? 0),
    to: doc.line(ex.map[lastLine(block)] + 1).to,
  }));
}

/** 一次性计算环绕结束位置、spacer 行首、环绕列表行、Linter 空行及图片后待测列表行，按 blocks 数组引用缓存 */
export function wrapLayout(doc: Text, blocks: readonly BlockSpan[]): WrapLayout {
  const cached = layoutCache.get(blocks);
  if (cached && cached.doc === doc) return cached;

  const ex = expanded(doc);
  const rawEnds = wrapEnds(
    ex.lines,
    blocks.map((b) => b.block),
    true,
  );
  const ends = new Map<Block, { from: number; number: number }>();
  const spacerSet = new Set<number>();
  for (const [block, end] of rawEnds) {
    if (end < 0) continue;
    const line = docLineFrom(doc, ex, end);
    ends.set(block, { from: line.from, number: line.number });
    spacerSet.add(line.from);
  }

  const wrapLiFroms: number[] = [];
  const wrapGapFroms: number[] = [];
  const listLines: { from: number; to: number }[] = [];
  let wrapLiCoveredTo = 0;
  let listScannedTo = 0;
  let listHeadingAt = 0;

  for (const b of blocks) {
    if (b.block.list) continue;
    const afterBlock = doc.lineAt(b.to).number + 1;

    if (b.block.meta.wrap) {
      const endLine = ends.get(b.block);
      const stop = endLine ? endLine.number - 1 : doc.lines;
      const liLimit = Math.min(stop, afterBlock + 299);
      for (let n = Math.max(afterBlock, wrapLiCoveredTo + 1); n <= liLimit; n++) {
        const l = doc.line(n);
        if (LIST_ITEM_RE.test(l.text)) wrapLiFroms.push(l.from);
      }
      if (liLimit >= afterBlock && liLimit > wrapLiCoveredTo) wrapLiCoveredTo = liLimit;

      // Linter 在注释下面插的空行（图片 #2 第二轮）：只在后面还有非空行时收起
      const next: number[] = [];
      for (let n = afterBlock; n <= doc.lines; n++) {
        const l = doc.line(n);
        if (l.text.trim() !== "") {
          for (const from of next) wrapGapFroms.push(from);
          break;
        }
        next.push(l.from);
      }
    }

    // 图片块后面（到下一个标题、最多 300 行）的列表行，供 measureLists 量悬挂缩进
    const listLimit = Math.min(doc.lines, afterBlock + 299);
    if (afterBlock > listHeadingAt) {
      if (listHeadingAt > 0) listHeadingAt = 0;
      for (let n = Math.max(afterBlock, listScannedTo + 1); n <= listLimit; n++) {
        const line = doc.line(n);
        if (HEADING_RE.test(line.text)) {
          listHeadingAt = n;
          listScannedTo = n;
          break;
        }
        if (LIST_ITEM_RE.test(line.text)) listLines.push({ from: line.from, to: line.to });
        listScannedTo = n;
      }
    }
  }

  const layout: WrapLayout = {
    doc,
    wrapEnds: ends,
    wrapSpacerFroms: Array.from(spacerSet),
    wrapLiFroms,
    wrapGapFroms,
    listLines,
  };
  layoutCache.set(blocks, layout);
  return layout;
}
