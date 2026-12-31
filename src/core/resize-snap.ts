/** 拖拽缩放图片时的页宽比例吸附、他图参考吸附与参考线几何计算（纯函数，便于单测） */

export const SNAP_PERCENTS = [25, 50, 75, 100] as const;
/** 单边拖拽时的页宽比例吸附阈值（像素）：适当放宽让快速拖拽也能稳稳吸住，仍保留 Alt/Option 临时微调 */
export const SNAP_THRESHOLD_PX = 12;
/** 居中双边横向拖拽时的总宽度吸附半宽上限（对应单侧指针 ±12px，与单边手感一致） */
export const SNAP_CENTER_MAX_WIDTH_PX = 24;
/** 单边拖拽时参考笔记中其他图片（边缘/中线/倍数）的吸附阈值（像素） */
export const SNAP_OTHER_THRESHOLD_PX = 10;
/** 居中双边横向拖拽时参考其他图片的总宽度吸附半宽上限（对应单侧指针 ±10px） */
export const SNAP_OTHER_CENTER_MAX_WIDTH_PX = 20;
/** 距离在此范围内（像素）的候选吸附点合并为优先级最高的一个，避免吸附带过密 */
export const SNAP_MERGE_TOLERANCE_PX = 2;
/** 参考线默认相对当前图片上下延伸像素 */
export const SNAP_GUIDE_PAD_PX = 16;
/** 参考线朝参考图方向延伸的最大像素（避免跨长文拉出过长的线） */
export const SNAP_GUIDE_MAX_EXTEND_PX = 420;

export type SnapAlign = "left" | "center" | "right";
export type SnapKind = "page" | "edge" | "center" | "same-width" | "half-width" | "double-width";

const KIND_PRIORITY: Record<SnapKind, number> = {
  page: 0,
  edge: 1,
  "same-width": 2,
  center: 3,
  "half-width": 4,
  "double-width": 5,
};

/** 笔记中另一张已渲染图片块的几何快照（水平坐标统一相对当前拖动块 root 左沿，垂直坐标相对 root 顶沿） */
export interface SnapRef {
  left: number;
  right: number;
  centerX: number;
  width: number;
  top?: number;
  bottom?: number;
}

/** 将他图水平坐标换算成当前拖动图宽度所需的对齐上下文 */
export interface SnapRefContext {
  align: SnapAlign;
  containerWidth: number;
  draggingLeft: boolean;
  originOffset?: number;
  selfCenterY?: number;
}

export interface SnapStop {
  kind: SnapKind;
  width: number;
  percent?: number;
  guideX?: number;
  refTop?: number;
  refBottom?: number;
  multiple?: 0.5 | 1 | 2;
  edge?: "left" | "right";
}

export interface SnapStopsOptions {
  baseWidth: number;
  minWidth: number;
  maxWidth: number;
  refs?: readonly SnapRef[];
  refCtx?: SnapRefContext;
}

export interface SnapOptions {
  /** 100% 对应的有效页宽基准（像素） */
  baseWidth: number;
  /** 允许的最小宽度（像素） */
  minWidth: number;
  /** 允许的最大宽度（像素） */
  maxWidth: number;
  /** 指针 1px 位移对应的宽度变化倍率（居中横向拖为 2，其余为 1） */
  pointerScale?: number;
  /** 是否临时跳过吸附（如按住 Alt/Option） */
  disabled?: boolean;
  /** 页宽比例单边阈值覆盖（默认为 SNAP_THRESHOLD_PX） */
  thresholdPx?: number;
  /** 他图参考单边阈值覆盖（默认为 SNAP_OTHER_THRESHOLD_PX） */
  otherThresholdPx?: number;
  /** 预计算好的吸附档位（推荐在 pointerdown 时一次性生成传入，避免 pointermove 重复计算） */
  stops?: readonly SnapStop[];
  /** 未传 stops 时可传入他图参考集合即时生成 */
  refs?: readonly SnapRef[];
  /** 未传 stops 时用于生成他图边缘/中线候选 */
  refCtx?: SnapRefContext;
}

export interface SnapResult {
  width: number;
  snap: SnapStop | null;
}

export interface SnapGuideSpanOptions {
  figTop: number;
  figBottom: number;
  refTop?: number;
  refBottom?: number;
  viewportTop?: number;
  viewportBottom?: number;
  pad?: number;
  maxExtend?: number;
}

/** 结合容器可用宽与 CSS max-width（px 或 %）计算实际最大宽度 */
export function resolveMaxWidth(availableWidth: number, cssMaxWidth: string, percentBase = availableWidth): number {
  if (!Number.isFinite(availableWidth) || availableWidth <= 0) return 0;
  const raw = cssMaxWidth.trim().toLowerCase();
  if (!raw || raw === "none") return availableWidth;
  if (raw.endsWith("px")) {
    const px = Number.parseFloat(raw);
    if (Number.isFinite(px) && px > 0) return Math.min(availableWidth, px);
  } else if (raw.endsWith("%")) {
    const pct = Number.parseFloat(raw);
    if (Number.isFinite(pct) && pct > 0 && Number.isFinite(percentBase) && percentBase > 0) {
      return Math.min(availableWidth, (percentBase * pct) / 100);
    }
  }
  return availableWidth;
}

