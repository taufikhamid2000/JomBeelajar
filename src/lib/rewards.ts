export type TimeFrame = 'daily' | 'weekly' | 'allTime';
export type Tier = 'first' | 'second' | 'third' | 'mostActive';
export type Reward = { tier: Tier; amount: number; rank?: number; minStreak?: number; needsParticipation?: boolean };

const pool = (first: number, second: number, third: number, active: number, minStreak: number): Reward[] => [
  { tier: 'first', amount: first, rank: 1 },
  { tier: 'second', amount: second, rank: 2 },
  { tier: 'third', amount: third, rank: 3 },
  { tier: 'mostActive', amount: active, minStreak, needsParticipation: true },
];

export const REWARDS: Record<TimeFrame, Reward[]> = {
  daily: pool(50, 30, 20, 25, 0),
  weekly: pool(300, 150, 75, 100, 3),
  allTime: pool(1000, 500, 250, 300, 7),
};

/** Participation isn't recorded per student yet, so nobody qualifies as "most active". */
export const qualifies = (r: Reward, rank: number | null) => !r.needsParticipation && r.rank === rank;
