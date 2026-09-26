// Driver scorecard (Features.md §4): a simple score out of 100 that always
// says WHY. Five parts, each worth a fixed number of points; a driver loses
// points only for things we can show them. No black box, so a supervisor
// can use it in a coaching talk and a driver can't call it unfair.

export type ScoreInput = {
  // From the tracker (harsh braking, speeding, harsh acceleration). Simulated
  // in this demo: it's the behaviour score stored on the driver.
  behaviour: number; // 0–100
  trips: { onTime: boolean }[]; // finished trips in the window
  fuelAnomalies: number; // fuel incidents on their vehicle
  idleAlerts: number; // idle-too-long incidents on their vehicle
  safetyEvents: number; // accidents / critical driver reports
};

export type ScorePart = {
  key: "behaviour" | "onTime" | "fuel" | "idle" | "safety";
  max: number;
  points: number;
  // Values for the explanation text, e.g. { late: 3, total: 40 }
  facts: Record<string, number>;
};

export type DriverScore = {
  score: number;
  band: "good" | "fair" | "coach";
  parts: ScorePart[];
};

export const SCORE_WEIGHTS = { behaviour: 30, onTime: 30, fuel: 20, idle: 10, safety: 10 } as const;
export const POINTS_PER = { fuelAnomaly: 10, idleAlert: 2, safetyEvent: 5 } as const;

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));

export function scoreDriver(input: ScoreInput): DriverScore {
  const total = input.trips.length;
  const late = input.trips.filter((t) => !t.onTime).length;
  const onTimeRate = total ? (total - late) / total : 1; // no trips → nothing to hold against them

  const parts: ScorePart[] = [
    {
      key: "behaviour",
      max: SCORE_WEIGHTS.behaviour,
      points: clamp(Math.round((SCORE_WEIGHTS.behaviour * input.behaviour) / 100), SCORE_WEIGHTS.behaviour),
      facts: { value: input.behaviour },
    },
    {
      key: "onTime",
      max: SCORE_WEIGHTS.onTime,
      points: clamp(Math.round(SCORE_WEIGHTS.onTime * onTimeRate), SCORE_WEIGHTS.onTime),
      facts: { late, total, pct: Math.round(onTimeRate * 100) },
    },
    {
      key: "fuel",
      max: SCORE_WEIGHTS.fuel,
      points: clamp(SCORE_WEIGHTS.fuel - input.fuelAnomalies * POINTS_PER.fuelAnomaly, SCORE_WEIGHTS.fuel),
      facts: { count: input.fuelAnomalies },
    },
    {
      key: "idle",
      max: SCORE_WEIGHTS.idle,
      points: clamp(SCORE_WEIGHTS.idle - input.idleAlerts * POINTS_PER.idleAlert, SCORE_WEIGHTS.idle),
      facts: { count: input.idleAlerts },
    },
    {
      key: "safety",
      max: SCORE_WEIGHTS.safety,
      points: clamp(SCORE_WEIGHTS.safety - input.safetyEvents * POINTS_PER.safetyEvent, SCORE_WEIGHTS.safety),
      facts: { count: input.safetyEvents },
    },
  ];
  const score = parts.reduce((a, p) => a + p.points, 0);
  return { score, band: scoreBand(score), parts };
}

export function scoreBand(score: number): DriverScore["band"] {
  return score >= 85 ? "good" : score >= 70 ? "fair" : "coach";
}

// The part that cost the most points: the one thing to talk about first.
export function mainReason(s: DriverScore): ScorePart | null {
  const worst = [...s.parts].sort((a, b) => b.max - b.points - (a.max - a.points))[0];
  return worst && worst.max - worst.points > 0 ? worst : null;
}