/** 生成落在 [minWidth, maxWidth] 范围内的页宽比例吸附档位（允许 1px 亚像素舍入） */
export function buildSnapStops(baseWidth: number, minWidth: number, maxWidth: number): SnapStop[] {
  if (!Number.isFinite(baseWidth) || baseWidth <= 0) return [];
  if (!Number.isFinite(minWidth) || !Number.isFinite(maxWidth) || maxWidth < minWidth) return [];
  const stops: SnapStop[] = [];
  const seen = new Set<number>();
  for (const percent of SNAP_PERCENTS) {
    const width = Math.round((baseWidth * percent) / 100);
    if (width < minWidth || width > maxWidth + 1) continue;
    if (seen.has(width)) continue;
    seen.add(width);
    stops.push({ kind: "page", percent, width });
  }
  return stops;
}

function widthForTargetX(targetX: number, ctx: SnapRefContext): number | null {
  if (!Number.isFinite(targetX) || !Number.isFinite(ctx.containerWidth)) return null;
  let w: number;
  if (ctx.align === "right") {
    w = ctx.containerWidth - targetX;
  } else if (ctx.align === "center") {
    w = ctx.draggingLeft ? ctx.containerWidth - 2 * targetX : 2 * targetX - ctx.containerWidth;
  } else {
    w = targetX - (ctx.originOffset ?? 0);
  }
  return Number.isFinite(w) && w > 0 ? w : null;
}

function verticalDist(stop: SnapStop, selfCenterY?: number): number {
  if (selfCenterY === undefined || !Number.isFinite(selfCenterY)) return Number.POSITIVE_INFINITY;
  if (stop.refTop === undefined || stop.refBottom === undefined) return Number.POSITIVE_INFINITY;
  if (!Number.isFinite(stop.refTop) || !Number.isFinite(stop.refBottom)) return Number.POSITIVE_INFINITY;
  return Math.abs((stop.refTop + stop.refBottom) / 2 - selfCenterY);
}

/** 合并页宽比例档位与他图参考（边缘、中线、0.5×/1×/2× 宽度），并按优先级对 ≤2px 相近目标去重 */
export function buildAllSnapStops(opts: SnapStopsOptions): SnapStop[] {
  const { baseWidth, minWidth, maxWidth, refs, refCtx } = opts;
  if (!Number.isFinite(minWidth) || !Number.isFinite(maxWidth) || maxWidth < minWidth) return [];
  const raw: SnapStop[] = [...buildSnapStops(baseWidth, minWidth, maxWidth)];
  for (const ref of refs ?? []) {
    if (!Number.isFinite(ref.width) || ref.width <= 0) continue;
    const multiples: [0.5 | 1 | 2, SnapKind][] = [
      [1, "same-width"],
      [0.5, "half-width"],
      [2, "double-width"],
    ];
    for (const [multiple, kind] of multiples) {
      raw.push({
        kind,
        multiple,
        width: Math.round(ref.width * multiple),
        refTop: ref.top,
        refBottom: ref.bottom,
      });
    }
    if (refCtx) {
      for (const [edge, x] of [
        ["left", ref.left],
        ["right", ref.right],
      ] as const) {
        const w = widthForTargetX(x, refCtx);
        if (w !== null) {
          raw.push({
            kind: "edge",
            edge,
            width: Math.round(w),
            guideX: x,
            refTop: ref.top,
            refBottom: ref.bottom,
          });
        }
      }
      const cw = widthForTargetX(ref.centerX, refCtx);
      if (cw !== null) {
        raw.push({
          kind: "center",
          width: Math.round(cw),
          guideX: ref.centerX,
          refTop: ref.top,
          refBottom: ref.bottom,
        });
      }
    }
  }
  const filtered = raw.filter((s) => Number.isFinite(s.width) && s.width >= minWidth && s.width <= maxWidth + 1);
  const selfCenterY = refCtx?.selfCenterY;
  filtered.sort((a, b) => {
    const pDiff = KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind];
    if (pDiff !== 0) return pDiff;
    const vDiff = verticalDist(a, selfCenterY) - verticalDist(b, selfCenterY);
    if (Number.isFinite(vDiff) && vDiff !== 0) return vDiff;
    if (!Number.isFinite(vDiff)) {
      const aInf = !Number.isFinite(verticalDist(a, selfCenterY));
      const bInf = !Number.isFinite(verticalDist(b, selfCenterY));
      if (aInf !== bInf) return aInf ? 1 : -1;
    }
    return a.width - b.width;
  });
  const kept: SnapStop[] = [];
  for (const cand of filtered) {
    if (kept.some((k) => Math.abs(k.width - cand.width) <= SNAP_MERGE_TOLERANCE_PX)) continue;
    kept.push(cand);
  }
  return kept;
}

