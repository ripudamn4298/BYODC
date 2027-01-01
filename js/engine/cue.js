// BYODC engine — action cues (Ripu, 2026-11-05; the full list of cards is in CUE_PLAN.md).
// A card that waits for an action on the graphic has no Next button, so its text is the only
// instruction. If the learner has not acted after a few seconds, this points at what to use:
//   cue(() => ({ tap: node }))                 a ring and an arrow; tap can be a list, and all get rings
//   cue(() => ({ hold: button }))              the same, labelled PRESS AND HOLD
//   cue(() => ({ drag: tile, to: slot }))      a moving arrow from the tile to the slot. drag can be
//                                              a list: on a decision card every choice gets a ring and
//                                              the arrow touches none of them, so no answer is given away
//   cue(() => ({ slide: input, to: value }))   a moving arrow along the slider, from handle to value
// Any of them takes label: 'WORDS'; CLICK in a label becomes TAP on a touch screen. tap also takes
// at: 'right', which puts the arrow beside the target and not above it.
//
// Call it in the live branch of a flow.ask, after the replay check, so a replay never shows one.
// The function runs each time a cue is due, so it can return only what is still left to do, or
// null when there is nothing to point at yet. flow.ask clears the cue when the card is answered.
// Nothing here goes through flow.ask, and the overlay takes no clicks.
import { el, svgEl, RM } from './util.js';

export const cueConfig = { delay: 4000 };

const TOUCH = matchMedia('(pointer: coarse)').matches;
const THUMB = 16;       // the slider handle's width in css/game.css
const NS_GAP = 7;       // room between a ring and what it surrounds

let spec = null, timer = 0, raf = 0, live = null, pressed = false, wired = false;

const words = s => (TOUCH ? s.replace(/\bCLICK\b/g, 'TAP') : s);
const list = x => [].concat(x ?? []).filter(Boolean);
const box = n => {
  const r = n.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
};
const showing = n => {
  if (!n?.isConnected || n.disabled) return false;
  const r = n.getBoundingClientRect();
  if (!r.width && !r.height) return false;
  return n.checkVisibility ? n.checkVisibility({ visibilityProperty: true }) : true;
};
/* something else has the learner's attention: the tour, a dialog, the index, the step-finish moment */
const blocked = () => document.hidden
  || !!document.querySelector('.tour, .acct-modal, .cel-act, #course-index.open');

function hide(){
  cancelAnimationFrame(raf);
  if (live){
    const { root } = live;
    live = null;
    root.classList.remove('in');
    setTimeout(() => root.remove(), RM ? 0 : 180);
  }
}
function arm(wait = cueConfig.delay){
  clearTimeout(timer);
  hide();
  if (spec && !pressed) timer = setTimeout(show, wait);
}

