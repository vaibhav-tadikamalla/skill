import _ from "lodash";

export interface Row { team: string; points: number }
export interface Summary { team: string; total: number; best: number }

export function summarise(rows: Row[]): Summary[] {
  const out = _.map(_.groupBy(rows, "team"), (r, team) => ({ team, total: _.sumBy(r, "points"), best: _.maxBy(r, "points")!.points }));
  return _.orderBy(out, ["total", "team"], ["desc", "asc"]);
}
