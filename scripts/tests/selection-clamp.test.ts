import { test } from "node:test";
import assert from "node:assert/strict";
import { blankDragRange, clampPosOut } from "../../src/core/selection-clamp";

// 模拟「开头\n甲\n乙\n丙\n丁\n结尾」：docLen = 97
const ADJACENT = [
  { from: 3, to: 25 },
  { from: 26, to: 48 },
  { from: 49, to: 71 },
  { from: 72, to: 94 },
];

test("clampPosOut：连续无空行图片从上往下拖选不级联、不震荡", () => {
  // 首次拖入第 1 张上半部（pos=3）-> 停在第 1 张末尾 25
  assert.deepEqual(clampPosOut(ADJACENT, 97, 3, 2, true, 0), { pos: 25, moved: true, append: false });
  // 再次 mousemove 仍落在第 1 张上半部（was=25, pos=3）-> 仍停在 25，不再来回弹跳
  assert.deepEqual(clampPosOut(ADJACENT, 97, 3, 25, true, 0), { pos: 25, moved: true, append: false });
  // 继续往下拖到第 2 张上半部（pos=26）-> 停在第 2 张末尾 48
  assert.deepEqual(clampPosOut(ADJACENT, 97, 26, 25, true, 0), { pos: 48, moved: true, append: false });
  // 往回拖到第 1 张末尾（pos=25）-> 直接放行
  assert.deepEqual(clampPosOut(ADJACENT, 97, 25, 48, true, 0), { pos: 25, moved: false, append: false });
  // 往回拖到第 1 张上半部（pos=3, was=48）-> 仍停在第 1 张末尾 25（保持鼠标当前所指图片被包含）
  assert.deepEqual(clampPosOut(ADJACENT, 97, 3, 48, true, 0), { pos: 25, moved: true, append: false });
});

test("clampPosOut：连续无空行图片从下往上拖选不级联、不震荡", () => {
  // 从结尾 95 拖入第 4 张下半部（pos=94）-> 停在第 4 张开头 72
  assert.deepEqual(clampPosOut(ADJACENT, 97, 94, 95, true, 95), { pos: 72, moved: true, append: false });
  // 再次 mousemove 仍在第 4 张下半部（was=72, pos=94）-> 仍停在 72
  assert.deepEqual(clampPosOut(ADJACENT, 97, 94, 72, true, 95), { pos: 72, moved: true, append: false });
  // 继续往上拖到第 3 张下半部（pos=71）-> 停在第 3 张开头 49
  assert.deepEqual(clampPosOut(ADJACENT, 97, 71, 72, true, 95), { pos: 49, moved: true, append: false });
});

test("clampPosOut：键盘 Shift 缩回、⌘A 全选与单光标跳过", () => {
  // 键盘从 0..25 往回缩（pointer=false, was=25, pos=24）-> 退到 2
  assert.deepEqual(clampPosOut(ADJACENT, 97, 24, 25, false, 0), { pos: 2, moved: true, append: false });
  // 键盘从 0..48 往回缩一格（pointer=false, was=48, pos=47）-> 退到第 1 张末尾 25
  assert.deepEqual(clampPosOut(ADJACENT, 97, 47, 48, false, 0), { pos: 25, moved: true, append: false });
  // 键盘从 95..72 往回缩一格（pointer=false, was=72, pos=73）-> 退到 95
  assert.deepEqual(clampPosOut(ADJACENT, 97, 73, 72, false, 95), { pos: 95, moved: true, append: false });
  // 键盘从 95..49 往回缩一格（pointer=false, was=49, pos=50）-> 退到第 4 张开头 72
  assert.deepEqual(clampPosOut(ADJACENT, 97, 50, 49, false, 95), { pos: 72, moved: true, append: false });
  // ⌘A 全选块在文首/文末时保持边界不动
  assert.deepEqual(clampPosOut([{ from: 0, to: 10 }, { from: 12, to: 20 }], 20, 0, 0, false, 20), { pos: 0, moved: false, append: false });
  assert.deepEqual(clampPosOut([{ from: 0, to: 10 }, { from: 12, to: 20 }], 20, 20, 0, false, 0), { pos: 20, moved: false, append: false });
  // 单光标进入块仍沿移动方向跳过整块
  assert.deepEqual(clampPosOut(ADJACENT, 97, 3, 2, false), { pos: 95, moved: true, append: false });
  assert.deepEqual(clampPosOut(ADJACENT, 97, 94, 95, false), { pos: 2, moved: true, append: false });
  // 块在文末且无后续文字、非 pointer 时退到前面；pointer 时补空行
  assert.deepEqual(clampPosOut([{ from: 5, to: 20 }], 20, 10, 4, true), { pos: 21, moved: true, append: true });
  assert.deepEqual(clampPosOut([{ from: 5, to: 20 }], 20, 10, 4, false), { pos: 4, moved: true, append: false });
});