function show(){
  if (!spec) return;
  if (blocked()) return arm(800);
  let s = null;
  try { s = spec(); } catch (err){ console.warn('[BYODC cue]', err); }
  if (!s) return arm(800);
  const from = list(s.tap ?? s.hold ?? s.drag ?? s.slide).filter(showing);
  const to = list(s.to instanceof Element ? s.to : null).filter(showing);
  if (!from.length || (s.drag && !to.length)) return arm(800);
  // controls below the fold come into view first, with room for their rings. A card scrolls inside its
  // own box (#guide), which ends above the bottom of the window; anything else scrolls with the page.
  if (!s.drag){
    const card = from[0].closest('#guide'), v = card ? box(card) : { y: 0, h: innerHeight };
    const bs = from.map(box), room = NS_GAP + 6;
    const top = Math.min(...bs.map(b => b.y)) - room - v.y;
    const below = Math.max(...bs.map(b => b.y + b.h)) + room - (v.y + v.h);
    const by = top < 0 ? top : below > 0 ? Math.min(below, top) : 0;
    if (by) (card || document.scrollingElement).scrollTop += by;
  }

  const kind = s.drag ? 'drag' : s.slide ? 'slide' : 'tap';
  const label = words(s.label || (s.hold ? 'PRESS AND HOLD'
    : kind === 'drag' ? (from.length > 1 ? 'DRAG ONE HERE' : 'DRAG THIS')
    : kind === 'slide' ? 'SLIDE THIS' : 'CLICK HERE'));
  const root = el('div', { class: `cue cue-${kind}`, 'aria-hidden': 'true' });
  const svg = svgEl('svg');
  const rings = (kind === 'slide' ? from : [...from, ...to]).map(n => {
    const r = svgEl('rect', { rx: 9, class: 'cue-ring' });
    svg.appendChild(r);
    return { n, r };
  });
  const lineCase = svgEl('path', { class: 'cue-case' }), line = svgEl('path', { class: 'cue-line' });
  const head = svgEl('polygon', { class: 'cue-head' });
  const pointer = svgEl('g'), bob = svgEl('path', { class: 'cue-arrow', d: 'M0 0 L-12 -19 L-4.5 -19 L-4.5 -34 L4.5 -34 L4.5 -19 L12 -19 Z' });
  pointer.appendChild(bob);
  if (kind === 'tap') svg.appendChild(pointer); else svg.append(lineCase, line, head);
  const tag = el('div', { class: 'cue-label' }, label);
  root.append(svg, tag);
  document.body.appendChild(root);
  requestAnimationFrame(() => { if (live?.root === root) root.classList.add('in'); });
  live = { root, kind, from, to, rings, line, lineCase, head, pointer, tag, value: s.to, side: s.at === 'right' };
  frame();
}

