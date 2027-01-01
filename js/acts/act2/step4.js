// ACT 2 · STEP 4 — "How do a register, an adder and a clock become a CPU?" (the clocked loop).
// Course restructure (2026-10-25): retitled from "How do a register and an adder become a
// computer?". The step now ends on the CPU, a core, 64-bit, a free-running clock and the
// hand-off to Act 3 (COURSE_RESTRUCTURE_PROPOSAL.md, Act 2). Overflow is taught only here.
// Ported to the micro-learning contract in DESIGN_MAKEOVER.md §2 / §4: one card at a
// time (guide.cards), every card focuses and names the one thing it is about, and the
// loop is assembled in front of the player rather than handed over finished.
//
// This step owns the course's definition of a CYCLE (ACT2_MAKEOVER.md §2b). It holds the
// first clock anyone meets, so the words used here are the words Act 4 points back at:
// cycle (never "tick"), register, ripple adder, and "your Act 2 machine" for the whole
// loop. Act 4 step 1 opens on this exact drawing: a register, an adder and a clock.
//
// Determinism: every cycle is driven by Anim.tween, which collapses to its end state while
// replaying, and each interaction records the register value, the addend, the cycle count
// and whether the register has wrapped, so a replay lands where the live run landed.
import { svgEl, el, sleep, waitFor } from '../../engine/util.js';
import { cue } from '../../engine/cue.js';
import { Anim } from '../../engine/anim.js';
import { SFX } from '../../engine/sfx.js';
import { guide, info } from '../../engine/guide.js';
import { recapPanel, nandShape, smallText, INK } from '../../engine/recap.js';
import { flow } from '../../engine/flow.js';
import { newStage } from '../../engine/stage.js';
import { CurrentFlow } from '../../engine/pathflow.js';
import { makeBits, makeToggleBits } from '../../engine/gates.js';
import { makePlacer, makeChip, makeRaisedTiles, slideInPanel } from '../../engine/components.js';
import { lab24Clock, lab24Computers } from './lab.js';

/* ---------- geometry, in the stage's 720×480 user units ----------
   REG and ADD sit side by side at the top. The number leaves the register on the
   upper wire, the sum comes back along the wire that runs round the bottom, the
   addend climbs into the adder from below, and the clock hangs off the register. */
const REG_SLOT = { x: 90, y: 60, w: 170, h: 100 };
const ADD_SLOT = { x: 440, y: 60, w: 170, h: 100 };
const TILE = { w: 130, h: 74 };
const TILE_Y = REG_SLOT.y + (REG_SLOT.h - TILE.h) / 2;          // 73
const REG_X = REG_SLOT.x + (REG_SLOT.w - TILE.w) / 2;           // 110
const ADD_X = ADD_SLOT.x + (ADD_SLOT.w - TILE.w) / 2;           // 460

const FWD_D = `M${REG_X + TILE.w} 90 H${ADD_X}`;                        // 240 → 460
const RET_D = `M${ADD_X + TILE.w} 110 H650 V300 H40 V110 H${REG_X}`;    // 590 → 110
const ADDEND_D = `M370 250 V130 H${ADD_X}`;

async function fadeIn(nodes, dur = 320){
  const list = nodes.filter(Boolean);
  if (!list.length) return;
  list.forEach(n => { n.style.display = ''; n.style.opacity = '0'; });
  await Anim.tween(dur, p => list.forEach(n => { n.style.opacity = String(p); }));
  list.forEach(n => { n.style.opacity = '1'; });
}
async function fadeOut(nodes, dur = 260){
  const list = nodes.filter(Boolean);
  if (!list.length) return;
  await Anim.tween(dur, p => list.forEach(n => { n.style.opacity = String(1 - p); }));
  list.forEach(n => { n.style.display = 'none'; });
}

