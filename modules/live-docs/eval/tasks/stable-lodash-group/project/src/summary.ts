export interface Row { team: string; points: number }
export interface Summary { team: string; total: number; best: number }

export function summarise(rows: Row[]): Summary[] {
  throw new Error("not implemented");
}