/* the arrow from a to b, stopping at their edges so it never covers what it joins */
function edge(b, tx, ty, gap){
  const dx = tx - b.cx, dy = ty - b.cy;
  const k = Math.min(dx ? (b.w / 2 + gap) / Math.abs(dx) : 1e9, dy ? (b.h / 2 + gap) / Math.abs(dy) : 1e9);
  return k >= 1 ? { x: b.cx, y: b.cy } : { x: b.cx + dx * k, y: b.cy + dy * k };
}
function drawArrow(L, p, q, bow){
  const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
  const cx = mx - dy / len * bow, cy = my + dx / len * bow;
  // the shaft stops at the base of the head
  const tx = q.x - cx, ty = q.y - cy, tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl;
  const bx = q.x - ux * 15, by = q.y - uy * 15;
  const d = `M${p.x.toFixed(1)} ${p.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  L.line.setAttribute('d', d); L.lineCase.setAttribute('d', d);
  L.head.setAttribute('points', `${q.x.toFixed(1)},${q.y.toFixed(1)} ${(bx - uy * 10).toFixed(1)},${(by + ux * 10).toFixed(1)} ${(bx + uy * 10).toFixed(1)},${(by - ux * 10).toFixed(1)}`);
}
function placeTag(tag, x, y, above){
  const r = tag.getBoundingClientRect();
  const left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2));
  const top = Math.max(8, Math.min(innerHeight - r.height - 8, above ? y - r.height : y));
  tag.style.left = `${left.toFixed(1)}px`;
  tag.style.top = `${top.toFixed(1)}px`;
}

function frame(){
  const L = live;
  if (!L) return;
  if (!L.from.every(showing) || !L.to.every(showing) || blocked()) return arm(800);
  L.rings.forEach(({ n, r }) => {
    const b = box(n);
    r.setAttribute('x', (b.x - NS_GAP).toFixed(1));
    r.setAttribute('y', (b.y - NS_GAP).toFixed(1));
    r.setAttribute('width', (b.w + NS_GAP * 2).toFixed(1));
    r.setAttribute('height', (b.h + NS_GAP * 2).toFixed(1));
  });
  const first = box(L.from[0]);
  if (L.kind === 'tap' && L.side){
    // beside the target, for a cell inside the card: an arrow above it would cover the card's words
    const tipX = first.x + first.w + NS_GAP + 5;
    L.pointer.setAttribute('transform', `translate(${tipX.toFixed(1)} ${first.cy.toFixed(1)}) rotate(90)`);
    const r = L.tag.getBoundingClientRect();
    L.tag.style.left = `${Math.min(innerWidth - r.width - 6, tipX + 42).toFixed(1)}px`;
    L.tag.style.top = `${(first.cy - r.height / 2).toFixed(1)}px`;
  } else if (L.kind === 'tap'){
    const above = first.y > 110;
    const tipY = above ? first.y - NS_GAP - 5 : first.y + first.h + NS_GAP + 5;
    L.pointer.setAttribute('transform', `translate(${first.cx.toFixed(1)} ${tipY.toFixed(1)})${above ? '' : ' rotate(180)'}`);
    placeTag(L.tag, first.cx, above ? tipY - 40 : tipY + 40, above);
  } else if (L.kind === 'drag'){
    const bs = L.from.map(box);
    const left = Math.min(...bs.map(b => b.x)), top = Math.min(...bs.map(b => b.y));
    const right = Math.max(...bs.map(b => b.x + b.w)), bottom = Math.max(...bs.map(b => b.y + b.h));
    const all = { x: left, y: top, w: right - left, h: bottom - top, cx: (left + right) / 2, cy: (top + bottom) / 2 };
    const end = box(L.to[0]);
    const tail = edge(all, end.cx, end.cy, NS_GAP + 3), tip = edge(end, all.cx, all.cy, NS_GAP + 3);
    // a list of choices: the arrow floats, touching none of them, so it favours none
    const start = bs.length > 1 ? { x: tail.x + (tip.x - tail.x) * .45, y: tail.y + (tip.y - tail.y) * .45 } : tail;
    drawArrow(L, start, tip, Math.min(36, Math.hypot(end.cx - all.cx, end.cy - all.cy) * .14));
    // the label sits on the far side from where the arrow leaves, so it never covers the shaft
    const above = end.cy >= all.y && all.y > 60;
    placeTag(L.tag, all.cx, above ? all.y - NS_GAP - 8 : all.y + all.h + NS_GAP + 8, above);
  } else {
    const inp = L.from[0], min = +inp.min || 0, max = +inp.max || 100;
    const at = v => first.x + THUMB / 2 + ((v - min) / ((max - min) || 1)) * (first.w - THUMB);
    const a = at(+inp.value), b = at(Math.max(min, Math.min(max, L.value ?? max)));
    const dir = b >= a ? 1 : -1;
    // the shaft runs along the track; already at the mark, a short one still shows the way
    const end = Math.abs(b - a) < 26 ? a + dir * 26 : b;
    drawArrow(L, { x: a + dir * 10, y: first.cy }, { x: end, y: first.cy }, 0);
    placeTag(L.tag, first.cx, first.y - NS_GAP - 8, first.y > 40);
  }
  raf = requestAnimationFrame(frame);
}

/* any press, key or change means they are busy: the cue goes, and the clock starts again when they
   stop, so the next cue points at whatever is still left */
function wire(){
  if (wired) return;
  wired = true;
  const opts = { capture: true, passive: true };
  addEventListener('pointerdown', () => { pressed = true; clearTimeout(timer); hide(); }, opts);
  const up = () => { pressed = false; if (spec) arm(); };
  addEventListener('pointerup', up, opts);
  addEventListener('pointercancel', up, opts);
  addEventListener('blur', up);
  addEventListener('keydown', () => { if (spec) arm(); }, opts);
  addEventListener('input', () => { if (spec && !pressed) arm(); }, opts);
}

export function cue(fn){
  wire();
  spec = fn;
  pressed = false;
  arm();
}
export function clearCue(){
  spec = null;
  clearTimeout(timer);
  hide();
}