/* N-150: what you built in Act 2, one rung per step */
const ACT2_RECAP = {
  title: 'WHAT YOU BUILT IN ACT 2',
  sub: 'FROM ONE GATE TO A MACHINE THAT RUNS BY ITSELF',
  rungs: [
    { tag: 'STEP 2.1', name: 'A NAND GATE', lines: ['FOUR TRANSISTORS', 'ANY LOGIC BUILDS ON IT'],
      art: (x, y) => `${nandShape(x + 34, y + 40, 1.1)}
        <path d="M${x + 14} ${y + 48} H${x + 34} M${x + 14} ${y + 62} H${x + 34} M${x + 75} ${y + 55} H${x + 104}" ${INK}/>
        ${smallText(x + 10, y + 51, 'A')}${smallText(x + 10, y + 65, 'B')}` },
    { tag: 'STEP 2.2', name: 'A RIPPLE ADDER', lines: ['FOUR COLUMNS', 'THE CARRY MOVES LEFT'],
      art: (x, y) => [0, 1, 2, 3].map(i => {
        const bx = x + 10 + i * 25;
        return `<rect x="${bx}" y="${y + 52}" width="23" height="34" rx="2" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.1"/>
          ${smallText(bx + 11.5, y + 72, 'FA')}
          ${i < 3 ? `<path d="M${bx + 36} ${y + 52} C${bx + 36} ${y + 34} ${bx + 12} ${y + 34} ${bx + 12} ${y + 50}" fill="none" stroke="var(--blue)" stroke-width="1.3"/>` : ''}`;
      }).join('') },
    { tag: 'STEP 2.3', name: 'AN SR LATCH', lines: ['A LOOP THAT', 'HOLDS ONE BIT'],
      art: (x, y) => `${nandShape(x + 36, y + 20, .9)}${nandShape(x + 36, y + 72, .9)}
        <path d="M${x + 70} ${y + 33} H${x + 84} V${y + 58} H${x + 26} V${y + 79} H${x + 36} M${x + 70} ${y + 85} H${x + 94} V${y + 66} H${x + 18} V${y + 39} H${x + 36}" fill="none" stroke="var(--blue)" stroke-width="1.3"/>
        <path d="M${x + 10} ${y + 27} H${x + 36} M${x + 10} ${y + 91} H${x + 36}" ${INK}/>
        ${smallText(x + 7, y + 24, 'S')}${smallText(x + 7, y + 105, 'R')}` },
    { tag: 'STEP 2.4', name: 'AN ADDING LOOP', lines: ['READ, ADD, STORE', 'ON EVERY BEAT'],
      art: (x, y) => `<rect x="${x + 8}" y="${y + 22}" width="46" height="26" rx="2" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.1"/>
        <rect x="${x + 64}" y="${y + 22}" width="46" height="26" rx="2" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.1"/>
        ${smallText(x + 31, y + 38, 'REG')}${smallText(x + 87, y + 38, 'ADD')}
        <path d="M${x + 54} ${y + 35} H${x + 64} M${x + 87} ${y + 48} V${y + 62} H${x + 31} V${y + 48}" fill="none" stroke="var(--blue)" stroke-width="1.4"/>
        <rect x="${x + 34}" y="${y + 78}" width="50" height="24" rx="2" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.1"/>
        ${smallText(x + 59, y + 93, 'CLOCK')}
        <path d="M${x + 44} ${y + 78} V${y + 66}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 3"/>` },
  ],
};

