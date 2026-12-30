/** 拖拽缩放图片时的页宽比例吸附与参考线位置计算（纯函数，便于单测） */

export const SNAP_PERCENTS = [25, 50, 75, 100] as const;
/** 单边拖拽时的指针吸附阈值（像素） */
export const SNAP_THRESHOLD_PX = 7;
/** 居中双边横向拖拽时的总宽度吸附半宽上限（防止按 ×2 放大后吸附带过宽） */
export const SNAP_CENTER_MAX_WIDTH_PX = 8;

export type SnapAlign = "left" | "center" | "right";

export interface SnapStop {
  percent: number;
  width: number;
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
  /** 单边阈值覆盖（默认为 SNAP_THRESHOLD_PX） */
  thresholdPx?: number;
}

export interface SnapResult {
  width: number;
  snap: SnapStop | null;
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
    stops.push({ percent, width });
  }
  return stops;
}

/** 将拖拽目标宽度钳制在有效范围内，并按阈值吸附到最近的页宽比例档位 */
export function snapWidth(rawWidth: number, opts: SnapOptions): SnapResult {
  const { baseWidth, minWidth, maxWidth, disabled = false } = opts;
  const clamped = Math.max(minWidth, Math.min(maxWidth, Number.isFinite(rawWidth) ? rawWidth : minWidth));
  if (disabled) return { width: clamped, snap: null };

  const stops = buildSnapStops(baseWidth, minWidth, maxWidth);
  if (stops.length === 0) return { width: clamped, snap: null };

  const baseThreshold = opts.thresholdPx ?? SNAP_THRESHOLD_PX;
  const scale = opts.pointerScale && opts.pointerScale > 1 ? opts.pointerScale : 1;
  const threshold = scale > 1 ? Math.min(baseThreshold * scale, SNAP_CENTER_MAX_WIDTH_PX) : baseThreshold;
  if (!(threshold >= 0)) return { width: clamped, snap: null };

  let best: SnapStop | null = null;
  let bestDist = Infinity;
  for (const stop of stops) {
    const dist = Math.abs(clamped - stop.width);
    if (dist <= threshold && dist < bestDist) {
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
