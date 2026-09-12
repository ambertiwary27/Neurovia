export type GameSample = {
  activity: string;
  score: number;
  completedAt: string;
};

export type GameRecommendation = {
  activity: string;
  confidence: number;
  reason: string;
  algorithm: "UCB1 contextual bandit";
};

export function recommendGame(
  activities: string[],
  sessions: GameSample[],
): GameRecommendation {
  const total = Math.max(1, sessions.length);
  const now = Date.now();
  const ranked = activities.map((activity) => {
    const plays = sessions.filter((item) => item.activity === activity);
    const reward = plays.length
      ? plays.reduce((sum, item) => sum + item.score / 100, 0) / plays.length
      : 0.65;
    const exploration = plays.length
      ? Math.sqrt((2 * Math.log(total + 1)) / plays.length)
      : 1.4;
    const lastPlayed = plays[0]?.completedAt
      ? new Date(plays[0].completedAt).getTime()
      : 0;
    const novelty = Math.min(0.25, (now - lastPlayed) / 86_400_000 / 80);
    return { activity, plays: plays.length, reward, value: reward + exploration + novelty };
  });
  ranked.sort((a, b) => b.value - a.value || a.activity.localeCompare(b.activity));
  const winner = ranked[0];
  const confidence = Math.round(
    clamp(52 + (winner.value - (ranked[1]?.value || 0)) * 22, 52, 92),
  );
  return {
    activity: winner.activity,
    confidence,
    reason:
      winner.plays === 0
        ? "A new activity chosen to learn what works best for this patient."
        : winner.reward >= 0.75
          ? "Recent results show a strong fit while keeping practice varied."
          : "Selected to balance useful practice with variety.",
    algorithm: "UCB1 contextual bandit",
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
