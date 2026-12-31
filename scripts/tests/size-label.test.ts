import { test } from "node:test";
import assert from "node:assert/strict";
import { formatSizeLabel, measureGroupSize, shouldPlaceOutside } from "../../src/core/size-label";

test("formatSizeLabel：正常四舍五入，非法或非正尺寸返回 null", () => {
  assert.equal(formatSizeLabel(420, 280), "420 × 280");
  assert.equal(formatSizeLabel(299.6, 224.4), "300 × 224");
  assert.equal(formatSizeLabel(0, 100), null);
  assert.equal(formatSizeLabel(0.4, 100), null);
  assert.equal(formatSizeLabel(100, -1), null);
  assert.equal(formatSizeLabel(Number.NaN, 100), null);
  assert.equal(formatSizeLabel(100, Number.POSITIVE_INFINITY), null);
});

test("formatSizeLabel：吸附比例与他图参考文字后缀", () => {
  assert.equal(formatSizeLabel(175, 110, 25), "175 × 110 · 25%");
  assert.equal(formatSizeLabel(350, 220, 50), "350 × 220 · 50%");
  assert.equal(formatSizeLabel(525, 330, 75), "525 × 330 · 75%");
  assert.equal(formatSizeLabel(700, 440, 100), "700 × 440 · 100%");
  assert.equal(formatSizeLabel(350, 220, 49.6), "350 × 220 · 50%");
  assert.equal(formatSizeLabel(210, 75, "对齐边缘"), "210 × 75 · 对齐边缘");
  assert.equal(formatSizeLabel(280, 100, "等宽"), "280 × 100 · 等宽");
  assert.equal(formatSizeLabel(140, 50, "0.5×"), "140 × 50 · 0.5×");
  assert.equal(formatSizeLabel(560, 200, "2×"), "560 × 200 · 2×");
  assert.equal(formatSizeLabel(350, 220, "   "), "350 × 220");
  assert.equal(formatSizeLabel(350, 220, ""), "350 × 220");
  assert.equal(formatSizeLabel(350, 220, null), "350 × 220");
  assert.equal(formatSizeLabel(350, 220, undefined), "350 × 220");
  assert.equal(formatSizeLabel(350, 220, 0), "350 × 220");
  assert.equal(formatSizeLabel(350, 220, -25), "350 × 220");
  assert.equal(formatSizeLabel(350, 220, Number.NaN), "350 × 220");
  assert.equal(formatSizeLabel(0, 220, 50), null);
});

test("shouldPlaceOutside：小图、细长条图、移动端加大手柄留白与大文字角标防溢出", () => {
  // 正常图片放图内
  assert.equal(shouldPlaceOutside(300, 225, 64, 20, false), false);
  // 宽度或高度过小、极小图放图外
  assert.equal(shouldPlaceOutside(96, 120, 64, 20, false), true);
  assert.equal(shouldPlaceOutside(200, 44, 64, 20, false), true);
  assert.equal(shouldPlaceOutside(32, 32, 54, 20, false), true);
  // 细长条图
  assert.equal(shouldPlaceOutside(400, 40, 64, 20, false), true);
  // 大号角标留白不足时切到图外
  assert.equal(shouldPlaceOutside(110, 60, 92, 24, false), true);
  assert.equal(shouldPlaceOutside(120, 60, 92, 24, false), false);
  // 移动端阈值更大
  assert.equal(shouldPlaceOutside(104, 52, 64, 20, false), false);
  assert.equal(shouldPlaceOutside(104, 52, 64, 20, true), true);
  assert.equal(shouldPlaceOutside(112, 60, 64, 20, true), false);
  // badge 宽高为 0 时仍遵守最小框尺寸
  assert.equal(shouldPlaceOutside(80, 80, 0, 0, false), true);
  assert.equal(shouldPlaceOutside(120, 60, 0, 0, false), false);
});

test("measureGroupSize：单行并排、多行拼图、带行间题注拼图与异常输入", () => {
  // 单行并排（排除外置题注）
  assert.deepEqual(measureGroupSize(540.4, [{ top: 100, bottom: 300.2, height: 200.2 }], 6, false), { w: 540, h: 200 });
  // 2×2 拼图无行间题注：首尾行外沿差
  assert.deepEqual(
    measureGroupSize(
      500,
      [
        { top: 100, bottom: 285, height: 185 },
        { top: 291, bottom: 476.5, height: 185.5 },
      ],
      6,
      false,
    ),
    { w: 500, h: 377 },
  );
  // 带单格题注的多行拼图：排除行间题注高度，只算行高 + gap
  assert.deepEqual(
    measureGroupSize(
      500,
      [
        { top: 100, bottom: 285, height: 185 },
        { top: 320, bottom: 505, height: 185 },
      ],
      6,
      true,
    ),
    { w: 500, h: 376 },
  );
  // 异常输入
  assert.equal(measureGroupSize(500, [], 6, false), null);
  assert.equal(measureGroupSize(0, [{ top: 0, bottom: 100, height: 100 }], 6, false), null);
  assert.equal(measureGroupSize(500, [{ top: 100, bottom: 100, height: 0 }], 6, false), null);
  assert.equal(measureGroupSize(Number.NaN, [{ top: 0, bottom: 100, height: 100 }], 6, false), null);
});
