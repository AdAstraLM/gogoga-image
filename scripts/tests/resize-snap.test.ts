import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildAllSnapStops,
  buildSnapStops,
  resolveMaxWidth,
  SNAP_CENTER_MAX_WIDTH_PX,
  SNAP_OTHER_CENTER_MAX_WIDTH_PX,
  SNAP_OTHER_THRESHOLD_PX,
  SNAP_THRESHOLD_PX,
  snapGuideSpan,
  snapGuideX,
  snapWidth,
} from "../../src/core/resize-snap";

test("buildSnapStops：标准页宽生成四档，按最小宽、上限和亚像素容差过滤", () => {
  assert.deepEqual(buildSnapStops(700, 32, 700), [
    { kind: "page", percent: 25, width: 175 },
    { kind: "page", percent: 50, width: 350 },
    { kind: "page", percent: 75, width: 525 },
    { kind: "page", percent: 100, width: 700 },
  ]);
  // 文字环绕 max-width: 60%（420px）时滤掉 75% 与 100%
  assert.deepEqual(buildSnapStops(700, 32, 420), [
    { kind: "page", percent: 25, width: 175 },
    { kind: "page", percent: 50, width: 350 },
  ]);
  // 列表缩进后可用宽低于页宽，滤掉 100%
  assert.deepEqual(buildSnapStops(700, 32, 660), [
    { kind: "page", percent: 25, width: 175 },
    { kind: "page", percent: 50, width: 350 },
    { kind: "page", percent: 75, width: 525 },
  ]);
  // 窄容器且整组 minWidth=80 时滤掉小于最小宽的 25%（75px）
  assert.deepEqual(buildSnapStops(300, 80, 300), [
    { kind: "page", percent: 50, width: 150 },
    { kind: "page", percent: 75, width: 225 },
    { kind: "page", percent: 100, width: 300 },
  ]);
  // 亚像素 699.6px 不丢失 100% 档位
  assert.deepEqual(buildSnapStops(699.6, 32, 699.6), [
    { kind: "page", percent: 25, width: 175 },
    { kind: "page", percent: 50, width: 350 },
    { kind: "page", percent: 75, width: 525 },
    { kind: "page", percent: 100, width: 700 },
  ]);
  // 非法输入返回空数组
  assert.deepEqual(buildSnapStops(0, 32, 700), []);
  assert.deepEqual(buildSnapStops(Number.NaN, 32, 700), []);
  assert.deepEqual(buildSnapStops(700, 400, 300), []);
});