test("blankDragRange：右侧空白左下拖包含起点图，垂直下拖不误选起点图", () => {
  const fig = { left: 100, right: 300, top: 100, bottom: 250 };
  const base = { pFrom: 3, pTo: 25, docLen: 97, list: false, fig, blocks: ADJACENT };

  // 右侧空白往左下方拖到乙（rawHead=26）-> anchor=3（包进甲），head=26（后续 clampPosOut 钳到 48）
  assert.deepEqual(blankDragRange({ ...base, x0: 420, y0: 175, x: 200, y: 320, rawHead: 26 }), { anchor: 3, head: 26 });
  // 右侧空白垂直往下拖（保持在右侧）-> anchor=26，rawHead=26 时自动扩展到乙末尾 48
  assert.deepEqual(blankDragRange({ ...base, x0: 420, y0: 175, x: 420, y: 320, rawHead: 26 }), { anchor: 26, head: 48 });
  // 右侧空白往左横拖穿过起点图 -> 选中起点图（pTo -> pFrom）
  assert.deepEqual(blankDragRange({ ...base, x0: 420, y0: 175, x: 200, y: 175, rawHead: 3 }), { anchor: 25, head: 3 });
  // 右侧空白往上方拖 -> 包含起点图并向上延伸
  assert.deepEqual(blankDragRange({ ...base, x0: 420, y0: 175, x: 200, y: 50, rawHead: 0 }), { anchor: 25, head: 0 });
  // 左侧空白往右横拖穿过起点图 -> 选中起点图（pFrom -> pTo）
  assert.deepEqual(blankDragRange({ ...base, x0: 50, y0: 175, x: 200, y: 175, rawHead: 25 }), { anchor: 3, head: 25 });
  // 左侧空白往下拖 -> 包含起点图并向下延伸
  assert.deepEqual(blankDragRange({ ...base, x0: 50, y0: 175, x: 200, y: 320, rawHead: 48 }), { anchor: 3, head: 48 });
  // 左侧空白往右上拖 -> 包含起点图并向上延伸
  assert.deepEqual(blankDragRange({ ...base, x0: 50, y0: 175, x: 200, y: 50, rawHead: 0 }), { anchor: 25, head: 0 });
  // 左侧空白垂直往上拖 -> 不含起点图
  assert.deepEqual(blankDragRange({ ...base, x0: 50, y0: 175, x: 50, y: 50, rawHead: 0 }), { anchor: 2, head: 0 });
  // 列表图保持行内起止
  assert.deepEqual(blankDragRange({ ...base, list: true, x0: 420, y0: 175, x: 200, y: 320, rawHead: 40 }), { anchor: 25, head: 40 });
});

test("clampPosOut：全篇连续无空行图片覆盖 [0, docLen] 时，单光标补行、范围拖选不补行", () => {
  const FULL = [
    { from: 0, to: 23 },
    { from: 24, to: 47 },
    { from: 48, to: 71 },
    { from: 72, to: 95 },
  ];
  assert.deepEqual(clampPosOut(FULL, 95, 24, 0, true), { pos: 96, moved: true, append: true });
  assert.deepEqual(clampPosOut(FULL, 95, 24, 24, true), { pos: 96, moved: true, append: true });
  assert.deepEqual(clampPosOut(FULL, 95, 24, 0, true, 0), { pos: 47, moved: true, append: false });
});
