// BYODC engine — act runner with BACK / RESTART via record-and-replay.
// Steps are deterministic async fns; every interaction resolves through flow.ask()
// and is recorded. Back = re-run the step, auto-answering all but the last answer.
import { showNumbersArt } from './numbersart.js';
import { celebrate } from './celebrate.js';
const CELEBRATE_ACTS = new Set(['ACT 1', 'ACT 2', 'ACT 3', 'ACT 4', 'ACT 5']);   // Ripu (2026-10-27): all acts
import { $, el, setInstantCheck, cancelAllWaits, reseed } from './util.js';
import { Anim } from './anim.js';
import { SFX } from './sfx.js';
import { guide } from './guide.js';
import { hud } from './hud.js';
import { Music } from './music.js';
import { clearCue } from './cue.js';

export const flow = {
  steps: [],
  stepIndex: 0,
  answers: [],
  queue: [],
  saved: [],            // answers of completed steps
  instant: false,
  _epoch: 0,
  _hints: new Set(),
  onComplete: null,
  onProgress: null,     // (nextStepIndex) => … fires each time a step is finished
  onAnswer: null,       // (stepIndex, cardIndex) => … fires on each live answer (js/reach.js)

  get stale(){ return false; },

  /* the one gate every interaction passes through */
  async ask(fn){
    const ep = this._epoch;
    let v;
    if (this.queue.length){
      const r = this.queue.shift();
      v = await fn(r);
      this.answers.push(r);
      if (!this.queue.length) this._exitInstant();
    } else {
      v = await fn(undefined);
      if (ep !== this._epoch) return new Promise(() => {});   // abandoned run: freeze
      clearCue();
      this.answers.push(v);
      if (this.onAnswer) this.onAnswer(this.stepIndex, this.answers.length);   // a live answer: the next card is reached
    }
    if (ep !== this._epoch) return new Promise(() => {});
    this.updateNav();
    return v;
  },

  /* guarded hint: fires only if the run is still current. Renders into the card
     mode's own hint slot, so it can never replace the card it is helping with. */
  hintAfter(ms, text){
    const ep = this._epoch;
    const id = setTimeout(() => { if (ep === this._epoch) guide.hint(text); }, ms);
    this._hints.add(id);
    return () => { clearTimeout(id); this._hints.delete(id); guide.clearHint(); };
  },

  /* askCard(render, make) — record a generated value (a seed, a shuffled order)
     ON a card boundary. A bare ask() with no button of its own is an INVISIBLE
     BACK STOP: it consumes an answer while drawing no card, so one Back press
     looks like it did nothing and silently rerolls the value. Here the ask owns
     its own Next, so one answer is always exactly one card.
       render(value, replaying) draws the card; make() produces the value live. */
  askCard(render, make, label = 'Next ▸'){
    return this.ask(async replay => {
      const v = replay !== undefined ? replay : make();
      await render(v, replay !== undefined);
      const b = el('button', { class: 'btn primary', 'data-label': 'next' }, label);
      guide.beat(el('div', { class: 'btn-row' }), 'actions').appendChild(b);
      if (replay !== undefined){ b.disabled = true; b.classList.add('used'); return v; }
      await new Promise(res => b.addEventListener('click', () => {
        SFX.click(); b.disabled = true; b.classList.add('used'); res();
      }));
      return v;
    });
  },

  _enterInstant(){ this.instant = true; this._sfxWas = SFX.muted; SFX.muted = true; },
  _exitInstant(){
    if (!this.instant) return;
    this.instant = false;
    SFX.muted = this._sfxWas || false;
    // reveal all instantly-rendered beats
    document.querySelectorAll('#guide-scroll .beat').forEach(b => b.classList.add('in'));
  },

  start(stepIndex, queue = []){
    this._epoch++;
    this.stepIndex = stepIndex;
    this.queue = queue;
    this.answers = [];
    // same step ⇒ same random stream, so a replay draws what the live run drew
    reseed(0x9E3779B9 ^ (stepIndex * 0x85EBCA6B));
    cancelAllWaits();
    clearCue();
    this._hints.forEach(id => clearTimeout(id));
    this._hints.clear();
    Anim.clear();
    if (queue.length) this._enterInstant(); else this._exitInstant();
    this._runner();
  },

  async _runner(){
    const ep = this._epoch;
    const guard = () => ep === this._epoch;
    while (this.stepIndex < this.steps.length){
      const step = this.steps[this.stepIndex];
      hud.setStep(this.stepIndex, this.steps.length, this.actLabel);
      Music.setIntensity(this.steps.length > 1 ? this.stepIndex / (this.steps.length - 1) : 0);
      hud.setCost(this.baseCost + this.steps.slice(0, this.stepIndex).reduce((s, x) => s + x.costDelta, 0));
      guide.clear();
      this.updateNav();
      try {
        await step.run();
        // Ripu (2026-10-25): the last card gives way to an "END OF STEP X.Y" label
        // N-149: the step's buttons are finished with, so they do not stay under the end screen
        const leftover = document.querySelector('#stage .stage-controls');
        if (leftover) leftover.style.visibility = 'hidden';
        guide.stepEnd(`END OF STEP ${(String(this.actLabel).match(/\d+/) || ['1'])[0]}.${this.stepIndex + 1}`);
        guide.endCards();     // premise / CTA always append normally
      } catch (err){
        if (!guard()) return;
        console.error('[BYODC] step crashed:', err);
        guide.endCards();
        this._exitInstant();
        guide.note(`Something glitched on the bench — hit <b>↺ Restart step</b> above to reset it. (The fault is ours, not yours.)`);
        return;   // halt this runner; Restart/Back still work
      }
      if (!guard()) return;
      // post-step: cost tick, the real-numbers box, premise, CTA (the Nanovolt venture card
      // that used to sit here is gone, N-005)
      hud.addCost(step.costDelta, step.inventory, this.instant);
      if (step.numbers) guide.numbers(step.numbers);
      // REVIEW_NOTES N-053: the numbers box gets its own picture on the stage, not the step's
      // diagram again. Not awaited: it animates while the player reads.
      if (step.numbersArt) showNumbersArt(step.numbersArt);
      if (step.premise) guide.say(step.premise);
      await guide.button(step.cta, 'primary', { cta: true });
      if (!guard()) return;
      /* Ripu (2026-10-25): a finishing moment on the step's button, a bigger one at the end of
         an act. Live clicks only; a replay lands straight on the next step. Act 1 first. */
      if (!this.instant && CELEBRATE_ACTS.has(this.actLabel)){
        const actNo = (String(this.actLabel).match(/\d+/) || ['1'])[0];
        await celebrate({ act: actNo, step: this.stepIndex + 1, total: this.steps.length, last: this.stepIndex === this.steps.length - 1 });
        if (!guard()) return;
      }
      this.saved[this.stepIndex] = this.answers.slice();
      this.stepIndex++;
      this.answers = [];
      if (this.onProgress) this.onProgress(this.stepIndex);   // remember the new position
      if (this.queue.length){ /* continuing a multi-step replay — not used, clear */ this.queue = []; }
      this._exitInstant();
    }
    if (guard() && this.onComplete) this.onComplete();
  },

  back(){
    if (this.instant) return;                       // ignore while replaying
    if (this.answers.length > 0){
      this.start(this.stepIndex, this.answers.slice(0, -1));
    } else if (this.stepIndex > 0){
      const prev = this.saved[this.stepIndex - 1] || [];
      this.start(this.stepIndex - 1, prev.slice(0, -1));
    }
  },
  restart(){
    if (this.instant) return;
    this.start(this.stepIndex, []);
  },

  initNav(){
    const nav = $('#guide-nav');
    nav.innerHTML = '';
    this._backBtn = el('button', { class: 'btn micro', 'data-label': 'back' }, '← Back');
    this._restartBtn = el('button', { class: 'btn micro', 'data-label': 'restart-step' }, '↺ Restart step');
    this._backBtn.addEventListener('click', () => { SFX.click(); this.back(); });
    this._restartBtn.addEventListener('click', () => { SFX.click(); this.restart(); });
    nav.append(this._backBtn, this._restartBtn);
  },
  updateNav(){
    if (!this._backBtn) return;
    this._backBtn.disabled = this.stepIndex === 0 && this.answers.length === 0;
    this._restartBtn.disabled = this.answers.length === 0;
  },

  /* opts: { onComplete, onProgress, actLabel='ACT 1', baseCost=0, startAt=0 } —
     baseCost carries the cumulative spend from earlier acts into the HUD;
     startAt resumes a saved session at a step boundary (the runner recomputes
     cost from baseCost + the costDeltas below it, so the HUD lands correct).
     queue/saved are for the localhost dev index (js/dev/index-panel.js): queue
     replays answers inside the start step to land on a card mid-step, saved holds
     the answers of the steps before it so Back still crosses a step boundary. */
  run(steps, opts = {}){
    if (typeof opts === 'function') opts = { onComplete: opts };
    this.steps = steps;
    this.onComplete = opts.onComplete || null;
    this.onProgress = opts.onProgress || null;
    this.onAnswer = opts.onAnswer || null;
    this.actLabel = opts.actLabel || 'ACT 1';
    this.baseCost = opts.baseCost || 0;
    this.saved = (opts.saved || []).slice();
    this.initNav();
    window.__byodcFlow = this;   // debug/verification hook (harmless)
    const at = Math.min(Math.max(0, opts.startAt || 0), steps.length - 1);
    // resuming mid-act: the bench is fresh, so carry over what the player was
    // last holding — the cost line rebuilds itself in the runner
    if (at > 0) hud.setInv(steps[at - 1]?.inventory);
    this.start(at, (opts.queue || []).slice());
  },
};

setInstantCheck(() => flow.instant);
