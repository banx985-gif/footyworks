import { Grid } from "../../../../core/Grid.js";
import { Agent } from "../../../../core/Agent.js";
import { GRID, STATIONS, COACH, stationById } from "../../data/grounds.js";
import { FACILITIES } from "../../data/facilities.js";
function buildGrid(stations = STATIONS, layout = null) {
  const grid = new Grid({ cols: layout?.cols ?? GRID.cols, rows: layout?.rows ?? GRID.rows, tileSize: GRID.cell });
  if (layout) layout.buildGrid(grid);
  else for (const s of stations) grid.blockRect(s.at.col, s.at.row, s.size.w, s.size.h);
  return grid;
}
function createCoach({ grid, name = "Coach", startAt = null, stations = STATIONS, cfg = COACH }) {
  const stationById2 = (id) => stations.find((s) => s.id === id) ?? null;
  const loop = cfg.loop.filter((id) => stationById2(id));
  if (!loop.length) loop.push(...COACH.loop);
  const agent = new Agent({ id: cfg.id, name, speed: cfg.speed ?? COACH.speed, width: 110, height: cfg.height ?? COACH.height });
  const first = stationById2(startAt ?? cfg.start ?? loop[0]) ?? stationById2(loop[0]);
  agent.placeAtTile(grid, first.door.col, first.door.row);
  let index = Math.max(0, loop.indexOf(first.id));
  const workSec = cfg.workSec ?? COACH.workSec;
  const coach = {
    agent,
    phase: "work",
    stop: first.id,
    workLeft: workSec,
    arrivals: 0,
    id: cfg.id,
    get name() {
      return agent.name;
    },
    // What they are doing, in the player's words.
    get doing() {
      const s = stationById2(coach.stop);
      return coach.phase === "work" ? s.work : `Walking to the ${s.name}`;
    },
    next() {
      index = (index + 1) % loop.length;
      const s = stationById2(loop[index]);
      coach.stop = s.id;
      coach.phase = "walk";
      agent.walkTo(grid, s.door.col, s.door.row, () => {
        coach.phase = "work";
        coach.workLeft = workSec;
        coach.arrivals++;
        agent.setState("working");
      });
    },
    update(dt) {
      if (coach.phase === "work") {
        coach.workLeft -= dt;
        if (coach.workLeft <= 0) coach.next();
        agent.stateTime += dt;
        return;
      }
      agent.update(dt, grid);
    }
  };
  agent.setState("working");
  return coach;
}
function insideBuilding(x, y, stations = STATIONS) {
  const c = Math.floor(x / GRID.cell);
  const r = Math.floor(y / GRID.cell);
  return stations.find((s) => c >= s.at.col && c < s.at.col + s.size.w && r >= s.at.row && r < s.at.row + s.size.h) ?? null;
}
function groundsOf(data) {
  if (!data.grounds || typeof data.grounds !== "object") data.grounds = { visited: [], menuOpened: false };
  if (!Array.isArray(data.grounds.visited)) data.grounds.visited = [];
  return data.grounds;
}
function markVisited(data, id) {
  const g = groundsOf(data);
  if (!(stationById(id) || FACILITIES.some((f) => f.id === id)) || g.visited.includes(id)) return false;
  g.visited.push(id);
  return true;
}
export {
  buildGrid,
  createCoach,
  groundsOf,
  insideBuilding,
  markVisited
};