test("snapWidth：单边 ±12px 吸附、Alt 跳过、居中 ±24px 校准与超界钳制", () => {
  assert.equal(SNAP_THRESHOLD_PX, 12);
  assert.equal(SNAP_CENTER_MAX_WIDTH_PX, 24);
  assert.equal(SNAP_OTHER_THRESHOLD_PX, 10);
  assert.equal(SNAP_OTHER_CENTER_MAX_WIDTH_PX, 20);

  const base = { baseWidth: 700, minWidth: 32, maxWidth: 700 };
  // 单边 ±12px 命中吸附，超出不吸
  assert.deepEqual(snapWidth(338, base), { width: 350, snap: { kind: "page", percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(362, base), { width: 350, snap: { kind: "page", percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(337, base), { width: 337, snap: null });
  assert.deepEqual(snapWidth(363, base), { width: 363, snap: null });
  assert.deepEqual(snapWidth(385, base), { width: 385, snap: null });
  // Alt 临时跳过吸附，仍钳制在 [minWidth, maxWidth]
  assert.deepEqual(snapWidth(350, { ...base, disabled: true }), { width: 350, snap: null });
  assert.deepEqual(snapWidth(10, { ...base, disabled: true }), { width: 32, snap: null });
  assert.deepEqual(snapWidth(900, { ...base, disabled: true }), { width: 700, snap: null });
  // 居中双边横向拖（pointerScale=2）：总宽吸附半宽上限为 24px（326..374），对应单侧指针 ±12px
  assert.deepEqual(snapWidth(326, { ...base, pointerScale: 2 }), { width: 350, snap: { kind: "page", percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(374, { ...base, pointerScale: 2 }), { width: 350, snap: { kind: "page", percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(325, { ...base, pointerScale: 2 }), { width: 325, snap: null });
  assert.deepEqual(snapWidth(375, { ...base, pointerScale: 2 }), { width: 375, snap: null });
  // 拖到超过 maxWidth 钳制到 100%
  assert.deepEqual(snapWidth(760, base), { width: 700, snap: { kind: "page", percent: 100, width: 700 } });
  // 亚像素满宽仍能吸附 100% 且返回不超过 maxWidth 的宽度
  assert.deepEqual(snapWidth(740, { baseWidth: 699.6, minWidth: 32, maxWidth: 699.6 }), {
    width: 699.6,
    snap: { kind: "page", percent: 100, width: 700 },
  });
  // 自定义较窄阈值
  assert.deepEqual(snapWidth(347, { ...base, thresholdPx: 3 }), { width: 350, snap: { kind: "page", percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(346, { ...base, thresholdPx: 3 }), { width: 346, snap: null });
  assert.deepEqual(snapWidth(344, { ...base, thresholdPx: 3, pointerScale: 2 }), { width: 350, snap: { kind: "page", percent: 50, width: 350 } });
  assert.deepEqual(snapWidth(343, { ...base, thresholdPx: 3, pointerScale: 2 }), { width: 343, snap: null });
  // 小图并排 maxWidth=366 时不会误吸 75%/100%
  assert.deepEqual(snapWidth(366, { baseWidth: 700, minWidth: 80, maxWidth: 366 }), { width: 366, snap: null });
  assert.deepEqual(snapWidth(352, { baseWidth: 700, minWidth: 80, maxWidth: 366 }), {
    width: 350,
    snap: { kind: "page", percent: 50, width: 350 },
  });
});

test("buildAllSnapStops 与 snapWidth：他图边缘、中线、倍数、去重与优先级", () => {
  // 参考图居中 280px（[210, 490]，中线 350）
  const refCentered = { left: 210, right: 490, centerX: 350, width: 280, top: -180, bottom: -80 };
  const stops = buildAllSnapStops({
    baseWidth: 700,
    minWidth: 32,
    maxWidth: 700,
    refs: [refCentered],
    refCtx: { align: "left", containerWidth: 700, draggingLeft: false, originOffset: 0, selfCenterY: 50 },
  });
  const byWidth = new Map(stops.map((s) => [s.width, s]));
  // 页宽档位保留且优先级高于他图中线（350 归 page 50%）
  assert.equal(byWidth.get(350)?.kind, "page");
  assert.equal(byWidth.get(210)?.kind, "edge");
  assert.equal(byWidth.get(210)?.edge, "left");
  assert.equal(byWidth.get(490)?.kind, "edge");
  assert.equal(byWidth.get(490)?.edge, "right");
  assert.equal(byWidth.get(280)?.kind, "same-width");
  assert.equal(byWidth.get(140)?.kind, "half-width");
  assert.equal(byWidth.get(560)?.kind, "double-width");

  // 吸附范围：他图单边 ±10px，超出不吸；Alt 跳过全部
  assert.equal(snapWidth(220, { baseWidth: 700, minWidth: 32, maxWidth: 700, stops }).snap?.kind, "edge");
  assert.equal(snapWidth(221, { baseWidth: 700, minWidth: 32, maxWidth: 700, stops }).snap, null);
  assert.equal(snapWidth(285, { baseWidth: 700, minWidth: 32, maxWidth: 700, stops, disabled: true }).snap, null);

  // 居中自身拖左/右边：他图参考也受 ±20px 总宽上限控制
  const centerStops = buildAllSnapStops({
    baseWidth: 700,
    minWidth: 32,
    maxWidth: 700,
    refs: [{ left: 100, right: 500, centerX: 300, width: 400 }],
    refCtx: { align: "center", containerWidth: 700, draggingLeft: true, originOffset: 0 },
  });
  // draggingLeft 时 left = 100 -> 宽度 = 700 - 2*100 = 500
  assert.equal(centerStops.find((s) => s.width === 500)?.kind, "edge");
  // draggingLeft 时 centerX = 300 -> 宽度 = 700 - 2*300 = 100
  assert.equal(centerStops.find((s) => s.width === 100)?.kind, "center");
  // pointerScale=2 时 ±20px 命中，21px 脱离
  assert.equal(snapWidth(480, { baseWidth: 700, minWidth: 32, maxWidth: 700, stops: centerStops, pointerScale: 2 }).width, 500);
  assert.equal(snapWidth(479, { baseWidth: 700, minWidth: 32, maxWidth: 700, stops: centerStops, pointerScale: 2 }).snap, null);

  // 右对齐自身：目标右边缘 490 -> 宽度 700 - 490 = 210
  const rightStops = buildAllSnapStops({
    baseWidth: 700,
    minWidth: 32,
    maxWidth: 700,
    refs: [{ left: 210, right: 490, centerX: 350, width: 280 }],
    refCtx: { align: "right", containerWidth: 700, draggingLeft: true, originOffset: 0 },
  });
  assert.equal(rightStops.find((s) => s.width === 210)?.kind, "edge");
  assert.equal(rightStops.find((s) => s.width === 490)?.kind, "edge");

  // 列表图 originOffset=22：参考图 right=300 -> 宽度 278，guideX=300
  const listStops = buildAllSnapStops({
    baseWidth: 700,
    minWidth: 32,
    maxWidth: 660,
    refs: [{ left: 0, right: 300, centerX: 150, width: 300 }],
    refCtx: { align: "left", containerWidth: 700, draggingLeft: false, originOffset: 22 },
  });
  const listEdge = listStops.find((s) => s.width === 278);
  assert.equal(listEdge?.kind, "edge");
  assert.equal(listEdge?.guideX, 300);

  // center 优先于同位的 half-width（左对齐 440px -> centerX=220 与 0.5×=220 重合）
  const leftWide = buildAllSnapStops({
    baseWidth: 700,
    minWidth: 32,
    maxWidth: 700,
    refs: [{ left: 0, right: 440, centerX: 220, width: 440 }],
    refCtx: { align: "left", containerWidth: 700, draggingLeft: false, originOffset: 0 },
  });
  assert.equal(leftWide.find((s) => s.width === 220)?.kind, "center");

  // ≤2px 合并去重：350(page) 与 352(edge) 合并保留 350(page)
  const merged = buildAllSnapStops({
    baseWidth: 700,
    minWidth: 32,
    maxWidth: 700,
    refs: [{ left: 352, right: 610, centerX: 481, width: 258 }],
    refCtx: { align: "left", containerWidth: 700, draggingLeft: false, originOffset: 0 },
  });
  assert.equal(merged.find((s) => s.width === 352), undefined);
  assert.equal(merged.find((s) => s.width === 350)?.kind, "page");

  // 垂直距离更近的同优先级参考图胜出
  const nearest = buildAllSnapStops({
    baseWidth: 700,
    minWidth: 32,
    maxWidth: 700,
    refs: [
      { left: 200, right: 400, centerX: 300, width: 200, top: -600, bottom: -500 },
      { left: 201, right: 401, centerX: 301, width: 201, top: -120, bottom: -20 },
    ],
    refCtx: { align: "left", containerWidth: 700, draggingLeft: false, originOffset: 0, selfCenterY: 50 },
  });
  assert.equal(nearest.find((s) => s.width === 201)?.refTop, -120);

  // 超出 [minWidth, maxWidth] 的倍数档位被过滤（maxWidth=420 时滤掉 2×=560 和 490）
  const clampedStops = buildAllSnapStops({
    baseWidth: 700,
    minWidth: 160,
    maxWidth: 420,
    refs: [refCentered],
    refCtx: { align: "left", containerWidth: 700, draggingLeft: false, originOffset: 0 },
  });
  assert.equal(clampedStops.some((s) => s.width < 160 || s.width > 421), false);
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

test("snapGuideSpan：默认上下延伸 16px、参考图延伸、最大长度与视口裁剪", () => {
  assert.deepEqual(snapGuideSpan({ figTop: 10, figBottom: 110 }), { top: -6, height: 132 });
  // 朝上方参考图延伸并多留 8px
  assert.deepEqual(snapGuideSpan({ figTop: 10, figBottom: 110, refTop: -140, refBottom: -40 }), { top: -148, height: 274 });
  // 超过 maxExtend=420 时被截断
  assert.deepEqual(snapGuideSpan({ figTop: 10, figBottom: 110, refTop: -900, refBottom: -800 }), { top: -410, height: 536 });
  // 提供视口边界时进一步裁剪
  assert.deepEqual(snapGuideSpan({ figTop: 10, figBottom: 110, refTop: -300, refBottom: -200, viewportTop: -100, viewportBottom: 300 }), {
    top: -100,
    height: 226,
  });
});
