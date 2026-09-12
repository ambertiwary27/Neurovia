export type TimeSeriesInput = {
  score: number;
  completedAt: string;
  activity?: string;
};

export type CognitivePoint = {
  date: string;
  score: number;
  movingAverage: number;
  sessions: number;
  memoryScore: number | null;
  attentionScore: number | null;
};

const MEMORY_GAMES = new Set([
  "Family Recognition",
  "Mahjong Memories",
  "My Day",
  "Pattern Recall",
  "Word Scramble",
]);

const average = (values: number[]) =>
  values.length
    ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
    : null;

export function buildCognitiveSeries(rows: TimeSeriesInput[]): CognitivePoint[] {
  const byDay = new Map<string, TimeSeriesInput[]>();
  [...rows].reverse().forEach((row) => {
    const date = row.completedAt.slice(0, 10);
    byDay.set(date, [...(byDay.get(date) || []), row]);
  });
  const points = [...byDay.entries()].map(([date, sessions]) => {
    const scores = sessions.map((session) => session.score);
    const categorized = sessions.filter((session) => session.activity);
    return {
      date,
      score: average(scores) || 0,
      sessions: sessions.length,
      memoryScore: average(
        categorized.filter((session) => MEMORY_GAMES.has(session.activity!)).map((session) => session.score),
      ),
      attentionScore: average(
        categorized.filter((session) => !MEMORY_GAMES.has(session.activity!)).map((session) => session.score),
      ),
    };
  });
  return points.slice(-365).map((point, index, all) => {
    const window = all.slice(Math.max(0, index - 6), index + 1);
    return {
      ...point,
      movingAverage: Math.round(
        window.reduce((sum, item) => sum + item.score, 0) / window.length,
      ),
    };
  });
}
