import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSnapStops, resolveMaxWidth, snapGuideX, snapWidth } from "../../src/core/resize-snap";

test("buildSnapStops：标准页宽生成四档，按最小宽、上限和亚像素容差过滤", () => {
  assert.deepEqual(buildSnapStops(700, 32, 700), [
    { percent: 25, width: 175 },
    { percent: 50, width: 350 },
    { percent: 75, width: 525 },
    { percent: 100, width: 700 },
  ]);
  // 文字环绕 max-width: 60%（420px）时滤掉 75% 与 100%
  assert.deepEqual(buildSnapStops(700, 32, 420), [
    { percent: 25, width: 175 },
    { percent: 50, width: 350 },
  ]);
  // 列表缩进后可用宽低于页宽，滤掉 100%
  assert.deepEqual(buildSnapStops(700, 32, 660), [
    { percent: 25, width: 175 },
    { percent: 50, width: 350 },
    { percent: 75, width: 525 },
  ]);
  // 窄容器且整组 minWidth=80 时滤掉小于最小宽的 25%（75px）
  assert.deepEqual(buildSnapStops(300, 80, 300), [
    { percent: 50, width: 150 },
    { percent: 75, width: 225 },
    { percent: 100, width: 300 },
  ]);
  // 亚像素 699.6px 不丢失 100% 档位
  assert.deepEqual(buildSnapStops(699.6, 32, 699.6), [
    { percent: 25, width: 175 },
    { percent: 50, width: 350 },
    { percent: 75, width: 525 },
    { percent: 100, width: 700 },
  ]);
  // 非法输入返回空数组
  assert.deepEqual(buildSnapStops(0, 32, 700), []);
  assert.deepEqual(buildSnapStops(Number.NaN, 32, 700), []);
  assert.deepEqual(buildSnapStops(700, 400, 300), []);
});

test("snapWidth：单边阈值吸附、Alt 跳过、居中 pointerScale 校准与超界钳制", () => {
  const base = { baseWidth: 700, minWidth: 32, maxWidth: 700 };
  // 单边 ±7px 命中吸附，超出不吸
  assert.deepEqual(snapWidth(343, base), { width: 350, snap: { percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(357, base), { width: 350, snap: { percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(342, base), { width: 342, snap: null });
  assert.deepEqual(snapWidth(358, base), { width: 358, snap: null });
  assert.deepEqual(snapWidth(360, base), { width: 360, snap: null });
  // Alt 临时跳过吸附，仍钳制在 [minWidth, maxWidth]
  assert.deepEqual(snapWidth(350, { ...base, disabled: true }), { width: 350, snap: null });
  assert.deepEqual(snapWidth(10, { ...base, disabled: true }), { width: 32, snap: null });
  assert.deepEqual(snapWidth(900, { ...base, disabled: true }), { width: 700, snap: null });
  // 居中双边横向拖（pointerScale=2）：宽度吸附半宽受限于 8px（342..358），360 不误吸 350
  assert.deepEqual(snapWidth(342, { ...base, pointerScale: 2 }), { width: 350, snap: { percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(358, { ...base, pointerScale: 2 }), { width: 350, snap: { percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(360, { ...base, pointerScale: 2 }), { width: 360, snap: null });
  // 拖到超过 maxWidth 钳制到 100%
  assert.deepEqual(snapWidth(760, base), { width: 700, snap: { percent: 100, width: 700 } });
  // 亚像素满宽仍能吸附 100% 且返回不超过 maxWidth 的宽度
  assert.deepEqual(snapWidth(740, { baseWidth: 699.6, minWidth: 32, maxWidth: 699.6 }), {
    width: 699.6,
    snap: { percent: 100, width: 700 },
  });
  // 自定义较窄阈值
  assert.deepEqual(snapWidth(347, { ...base, thresholdPx: 3 }), { width: 350, snap: { percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(346, { ...base, thresholdPx: 3 }), { width: 346, snap: null });
  assert.deepEqual(snapWidth(344, { ...base, thresholdPx: 3, pointerScale: 2 }), { width: 350, snap: { percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(343, { ...base, thresholdPx: 3, pointerScale: 2 }), { width: 343, snap: null });
  // 小图并排 maxWidth=366 时不会误吸 75%/100%
  assert.deepEqual(snapWidth(366, { baseWidth: 700, minWidth: 80, maxWidth: 366 }), { width: 366, snap: null });
  assert.deepEqual(snapWidth(352, { baseWidth: 700, minWidth: 80, maxWidth: 366 }), {
    width: 350,
    snap: { percent: 50, width: 350 },
  });
});

test("resolveMaxWidth：解析 px、百分比、none 与非法输入", () => {
  assert.equal(resolveMaxWidth(700, "none"), 700);
  assert.equal(resolveMaxWidth(700, ""), 700);
  assert.equal(resolveMaxWidth(700, "60%"), 420);
  assert.equal(resolveMaxWidth(600, "60%", 700), 420);
  assert.equal(resolveMaxWidth(700, "480px"), 480);
  assert.equal(resolveMaxWidth(500, "640px"), 500);
  assert.equal(resolveMaxWidth(0, "60%"), 0);
});

test("snapGuideX：按对齐方式计算参考虚线位置", () => {
  assert.equal(snapGuideX("left", 700, 350, false), 350);
  assert.equal(snapGuideX("left", 700, 350, false, 24), 374);
  assert.equal(snapGuideX("right", 700, 350, true), 350);
  assert.equal(snapGuideX("right", 700, 720, true), 0);
  assert.equal(snapGuideX("center", 700, 350, false), 525);
  assert.equal(snapGuideX("center", 700, 350, true), 175);
});
