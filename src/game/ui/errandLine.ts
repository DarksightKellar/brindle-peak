/**
 * Which errand the line under the goal names: the tracked one.
 *
 * Critic round 3 found side goals nearly invisible, so one errand is tracked and its line stays until it
 * is done. Critic round 4 then watched the line swap under them: accepting a second errand took it over,
 * an errand started by idle chatter took it over again, and a step of a third errand a few metres away
 * was named "while you stand there" until the race they had chosen was never shown again. So:
 *
 *  - The player can pick (`track`, from the journal's Quests page). A picked errand is kept, across
 *    reloads, until it is done; nothing else takes the line from it.
 *  - With nothing picked, the errand most recently handed over, or moved on by something Pip chose to
 *    do (a talk, an activity), is tracked. A step that passes on its own as Pip walks by (a place
 *    reached, a zone visited) does not take the line: critic round 22 walked past the hot pools, Wren's
 *    errand passed "listen to the pools" and took the line from the Bundle they were carrying, and
 *    they overshot Ivy. When the line does move by itself, `switched` says so for the HUD to show.
 *  - The story can be picked too: then the line under the goal stands down and the compass follows the
 *    story alone, until an errand is picked or a new one taken on. Critic round 22 picked "Up to the
 *    Mast" on the Quests page and got Four Loaves, because the story was not a row the cursor stopped on.
 *  - When the tracked errand finishes, the nearest live one is taken up.
 *  - A word on the way: when the followed errand is far off and another errand's next step is a talk
 *    with someone a few steps away, the line names that talk for now, then goes back. The followed
 *    errand does not change. Critic round 45 was sent 636 u back to Nana while Gus, 28 u behind, only
 *    wanted to hear that his bell carried.
 *  - Unless the player picked it, a followed errand FAR_OFF or more away gives the line up for good to one
 *    whose step is close at hand (NEAR_TAKE). Critics rounds 158 to 161 read "Next:" pointing 600 u across
 *    the valley while another errand waited a short walk away.
 *  - Otherwise no other errand is named over the tracked one. The others wait in the journal.
 *
 * The earlier complaint still holds (six "go to X" lines read as homework), so it is one line for one
 * errand. With no errand live at all, unexplored ground is named only when it is near (core/guide/
 * nextStep.ts `worthShowing`).
 *
 * "Moved on" is tracked per step, across every live errand. Steps already live when the run loads are
 * not news, so a resumed save starts on the picked errand, else the nearest.
 */

import type { GameState, Vec2 } from '../../core/contracts';
import type { GuideContent, GuideStep } from '../../core/guide/nextStep';
import { nextStepFor, nextStepOf, place, worthShowing } from '../../core/guide/nextStep';
import { ACTIVITIES } from '../../data/activities';
import { NPCS } from '../../data/npcs';
import { evaluate } from '../../core/progress/conditions';

/** The save flag that remembers the player's pick: `track:<questId>`. At most one is set. */
const PIN = 'track:';
/** The pick that means "the story, no errand". */
const STORY = '@story';
/**
 * A thing to try followed from the journal, `try:<activityId>`, as an errand is: critic round 77 read
 * "High Tarn, 36 u west" on the Quests page and had nothing to follow it by.
 */
export const TRY = 'try:';

/**
 * A villager with an errand nobody has put to Pip yet, followed from the journal, `see:<questId>`: critic
 * round 146 read "Ilsa, 52 u southeast" on a waiting row it couldn't follow and walked past her looking.
 */
export const SEE = 'see:';

/** A pick that is a whim, let go once done (a thing tried, a villager met), not an errand promised. */
export const whim = (id: string): boolean => id.startsWith(TRY) || id.startsWith(SEE);

/** The villager a `see:` pick names, while their errand is still waiting to be offered. */
function seeOf(id: string, s: GameState, guide: GuideContent): { title: string; npc: (typeof NPCS)[number] } | null {
  if (!id.startsWith(SEE)) return null;
  const def = guide.quests.find((q) => q.id === id.slice(SEE.length));
  if (!def || def.main === true || s.quests[def.id] !== undefined) return null;
  if (!(def.requires ?? []).every((c) => evaluate(c, s))) return null;
  const npc = NPCS.find((n) => n.id === def.giver);
  return npc ? { title: def.title, npc } : null;
}

