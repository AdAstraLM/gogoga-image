/** 选中图片或拖动缩放时显示的尺寸角标纯逻辑（便于单测） */

export interface RowRect {
  top: number;
  bottom: number;
  height: number;
}

/** 格式化显示尺寸（如 `420 × 280`；命中吸附时附带比例或参考提示，如 `350 × 220 · 50%`、`210 × 75 · 对齐边缘`）；宽高无效或四舍五入后 <= 0 时返回 null */
export function formatSizeLabel(w: number, h: number, hint?: number | string | null): string | null {
  if (!Number.isFinite(w) || !Number.isFinite(h)) return null;
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw <= 0 || rh <= 0) return null;
  if (typeof hint === "number" && Number.isFinite(hint) && hint > 0) {
    return `${rw} × ${rh} · ${Math.round(hint)}%`;
  }
  if (typeof hint === "string") {
    const label = hint.trim();
    if (label) return `${rw} × ${rh} · ${label}`;
  }
  return `${rw} × ${rh}`;
}

/** 图片/行框是否太小，放不下角标与四周手柄留白，需要放到图外显示 */
export function shouldPlaceOutside(boxW: number, boxH: number, badgeW: number, badgeH: number, mobile = false): boolean {
  const pad = mobile ? 28 : 24;
  const minW = Math.max(badgeW > 0 ? badgeW + pad : 0, mobile ? 108 : 100);
  const minH = Math.max(badgeH > 0 ? badgeH + pad : 0, mobile ? 56 : 48);
  return boxW < minW || boxH < minH;
}

/**
 * 计算并排 / 拼图整组图片的当前显示宽高（不含整组或行间题注高度）。
 * 无行间 `.ggi-caps` 时直接用首尾行外沿差值，保持和浏览器实际像素一致；有行间题注时累加各行高度与行间距。
 */
export function measureGroupSize(figWidth: number, rowRects: RowRect[], gap: number, hasInnerCaps: boolean): { w: number; h: number } | null {
  if (rowRects.length === 0) return null;
  const w = Math.round(figWidth);
  const rawH =
    rowRects.length === 1
      ? rowRects[0].height
      : hasInnerCaps
        ? rowRects.reduce((sum, r) => sum + r.height, 0) + (rowRects.length - 1) * gap
        : rowRects[rowRects.length - 1].bottom - rowRects[0].top;
  const h = Math.round(rawH);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
  return { w, h };
}
