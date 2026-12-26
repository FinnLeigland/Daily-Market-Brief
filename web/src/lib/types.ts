// Shapes of the JSON files written by scripts/export_web.py (web_export.py in the repo root).

export type Tone = "good" | "bad" | "warn" | "flat" | "up" | "down";
export type Series = { d: string[]; v: (number | null)[] };

export type TapeItem = {
  ticker: string;
  label: string;
  kind: "price" | "yield" | "index";
  last: number | null;
  change: number | null;
  unit: string;
  date: string | null;
  spark: (number | null)[];
};

export type PulseItem = { label: string; kind: string; value: number | null; change: number | null; unit: string };

export type Article = { title: string; link: string; source: string; published: string | null; tag?: string };

export type SectorCard = {
  name: string;
  etf: string;
  d1: number | null;
  w1: number | null;
  m1: number | null;
  ytd: number | null;
  trend: string;
  trendTone: Tone;
  note: string;
  spark: (number | null)[];
  movers: { ticker: string; change: number | null }[];
  headline: Article | null;
};

export type Digest = {
  pulse: PulseItem[];
  brief: string[];
  sectors: SectorCard[];
  caution: string;
  reading: Article[];
  term: { term: string; definition: string } | null;
};

export type Regime = {
  now: string;
  short: string;
  description: string;
  asOf: string;
  growthMomentum: number | null;
  inflationMomentum: number | null;
};

export type Assessment = { key: string; value: string; tone: Tone; detail: string };

export type MonitorRow = {
  label: string;
  src: string;
  unit: string;
  digits: number;
  latest: number | null;
  prior: number | null;
  sixAgo: number | null;
  yearAgo: number | null;
  change: number | null;
  tone: Tone;
  asOf: string | null;
  spark: (number | null)[];
};

export type Macro = {
  regime: Regime;
  assessment: Assessment[];
  playbookCaution: string;
  monitor: { group: string; rows: MonitorRow[] }[];
  charts: {
    ipYoy: Series;
    payrolls: Series;
    unrate: Series;
    cpi: Series;
    core: Series;
    fed: Series;
    y2: Series;
    y10: Series;
    recessionProb: Series;
    recessions: [string, string][];
  };
  playbook: { sector: string; value: number | null }[];
  regimeTable: { regimes: string[]; sectors: string[]; values: (number | null)[][]; months: Record<string, number> };
  timeline: { regime: string; start: string; end: string; months: number }[];
  regimeShares: { regime: string; share: number | null; avg: number | null; longest: number | null }[];
  recession: {
    prob: number | null;
    baseRate: number | null;
    aucOos: number | null;
    lights: { name: string; value: string; tone: Tone; why: string }[];
  };
};

export type ScoreRow = {
  etf: string;
  sector: string;
  rank: number;
  rankChange: number;
  "1W": number | null;
  "1M": number | null;
  "3M": number | null;
  "6M": number | null;
  vs200: number | null;
  quadrant: string;
  quadrantBefore: string;
};

export type Rotation = {
  overview: string[];
  breadth: { above: number; total: number };
  riskChange: number | null;
  scoreboard: ScoreRow[];
  race: { d: string[]; lines: { etf: string; sector: string; v: (number | null)[] }[]; leaders: string[]; laggards: string[] };
  rrg: { etf: string; sector: string; quadrant: string; x: (number | null)[]; y: (number | null)[] }[];
  riskLine: Series;
  caution: string;
};

export type PickCard = {
  sector: string;
  ticker: string;
  name: string | null;
  lean: "up" | "down";
  conviction: string;
  score: number | null;
  price: number | null;
  today: number | null;
  spark: (number | null)[];
  reasons: string[];
  risk: string | null;
  invalidation: string | null;
  thesis: string | null;
};

export type Headline = Article & {
  sectors: Record<string, number>;
  tickers: Record<string, number>;
  why: string;
  mentionsPick: boolean;
};

export type CalendarEvent = {
  date: string;
  event: string;
  kind: "macro" | "earnings";
  sectors: string[];
  note: string;
  ticker?: string;
  pick?: boolean;
};

export type RecordRow = {
  date: string;
  sector: string;
  ticker: string;
  lean: "up" | "down";
  price: number | null;
  now: number | null;
  ret: number | null;
  vsSector: number | null;
  held: number;
  status: "Open" | "Final";
  right: boolean;
};

export type Screen = {
  day: string;
  cards: PickCard[];
  catalysts: { readBy: "rules" | "claude"; headlines: Headline[]; calendar: CalendarEvent[]; alsoReporting: string[] };
  backtest: {
    months: number;
    calls: number;
    start: string;
    upAvg: number | null;
    downAvg: number | null;
    spread: number | null;
    t: number | null;
    hitRate: number | null;
    verdict: string;
  } | null;
  record: RecordRow[];
  recordSummary: {
    ideas: number;
    final: number;
    hit_final: number | null;
    hit_all: number | null;
    up_avg: number | null;
    down_avg: number | null;
  };
  horizon: number;
};

export type Landing = {
  pulse: PulseItem[];
  brief: string[];
  regime:
    | (Regime & { recessionProb: number | null; baseRate: number | null; trend: Assessment | null })
    | null;
  screen: { day: string; up: number; down: number; picks: { ticker: string; sector: string; lean: "up" | "down" }[] };
};

export type Meta = {
  schema: number;
  generatedAt: string;
  session: string | null;
  savedCopySince: string | null;
  pages: string[];
};

export type Pages = {
  tape: TapeItem[];
  digest: Digest;
  macro: Macro;
  rotation: Rotation;
  screen: Screen;
  landing: Landing;
  meta: Meta;
};