/** The activity a `try:` pick names, while Pip has not done it yet. */
function tryOf(id: string, s: GameState): (typeof ACTIVITIES)[number] | null {
  if (!id.startsWith(TRY)) return null;
  const def = ACTIVITIES.find((a) => a.id === id.slice(TRY.length));
  return def && (s.counters[`activity:${def.id}`] ?? 0) === 0 ? def : null;
}
/** The followed errand is this far off or more before a word on the way may stand in for it. */
const FAR_OFF = 300;
/**
 * A talk this close takes the line as a word on the way; it keeps it until Pip is WORD_KEEP away. At 40 u
 * the line kept changing on a walk through a village: critic round 78 walked to Ivy and read Orla's and
 * Jory's names in turn. Now only a villager Pip is all but beside stands in.
 */
const WORD_NEAR = 20;
const WORD_KEEP = 30;
/** An errand's step this near takes the line from a followed one FAR_OFF or more away, unless that was picked. */
const NEAR_TAKE = 120;

export interface ErrandLine {
  /** The step to print, or null for no line. Moves the tracking on; call once a frame. */
  pick(s: GameState, from: Vec2): GuideStep | null;
  /** The title of the errand whose talk the line names on the way, standing in for the followed one; else null. */
  onTheWay(): string | null;
  /** What the last `pick` returned: for a reader (the map) that must not move the tracking. */
  current(): GuideStep | null;
  /** The errand being followed, picked or not, or the story's quest when the story is picked; null when none is. */
  trackedId(): string | null;
  /**
   * The title of the errand the line moved to by itself in the last `pick` (one finished, another moved
   * on), else null. Not set when the player picked.
   */
  switched(): string | null;
  /**
   * Every other live errand's next step that has a place, nearest first. Critic round 7 carried five
   * errands and could only see the one being followed: these are the marks and the "nearby" lines for
   * the rest. Reading them moves nothing.
   */
  others(s: GameState, from: Vec2): GuideStep[];
  /** One errand's next step from `from`, tracked or not; null when it has none. For the journal. */
  stepFor(id: string, s: GameState, from: Vec2): GuideStep | null;
  /** The player picks `id` to follow. Picking the one already picked lets it go. */
  track(s: GameState, id: string): void;
}

/**
 * One line per guide table, shared by the HUD, the map and the journal, so the compass mark, the world
 * gem, the map's errand pin and the journal's mark always name the same step.
 */
const lines = new WeakMap<GuideContent, ErrandLine>();
export function errandLineFor(guide: GuideContent): ErrandLine {
  let line = lines.get(guide);
  if (!line) {
    line = createErrandLine(guide);
    lines.set(guide, line);
  }
  return line;
}

/** The errand the save says the player picked, if any. */
function pinnedIn(s: GameState): string | null {
  for (const key in s.flags) if (key.startsWith(PIN) && s.flags[key] === true) return key.slice(PIN.length);
  return null;
}

function unpin(s: GameState): void {
  for (const key in s.flags) if (key.startsWith(PIN)) delete s.flags[key];
}

