/** 实时预览中图片块选区边界与空白处起拖选区计算（纯函数，便于单测） */

export interface BlockSpan {
  from: number;
  to: number;
}

export interface ClampResult {
  pos: number;
  moved: boolean;
  append: boolean;
}

/**
 * 将落在图片块内部或边缘的选区端点推到合法位置：
 * - 单光标（other === undefined）：沿移动方向跳过整块，与原来一致；
 * - 范围选区（other !== undefined）：停在当前块远离 anchor 的那一侧边缘（或靠近侧缩回），
 *   绝不在连续无空行的图片块之间级联跳到文首/文末，也不在连续 mousemove 之间来回震荡。
 */
export function clampPosOut(
  blocks: readonly BlockSpan[],
  docLen: number,
  pos: number,
  was: number,
  pointer: boolean,
  other?: number,
): ClampResult {
  let res = pos;
  let moved = false;
  for (let guard = 0; guard < 8; guard++) {
    const b = blocks.find((x) => res >= x.from && res <= x.to);
    if (!b) break;
    if (other !== undefined) {
      if ((res === b.from && other >= b.to) || (res === b.to && other <= b.from)) break;
      if (other <= b.from) {
        moved = true;
        if (!pointer && was >= b.to && pos < was) {
          if (b.from === 0) return { pos: 0, moved, append: false };
          res = b.from - 1;
          continue;
        }
        return { pos: b.to, moved, append: false };
      }
      if (other >= b.to) {
        moved = true;
        if (!pointer && was <= b.from && pos > was) {
          if (b.to >= docLen) return { pos: docLen, moved, append: false };
          res = b.to + 1;
          continue;
        }
        return { pos: b.from, moved, append: false };
      }
    }
    moved = true;
    const up = was > b.to || (was >= b.from && was <= b.to && pos < was);
    if (up && b.from > 0) res = b.from - 1;
    else if (b.to < docLen) res = b.to + 1;
    else if (b.from > 0 && !pointer) res = b.from - 1;
    else return { pos: docLen + 1, moved: true, append: true };
  }
  return { pos: res, moved, append: false };
}

export interface BlankDragRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface BlankDragInput {
  pFrom: number;
  pTo: number;
  docLen: number;
  list: boolean;
  fig: BlankDragRect | null;
  x0: number;
  y0: number;
  x: number;
  y: number;
  rawHead: number;
  blocks: readonly BlockSpan[];
}

/**
 * 从图片块空白处（左右空白、上下内边距）按住拖拽时的选区起止位置：
 * - 从右侧空白往左下方拖时，起点图片会被包进选区（anchor = pFrom），不再漏选；
 * - 从右侧空白垂直往下拖且始终在图片右侧时，保持 anchor = pTo + 1，不误选起点图；
 * - 从左侧空白往右/下/右上拖时同样符合直觉；列表图保持原有行内定位。
 */
export function blankDragRange(input: BlankDragInput): { anchor: number; head: number } {
  const { pFrom, pTo, docLen, list, fig, x0, y0, x, y, rawHead, blocks } = input;
  const startedBefore = !!fig && (x0 < fig.left || y0 < fig.top);
  const startedRight = !!fig && !startedBefore && x0 >= fig.right;
  const clickAnchor = startedBefore
    ? list || pFrom === 0
      ? pFrom
      : pFrom - 1
    : list || pTo >= docLen
      ? pTo
      : pTo + 1;

  if (!fig || list) return { anchor: clickAnchor, head: rawHead };

  if (startedRight) {
    if (y >= fig.top && y <= fig.bottom) {
      if (x < fig.right) return { anchor: pTo, head: pFrom };
      return { anchor: clickAnchor, head: clickAnchor };
    }
    if (y < fig.top) return { anchor: pTo, head: Math.min(rawHead, pFrom) };
    if (x < fig.right) return { anchor: pFrom, head: Math.max(rawHead, pTo) };
    const anchor = pTo < docLen ? pTo + 1 : pTo;
    if (rawHead === anchor) {
      const nextB = blocks.find((b) => b.from === anchor);
      return { anchor, head: nextB ? nextB.to : rawHead };
    }
    return { anchor, head: rawHead };
  }

  if (startedBefore) {
    if (y >= fig.top && y <= fig.bottom) {
      if (x > fig.left) return { anchor: pFrom, head: pTo };
      return { anchor: clickAnchor, head: clickAnchor };
    }
    if (y > fig.bottom) return { anchor: pFrom, head: Math.max(rawHead, pTo) };
    if (x0 < fig.left && x > fig.left) return { anchor: pTo, head: Math.min(rawHead, pFrom) };
    const anchor = pFrom > 0 ? pFrom - 1 : pFrom;
    if (rawHead === anchor) {
      const prevB = blocks.find((b) => b.to === anchor);
      return { anchor, head: prevB ? prevB.from : rawHead };
    }
    return { anchor, head: rawHead };
  }

  // startedBelow（图片下方内边距）
  if (y <= fig.bottom) return { anchor: pTo, head: Math.min(rawHead, pFrom) };
  const anchor = pTo < docLen ? pTo + 1 : pTo;
  return { anchor, head: rawHead };
}
