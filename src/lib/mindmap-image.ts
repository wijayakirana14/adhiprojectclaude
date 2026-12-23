// Draws the whole mind map as a PNG. The on-screen SVG holds HTML labels, which Safari
// refuses to export from a canvas, and it hides folded branches, so it isn't reused.
import type { OutlineNode } from "./note-export";

const BRANCHES = ["#3f7d74", "#a8842f", "#a65a4c", "#5f7f4a", "#5d7590", "#8a7a3e"];
const ROOT = "#898447";
const INK = "#173a3a";
const PAPER = "#fdf9ec";

const MAX_TEXT = 280;
const LINE = 20;
const GAP_X = 70;
const GAP_Y = 14;
const MARGIN = 40;
// iOS Safari refuses canvases above about 16.7 million pixels.
const MAX_PIXELS = 16_000_000;
const MAX_SIDE = 8192;

interface Box {
  lines: string[];
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  root: boolean;
  children: Box[];
}

function wrap(ctx: CanvasRenderingContext2D, text: string): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= MAX_TEXT) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    // Words wider than a line (or text without spaces) break between characters.
    for (const char of word) {
      if (line && ctx.measureText(line + char).width > MAX_TEXT) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

export async function mindMapPng(root: OutlineNode): Promise<Blob> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const family = getComputedStyle(document.body).fontFamily;
  const font = (isRoot: boolean) => `${isRoot ? 600 : 400} 14px ${family}`;

  let bottom = MARGIN;
  let right = 0;
  const place = (node: OutlineNode, x: number, color: string, isRoot: boolean): Box => {
    ctx.font = font(isRoot);
    const lines = wrap(ctx, node.text);
    const width = Math.ceil(Math.max(...lines.map((l) => ctx.measureText(l).width))) + 8;
    const height = lines.length * LINE + 4;
    const top = bottom;
    const children = node.children.map((child, i) => place(child, x + width + GAP_X, isRoot ? BRANCHES[i % BRANCHES.length]! : color, false));
    const first = children[0];
    const last = children.at(-1);
    const centre = first && last ? (first.y + first.height + last.y + last.height) / 2 : top + height;
    let y = centre - height;
    if (y < top) {
      // A tall parent with few children pushes its branch down instead of overlapping the one above.
      const shift = top - y;
      const move = (box: Box) => {
        box.y += shift;
        box.children.forEach(move);
      };
      children.forEach(move);
      if (children.length) bottom += shift;
      y = top;
    }
    bottom = Math.max(bottom, y + height + GAP_Y);
    right = Math.max(right, x + width);
    return { lines, x, y, width, height, color, root: isRoot, children };
  };
  const tree = place(root, MARGIN, ROOT, true);

  const width = right + MARGIN;
  const height = bottom - GAP_Y + MARGIN;
  const scale = Math.min(2, Math.sqrt(MAX_PIXELS / (width * height)), MAX_SIDE / width, MAX_SIDE / height);
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = "middle";
  ctx.lineWidth = 2;

  const draw = (box: Box) => {
    const base = box.y + box.height;
    const end = box.x + box.width;
    for (const child of box.children) {
      const target = child.y + child.height;
      const middle = (end + child.x) / 2;
      ctx.strokeStyle = child.color;
      ctx.beginPath();
      ctx.moveTo(end, base);
      ctx.bezierCurveTo(middle, base, middle, target, child.x, target);
      ctx.stroke();
      draw(child);
    }
    ctx.strokeStyle = box.color;
    ctx.beginPath();
    ctx.moveTo(box.x, base);
    ctx.lineTo(end, base);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = font(box.root);
    box.lines.forEach((line, i) => ctx.fillText(line, box.x + 4, box.y + i * LINE + LINE / 2));
  };
  draw(tree);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG export failed"))), "image/png"));
}