export function createErrandLine(guide: GuideContent): ErrandLine {
  const seen = new Set<string>();
  /** A one-quest view of the table per errand, built once, so a frame allocates nothing. */
  const single = new Map<string, GuideContent>();
  let seeded = false;
  let tracked: string | null = null;
  /** The `see:` pick being followed, and how many talks Pip had had with its villager then. */
  let seenFrom: { id: string; talks: number } | null = null;
  let pinned = false;
  /** The player picked the story: no errand line until they pick one or take a new one on. */
  let story = false;
  let lastState: GameState | null = null;
  let switchedTo: string | null = null;
  let last: GuideStep | null = null;
  /** The errand whose talk stands in on the way (WORD_NEAR), or null. */
  let word: string | null = null;

  const storyQuest = (s: GameState): string | null =>
    guide.quests.find((q) => q.main === true && nextStepOf(q, s) !== null)?.id ?? null;

  const live = (id: string, s: GameState): boolean => {
    if (id.startsWith(TRY)) return tryOf(id, s) !== null;
    if (id.startsWith(SEE)) return seeOf(id, s, guide) !== null;
    const def = guide.quests.find((q) => q.id === id);
    return def !== undefined && def.main !== true && nextStepOf(def, s) !== null;
  };

  const stepOf = (id: string, s: GameState, from: Vec2): GuideStep | null => {
    const act = tryOf(id, s);
    if (act) {
      const what = act.what ? `: ${act.what.charAt(0).toUpperCase()}${act.what.slice(1)}` : '';
      return { kind: 'quest', questId: id, questTitle: act.name, stepIndex: 0, stepText: `${act.name}${what}.`, ...place(from, act).placed };
    }
    const see = seeOf(id, s, guide);
    if (see) {
      return { kind: 'quest', questId: id, questTitle: see.title, stepIndex: 0, stepText: `Go and see ${see.npc.name}, who has an errand to ask you about.`, ...place(from, see.npc).placed };
    }
    if (whim(id)) return null;
    const def = guide.quests.find((q) => q.id === id);
    if (!def || !nextStepOf(def, s)) return null;
    let only = single.get(id);
    if (!only) {
      only = { ...guide, quests: [def] };
      single.set(id, only);
    }
    return nextStepFor(s, from, only, 'side');
  };

  /** The nearest other errand whose next step is a talk within reach; the one already named holds to WORD_KEEP. */
  const wordOnTheWay = (s: GameState, from: Vec2): string | null => {
    let best: string | null = null;
    let bestAway = Infinity;
    for (const def of guide.quests) {
      if (def.main === true || def.id === tracked) continue;
      const now = nextStepOf(def, s);
      if (!now || now.step.when.kind !== 'talked') continue;
      const away = stepOf(def.id, s, from)?.distance ?? null;
      if (away === null || away > (def.id === word ? WORD_KEEP : WORD_NEAR)) continue;
      if (away < bestAway) {
        best = def.id;
        bestAway = away;
      }
    }
    return best;
  };

  return {
    pick(s, from): GuideStep | null {
      lastState = s;
      const was = tracked;
      switchedTo = null;
      if (!seeded) {
        const saved = pinnedIn(s);
        if (saved === STORY) story = true;
        else if (saved !== null && live(saved, s)) {
          tracked = saved;
          pinned = true;
        }
      }
      // A followed villager is let go once Pip has talked to them, offer taken or not: critic round 151 said
      // "not now." to Margit and still read "Following: Go and see Margit … 7 u · ahead" standing beside her.
      const giver = tracked !== null && tracked.startsWith(SEE) ? seeOf(tracked, s, guide)?.npc.id ?? null : null;
      const talks = giver !== null ? s.talkedAt[giver] ?? 0 : 0;
      if (giver === null || seenFrom?.id !== tracked) seenFrom = giver !== null && tracked !== null ? { id: tracked, talks } : null;
      const talkedSince = seenFrom !== null && talks > seenFrom.talks;
      // A followed thing to try is let go once it has been done.
      if (tracked !== null && whim(tracked) && (!live(tracked, s) || talkedSince)) {
        seenFrom = null;
        tracked = null;
        if (pinned) unpin(s);
        pinned = false;
      }
      for (const def of guide.quests) {
        if (def.main === true) continue;
        const now = nextStepOf(def, s);
        if (!now) {
          if (tracked === def.id) {
            tracked = null;
            if (pinned) unpin(s);
            pinned = false;
          }
          continue;
        }
        const key = `${def.id}:${now.index}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (!seeded) continue;
        // Handed over (nothing of it seen before), or moved on by something Pip chose to do: this is the
        // one being worked on, unless the player picked another. Taking one on ends a story pick.
        const handed = ![...seen].some((k) => k !== key && k.startsWith(`${def.id}:`));
        const by = def.steps[now.index - 1]?.when.kind;
        const chosen = handed || by === 'talked' || by === 'activity';
        if (handed && story) {
          story = false;
          unpin(s);
        }
        // A new errand handed over takes the line only if its place is nearer than the one being followed:
        // critic round 80 took Pell's letter at Hollowpine, climbed toward the mast, and read the letter's
        // step 800 u behind it under the goal the whole way up.
        const further = handed && tracked !== null && tracked !== def.id && live(tracked, s)
          && (stepOf(def.id, s, from)?.distance ?? Infinity) > (stepOf(tracked, s, from)?.distance ?? Infinity);
        // But an errand just said yes to takes the line from a followed thing to try: critic round 106
        // followed the Thermal Descent once, took on eight errands after it, and read "Next: Thermal
        // Descent, 1000 u" for the rest of the run. A thing to try is a whim; an errand is a promise.
        const overTry = handed && pinned && tracked !== null && whim(tracked);
        // And one said yes to close at hand takes the line from a far pick: critic round 162 took on Ivy's
        // dam 11 u from it and read "Tell Ilsa… 181 u" under the goal, because Ilsa's errand was followed.
        // Saying yes to someone standing there is the newer choice; the journal still has the pick.
        const handedHere = handed ? stepOf(def.id, s, from)?.distance ?? null : null;
        const pickAway = pinned && tracked !== null && tracked !== def.id ? stepOf(tracked, s, from)?.distance ?? null : null;
        const overFarPick = handedHere !== null && pickAway !== null && handedHere <= NEAR_TAKE && handedHere < pickAway * 0.2;
        if (chosen && (!pinned || overTry || overFarPick) && !story && (!further || overTry)) {
          if (overTry || overFarPick) {
            unpin(s);
            pinned = false;
          }
          tracked = def.id;
        }
      }
      seeded = true;

      if (story) {
        last = null;
        return last;
      }
      const nearest = nextStepFor(s, from, guide, 'side');
      if (tracked === null && nearest?.kind === 'quest') tracked = nearest.questId;
      // Far off and not the player's pick, with another errand's step close at hand: take that one up instead.
      // Critics rounds 158 to 161 read "Next:" pointing 600 u across the valley at one errand while another
      // waited a short walk away. It moves for good (no flicker back), and never off a pick.
      if (!pinned && tracked !== null && nearest?.kind === 'quest' && nearest.questId !== tracked && nearest.distance !== null) {
        const far = stepOf(tracked, s, from)?.distance ?? null;
        if (far !== null && far >= FAR_OFF && nearest.distance <= NEAR_TAKE && nearest.distance < far * 0.2) tracked = nearest.questId;
      }
      if (was !== null && tracked !== null && tracked !== was) {
        switchedTo = guide.quests.find((q) => q.id === tracked)?.title ?? null;
      }
      const mine = tracked === null ? null : stepOf(tracked, s, from);
      word = mine && !pinned && (mine.distance ?? 0) >= FAR_OFF ? wordOnTheWay(s, from) : null;
      const aside = word === null ? null : stepOf(word, s, from);
      if (aside) last = aside;
      else if (mine) last = mine;
      else last = worthShowing(nearest, Number.POSITIVE_INFINITY) ? nearest : null;
      return last;
    },
    onTheWay: () => (word === null ? null : guide.quests.find((q) => q.id === word)?.title ?? null),
    current: () => last,
    trackedId: () => (story && lastState ? storyQuest(lastState) : tracked),
    switched: () => switchedTo,
    others(s, from): GuideStep[] {
      const out: GuideStep[] = [];
      for (const def of guide.quests) {
        if (def.main === true || def.id === tracked || def.id === word) continue;
        const step = stepOf(def.id, s, from);
        if (step?.target && step.distance !== null) out.push(step);
      }
      return out.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
    },
    stepFor: (id, s, from) => stepOf(id, s, from),
    track(s, id): void {
      lastState = s;
      const main = guide.quests.find((q) => q.id === id)?.main === true;
      if (main && nextStepOf(guide.quests.find((q) => q.id === id)!, s) !== null) {
        unpin(s);
        pinned = false;
        if (story) {
          story = false;
          return;
        }
        story = true;
        tracked = null;
        s.flags[`${PIN}${STORY}`] = true;
        return;
      }
      if (!live(id, s)) return;
      unpin(s);
      story = false;
      if (pinned && tracked === id) {
        pinned = false;
        // A thing to try let go is let go: unpinned, it stayed the one followed, and critic round 128 pressed
        // F on its row, saw nothing change and had to follow another to be rid of it.
        if (whim(id)) tracked = null;
        return;
      }
      s.flags[`${PIN}${id}`] = true;
      tracked = id;
      pinned = true;
    },
  };
}