/** 将拖拽目标宽度钳制在有效范围内，并按阈值吸附到最近且清晰的页宽或他图参考档位 */
export function snapWidth(rawWidth: number, opts: SnapOptions): SnapResult {
  const { baseWidth, minWidth, maxWidth, disabled = false } = opts;
  const clamped = Math.max(minWidth, Math.min(maxWidth, Number.isFinite(rawWidth) ? rawWidth : minWidth));
  if (disabled) return { width: clamped, snap: null };

  const stops = opts.stops ?? buildAllSnapStops({ baseWidth, minWidth, maxWidth, refs: opts.refs, refCtx: opts.refCtx });
  if (stops.length === 0) return { width: clamped, snap: null };

  const baseThreshold = opts.thresholdPx ?? SNAP_THRESHOLD_PX;
  const otherBase = opts.otherThresholdPx ?? (opts.thresholdPx !== undefined ? opts.thresholdPx : SNAP_OTHER_THRESHOLD_PX);
  const scale = opts.pointerScale && opts.pointerScale > 1 ? opts.pointerScale : 1;
  const pageThreshold =
    scale > 1
      ? opts.thresholdPx !== undefined
        ? baseThreshold * scale
        : Math.min(baseThreshold * scale, SNAP_CENTER_MAX_WIDTH_PX)
      : baseThreshold;
  const otherThreshold =
    scale > 1
      ? opts.otherThresholdPx !== undefined || opts.thresholdPx !== undefined
        ? otherBase * scale
        : Math.min(otherBase * scale, SNAP_OTHER_CENTER_MAX_WIDTH_PX)
      : otherBase;

  let best: SnapStop | null = null;
  let bestDist = Infinity;
  for (const stop of stops) {
    const threshold = stop.kind === "page" ? pageThreshold : otherThreshold;
    if (!(threshold >= 0)) continue;
    const dist = Math.abs(clamped - stop.width);
    if (dist > threshold) continue;
    if (
      !best ||
      dist < bestDist - SNAP_MERGE_TOLERANCE_PX ||
      (Math.abs(dist - bestDist) <= SNAP_MERGE_TOLERANCE_PX && KIND_PRIORITY[stop.kind] < KIND_PRIORITY[best.kind]) ||
      (Math.abs(dist - bestDist) <= SNAP_MERGE_TOLERANCE_PX && KIND_PRIORITY[stop.kind] === KIND_PRIORITY[best.kind] && dist < bestDist)
    ) {
      best = stop;
      bestDist = dist;
    }
  }
  if (!best) return { width: clamped, snap: null };
  return { width: Math.max(minWidth, Math.min(maxWidth, best.width)), snap: best };
}

/** 计算吸附参考虚线相对于图片块根元素左沿的水平像素位置 */
export function snapGuideX(
  align: SnapAlign,
  containerWidth: number,
  snappedWidth: number,
  draggingLeft: boolean,
  originOffset = 0,
): number {
  if (align === "right") return Math.max(0, containerWidth - snappedWidth);
  if (align === "center") {
    return draggingLeft ? containerWidth / 2 - snappedWidth / 2 : containerWidth / 2 + snappedWidth / 2;
  }
  return originOffset + snappedWidth;
}

/** 计算参考线的垂直跨度（相对当前块 root 顶沿），命中他图对齐时适度延伸向参考图并受最大长度与视口边界限制 */
export function snapGuideSpan(opts: SnapGuideSpanOptions): { top: number; height: number } {
  const pad = opts.pad ?? SNAP_GUIDE_PAD_PX;
  const maxExtend = opts.maxExtend ?? SNAP_GUIDE_MAX_EXTEND_PX;
  let top = opts.figTop - pad;
  let bottom = opts.figBottom + pad;
  if (opts.refTop !== undefined && Number.isFinite(opts.refTop)) {
    top = Math.min(top, opts.refTop - 8);
  }
  if (opts.refBottom !== undefined && Number.isFinite(opts.refBottom)) {
    bottom = Math.max(bottom, opts.refBottom + 8);
  }
  top = Math.max(top, opts.figTop - maxExtend);
  bottom = Math.min(bottom, opts.figBottom + maxExtend);
  if (opts.viewportTop !== undefined && Number.isFinite(opts.viewportTop)) {
    top = Math.max(top, Math.min(opts.figTop - pad, opts.viewportTop));
  }
  if (opts.viewportBottom !== undefined && Number.isFinite(opts.viewportBottom)) {
    bottom = Math.min(bottom, Math.max(opts.figBottom + pad, opts.viewportBottom));
  }
  return { top, height: Math.max(0, bottom - top) };
}
