export const STAGES = ["wish", "draw", "reveal"] as const;
export type Stage = (typeof STAGES)[number];

/** Pages shown per participant during the live reveal: clue, recipient, gift. */
export const PHASES = ["clue", "recipient", "gift"] as const;
export type Phase = (typeof PHASES)[number];

export type EventDetails = {
  title: string;
  tagline: string;
  deadline: string;
  drawDate: string;
  exchangeDate: string;
  budget: string;
};

export type PublicState = {
  revision: number;
  stage: Stage;
  locked: boolean;
  signupClosed: boolean;
  drawId: string | null;
  step: number;
  pageCount: number;
  names: string[];
  numbers: { number: number; name: string }[];
  event: EventDetails;
  hostClaimed: boolean;
};

export type Clue = { number: number; giver: string; clue: string };

export type RevealPage = {
  step: number;
  number: number;
  giver: string;
  clue: string;
  phase: Phase;
  receiver?: string;
  adjective?: string;
  gift?: string;
};

export type GiftEdge = {
  from: { number: number; name: string };
  to: { number: number; name: string };
};

export type GiftGraph = { drawId: string; edges: GiftEdge[] };

export type HostCode = { number: number; name: string; code: string };

export type HostState = PublicState & { codes?: HostCode[]; csv?: string };
