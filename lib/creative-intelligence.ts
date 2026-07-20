export type ContentGame =
  | "Entertainment"
  | "Education"
  | "Consumer product"
  | "Educational product"
  | "B2B / high-ticket";

export type BrickId =
  | "hook"
  | "promise"
  | "tension"
  | "structure"
  | "value"
  | "key-visuals"
  | "payoff";

export type BrickDecision = "Hold" | "Change" | "Test";

export type LegoBrickAnalysis = {
  id: BrickId;
  number: number;
  name: string;
  observation: string;
  reusableMechanism: string;
  decision: BrickDecision;
  originalGuardrail: string;
};

export type Signal = {
  id: number;
  score: number | null;
  channel: string;
  title: string;
  age: string;
  views: string;
  duration: string;
  status: "Ready" | "Analysing" | "Transcript";
  color: string;
  hook: string;
  format: "Short" | "Long-form";
  bricks: LegoBrickAnalysis[];
};

export type RetentionPoint = {
  seconds: number;
  percentage: number;
};

export type PerformanceDiagnosis = {
  label: "Click" | "Watch" | "Continue" | "Next experiment";
  state: "Strong" | "Needs attention" | "Evidence pending";
  body: string;
};

export type PerformanceVideo = {
  id: string;
  title: string;
  format: "Short" | "Long-form";
  durationSeconds: number;
  views: number | null;
  averageViewDuration: number | null;
  impressions: number | null;
  ctr: number | null;
  averageViewPercentage: number | null;
  estimatedMinutesWatched: number | null;
  baselineCtr: [number | null, number | null];
  baselineViewPercentage: [number | null, number | null];
  retention: RetentionPoint[];
  diagnoses: PerformanceDiagnosis[];
  sponsor?: { start: number; end: number; note: string };
};

export const strategyProfile = {
  audience: "Independent producers building premium, practical shows",
  emotion: "Capable, clear, and one step ahead",
  action: "Save a production idea and watch the next video",
  contentGame: "Education" as ContentGame,
};

export const defaultBricks: LegoBrickAnalysis[] = [
  { id: "hook", number: 1, name: "Hook", observation: "Visual problem, spoken diagnosis, and text all point to the same question.", reusableMechanism: "Align visual, spoken, and on-screen hooks in the opening beat.", decision: "Hold", originalGuardrail: "Create new footage, copy, and graphics." },
  { id: "promise", number: 2, name: "Promise", observation: "The opening names a useful outcome before the explanation begins.", reusableMechanism: "Make the viewer's payoff legible before adding context.", decision: "Change", originalGuardrail: "Write an original promise for your audience and offer." },
  { id: "tension", number: 3, name: "Tension", observation: "A specific diagnosis creates a curiosity gap without pretending certainty about intent.", reusableMechanism: "Name the hidden trade-off before revealing the fix.", decision: "Change", originalGuardrail: "Use a new thesis, example, and wording." },
  { id: "structure", number: 4, name: "Structure", observation: "Diagnosis → proof → rule → replayed payoff.", reusableMechanism: "Show proof before explaining the rule.", decision: "Hold", originalGuardrail: "Use a different example, sequence, and evidence." },
  { id: "value", number: 5, name: "Value", observation: "The practical rule arrives while the viewer still has a reason to apply it.", reusableMechanism: "Turn the proof into a portable decision rule.", decision: "Test", originalGuardrail: "Make the lesson materially useful in your own context." },
  { id: "key-visuals", number: 6, name: "Key visuals", observation: "The proof is shown before the explanation is complete.", reusableMechanism: "Make the claim visible, not just verbal.", decision: "Hold", originalGuardrail: "Use original A-roll, B-roll, examples, and demonstrations." },
  { id: "payoff", number: 7, name: "Payoff", observation: "The final contrast gives the opening question a concrete answer.", reusableMechanism: "Close the loop with proof that changes what the viewer sees.", decision: "Test", originalGuardrail: "Use an original payoff, not the source creator's expression." },
];

export const signals: Signal[] = [
  { id: 1, score: 12.4, channel: "The Editing Formula", title: "The cut that makes any interview feel expensive", age: "2 days ago", views: "1.8M", duration: "0:47", status: "Ready", color: "#d95f3d", hook: "Your interview looks cheap because you cut on the wrong word.", format: "Short", bricks: defaultBricks },
  { id: 2, score: 8.7, channel: "Founders, Briefly", title: "Nobody tells you this before your first product launch", age: "5 days ago", views: "642K", duration: "0:58", status: "Ready", color: "#d6a73c", hook: "Nobody tells you the launch is already over before launch day.", format: "Short", bricks: defaultBricks },
  { id: 3, score: 6.3, channel: "The Brand Room", title: "Three seconds that changed this entire campaign", age: "Yesterday", views: "388K", duration: "1:04", status: "Analysing", color: "#657a68", hook: "We changed three seconds. The campaign doubled.", format: "Short", bricks: defaultBricks },
  { id: 4, score: 4.9, channel: "Make The Work", title: "Stop writing hooks. Start building tension.", age: "8 days ago", views: "229K", duration: "0:41", status: "Transcript", color: "#54677a", hook: "A hook without tension is just a loud sentence.", format: "Short", bricks: defaultBricks },
  { id: 5, score: 3.8, channel: "Operator Notes", title: "The weekly review that killed half our meetings", age: "3 days ago", views: "91K", duration: "1:12", status: "Ready", color: "#6f665d", hook: "This one page killed half our meetings in a week.", format: "Short", bricks: defaultBricks },
];

