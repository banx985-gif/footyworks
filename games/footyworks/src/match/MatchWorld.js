import { Rng } from "../../../../core/Rng.js";
import { FIELD, TIME, QUARTER_SEC, ROLES, PLAY } from "../../data/match.js";
import { COACH_EFFECT, cleanPlan } from "../../data/coach.js";
import { planFx, PLAN_RULES } from "../../data/plans.js";
import { fitOf, ROTATION, SQUAD } from "../../data/positions.js";
const HL = FIELD.halfLength;
const HW = FIELD.halfWidth;
const roleById = Object.fromEntries(ROLES.map((r) => [r.id, r]));
const METER_PERIOD = 1.4;
const ASSIST_CONE = { off: 0, low: 0.21, normal: 0.35, high: 0.52 };
const SWITCH_GAP = { low: 30, normal: 18, high: 10 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NO_AB = Object.freeze({});
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const inOval = (x, y, margin = 0) => (x / (HL - margin)) ** 2 + (y / (HW - margin)) ** 2 <= 1;
function intoOval(x, y, margin = 2) {
  const k = (x / (HL - margin)) ** 2 + (y / (HW - margin)) ** 2;
  if (k <= 1) return { x, y };
  const s = 1 / Math.sqrt(k);
  return { x: x * s, y: y * s };
}
function createMatch({ sides, seed = 1, plans = null, holdBreaks = false, mastery = null, execution = null, settleMult = null }) {
  if (!sides || sides.length !== 2) throw new Error("A match needs two sides");
  const rng = new Rng(`match:${seed}`);
  const gauss = () => {
    let u = 0;
    let v = 0;
    while (u === 0) u = rng.next();
    while (v === 0) v = rng.next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const teams = sides.map((s, i) => ({ index: i, id: s.id, name: s.name, short: s.short ?? s.name, colours: s.colours, goals: 0, behinds: 0, dir: i === 0 ? 1 : -1, stats: { kicks: 0, handballs: 0, marks: 0, tackles: 0, hitouts: 0, frees: 0, inside50: 0, clearances: 0, spoils: 0, pickups: 0, shots: 0, rotations: 0, contestedMarks: 0, centreClearances: 0, effective: 0, rebounds: 0, reboundScores: 0 }, qGoals: [0, 0, 0, 0], bench: [], tags: [] }));
  const players = [];
  const fxCache = [null, null];
  let lastQuarter = false;
  const STATS = ["kick", "hands", "contest", "athletic", "iq"];
  const teamDay = [gauss() * 4, gauss() * 4];
  sides.forEach((s, ti) => {
    if (s.players.length !== 18) throw new Error(`${s.name}: 18 players needed, got ${s.players.length}`);
    const roles = new Set(s.players.map((p) => p.role));
    if (roles.size !== 18 || ROLES.some((r) => !roles.has(r.id))) throw new Error(`${s.name}: every one of the 18 roles once`);
    const bench = s.bench ?? [];
    if (bench.length > SQUAD.bench) throw new Error(`${s.name}: at most ${SQUAD.bench} on the bench, got ${bench.length}`);
    const ids = [...s.players, ...bench].map((p) => p.id);
    if (new Set(ids).size !== ids.length) throw new Error(`${s.name}: a player is picked twice`);
    s.players.forEach((p, i) => players.push(makeAgent(p, ti, i, p.role)));
    teams[ti].bench = bench.map((p, i) => makeAgent(p, ti, 18 + i, null));
  });
  function makeAgent(p, ti, i, roleId) {
    const day = teamDay[ti] + gauss() * 4 + (p.form ?? 0) * 0.5;
    const abx = p.abx ?? NO_AB;
    const big = sides[ti].finals && abx.finals ? 1 + abx.finals / 100 : 1;
    const rated = Object.fromEntries(STATS.map((k) => [k, clamp(Math.round((p[k] + day) * big), 1, 99)]));
    const a = {
      ...p,
      abx,
      ...rated,
      rated,
      base: Object.fromEntries(STATS.map((k) => [k, p[k]])),
      positions: p.positions ?? null,
      team: ti,
      slot: i,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      tx: 0,
      ty: 0,
      sprint: false,
      fatigue: 0,
      thinkT: (i % 18 / 18 + ti * 0.5 / 18) * TIME.thinkEvery,
      stun: 0,
      tackleCd: 0,
      pickupCd: 0,
      holdT: 0,
      ran: 0,
      setShot: 0,
      // seconds left before a set shot / free kick is taken (0 = playing on)
      opponent: null,
      // direct opponent (defenders and forwards)
      stats: { kicks: 0, handballs: 0, marks: 0, tackles: 0, hitouts: 0, goals: 0, behinds: 0, spoils: 0, pickups: 0, frees: 0, bounces: 0, clearances: 0 }
      // clearances: Milestone 26
    };
    if (roleId) assignRole(a, roleId);
    else a.role = null;
    return a;
  }
  function setStats(a) {
    for (const k of STATS) {
      const q4 = lastQuarter && a.abx?.q4 && (k === "athletic" || k === "iq") ? 1 + a.abx.q4 / 100 : 1;
      a[k] = clamp(Math.round((a.rated[k] + a.penalty) * q4), 1, 99);
    }
  }
  function assignRole(a, roleId) {
    const role = roleById[roleId];
    a.role = roleId;
    a.line = role.line;
    a.pull = role.pull;
    a.ruck = !!role.ruck;
    a.home = { x: role.x, y: role.y };
    const f = fitOf(a.positions, roleId);
    a.penalty = f.penalty < 0 && a.abx?.everywhere ? Math.round(f.penalty * a.abx.everywhere) : f.penalty;
    a.fitKind = f.kind;
    setStats(a);
  }
  const teamAb = [0, 1].map((t) => {
    const out = { composure: 1, clearance: 0 };
    for (const p of players) if (p.team === t && p.abx.team) {
      if (p.abx.team.composure) out.composure = Math.min(out.composure, p.abx.team.composure);
      if (p.abx.team.clearance) out.clearance = Math.max(out.clearance, p.abx.team.clearance);
    }
    return out;
  });
  for (const p of players) {
    if (p.line === "mid") continue;
    const opp = players.filter((q) => q.team !== p.team && q.line === (p.line === "def" ? "fwd" : "def"));
    let best = null;
    let bd = 1e9;
    for (const q of opp) {
      const d = dist(-p.home.x, -p.home.y, q.home.x, q.home.y) + (q.opponent ? 1e3 : 0);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    if (best && !best.opponent) {
      p.opponent = best;
      best.opponent = p;
    }
  }
  const ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, state: "dead", holder: null, kind: null, from: null, to: null, t: 0, T: 0, apex: 0, by: null, team: null, touched: false, chasers: [] };
  const m = {
    teams,
    players,
    ball,
    rng,
    quarter: 1,
    qTime: 0,
    worstDown: [0, 0],
    // Milestone 25: the most each side trailed by
    afterSiren: null,
    // Milestone 25: the side that won it with a score after the final siren
    chain: null,
    // Milestone 26: the side on a rebound-50 chain (until the other side wins it or someone scores)
    pendingDisp: null,
    // Milestone 26: the last disposal, until someone gets it
    time: 0,
    // match seconds played (clock running)
    phase: "stoppage",
    // play | stoppage | goalReset | kickIn | break | full
    phaseT: 0,
    stoppage: null,
    // { x, y, kind: 'centre' | 'ballUp' | 'throwIn' }
    possession: 0,
    // team with (or last with) the ball
    lastTouch: 0,
    events: [],
    eventNo: 0,
    // events logged so far (the list keeps the last 600)
    // Coach mode (Milestone 5): each side's match plan (data/coach.js); the screen changes the player's with setPlan
    plans: [cleanPlan(plans?.[0]), cleanPlan(plans?.[1])],
    // Milestone 17: game plan mastery and the knobs each side plays with (data/plans.js planFx)
    mastery: [mastery?.[0] ?? null, mastery?.[1] ?? null],
    execution: [execution?.[0] ?? 1, execution?.[1] ?? 1],
    // Milestone 19: kept for the record (an opponent's counter lowers team 0's)
    settleUntil: [0, 0],
    // a plan switched to mid-match settles in (works at 80%) until this match second (none at 4★)
    wonAt: [-99, -99],
    // when each side last won the ball back (Counter Punch's rebound)
    starsOf(t, id = m.plans[t].plan) {
      const map = m.mastery[t];
      return map ? map[id] ?? 0 : 1;
    },
    fx(t) {
      const p = m.plans[t];
      const settling = m.time < m.settleUntil[t];
      const c = fxCache[t];
      if (c && c.plan === p.plan && c.adv === p.adv && c.settling === settling) return c.fx;
      fxCache[t] = { plan: p.plan, adv: p.adv, settling, fx: planFx(p.plan, { adv: p.adv === "on", stars: m.starsOf(t, p.plan), settling, execution: execution?.[t] ?? 1 }) };
      return fxCache[t].fx;
    },
    setPlan(t, patch) {
      const before = m.plans[t].plan;
      m.plans[t] = cleanPlan({ ...m.plans[t], ...patch });
      if (m.plans[t].plan !== before && m.time > 0 && m.starsOf(t) < 4) m.settleUntil[t] = m.time + PLAN_RULES.settleSec * (settleMult?.[t] ?? 1);
      log("plan", { team: t, ...m.plans[t] });
      return m.plans[t];
    },
    // quarter breaks wait for resumeBreak() when holdBreaks is on (the match screen's Quarter Break card)
    holdBreaks,
    breakGo: true,
    resumeBreak() {
      m.breakGo = true;
      m.phaseT = Math.min(m.phaseT, 0.4);
    },
    quarterScores: [],
    // [ours, theirs] at each siren
    inRange: (p, f = 1) => inRange(p, f),
    // Milestone 6: the bench and matchups
    interchange: (t, out, inn) => interchange(t, out, inn),
    setTag,
    tagOf: (p) => tagOf(p),
    lastChange: 0,
    // match seconds since the ball last changed state (stuck check)
    longestDead: 0,
    elapsed: 0,
    // all match seconds stepped (incl. stopped clock)
    get done() {
      return m.phase === "full";
    },
    score: (t) => teams[t].goals * 6 + teams[t].behinds,
    scoreText: (t) => `${teams[t].goals}.${teams[t].behinds} (${teams[t].goals * 6 + teams[t].behinds})`,
    // the clock as shown: quarter and mm:ss of a 20-minute quarter
    get clockText() {
      const shown = Math.min(m.qTime, QUARTER_SEC) / QUARTER_SEC * TIME.shownMinutes * 60;
      return `Q${m.quarter} ${String(Math.floor(shown / 60)).padStart(2, "0")}:${String(Math.floor(shown % 60)).padStart(2, "0")}`;
    },
    step,
    result,
    log,
    user: { active: false, team: 0, player: null, move: { x: 0, y: 0 }, sprint: false, kickHold: null, contestT: -99, meterT: 0, switchCd: 0, assist: "normal", autoSwitch: "normal", setShotAssist: false, lastKick: null },
    setPlay,
    control: null,
    meterValue: () => Math.sin(m.user.meterT * Math.PI * 2 / METER_PERIOD),
    meterWindow: () => meterWindow(),
    // Put the ball in a player's hands at a spot (tests; Key Moments set up their scene with it, Milestone 5).
    giveTo(p, { x = p.x, y = p.y, setShot = 0 } = {}) {
      p.x = x;
      p.y = y;
      p.vx = p.vy = 0;
      m.stoppage = null;
      giveBall(p, { setShot });
      if (setShot > 0) p.wasSet = true;
    },
    // The goal end a team kicks to now (+1 / −1 along x).
    dirOf: (t) => teams[t].dir
  };
  function log(kind, data = {}) {
    m.eventNo++;
    m.events.push({ t: m.time, q: m.quarter, kind, ...data });
    if (kind === "goal" || kind === "behind") scored(data.team, kind === "goal" ? 6 : 1);
    if (m.events.length > 600) m.events.splice(0, m.events.length - 600);
  }
  const world = (p, rx, ry) => ({ x: rx * teams[p.team].dir, y: ry * teams[p.team].dir });
  const goalOf = (t) => ({ x: teams[t].dir * HL, y: 0 });
  const speedOf = (p) => (PLAY.runSpeed + p.athletic * PLAY.runSpeedPerAth) * (1 - p.fatigue * 3e-3) * (ball.holder === p ? PLAY.carrySpeed : 1) * (p.stun > 0 ? 0.35 : 1);
  const bounceSpot = (p) => m.plans[p.team].ruck === "extra" && p.role === "HFFL" ? world(p, 13, -11) : world(p, p.home.x, p.home.y);
  function placeForBounce() {
    for (const p of players) {
      const w = bounceSpot(p);
      p.x = w.x;
      p.y = w.y;
      p.vx = p.vy = 0;
      p.setShot = 0;
      p.holdT = 0;
    }
  }
  function startStoppage(kind, x, y) {
    const pt = kind === "centre" ? { x: 0, y: 0 } : intoOval(x, y, kind === "throwIn" ? 5 : 3);
    m.stoppage = { kind, x: pt.x, y: pt.y };
    m.phase = "stoppage";
    m.phaseT = kind === "centre" ? 0.8 : TIME.stoppageSetSec;
    ball.state = "dead";
    ball.holder = null;
    ball.x = pt.x;
    ball.y = pt.y;
    ball.z = 0;
    touchChange();
    if (kind !== "centre") log(kind, { x: pt.x, y: pt.y });
  }
  function ruckContest() {
    const s = m.stoppage;
    const pickRuck = (t) => {
      const team = players.filter((p) => p.team === t);
      const r = team.find((p) => p.ruck && dist(p.x, p.y, s.x, s.y) < 14);
      if (r) return r;
      return team.reduce((a2, b2) => dist(a2.x, a2.y, s.x, s.y) <= dist(b2.x, b2.y, s.x, s.y) ? a2 : b2);
    };
    const a = pickRuck(0);
    const b = pickRuck(1);
    const rk = (p) => (p.abx.ruck ?? 0) + (s.kind === "centre" ? p.abx.centre ?? 0 : 0);
    const sa = a.contest * 0.6 + a.athletic * 0.4 + rng.range(-30, 30) + timingBonus(a) + m.fx(a.team).ruck + rk(a);
    const sb = b.contest * 0.6 + b.athletic * 0.4 + rng.range(-30, 30) + timingBonus(b) + m.fx(b.team).ruck + rk(b);
    const god = s.kind === "centre" ? [a, b].find((p) => p.abx.tapGod && p.tapQ !== m.quarter && Math.abs(sa - sb) < 30) : null;
    if (god) god.tapQ = m.quarter;
    const w = god ?? (sa >= sb ? a : b);
    w.stats.hitouts++;
    teams[w.team].stats.hitouts++;
    const mates = players.filter((p) => p.team === w.team && p !== w && dist(p.x, p.y, s.x, s.y) < 18);
    let tx = s.x + teams[w.team].dir * 5;
    let ty = s.y;
    if (mates.length) {
      const q = mates.reduce((u, v) => dist(u.x, u.y, s.x, s.y) <= dist(v.x, v.y, s.x, s.y) ? u : v);
      tx = q.x;
      ty = q.y;
    }
    const d = Math.max(1, dist(s.x, s.y, tx, ty));
    const sp = 5 + rng.range(-1, 2);
    ball.state = "ground";
    ball.x = s.x;
    ball.y = s.y;
    ball.z = 0.5;
    ball.vx = (tx - s.x) / d * sp + gauss() * 1.5;
    ball.vy = (ty - s.y) / d * sp + gauss() * 1.5;
    ball.by = w;
    ball.team = w.team;
    m.lastTouch = w.team;
    m.possession = w.team;
    m.phase = "play";
    m.stoppage = null;
    m.clearanceFrom = { team: w.team, t: m.time, centre: s.kind === "centre" };
    if (m.chain && m.chain.team !== w.team) m.chain = null;
    touchChange();
    log("hitout", { team: w.team, player: w.id });
  }
  function giveBall(p, { setShot = 0, why = null } = {}) {
    ball.state = "held";
    ball.holder = p;
    ball.x = p.x;
    ball.y = p.y;
    ball.z = 1;
    ball.team = p.team;
    p.holdT = 0;
    p.ran = 0;
    p.setShot = setShot;
    if (m.possession !== p.team) m.wonAt[p.team] = m.time;
    m.possession = p.team;
    m.lastTouch = p.team;
    m.phase = "play";
    touchChange();
    if (m.user.active && p.team === m.user.team && m.user.player !== p) switchTo(p);
    if (m.clearanceFrom && m.time - m.clearanceFrom.t < 6 && p.team === m.clearanceFrom.team) {
      teams[p.team].stats.clearances++;
      p.stats.clearances++;
      if (m.clearanceFrom.centre) teams[p.team].stats.centreClearances++;
    }
    m.clearanceFrom = null;
    if (m.pendingDisp && m.pendingDisp.team === p.team && m.pendingDisp.by !== p) teams[p.team].stats.effective++;
    m.pendingDisp = null;
    if (m.chain && m.chain.team !== p.team) m.chain = null;
    const own = goalOf(1 - p.team);
    if (!m.chain && dist(p.x, p.y, own.x, own.y) <= FIELD.fifty) {
      teams[p.team].stats.rebounds++;
      m.chain = { team: p.team };
    }
    if (why) log(why, { team: p.team, player: p.id });
  }
  function touchChange() {
    m.longestDead = Math.max(m.longestDead, m.lastChange);
    m.lastChange = 0;
  }
  function pressureOn(p) {
    let best = 1e9;
    for (const q of players) if (q.team !== p.team) best = Math.min(best, dist(p.x, p.y, q.x, q.y));
    return best;
  }
  const pressK = (p) => (p.abx.pressErr ?? 1) * teamAb[p.team].composure;
  function kickK(p, pressured) {
    let k = p.abx.kickErr ?? 1;
    if (!pressured) k *= p.abx.calmErr ?? 1;
    if (p.x * teams[p.team].dir < 0) {
      k *= p.abx.defKick ?? 1;
      if (p.abx.rebound1 && p.reboundQ !== m.quarter) {
        p.reboundQ = m.quarter;
        k *= p.abx.rebound1;
      }
    }
    return k;
  }
  function chainK(p) {
    if (!p.chainNext) return 1;
    p.chainNext = false;
    return p.abx.chain ?? 1;
  }
  function launch(p, tx, ty, kind, { shot = false } = {}) {
    const pressured = pressureOn(p) < PLAY.pressureRadius;
    let d = dist(p.x, p.y, tx, ty);
    if (kind === "handball") {
      const err = (0.4 + d * (0.08 - p.hands * 6e-4) * (pressured ? 1 + 0.5 * pressK(p) : 1)) * m.fx(p.team).handErr * (p.abx.handErr ?? 1) * chainK(p);
      tx += gauss() * err;
      ty += gauss() * err;
      d = dist(p.x, p.y, tx, ty);
      ball.T = 0.1 + d / PLAY.handballSpeed;
      ball.apex = 1.4;
      p.stats.handballs++;
      teams[p.team].stats.handballs++;
    } else {
      const maxK = PLAY.kickMaxBase + p.kick * ((PLAY.kickMax - PLAY.kickMaxBase) / 100) - p.fatigue * 0.08;
      if (!shot) {
        const err = (1 + d * (0.085 - p.kick * 6e-4) * (pressured ? 1 + 0.6 * pressK(p) : 1) + p.fatigue * 0.02) * m.fx(p.team).kickErr * kickK(p, pressured) * chainK(p);
        tx += gauss() * err;
        ty += gauss() * err;
        d = dist(p.x, p.y, tx, ty);
      }
      if (d > maxK) {
        const k = maxK * (0.92 + rng.next() * 0.08) / d;
        tx = p.x + (tx - p.x) * k;
        ty = p.y + (ty - p.y) * k;
        d = dist(p.x, p.y, tx, ty);
      }
      ball.T = 0.35 + d / 31;
      ball.apex = Math.min(18, 2 + d * 0.22);
      p.stats.kicks++;
      teams[p.team].stats.kicks++;
      const g = goalOf(p.team);
      if (dist(p.x, p.y, g.x, g.y) > FIELD.fifty && dist(tx, ty, g.x, g.y) <= FIELD.fifty) teams[p.team].stats.inside50++;
    }
    m.pendingDisp = shot ? null : { team: p.team, by: p };
    ball.state = "air";
    ball.kind = shot ? "shot" : kind;
    ball.holder = null;
    ball.from = { x: p.x, y: p.y };
    ball.to = { x: tx, y: ty };
    ball.x = p.x;
    ball.y = p.y;
    ball.z = 1;
    ball.t = 0;
    ball.by = p;
    ball.team = p.team;
    ball.touched = false;
    ball.crossed = false;
    m.lastTouch = p.team;
    m.possession = p.team;
    p.holdT = 0;
    p.setShot = 0;
    touchChange();
    assignChasers(true);
  }
  function shoot(p, timing = 1, manual = false) {
    const g = goalOf(p.team);
    const d = dist(p.x, p.y, g.x, g.y);
    const angle = Math.atan2(Math.abs(p.y), Math.max(0.1, HL - p.x * teams[p.team].dir));
    const pressured = pressureOn(p) < PLAY.pressureRadius;
    const set = p.setShot > 0 || p.wasSet;
    const sd = 0.85 + d * 0.1 * (1.35 - p.kick / 100 * 0.95) + angle * 3.2 + (pressured ? 1.6 : 0) - (set ? p.kick / 100 * 0.9 - 0.15 : 0) - p.iq * 6e-3 + p.fatigue * 0.02;
    const hard = d > 40 || angle > 0.6;
    const abSd = (set ? p.abx.setSd ?? 1 : p.abx.snapSd ?? 1) * (hard ? p.abx.hardShot ?? 1 : 1);
    const miss = gauss() * Math.max(0.6, sd * abSd) * timing;
    const ax = g.x - p.x;
    const ay = g.y - p.y;
    const len = Math.hypot(ax, ay) || 1;
    const nx = -ay / len;
    const ny = ax / len;
    const tx = g.x + ax / len * 8 + nx * miss;
    const ty = g.y + ay / len * 8 + ny * miss;
    teams[p.team].stats.shots++;
    p.wasSet = false;
    launch(p, tx, ty, "kick", { shot: true });
    log("shot", { team: p.team, player: p.id, d: Math.round(d), set, manual });
  }
  function assignChasers() {
    let px = ball.x;
    let py = ball.y;
    if (ball.state === "air") {
      px = ball.to.x;
      py = ball.to.y;
    } else if (ball.state === "ground") {
      px = ball.x + ball.vx * 0.5;
      py = ball.y + ball.vy * 0.5;
    }
    const out = [];
    for (let t = 0; t < 2; t++) {
      const list = players.filter((p) => p.team === t && p !== ball.by).map((p) => ({ p, d: dist(p.x, p.y, px, py) }));
      list.sort((a, b) => a.d - b.d);
      const n = ball.state === "air" && ball.kind === "handball" ? 1 : 2;
      for (const e of list.slice(0, n)) out.push(e.p);
    }
    ball.chasers = out;
    ball.chaseAt = { x: px, y: py };
  }
  function zoneSpot(p) {
    const dir = teams[p.team].dir;
    const w = world(p, p.home.x, p.home.y);
    const bx = ball.x;
    const by = ball.y;
    const ours = m.possession === p.team;
    let x = w.x + (bx - w.x) * p.pull + (ours ? 9 : -9) * dir;
    let y = w.y + (by - w.y) * p.pull * 0.8;
    const tag = tagOf(p);
    if (tag && !ours) return intoOval(tag.x - dir * 1.5, tag.y, 3);
    if (tag) return intoOval((x + tag.x) / 2, (y + tag.y) / 2, 4);
    if (p.line === "def" && p.opponent && !ours) {
      const o = p.opponent;
      x = (x + o.x - dir * 2.5) / 2;
      y = (y + o.y) / 2;
    }
    if (p.role === "WL" && !ours && (m.plans[p.team].spare === "on" || m.fx(p.team).spare)) {
      x = -dir * (HL - 36);
      y = by * 0.35;
    }
    if (p.line === "fwd" && p.opponent && ours) {
      const o = p.opponent;
      const away = Math.hypot(p.x - o.x, p.y - o.y) || 1;
      x += (p.x - o.x) / away * 3;
      y += (p.y - o.y) / away * 3;
    }
    return intoOval(x, y, 4);
  }
  function think(p) {
    if (p.stun > 0) return;
    if (isUser(p)) return;
    if (ball.holder === p) return carrierThink(p);
    p.sprint = false;
    if (m.phase === "stoppage") {
      const s = m.stoppage;
      const near = players.filter((q) => q.team === p.team).sort((a, b) => dist(a.x, a.y, s.x, s.y) - dist(b.x, b.y, s.x, s.y)).indexOf(p);
      const extra = m.plans[p.team].ruck === "extra";
      if (m.stoppage.kind === "centre") {
        const w = bounceSpot(p);
        p.tx = w.x;
        p.ty = w.y;
      } else if (p.ruck || near < (extra ? 4 : 3)) {
        const a = p.slot * 2.4 % (Math.PI * 2);
        p.tx = s.x + Math.cos(a) * (p.ruck ? 1 : 3.5);
        p.ty = s.y + Math.sin(a) * (p.ruck ? 1 : 3.5);
        p.sprint = true;
      } else {
        const z2 = zoneSpot(p);
        p.tx = z2.x;
        p.ty = z2.y;
      }
      return;
    }
    if (m.phase === "goalReset" || m.phase === "break") {
      const w = world(p, p.home.x, p.home.y);
      p.tx = w.x;
      p.ty = w.y;
      return;
    }
    const holder = ball.holder;
    if (holder && holder.setShot > 0) {
      const onMark = players.filter((q) => q.team !== holder.team).reduce((a, b) => dist(a.x, a.y, holder.x, holder.y) <= dist(b.x, b.y, holder.x, holder.y) ? a : b);
      if (p === onMark) {
        const g = goalOf(holder.team);
        const d = dist(holder.x, holder.y, g.x, g.y) || 1;
        p.tx = holder.x + (holder.x - g.x) / d * -1.5;
        p.ty = holder.y + (holder.y - g.y) / d * -1.5;
        return;
      }
      const z2 = zoneSpot(p);
      p.tx = z2.x;
      p.ty = z2.y;
      return;
    }
    if (ball.chasers.includes(p) && ball.state !== "held") {
      p.tx = ball.chaseAt.x;
      p.ty = ball.chaseAt.y;
      p.sprint = true;
      return;
    }
    if (holder && holder.team !== p.team) {
      const near = players.filter((q) => q.team === p.team).sort((a, b) => dist(a.x, a.y, holder.x, holder.y) - dist(b.x, b.y, holder.x, holder.y));
      if (near.indexOf(p) < COACH_EFFECT.pressure[m.plans[p.team].pressure].hunters + m.fx(p.team).hunters) {
        p.tx = holder.x + holder.vx * 0.3;
        p.ty = holder.y + holder.vy * 0.3;
        p.sprint = true;
        return;
      }
    }
    if (holder && holder.team === p.team && p.line !== "def") {
      const dir = teams[p.team].dir;
      const ahead = (p.x - holder.x) * dir;
      const d = dist(p.x, p.y, holder.x, holder.y);
      if (ahead > 8 && d < 60 && rng.next() < 0.35 + p.iq * 3e-3) {
        p.tx = p.x + (holder.x - p.x) / d * 10;
        p.ty = p.y + (holder.y - p.y) / d * 10;
        p.sprint = true;
        return;
      }
    }
    const z = zoneSpot(p);
    p.tx = z.x;
    p.ty = z.y;
  }
  function inRange(p, factor = 1) {
    const g = goalOf(p.team);
    const d = dist(p.x, p.y, g.x, g.y);
    const angle = Math.atan2(Math.abs(p.y), Math.max(0.1, HL - p.x * teams[p.team].dir));
    const range = (PLAY.shotRangeBase + p.kick * PLAY.shotRangePerKick) * factor;
    return d < range && angle < (factor >= 1 ? 1 : 0.8);
  }
  function carrierThink(p) {
    const dir = teams[p.team].dir;
    const F = m.fx(p.team);
    const T = COACH_EFFECT.tempo[m.plans[p.team].tempo === "steady" && F.tempo ? F.tempo : m.plans[p.team].tempo];
    if (p.setShot > 0) {
      p.tx = p.x;
      p.ty = p.y;
      return;
    }
    const press = pressureOn(p);
    const pressured = press < PLAY.pressureRadius;
    if (inRange(p, pressured ? 0.8 : 1)) return shoot(p);
    let bestK = null;
    let bestH = null;
    const maxK = PLAY.kickMaxBase + p.kick * ((PLAY.kickMax - PLAY.kickMaxBase) / 100);
    for (const q of players) {
      if (q.team !== p.team || q === p) continue;
      const lx = q.x + q.vx * 0.7;
      const ly = q.y + q.vy * 0.7;
      const d = dist(p.x, p.y, lx, ly);
      const progress = (lx - p.x) * dir;
      let open = 1e9;
      for (const o of players) if (o.team !== p.team) open = Math.min(open, dist(o.x, o.y, lx, ly));
      const g = goalOf(p.team);
      const toGoal = dist(lx, ly, g.x, g.y);
      if (d >= 3 && d <= PLAY.handballMax * 0.85 && open > 2.5 && progress > -6) {
        const v = progress * 0.3 + Math.min(open, 8) * 2 + 4;
        if (!bestH || v > bestH.v) bestH = { q, x: lx, y: ly, v };
      }
      if (d >= PLAY.kickMin && d <= maxK && progress > -8 && inOval(lx, ly, 3)) {
        const v = progress * 0.8 + Math.min(open, 10) * 2.4 - Math.max(0, d - 45) * 0.6 + (toGoal < FIELD.fifty ? 10 : 0) + (q.line === "fwd" ? 3 : 0) + rng.range(-4, 4);
        if (!bestK || v > bestK.v) bestK = { q, x: lx, y: ly, v };
      }
    }
    const canRun = !pressured && p.holdT < PLAY.maxRun * T.runMore * F.runMore * (0.6 + p.athletic / 250);
    if (pressured) {
      if (bestH && (bestH.v > 10 || !bestK || rng.next() < T.handballUnderPressure)) return launch(p, bestH.x, bestH.y, "handball");
      if (bestK) return launch(p, bestK.x, bestK.y, "kick");
      if (p.x * dir < 0) {
        const side = Math.sign(p.y) || (rng.next() < 0.5 ? -1 : 1);
        const t = intoOval(p.x + dir * 35, side * HW, 4);
        return launch(p, t.x, t.y, "kick");
      }
      return launch(p, p.x + dir * 40, p.y * 0.6 + rng.range(-10, 10), "kick");
    }
    const bar = 26 + T.kickBar + F.kickBar - (m.time - m.wonAt[p.team] < 8 ? F.rebound : 0);
    if (bestK && bestK.v > bar - p.iq * 0.08 && (!canRun || rng.next() < T.kickNotRun)) return launch(p, bestK.x, bestK.y, "kick");
    if (canRun) {
      const t = intoOval(p.x + dir * 18, p.y * 0.75, 6);
      p.tx = t.x;
      p.ty = t.y;
      p.sprint = true;
      return;
    }
    if (bestK) return launch(p, bestK.x, bestK.y, "kick");
    if (bestH) return launch(p, bestH.x, bestH.y, "handball");
    return launch(p, p.x + dir * 45, p.y * 0.5, "kick");
  }
  function landAir() {
    const lx = ball.to.x;
    const ly = ball.to.y;
    const kicker = ball.by;
    if (!inOval(lx, ly)) {
      const pt = intoOval(lx, ly, 3);
      if (ball.kind === "handball" || ball.touched) return startStoppage("throwIn", pt.x, pt.y);
      const opp = players.filter((q) => q.team !== kicker.team).reduce((a, b) => dist(a.x, a.y, pt.x, pt.y) <= dist(b.x, b.y, pt.x, pt.y) ? a : b);
      opp.x = pt.x;
      opp.y = pt.y;
      opp.stats.frees++;
      teams[opp.team].stats.frees++;
      return giveBall(opp, { setShot: TIME.setShotSec, why: "outOnFull" });
    }
    const near = players.filter((p) => p.stun <= 0 && dist(p.x, p.y, lx, ly) <= PLAY.markRadius && p !== kicker);
    if (ball.kind === "handball") {
      if (!near.length) return loose(lx, ly, ball.to.x - ball.from.x, ball.to.y - ball.from.y, 2);
      const c = near.reduce((a, b) => dist(a.x, a.y, lx, ly) <= dist(b.x, b.y, lx, ly) ? a : b);
      if (c.team === kicker.team || rng.next() < 0.5) return giveBall(c);
      return loose(lx, ly, 0, 0, 3);
    }
    if (!near.length) return loose(lx, ly, ball.to.x - ball.from.x, ball.to.y - ball.from.y, 7 + rng.range(0, 3));
    const abMark = (p) => (p.abx.mark ?? 0) + (p.team === kicker.team ? p.abx.lead ?? 0 : p.abx.intercept ?? 0) - (p.opponent && near.includes(p.opponent) ? p.opponent.abx.oppMark ?? 0 : 0);
    const score = () => near.map((p) => ({ p, s: p.contest * 0.45 + p.athletic * 0.25 + p.iq * 0.3 + rng.range(-35, 35) - dist(p.x, p.y, lx, ly) * 8 + timingBonus(p) + m.fx(p.team).mark + (p.team !== kicker.team ? m.fx(p.team).intercept : 0) + abMark(p) }));
    let scored2 = score();
    scored2.sort((a, b) => b.s - a.s);
    const np = scored2[0].p.team === kicker.team ? near.find((p) => p.team !== kicker.team && p.abx.reroll && p.rerollQ !== m.quarter) : null;
    if (np) {
      np.rerollQ = m.quarter;
      scored2 = score();
      scored2.sort((a, b) => b.s - a.s);
    }
    const w = scored2[0].p;
    const rivals = near.filter((p) => p.team !== w.team);
    if (rivals.length) {
      const d = rivals.reduce((a, b) => a.contest >= b.contest ? a : b);
      const spoilP = (0.33 + (d.contest - 50) * 6e-3 - (w.contest - 50) * 3e-3) * (d.abx.spoil ?? 1);
      if (rng.next() < spoilP) {
        d.stats.spoils++;
        teams[d.team].stats.spoils++;
        m.lastTouch = d.team;
        log("spoil", { team: d.team, player: d.id });
        return loose(lx, ly, rng.range(-0.6, 0.6), Math.sign(ly) || 1, 8 + rng.range(0, 5));
      }
    }
    const markP = clamp(0.66 + (scored2[0].s / 100 - 0.5) * 0.45 - rivals.length * 0.14 + (w.team !== kicker.team ? -0.08 : 0), 0.12, 0.95);
    if (rng.next() < markP) {
      w.stats.marks++;
      teams[w.team].stats.marks++;
      if (rivals.length) teams[w.team].stats.contestedMarks++;
      w.x = lx;
      w.y = ly;
      const playOn = !inRange(w) && rng.next() < 0.25 + w.iq * 3e-3;
      w.wasSet = !playOn;
      if (w.team !== kicker.team && w.abx.chain) w.chainNext = true;
      return giveBall(w, { setShot: playOn ? 0 : TIME.setShotSec * (0.8 + rng.next() * 0.4), why: "mark" });
    }
    return loose(lx, ly, rng.range(-1, 1), rng.range(-1, 1), 3 + rng.range(0, 3));
  }
  function loose(x, y, dx, dy, speed) {
    const d = Math.hypot(dx, dy) || 1;
    const a = Math.atan2(dy, dx) + gauss() * 0.5;
    ball.state = "ground";
    ball.holder = null;
    ball.x = x;
    ball.y = y;
    ball.z = 0.3;
    ball.vx = Math.cos(a) * speed * (d > 0 ? 1 : 0);
    ball.vy = Math.sin(a) * speed * (d > 0 ? 1 : 0);
    touchChange();
    assignChasers();
  }
  function scoreCheck(x, y, inAir) {
    if (Math.abs(y) > FIELD.behindHalf || Math.abs(x) < HL - 6) return false;
    const end = Math.sign(x);
    const att = teams[0].dir === end ? 0 : 1;
    const kicker = ball.by;
    const between = Math.abs(y) <= FIELD.goalHalf;
    let goal = false;
    if (between) {
      goal = !ball.touched && m.lastTouch === att && (inAir ? ball.kind !== "handball" : true);
    }
    const team = teams[att];
    const scorer = kicker && kicker.team === att ? kicker : null;
    if (goal) {
      team.goals++;
      if (scorer) scorer.stats.goals++;
      log("goal", { team: att, player: scorer?.id ?? null });
      m.phase = "goalReset";
      m.phaseT = TIME.goalResetSec;
      ball.state = "dead";
      ball.holder = null;
      ball.x = x;
      ball.y = y;
      touchChange();
    } else {
      team.behinds++;
      if (scorer && kicker.team === att) scorer.stats.behinds++;
      log("behind", { team: att, player: scorer?.id ?? null, rushed: m.lastTouch !== att });
      const def = 1 - att;
      const fb = players.find((p) => p.team === def && p.role === "FB");
      fb.x = end * (HL - FIELD.goalSquare + 1);
      fb.y = 0;
      giveBall(fb, { setShot: TIME.kickInSec });
      m.phase = "kickIn";
      m.phaseT = TIME.kickInSec;
    }
    return true;
  }
  let chaseT = 0;
  function step(dt) {
    if (m.phase === "full" || !(dt > 0)) return;
    m.elapsed += dt;
    m.lastChange += dt;
    if (m.phase === "break") {
      m.phaseT -= dt;
      movePlayers(dt, 3);
      if (m.phaseT <= 0 && m.breakGo) {
        m.quarter++;
        m.qTime = 0;
        if (m.quarter === TIME.quarters) {
          lastQuarter = true;
          for (const p of players) if (p.abx.q4 && p.role) setStats(p);
        }
        for (const t of teams) t.dir = -t.dir;
        placeForBounce();
        startStoppage("centre", 0, 0);
      }
      return;
    }
    const running = m.phase !== "goalReset";
    if (running) {
      m.time += dt;
      m.qTime += dt;
    }
    if (m.qTime >= QUARTER_SEC && ball.state !== "air" && !(ball.holder && ball.holder.setShot > 0) && m.phase !== "goalReset") {
      log("siren", { quarter: m.quarter });
      m.quarterScores.push([m.score(0), m.score(1)]);
      for (const p of [...players, ...teams[0].bench, ...teams[1].bench]) p.fatigue = Math.max(0, p.fatigue - PLAY.breakRecover);
      if (m.quarter >= TIME.quarters) {
        m.phase = "full";
        m.longestDead = Math.max(m.longestDead, m.lastChange);
        return;
      }
      m.phase = "break";
      m.phaseT = TIME.breakSec;
      m.breakGo = !m.holdBreaks;
      ball.state = "dead";
      ball.holder = null;
      return;
    }
    if (m.phase === "goalReset") {
      m.phaseT -= dt;
      movePlayers(dt, 2.2);
      if (m.phaseT <= 0) {
        placeForBounce();
        startStoppage("centre", 0, 0);
      }
      return;
    }
    if (m.phase === "stoppage") {
      m.phaseT -= dt;
      if (m.phaseT <= 0) ruckContest();
    }
    if (m.phase === "kickIn") {
      m.phaseT -= dt;
      if (m.phaseT <= 0) m.phase = "play";
    }
    if ((chaseT -= dt) <= 0) {
      chaseT = 0.1;
      if (ball.state === "ground" || ball.state === "air") assignChasers();
    }
    userUpdate(dt);
    benchUpdate(dt);
    for (const p of players) {
      p.thinkT -= dt;
      if (p.thinkT <= 0) {
        p.thinkT += TIME.thinkEvery;
        think(p);
      }
      if (isUser(p)) userSteer(p);
      if (p.stun > 0) p.stun -= dt;
      if (p.tackleCd > 0) p.tackleCd -= dt;
      if (p.pickupCd > 0) p.pickupCd -= dt;
    }
    const h = ball.holder;
    if (h) {
      h.holdT += dt;
      if (h.setShot > 0 && isUser(h)) {
        m.user.meterT += dt;
        if (m.user.meterT > 10) {
          h.setShot = 0;
          h.wasSet = true;
          carrierThink(h);
        }
      } else if (h.setShot > 0) {
        h.setShot -= dt;
        if (h.setShot <= 0) {
          h.setShot = 0;
          h.wasSet = true;
          carrierThink(h);
          if (ball.holder === h && h.wasSet && inRange(h, 1.05)) shoot(h);
        }
      }
    }
    movePlayers(dt, 1);
    updateBall(dt);
    if (ball.holder && ball.holder.setShot <= 0) tackles();
  }
  function movePlayers(dt, boost) {
    for (const p of players) {
      const max = speedOf(p) * (p.sprint ? 1 : 0.78) * boost;
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const d = Math.hypot(dx, dy);
      let wx = 0;
      let wy = 0;
      if (d > 0.3) {
        const sp2 = Math.min(max, d * 2.2);
        wx = dx / d * sp2;
        wy = dy / d * sp2;
      }
      const ax = wx - p.vx;
      const ay = wy - p.vy;
      const am = Math.hypot(ax, ay);
      const lim = PLAY.accel * dt * boost;
      if (am > lim) {
        p.vx += ax / am * lim;
        p.vy += ay / am * lim;
      } else {
        p.vx = wx;
        p.vy = wy;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const sp = Math.hypot(p.vx, p.vy);
      if (boost === 1) {
        const work = sp > 5 ? PLAY.fatiguePerSec * COACH_EFFECT.pressure[m.plans[p.team].pressure].fatigue * m.fx(p.team).fatigue * (p.abx.fatigue ?? 1) * (1.3 - p.athletic / 200) : sp < 1.5 ? -PLAY.fatigueRecover : 0;
        p.fatigue = clamp(p.fatigue + (PLAY.fatigueBase + work) * dt, 0, 100);
        if (ball.holder === p) {
          p.ran += sp * dt;
          if (p.ran >= PLAY.bounceEvery) {
            p.ran -= PLAY.bounceEvery;
            p.stats.bounces++;
          }
        }
      }
    }
    for (let i = 0; i < players.length; i++) {
      const a = players[i];
      for (let j = i + 1; j < players.length; j++) {
        const b = players[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 0.81 && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const push = (0.9 - d) * 0.5;
          a.x -= dx / d * push;
          a.y -= dy / d * push;
          b.x += dx / d * push;
          b.y += dy / d * push;
        }
      }
    }
    for (const p of players) {
      const o = intoOval(p.x, p.y, 0.5);
      p.x = o.x;
      p.y = o.y;
    }
  }
  function updateBall(dt) {
    if (ball.state === "held") {
      const h = ball.holder;
      ball.x = h.x;
      ball.y = h.y;
      ball.z = 1;
      return;
    }
    if (ball.state === "air") {
      ball.t += dt;
      const k = Math.min(1, ball.t / ball.T);
      const px = ball.x;
      const py = ball.y;
      ball.x = ball.from.x + (ball.to.x - ball.from.x) * k;
      ball.y = ball.from.y + (ball.to.y - ball.from.y) * k;
      ball.z = 1 + 4 * ball.apex * k * (1 - k);
      if (!ball.crossed && !inOval(ball.x, ball.y) && Math.abs(ball.x) > HL - 6) {
        ball.crossed = true;
        if (scoreCheck(ball.x, (py + ball.y) / 2, true)) return;
      }
      if (k >= 1) landAir();
      return;
    }
    if (ball.state === "ground") {
      const sp = Math.hypot(ball.vx, ball.vy);
      if (sp > 0) {
        const ns = Math.max(0, sp - 3 * dt);
        ball.vx *= ns / sp;
        ball.vy *= ns / sp;
      }
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z = Math.max(0, ball.z - dt);
      if (!inOval(ball.x, ball.y)) {
        if (scoreCheck(ball.x, ball.y, false)) return;
        return startStoppage("throwIn", ball.x, ball.y);
      }
      let best = null;
      let bd = PLAY.pickupRadius;
      for (const p of players) {
        if (p.pickupCd > 0 || p.stun > 0) continue;
        const d = dist(p.x, p.y, ball.x, ball.y);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      if (best) {
        const crowd = players.some((q) => q.team !== best.team && dist(q.x, q.y, ball.x, ball.y) < 2);
        const pOk = (0.55 + best.hands * 3e-3 + (crowd ? -0.1 : 0.12) + m.fx(best.team).ground + teamAb[best.team].clearance) * (best.abx.ground ?? 1);
        if (rng.next() < pOk) {
          best.stats.pickups++;
          teams[best.team].stats.pickups++;
          giveBall(best);
        } else {
          best.pickupCd = 0.35;
          m.lastTouch = best.team;
          ball.vx = rng.range(-3, 3);
          ball.vy = rng.range(-3, 3);
        }
        return;
      }
      if (m.lastChange > 6) startStoppage("ballUp", ball.x, ball.y);
    }
  }
  function tackles() {
    const h = ball.holder;
    for (const p of players) {
      if (p.team === h.team || p.tackleCd > 0 || p.stun > 0) continue;
      if (dist(p.x, p.y, h.x, h.y) > PLAY.tackleRadius) continue;
      if (isUser(p)) continue;
      return tryTackle(p, h);
    }
  }
  function tryTackle(p, h) {
    p.tackleCd = 0.8;
    const P = COACH_EFFECT.pressure[m.plans[p.team].pressure];
    if (rng.next() < (0.07 - p.iq * 4e-4) * P.illegal) {
      h.stats.frees++;
      teams[h.team].stats.frees++;
      h.wasSet = true;
      return giveBall(h, { setShot: TIME.setShotSec * 0.7, why: "free" });
    }
    const priorOpp = h.holdT > PLAY.holdBeforeTackleFree;
    const pT = clamp(0.26 + (p.contest - 50) * 5e-3 - ((h.contest + h.hands) / 2 - 50) * 3e-3 + (priorOpp ? 0.18 : 0) + P.tackle + m.fx(p.team).tackle, 0.08, 0.8);
    if (rng.next() < pT) {
      p.stats.tackles++;
      teams[p.team].stats.tackles++;
      log("tackle", { team: p.team, player: p.id });
      if (priorOpp && rng.next() < 0.55) {
        p.stats.frees++;
        teams[p.team].stats.frees++;
        return giveBall(p, { setShot: TIME.setShotSec * 0.7, why: "free" });
      }
      if (rng.next() < 0.7) {
        h.stun = 0.5;
        return loose(h.x, h.y, rng.range(-1, 1), rng.range(-1, 1), 3);
      }
      return startStoppage("ballUp", h.x, h.y);
    }
    p.stun = 0.6;
  }
  let rotT = 0;
  function benchUpdate(dt) {
    for (const t of teams) for (const b of t.bench) b.fatigue = Math.max(0, b.fatigue - ROTATION.benchRecover * dt);
    if ((rotT -= dt) > 0) return;
    rotT = ROTATION.every;
    for (let t = 0; t < 2; t++) if (m.plans[t].rotation !== "manual") autoRotate(t);
  }
  function autoRotate(t) {
    const team = teams[t];
    if (team.stats.rotations >= ROTATION.maxPerMatch) return;
    const ready = team.bench.filter((b) => b.fatigue <= ROTATION.ready);
    if (!ready.length) return;
    const mids = m.plans[t].priority === "mids";
    const at = (p) => mids && p.line === "mid" ? ROTATION.atMids : ROTATION.at;
    const tired = players.filter((p) => p.team === t && p.fatigue >= at(p) && ball.holder !== p && !(p.setShot > 0) && !isUser(p) && (m.phase !== "play" || dist(p.x, p.y, ball.x, ball.y) > ROTATION.awayFromBall));
    tired.sort((a, b) => b.fatigue - a.fatigue);
    for (const out of tired) {
      let best = null;
      let bv = -1e9;
      for (const b of ready) {
        const f = fitOf(b.positions, out.role).penalty;
        if (f < -6) continue;
        const v = f * 3 - b.fatigue * 0.3 + (b.rated.kick + b.rated.hands + b.rated.contest + b.rated.athletic + b.rated.iq) / 25;
        if (v > bv) {
          bv = v;
          best = b;
        }
      }
      if (best) return interchange(t, out, best);
    }
  }
  function interchange(t, out, inn) {
    const team = teams[t];
    const slot = players.indexOf(out);
    if (slot < 0 || out.team !== t || !team.bench.includes(inn) || players.includes(inn)) return false;
    if (ball.holder === out || out.setShot > 0) return false;
    const offFatigue = out.fatigue;
    for (const k of ["x", "y", "vx", "vy", "tx", "ty", "thinkT", "slot"]) inn[k] = out[k];
    inn.stun = 0;
    inn.tackleCd = 0;
    inn.pickupCd = 0;
    inn.holdT = 0;
    inn.setShot = 0;
    inn.sprint = false;
    assignRole(inn, out.role);
    inn.opponent = out.opponent;
    if (out.opponent) out.opponent.opponent = inn;
    out.opponent = null;
    out.sprint = false;
    out.vx = out.vy = 0;
    players[slot] = inn;
    team.bench[team.bench.indexOf(inn)] = out;
    const ci = ball.chasers.indexOf(out);
    if (ci >= 0) ball.chasers[ci] = inn;
    if (m.user.player === out) {
      m.user.player = inn;
      m.user.kickHold = null;
    }
    team.stats.rotations++;
    log("rotation", { team: t, off: out.id, on: inn.id, role: inn.role, offFatigue, onFatigue: inn.fatigue, penalty: inn.penalty, wasCarrier: false });
    return true;
  }
  function setTag(t, byId, onId) {
    const tags = teams[t].tags;
    const i = tags.findIndex((x) => x.by === byId);
    if (!onId) {
      if (i >= 0) tags.splice(i, 1);
      return true;
    }
    if (i < 0 && tags.length >= SQUAD.tags) return false;
    const j = tags.findIndex((x) => x.on === onId);
    if (j >= 0 && j !== i) tags.splice(j, 1);
    if (i >= 0) tags[tags.findIndex((x) => x.by === byId)].on = onId;
    else tags.push({ by: byId, on: onId });
    log("tag", { team: t, by: byId, on: onId });
    return true;
  }
  function tagOf(p) {
    const tg = teams[p.team].tags.find((x) => x.by === p.id);
    if (!tg) return null;
    return players.find((q) => q.id === tg.on && q.team !== p.team) ?? null;
  }
  function isUser(p) {
    return m.user.active && m.user.player === p;
  }
  function timingBonus(p) {
    return isUser(p) && m.time - m.user.contestT < 0.6 && m.time - m.user.contestT >= 0 ? 8 : 0;
  }
  function meterWindow() {
    const h = m.user.player;
    return (m.user.setShotAssist ? 0.22 : 0.12) + (h ? h.kick / 1e3 : 0);
  }
  function meterTiming() {
    const e = Math.abs(m.meterValue());
    const w = meterWindow();
    return e <= w ? 0.85 : 0.85 + (e - w) * 1;
  }
  function setPlay(on, { team = 0, assist = "normal", autoSwitch = "normal", setShotAssist = false, player = null } = {}) {
    const u = m.user;
    u.active = !!on;
    u.team = team;
    u.assist = assist;
    u.autoSwitch = autoSwitch;
    u.setShotAssist = setShotAssist;
    u.move = { x: 0, y: 0 };
    u.sprint = false;
    u.kickHold = null;
    if (on) {
      u.player = ball.holder?.team === team ? ball.holder : player && player.team === team ? player : nearestMate(team, ball.x, ball.y, null);
      u.meterT = 0;
      u.steps = 0;
    } else if (u.player && u.steps > 0) {
      u.player.thinkT = 0;
    }
    log("mode", { play: !!on });
  }
  function nearestMate(team, x, y, not) {
    let best = null;
    let bd = 1e9;
    for (const q of players) {
      if (q.team !== team || q === not) continue;
      const d = dist(q.x, q.y, x, y);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    return best;
  }
  function switchTo(q) {
    const u = m.user;
    if (!q || q === u.player) return;
    if (u.player) u.player.thinkT = 0;
    u.player = q;
    u.kickHold = null;
    u.meterT = 0;
    u.switchCd = 0.8;
  }
  function userUpdate(dt) {
    const u = m.user;
    if (!u.active) return;
    u.steps++;
    if (u.switchCd > 0) u.switchCd -= dt;
    if (u.kickHold != null) u.kickHold += dt;
    const h = ball.holder;
    if (h && h.team === u.team && h !== u.player) return switchTo(h);
    if (h === u.player) return;
    if (u.switchCd > 0 || !u.player) return;
    const at = ball.state === "air" ? ball.to : ball;
    const mine = dist(u.player.x, u.player.y, at.x, at.y);
    const q = nearestMate(u.team, at.x, at.y, null);
    if (q && q !== u.player && mine - dist(q.x, q.y, at.x, at.y) > (SWITCH_GAP[u.autoSwitch] ?? 18)) switchTo(q);
  }
  function userSteer(p) {
    const u = m.user;
    if (ball.holder === p && p.setShot > 0) {
      p.tx = p.x;
      p.ty = p.y;
      p.sprint = false;
      return;
    }
    const len = Math.hypot(u.move.x, u.move.y);
    if (len > 0.15) {
      p.tx = p.x + u.move.x / len * 12;
      p.ty = p.y + u.move.y / len * 12;
    } else {
      p.tx = p.x;
      p.ty = p.y;
    }
    p.sprint = u.sprint && len > 0.15;
  }
  function aimDir(p) {
    const u = m.user;
    const len = Math.hypot(u.move.x, u.move.y);
    if (len > 0.3) return { x: u.move.x / len, y: u.move.y / len };
    const g = goalOf(p.team);
    const d = dist(p.x, p.y, g.x, g.y) || 1;
    return { x: (g.x - p.x) / d, y: (g.y - p.y) / d };
  }
  function assistTarget(p, dir, want, maxD) {
    const cone = ASSIST_CONE[m.user.assist] ?? ASSIST_CONE.normal;
    if (!cone) return null;
    let best = null;
    for (const q of players) {
      if (q.team !== p.team || q === p) continue;
      const lx = q.x + q.vx * 0.6;
      const ly = q.y + q.vy * 0.6;
      const d = dist(p.x, p.y, lx, ly);
      if (d < 3 || d > maxD || want && (d < want * 0.55 || d > want * 1.45)) continue;
      const a = Math.abs(Math.atan2(dir.x * (ly - p.y) - dir.y * (lx - p.x), dir.x * (lx - p.x) + dir.y * (ly - p.y)));
      if (a <= cone && (!best || a < best.a)) best = { x: lx, y: ly, a, q };
    }
    return best;
  }
  function maxKickOf(p) {
    return PLAY.kickMaxBase + p.kick * ((PLAY.kickMax - PLAY.kickMaxBase) / 100) - p.fatigue * 0.08;
  }
  m.control = {
    move(x, y) {
      m.user.move = { x, y };
    },
    sprint(on) {
      m.user.sprint = !!on;
    },
    // Kick: press starts the power (or stops the set-shot meter); release kicks.
    kickDown() {
      const u = m.user;
      const p = u.player;
      if (!u.active || ball.holder !== p) return false;
      if (p.setShot > 0 && inRange(p, 1.05)) {
        const timing = meterTiming();
        u.lastKick = { kind: "setShot", timing };
        p.setShot = 0;
        p.wasSet = true;
        u.meterT = 0;
        shoot(p, timing, true);
        return true;
      }
      u.kickHold = 0;
      return true;
    },
    kickUp() {
      const u = m.user;
      const p = u.player;
      const held = u.kickHold;
      u.kickHold = null;
      if (!u.active || held == null || ball.holder !== p) return false;
      const power = Math.min(1, held / 0.9);
      const dir = aimDir(p);
      const maxK = maxKickOf(p);
      const want = PLAY.kickMin + power * (maxK - PLAY.kickMin);
      const g = goalOf(p.team);
      const toGoal = dist(p.x, p.y, g.x, g.y);
      const gd = { x: (g.x - p.x) / (toGoal || 1), y: (g.y - p.y) / (toGoal || 1) };
      const offGoal = Math.acos(clamp(dir.x * gd.x + dir.y * gd.y, -1, 1));
      p.setShot = 0;
      if (offGoal < 0.45 && toGoal <= maxK * 1.02 && want >= toGoal * 0.85) {
        const ideal = clamp((toGoal - PLAY.kickMin) / Math.max(1, maxK - PLAY.kickMin), 0, 1);
        const timing = 0.9 + Math.abs(power - ideal) * 1.2;
        u.lastKick = { kind: "shot", power, timing };
        shoot(p, timing, true);
        return true;
      }
      const t = assistTarget(p, dir, want, maxK);
      const tx = t ? t.x : p.x + dir.x * want;
      const ty = t ? t.y : p.y + dir.y * want;
      const pt = intoOval(tx, ty, 1);
      u.lastKick = { kind: "kick", power, assisted: !!t };
      launch(p, pt.x, pt.y, "kick");
      return true;
    },
    handball() {
      const u = m.user;
      const p = u.player;
      if (!u.active || ball.holder !== p) return false;
      const dir = aimDir(p);
      const t = assistTarget(p, dir, null, PLAY.handballMax) ?? (() => {
        let best = null;
        for (const q of players) {
          if (q.team !== p.team || q === p) continue;
          const d = dist(p.x, p.y, q.x, q.y);
          if (d < 2 || d > PLAY.handballMax) continue;
          const c = (dir.x * (q.x - p.x) + dir.y * (q.y - p.y)) / d;
          if (c > 0.3 && (!best || d < best.d)) best = { x: q.x, y: q.y, d };
        }
        return best;
      })();
      p.setShot = 0;
      launch(p, t ? t.x : p.x + dir.x * 7, t ? t.y : p.y + dir.y * 7, "handball");
      u.lastKick = { kind: "handball", assisted: !!t };
      return true;
    },
    // Contest: tackle a carrier in reach now; or time it for a mark / spoil / ruck hit-out (a small bonus, no more).
    contest() {
      const u = m.user;
      const p = u.player;
      if (!u.active || !p) return false;
      u.contestT = m.time;
      const h = ball.holder;
      if (h && h.team !== p.team && h.setShot <= 0 && p.tackleCd <= 0 && p.stun <= 0 && dist(p.x, p.y, h.x, h.y) <= PLAY.tackleRadius + 0.8) {
        tryTackle(p, h);
        return "tackle";
      }
      return ball.state === "air" ? "mark" : m.phase === "stoppage" ? "ruck" : "contest";
    },
    switchPlayer() {
      const u = m.user;
      if (!u.active || ball.holder === u.player) return false;
      const at = ball.state === "air" ? ball.to : ball;
      switchTo(nearestMate(u.team, at.x, at.y, u.player));
      return true;
    },
    // What the Contest button means right now (its label).
    contestLabel() {
      const p = m.user.player;
      const h = ball.holder;
      if (h && p && h.team !== p.team) return "Tackle";
      if (ball.state === "air") return "Mark";
      if (m.phase === "stoppage") return "Ruck";
      return "Contest";
    }
  };
  function scored(t, n) {
    if (n === 6) teams[t].qGoals[Math.min(3, m.quarter - 1)]++;
    if (m.chain?.team === t) teams[t].stats.reboundScores++;
    m.chain = null;
    m.pendingDisp = null;
    const a = m.score(t);
    const b = m.score(1 - t);
    m.worstDown[1 - t] = Math.max(m.worstDown[1 - t], a - b);
    if (m.quarter === 4 && m.qTime >= QUARTER_SEC && a - n <= b && a > b) m.afterSiren = t;
  }
  function result() {
    const s = [m.score(0), m.score(1)];
    return {
      worstDown: [...m.worstDown],
      afterSiren: m.afterSiren,
      scores: s,
      text: [m.scoreText(0), m.scoreText(1)],
      winner: s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : null,
      margin: Math.abs(s[0] - s[1]),
      teams: teams.map((t) => ({ name: t.name, goals: t.goals, behinds: t.behinds, stats: { ...t.stats }, qGoals: [...t.qGoals] })),
      quarterScores: m.quarterScores.map((q) => [...q]),
      // Milestone 26: the score at each break
      players: [...players, ...teams[0].bench, ...teams[1].bench].map((p) => ({ id: p.id, name: p.name, num: p.num, team: p.team, role: p.role, stats: { ...p.stats }, disposals: p.stats.kicks + p.stats.handballs }))
    };
  }
  placeForBounce();
  startStoppage("centre", 0, 0);
  log("bounce", { quarter: 1 });
  return m;
}
function playWhole(opts, { dt = 1 / 60, maxSec = 4e3 } = {}) {
  const m = createMatch(opts);
  const step = dt * TIME.timeScale;
  let guard = 0;
  while (!m.done && guard++ < maxSec / step) m.step(step);
  return m;
}
export {
  METER_PERIOD,
  createMatch,
  inOval,
  playWhole
};