export async function step4(){
  // Course restructure (2026-10-25): retitled to name the CPU.
  guide.title('STEP 4 / 4', 'How do a register, an adder and a clock <em>become a CPU?</em>');
  guide.cards();

  const stage = newStage('09', 'A register and an adder wired into a loop, driven by a clock');
  const { svg, controls } = stage;

  /* ---------- everything that is drawn, in document order ----------
     focus() re-parents what it raises and restores it back to front, so any list
     handed to it later has to be in this same order (VERIFY_HARNESS.md §4b). */

  const wiresG = svgEl('g');
  wiresG.innerHTML = `
    <path d="${FWD_D}" class="wire"/>
    <path d="${RET_D}" class="wire"/>`;
  wiresG.style.display = 'none';
  svg.appendChild(wiresG);
  const fwdWire = wiresG.children[0], retWire = wiresG.children[1];

  const addendG = svgEl('g');
  addendG.innerHTML = `
    <path d="${ADDEND_D}" class="wire"/>
    <circle cx="370" cy="250" r="3.2" class="node-dot"/>
    <text x="370" y="268" class="lbl-faint">ADDEND</text>`;
  addendG.style.display = 'none';
  svg.appendChild(addendG);

  const clockG = svgEl('g');
  clockG.innerHTML = `
    <rect x="110" y="235" width="130" height="44" rx="6" class="tile-bg"/>
    <text x="175" y="262" class="gate-lbl">CLOCK</text>`;
  clockG.style.display = 'none';
  svg.appendChild(clockG);

  const clockWire = svgEl('path', { d: 'M175 235 V198', class: 'wire dim', 'stroke-dasharray': '4 4' });
  clockWire.style.display = 'none';
  svg.appendChild(clockWire);

  const slotsG = svgEl('g');
  slotsG.style.display = 'none';
  svg.appendChild(slotsG);
  const SLOTS = [{ ...REG_SLOT, correct: 'REG' }, { ...ADD_SLOT, correct: 'ADD' }];
  const slots = SLOTS.map(s => {
    const rect = svgEl('rect', { x: s.x, y: s.y, width: s.w, height: s.h, rx: 8, class: 'slot' });
    const q = svgEl('text', { x: s.x + s.w / 2, y: s.y + s.h / 2 + 9, class: 'slot-q' });
    q.textContent = '?';
    slotsG.append(rect, q);
    return { ...s, rect, q, value: null, tile: null };
  });

  const phaseG = svgEl('g');
  const phaseT = {};
  phaseG.style.display = 'none';
  svg.appendChild(phaseG);

  /* ---------- the three parts on the bench ---------- */

  function bigTile(value, label, cap){
    const g = svgEl('g', { class: 'tile', 'data-part': value.toLowerCase(), 'aria-label': label });
    g.innerHTML = `
      <rect width="${TILE.w}" height="${TILE.h}" rx="8" class="tile-bg"/>
      <text x="${TILE.w / 2}" y="${TILE.h / 2 - 2}" class="gate-lbl" font-size="14">${label}</text>
      <text x="${TILE.w / 2}" y="${TILE.h / 2 + 17}" class="lbl-faint">${cap}</text>`;
    svg.appendChild(g);
    return { g, value, w: TILE.w, h: TILE.h, home: null, tx: 0, ty: 0, slot: null };
  }
  const tiles = [
    bigTile('REG', 'REGISTER', 'holds a number'),
    bigTile('ADD', 'ADDER', 'adds'),
    bigTile('NAND', 'NAND', 'one gate'),
  ];
  makeRaisedTiles(svg, tiles);
  tiles[0].home = { x: 55, y: 350 };
  tiles[1].home = { x: 295, y: 350 };
  tiles[2].home = { x: 535, y: 350 };
  tiles.forEach(t => {
    t.g.style.transition = 'none';
    t.g.style.transform = `translate(${t.home.x}px,${t.home.y}px)`;
    t.tx = t.home.x; t.ty = t.home.y;
  });
  const [regTile, addTile, nandTile] = tiles;

  /* ================= CARD 1 — the bench =================
     Critic pass (2026-11-04): one card for the three parts, so the student acts on card 2. */

  guide.say(`Three parts are on the bench, one from each step so far: the <b>NAND gate</b>, the
    <b>ripple adder</b>, and the <b>register</b>, which holds a four-bit number until something
    tells it to change.`);
  stage.focus([regTile.g, addTile.g, nandTile.g], { label: 'one part from each step', at: 'top' });
  await guide.next();

  /* ================= CARD 3 — place them in the loop =================
     No focus on this card: focus re-parents what it raises, which breaks the
     placer's pointer handling (VERIFY_HARNESS.md §4b). */

  stage.clearFocus();
  await fadeIn([wiresG, slotsG], 340);

  guide.say(`The wires are already in place. One slot needs the part that holds a number,
    and the other needs the part that adds to it. <b>Your goal is to fill both slots.</b>
    One part stays on the bench.`);

  const placer = makePlacer({
    svg, tiles, slots,
    validate: v => v[0] === 'REG' && v[1] === 'ADD',
    onWrong: () => guide.note(`Fill the left slot with the part that holds a number and the
      right slot with the part that adds. Both parts are back on the bench.`),
  });
  await flow.ask(async replay => {
    if (replay !== undefined){ placer.autoPlace(); return replay; }
    cue(placer.openCue('DRAG ONE INTO A SLOT'));
    await placer.done;
    return true;
  });

  await sleep(560);
  tiles.forEach(t => { t.g.style.transition = 'none'; });
  await fadeOut([nandTile.g, slotsG], 300);

  /* ================= CARD 4 — the loop wires, and the addend =================
     Critic pass (2026-11-04): two cards are one. */

  stage.clearFocus();
  await fadeIn([addendG], 300);
  const addBits = makeToggleBits(controls, { n: 4, label: 'ADDEND' });

  guide.say(`The top wire carries the number from the register into the adder, and the lower wire
    brings the answer back, in a closed loop. A third wire brings up the <b>addend</b>, the number
    being added on, from the switches under the stage.`);
  stage.focus([wiresG, addendG], { label: 'a loop and an addend', at: 'bottom', ring: false });
  await guide.next();

  /* ================= CARD 6 — the clock, and what a cycle is ================= */

  stage.clearFocus();
  await fadeIn([clockG, clockWire], 300);

  // critic pass (2026-11-04): the beat, and the rule it enforces, are one card
  guide.say(`The <b>clock</b> is a signal that pulses at a steady rate, and <b>one cycle is one
    beat</b>. Each bit of this register has a few extra gates, often a second latch, so it
    changes only at the moment of a beat. This is called a <b>flip-flop</b>.${info(`A plain SR latch would not work here,
    because it changes as soon as its inputs change. The adder's output would flow straight back into its
    own input, change the answer, and never settle.`)}`);
  stage.focus([clockG, clockWire, regTile.g], { label: 'one cycle = one beat', at: 'bottom' });
  await guide.next();

  /* the clock is its own circuit; its beat is chosen to fit the slowest path */
  // Course restructure (2026-10-25): trimmed from 65 words. Act 3 step 5 leans on the last
  // sentence (a beat that arrives before the sum is finished stores a wrong one).
  guide.say(`The clock is a separate circuit, like a metronome: it beats at a fixed rate and
    does not wait for the adder. If a beat arrives before the sum is finished, the register
    stores a wrong one.`);
  stage.focus(clockG, { label: 'a separate circuit', at: 'bottom' });
  await guide.next();

  /* REVIEW_NOTES N-023: the clock is the right place to say how fast real clocks beat. */
  // Course restructure (2026-10-25): reworded in spec-sheet words.
  guide.say(`A clock's speed is counted in <b>hertz</b> (Hz), one beat per second. When a laptop
    chip is sold as 4.7 <b>GHz</b> (gigahertz), its clock beats 4.7 billion times a second. For
    now, yours beats once each time you press its button.`);
  stage.focus(clockG, { label: 'beats per second', at: 'bottom' });
  await guide.next();

  /* ================= the live loop ================= */

  const regBits = makeBits(svg, { x: 115, y: 170, n: 4, size: 24, gap: 32 });
  regBits.set(0);

  const eq = svgEl('text', { x: 525, y: 172, class: 'lbl-strong' });
  eq.style.opacity = '0';
  svg.appendChild(eq);

  const lost = svgEl('text', { x: 175, y: 56, class: 'lbl' });
  lost.textContent = 'SIXTEENS BIT DROPPED';
  lost.style.fill = 'var(--red)';       // the class sets a fill, so this has to be inline
  lost.style.opacity = '0';
  svg.appendChild(lost);

  const flowLayer = svgEl('g');
  svg.appendChild(flowLayer);
  const fwdFlow = new CurrentFlow(fwdWire, { n: 5, layer: flowLayer });
  const retFlow = new CurrentFlow(retWire, { n: 12, layer: flowLayer });

  let regValue = 0, cycles = 0, busy = false, wrapped = false, onTouch = null, autoRun = false;

  function setPhase(k){
    Object.keys(phaseT).forEach(name => {
      const t = phaseT[name];
      t.style.fill = name === k ? 'var(--blue)' : 'var(--ink-faint)';
      t.style.fontWeight = name === k ? '600' : '400';
    });
  }

  function setWrapMark(on){
    wrapped = on;
    lost.style.opacity = on ? '1' : '0';
  }

  /* k scales every phase: 1 for a pressed beat, smaller for the free-running clock
     (Course restructure, 2026-10-25), so its beats land about once a second */
  async function runCycle(k = 1){
    busy = true;
    runBtn.disabled = true;
    const a = addBits.value, sum = regValue + a;

    setPhase('fetch');
    fwdFlow.setSpeed(200 / k);
    await Anim.tween(460 * k, () => {});
    fwdFlow.setSpeed(0);

    setPhase('compute');
    eq.textContent = `${regValue} + ${a} = ${sum}`;
    eq.style.opacity = '1';
    await Anim.tween(420 * k, () => {});

    setPhase('store');
    retFlow.setSpeed(200 / k);
    await Anim.tween(520 * k, () => {});
    retFlow.setSpeed(0);

    regValue = sum & 15;
    regBits.set(regValue);
    if (sum > 15){
      setWrapMark(true);
      regBits.cells.forEach(c => { c.r.style.stroke = 'var(--red)'; });
      await Anim.tween(620 * k, () => {});
      regBits.cells.forEach(c => { c.r.style.stroke = ''; });
    }
    cycles++;
    cycleChip.set(`CYCLES: <b>${cycles}</b>`);
    setPhase(null);
    SFX.blip();
    busy = false;
    runBtn.disabled = autoRun;
  }

  const runBtn = el('button', { class: 'btn primary', 'data-label': 'run-one-cycle' }, 'RUN ONE CYCLE ▸');
  const cycleChip = makeChip(controls, 'CYCLES: <b>0</b>');
  controls.insertBefore(runBtn, cycleChip.el);
  runBtn.addEventListener('click', () => {
    if (busy || autoRun) return;
    if (onTouch){ onTouch(); onTouch = null; }
    SFX.click();
    runCycle();
  });
  addBits.el.addEventListener('click', () => { if (onTouch){ onTouch(); onTouch = null; } });

  /* ================= CARD 10 — the three phases ================= */

  stage.clearFocus();
  phaseT.fetch = svgEl('text', { x: 350, y: 78, class: 'lbl' });
  phaseT.compute = svgEl('text', { x: 525, y: 60, class: 'lbl' });
  phaseT.store = svgEl('text', { x: 450, y: 292, class: 'lbl' });
  phaseT.fetch.textContent = 'READ';      // not "fetch": in a CPU that word means fetching the next instruction
  phaseT.compute.textContent = 'ADD';
  phaseT.store.textContent = 'STORE';
  Object.keys(phaseT).forEach(k => phaseG.appendChild(phaseT[k]));
  setPhase(null);
  await fadeIn([phaseG], 300);

  /* ================= CARD 11 — the phases, and run it =================
     Critic pass (2026-11-04): the phases are named on the card that runs them. */

  guide.say(`Each cycle has three phases: read the number in the register, add the addend to it,
    and store the answer back. Set an addend on the switches, then run three cycles.`);

  await flow.ask(async replay => {
    if (replay !== undefined){
      addBits.set(replay.a, true);
      regValue = replay.r; regBits.set(regValue);
      cycles = replay.t; cycleChip.set(`CYCLES: <b>${cycles}</b>`);
      setWrapMark(replay.w);
      return replay;
    }
    cue(() => (addBits.value === 0
      ? { tap: addBits.el, label: 'CLICK A SWITCH TO SET THE ADDEND' }
      : { tap: runBtn, label: 'CLICK TO RUN ONE CYCLE' }));
    const cancel = flow.hintAfter(16000, `Tap a switch under the stage to set the addend,
      then press RUN ONE CYCLE three times.`);
    onTouch = cancel;
    // the addend check keeps a player who never touched the switches from finishing on
    // three cycles of 0 + 0; the OR covers a register that wrapped back onto 0
    await waitFor(() => cycles >= 3 && (regValue > 0 || addBits.value > 0), { hold: 400 });
    cancel();
    onTouch = null;
    return { r: regValue, a: addBits.value, t: cycles, w: wrapped };
  });

  /* ================= CARD 12 — push it past 15 ================= */

  regValue = 14; regBits.set(14);
  addBits.set(5, true);
  setWrapMark(false);
  eq.style.opacity = '0';           // the last cycle's sum no longer matches the register
  await sleep(260);

  guide.say(`Four bits can only count up to 15. The register is now set to 14, with 5 on the
    addend.`);
  stage.focus(regBits.g, { label: 'register reads 14', at: 'bottom' });
  runBtn.disabled = true;
  await guide.button('Run one cycle ▸');
  stage.clearFocus();
  runBtn.disabled = false;
  await runCycle();

  /* ================= CARD 13 — what wrapping is ================= */

  guide.say(`14 plus 5 is 19. Nineteen needs a sixteens bit, and four bits have none, so the
    register dropped the sixteens bit and kept the 3. It wrapped round, like an odometer.`);
  stage.focus([regBits.g, lost], { label: 'wrapped past 15', at: 'right' });
  await guide.next();

  /* ================= CARD 14 — 4-bit against 64-bit =================
     Course restructure (2026-10-25): new. 2^64 − 1 is about 1.8 × 10^19. */

  guide.say(`Your register holds 4 bits, so this is a 4-bit machine. A 64-bit chip has 64-bit
    registers and a 64-column adder, so it counts past 18 quintillion before it wraps.`);
  stage.focus(regBits.g, { label: '4 bits', at: 'bottom' });
  await guide.next();

  /* ================= CARD 15 — the test ================= */

  stage.clearFocus();
  const t1 = guide.task('Make the register read exactly 12');
  await flow.ask(async replay => {
    if (replay !== undefined){
      addBits.set(replay.a, true);
      regValue = replay.r; regBits.set(regValue);
      cycles = replay.t; cycleChip.set(`CYCLES: <b>${cycles}</b>`);
      setWrapMark(replay.w);
      return replay;
    }
    cue(() => ({ tap: [addBits.el, runBtn], label: 'SET THE SWITCHES, THEN RUN A CYCLE' }));
    const cancel = flow.hintAfter(15000, `Make the register read 12. It reads 3 now, so an
      addend of 9 gets there in one cycle.`);
    onTouch = cancel;
    await waitFor(() => regValue === 12, { hold: 500 });
    cancel();
    onTouch = null;
    return { r: regValue, a: addBits.value, t: cycles, w: wrapped };
  });
  t1.done();
  await sleep(700);                 // let the task's box mark itself before the card goes

  /* ================= CARD 16 — the clock runs by itself =================
     Course restructure (2026-10-25): new. The premise promises a machine that runs with
     nobody pressing anything, so the clock is switched to RUN and beats on its own for a
     fixed five beats, then stops: the loop cannot outlive the card. Each beat is
     runCycle, built on Anim.tween, so a Back or Restart (Anim.clear) freezes it, and a
     replay skips it and lands the recorded end state. Afterwards every control is locked,
     so the cards that follow show the same machine live and on replay. */

  const RUN_BEATS = 5;
  const clockLbl = clockG.querySelector('text'), clockRect = clockG.querySelector('rect');
  const runClockBtn = el('button', { class: 'btn primary', 'data-label': 'clock-run' }, 'CLOCK: RUN ▸');
  controls.insertBefore(runClockBtn, cycleChip.el);
  // a disabled .btn looks the same as a live one (base.css), so the locked controls are
  // dimmed as well, and the clock button says it is off
  const lockControls = () => {
    runBtn.disabled = true;
    runClockBtn.disabled = true;
    addBits.el.querySelectorAll('button').forEach(b => { b.disabled = true; });
    runBtn.style.opacity = '0.45';
    addBits.el.style.opacity = '0.45';
  };
  const stopClock = () => {
    runClockBtn.textContent = 'CLOCK: OFF';
    runClockBtn.style.opacity = '0.45';
  };

  stage.clearFocus();
  regValue = 0; regBits.set(0);
  addBits.set(1, true);
  setWrapMark(false);
  eq.style.opacity = '0';
  eq.textContent = '';

  guide.say(`So far you pressed a button for every beat. The register is back at 0, with 1 on
    the addend. <b>Switch the clock to RUN</b>, and it beats by itself, about once a second.`);

  await flow.ask(async replay => {
    if (replay !== undefined){
      lockControls();
      stopClock();
      addBits.set(replay.a, true);
      regValue = replay.r; regBits.set(regValue);
      cycles = replay.t; cycleChip.set(`CYCLES: <b>${cycles}</b>`);
      setWrapMark(replay.w);
      return replay;
    }
    cue(() => ({ tap: runClockBtn, label: 'CLICK CLOCK: RUN' }));
    const cancel = flow.hintAfter(12000, `Press CLOCK: RUN under the stage.`);
    await new Promise(res => runClockBtn.addEventListener('click', () => {
      if (busy) return;
      SFX.click(); res();
    }));
    cancel();
    autoRun = true;
    lockControls();
    runClockBtn.textContent = 'CLOCK: ON';
    clockLbl.textContent = 'CLOCK · RUN';
    for (let i = 0; i < RUN_BEATS; i++){
      clockRect.style.stroke = 'var(--blue)';
      await runCycle(0.6);          // about 840 ms of phases
      clockRect.style.stroke = '';
      await Anim.tween(160, () => {});
    }
    clockLbl.textContent = 'CLOCK';
    stopClock();
    return { r: regValue, a: addBits.value, t: cycles, w: wrapped };
  });
  // the loop is drawn clean for the cards that follow, and clearing the sum here keeps a
  // replayed run identical to a played one (the replay branch never ran a cycle)
  setPhase(null);
  setWrapMark(false);
  eq.style.opacity = '0';
  eq.textContent = '';

  /* ================= CARD 17 — the payoff: a CPU =================
     Act 4 step 1 opens on this drawing and calls it "your Act 2 machine".
     Course restructure (2026-10-25): it now follows the free-running clock, and its second
     line is the instruction line. */

  const machine = [clockG, clockWire, regTile.g, addTile.g, regBits.g];
  guide.aha(`Your loop just ran by itself: read, add, store, and repeat. This is the part of a
    <b>CPU</b> (central processing unit, the chip that runs programs) that does the calculating.`,
    `You chose each addend by hand. A CPU reads a program from memory, one instruction at a
     time, and each instruction tells the loop what to do next.`);
  stage.focus(machine, { label: 'your act 2 machine', at: 'top' });
  await guide.next();

  /* ================= CARD 18 — a core =================
     Course restructure (2026-10-25): new. Act 4 step 1 talks about "a real CPU core". */

  guide.say(`One copy of this loop, with the parts that steer it,${info(`The parts that steer it
    read each instruction and decide which numbers go where. Your hands did that job here.`)} is
    called a <b>core</b>. A laptop chip with 8 cores runs 8 of these loops side by side.`);
  stage.focus(machine, { label: 'the loop inside a core', at: 'top' });
  await guide.next();

  /* ================= CARD 19 — the hand-off to Act 3 =================
     Course restructure (2026-10-25): replaces the old "your Act 2 machine" and whole-act
     recap cards, which repeated the CPU card and the act debrief. 19 billion is Apple's
     A17 Pro, the phone chip used in Acts 1 and 2. */

  guide.say(`Your machine has a few hundred transistors, placed by hand. A phone chip has 19
    billion. Nobody places those by hand: they are printed.`);
  stage.focus(machine, { label: 'a few hundred transistors', at: 'top' });
  await guide.next();
  stage.clearFocus();

  /* ================= IN THE LAB (DESIGN.md §6d rule 8) =============================
     A 555 timer wired as a one-hertz clock (RA 1 kΩ, RB 68 kΩ, C 10 µF: TI NE555 data
     sheet equations give 0.48 s high, 0.47 s low), then a breadboard 8-bit computer and a
     Raspberry Pi Pico. Sources are listed in js/acts/act2/lab.js. */

  const recap = recapPanel(svg, ACT2_RECAP);
  await recap.show();
  guide.say(`Here is everything you built in this act, from one NAND gate to a machine that runs by
    itself.`);
  await guide.next();

  const clock = slideInPanel(svg, lab24Clock(), { lab: true });
  await recap.swapTo(clock);
  /* the LED blinks at the circuit's own timing for 40 s, then rests lit; Anim.tween makes a
     replay land straight on the lit end state */
  const ledOn = clock.g.querySelector('.blink-on'), ledOff = clock.g.querySelector('.blink-off');
  Anim.tween(40000, p => {
    const lit = (p * 40000) % 949 < 479;
    ledOn.style.display = lit ? '' : 'none';
    ledOff.style.display = lit ? 'none' : '';
  }, p => p);
  // Course restructure (2026-10-25): the clock now also ran by itself on RUN, so the first
  // line changed; the 555 thresholds card (3.3 V and 1.7 V) that followed is cut.
  guide.lab(`On RUN, your clock beat by itself. On a breadboard, a 555 timer chip makes such a
    beat: the LED on its output, pin 3, turns on and off about once a second.`,
    { intro: true });
  await guide.next();

  const real = slideInPanel(svg, lab24Computers(), { lab: true });
  real.focus('pico');
  await clock.swapTo(real);      // N-053: no flash of the stage between panels
  // Course restructure (2026-10-25): "two CPUs" is now "two cores", the word defined above.
  // Critic pass (2026-11-04): the Pico shows, the breadboard computers are there on request.
  guide.lab(`Today a whole computer fits on a board 51 mm long. On this Raspberry Pi Pico, the
    square RP2040 chip holds two cores, and each runs at up to 133 million cycles a second.
    Your clock ran about one cycle a second.`);
  if (!await guide.labMore()){ await real.hide(); return; }

  real.focus('computer');
  guide.lab(`Students and hobbyists also build whole computers from chips like these. Each
    breadboard holds one part, such as the 555 clock, a register or the adder. LEDs on each part
    show every bit, so you can watch a program run one cycle at a time.`);
  await guide.next();
  await real.hide();
}