export const performanceVideos: PerformanceVideo[] = [
  {
    id: "demo-editing",
    title: "The cut that makes any interview feel expensive",
    format: "Short",
    durationSeconds: 47,
    views: 1_800_000,
    averageViewDuration: 36,
    impressions: 148_000,
    ctr: 7.2,
    averageViewPercentage: 78,
    estimatedMinutesWatched: 14_200,
    baselineCtr: [4.8, 6.3],
    baselineViewPercentage: [61, 70],
    retention: [
      { seconds: 0, percentage: 100 }, { seconds: 3, percentage: 94 }, { seconds: 7, percentage: 89 },
      { seconds: 15, percentage: 84 }, { seconds: 24, percentage: 78 }, { seconds: 31, percentage: 73 },
      { seconds: 38, percentage: 80 }, { seconds: 47, percentage: 72 },
    ],
    diagnoses: [
      { label: "Click", state: "Strong", body: "CTR is above the comparable Short baseline. The topic and angle earned the click; do not assume views alone caused it." },
      { label: "Watch", state: "Strong", body: "The first visual, spoken line, and text premise are aligned. Retention at seven seconds is above the format baseline." },
      { label: "Continue", state: "Strong", body: "The replay lift near 38 seconds follows the side-by-side payoff. That is evidence the proof visual was useful or rewatchable." },
      { label: "Next experiment", state: "Evidence pending", body: "Hold the diagnosis → proof → rule rhythm. Test an even earlier proof frame while changing the topic and angle." },
    ],
  },
  {
    id: "demo-deep-dive",
    title: "Why the first minute decides your whole episode",
    format: "Long-form",
    durationSeconds: 1_240,
    views: 642_000,
    averageViewDuration: 520,
    impressions: 42_000,
    ctr: 4.1,
    averageViewPercentage: 42,
    estimatedMinutesWatched: 6_800,
    baselineCtr: [4.3, 5.5],
    baselineViewPercentage: [38, 46],
    retention: [
      { seconds: 0, percentage: 100 }, { seconds: 7, percentage: 87 }, { seconds: 30, percentage: 75 },
      { seconds: 90, percentage: 64 }, { seconds: 240, percentage: 52 }, { seconds: 480, percentage: 43 },
      { seconds: 720, percentage: 39 }, { seconds: 960, percentage: 36 }, { seconds: 1240, percentage: 33 },
    ],
    diagnoses: [
      { label: "Click", state: "Needs attention", body: "CTR is slightly below the comparable long-form baseline. Test a sharper angle before changing the body of the episode." },
      { label: "Watch", state: "Strong", body: "The opener confirms the premise and retains through the first context-setting section." },
      { label: "Continue", state: "Needs attention", body: "The gradual decline is normal for this length; the largest avoidable fall occurs before the first concrete case study." },
      { label: "Next experiment", state: "Evidence pending", body: "Keep the opening. Move the first tactical example ahead of the background section and compare like-for-like videos." },
    ],
    sponsor: { start: 530, end: 575, note: "Demo marker: retention should be compared before, during, and after any disclosed sponsor transition." },
  },
];

export function retentionAt(points: RetentionPoint[], targetSeconds: number) {
  const exact = points.find((point) => point.seconds === targetSeconds);
  if (exact) return exact.percentage;
  const after = points.find((point) => point.seconds > targetSeconds);
  const before = [...points].reverse().find((point) => point.seconds < targetSeconds);
  if (!before || !after) return null;
  const progress = (targetSeconds - before.seconds) / (after.seconds - before.seconds);
  return Math.round((before.percentage + (after.percentage - before.percentage) * progress) * 10) / 10;
}

export function largestRetentionShift(points: RetentionPoint[]) {
  return points.slice(1).reduce<{ from: RetentionPoint; to: RetentionPoint; change: number } | null>((largest, point, index) => {
    const from = points[index];
    const change = point.percentage - from.percentage;
    if (!largest || Math.abs(change) > Math.abs(largest.change)) return { from, to: point, change };
    return largest;
  }, null);
}
