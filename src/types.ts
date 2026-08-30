// The shapes the agent's API sends. See "Blocks" in the porchlight-agent README.

export interface Home {
  id: string
  deal: 'sale' | 'rent'
  kind: 'house' | 'townhouse' | 'condo' | 'apartment'
  address: string
  area: string
  city: string
  zip: string
  lat: number
  lon: number
  price: number
  price_text: string
  previous_price: number | null
  beds: number
  baths: number
  sqft: number
  year_built: number
  hoa: number
  features: string[]
  days_listed: number
  description: string
}

export interface Travel {
  place: string
  lat: number
  lon: number
  trips: number
  miles: number
  minutes: number
  hours_month: number
  estimated: boolean
  path: [number, number][]
}

export interface Scored {
  home: Home
  parts: Record<string, number>
  travel: Travel[]
  hours: number
  missing: string[]
  life_cost: number
  monthly: number
  over_limit: number
  badges: string[]
  beaten_by: string | null
}

export interface HomeDetails extends Scored {
  saved: boolean
  similar: Home[]
  notes: string[]
}

export interface Cost {
  total: number
  parts: { name: string; amount: number }[]
}

export interface Place {
  name: string
  where: string
  lat: number
  lon: number
  trips: number
}

export interface Profile {
  places: Place[]
  income: number | null
  monthly_debts: number | null
  savings: number | null
  down_payment: number | null
  monthly_limit: number | null
  hour_value: number | null // null until the visitor sets it
  wishes: string[]
  partner: Partner | null
}

/** The other person in a household. Money is shared; these are their own. */
export interface Partner {
  name: string
  places: Place[]
  hour_value: number | null
  wishes: string[]
}

export interface Estimate {
  name: string
  value: number
  low: number
  high: number
  sure: boolean
}

export interface Learning {
  choices: number
  explained: number
  estimates: Estimate[]
  says: string[]
}

export interface Step {
  goal: string
  done: boolean
}

export interface Span {
  kind: 'model' | 'tool' | 'check'
  name: string
  at_ms: number
  ms: number
  calls?: string[]
  blocked?: string | null
  problems?: string[]
}

export interface Trace {
  ms: number
  model_ms: number
  model_calls: number
  tool_calls: number
  tokens_in: number
  tokens_out: number
  drafts_held_back: number
  spans: Span[]
}

export interface TogetherBlock {
  type: 'together'
  considered: number
  names: [string, string]
  homes: { home: Home; monthly: number; total: number; regret: [number, number]; hours: [number, number]; missing: [string[], string[]] }[]
  fairest: string
  places: { name: string; lat: number; lon: number }[]
  about: Record<string, string>
  notes: string[]
}

type Growth = 'flat' | 'slow' | 'steady'
export interface HorizonBlock {
  type: 'horizon'
  home?: string | null
  title: string
  price: number
  rent_month: number
  rent_basis: string
  years: number
  rent: number[]
  buy: Record<Growth, number[]>
  break_even: Record<Growth, number | null>
  price_growth: Record<Growth, number>
  notes: string[]
}

export interface OfferWay {
  kind: 'price' | 'points' | 'closing' | 'rate'
  monthly: number
  cash: number
  rate: number | null
  ahead: number
}

/** The most a home is worth to the visitor, against the best other home they could have. */
export interface OfferBlock {
  type: 'offer'
  home: Home
  rival: { home: Home; monthly: number; over_limit: boolean }
  basis: string
  limit: number | null
  held_by: 'rival' | 'limit'
  monthly_limit: number | null
  range: [number | null, number | null]
  price: number
  down_payment: number
  monthly: number
  ahead: number
  gaps: { money: number; time: number; wishes: number }
  not_counted: string[]
  credit: number
  credit_most: number
  rate: number
  ways: OfferWay[]
  asked: string[]
  notes: string[]
}

export interface TourStop {
  home: Home
  arrive: number // minutes after midnight
  leave: number
  monthly: number
  drive: { minutes: number; miles: number; path: [number, number][]; estimated: boolean } | null
  favorite: boolean
  against: string | null
  checks: { kind: 'look' | 'ask' | 'try'; text: string }[]
}

/** A day of visits, in the order with the least driving. */
export interface TourBlock {
  type: 'tour'
  stops: TourStop[]
  start: { name: string; lat: number; lon: number } | null
  begin: number
  finish: number
  each: number
  minutes: number | null
  late: number
  driving: number
  less_driving: number
  basis: string
  left_out: { home: Home; why: string }[]
  notes: string[]
}

export type VoteChoice = 'yes' | 'maybe' | 'no'
/** Who still has to vote on a home, or what the two votes come to. */
export type Standing = 'you' | 'split' | 'both' | 'maybe' | 'them' | 'out'

interface ListedHome {
  home: Home
  monthly: number
  state: Standing
  mine: VoteChoice | null
  theirs: VoteChoice | null // null until the visitor has voted, even when they_voted
  they_voted: boolean
  added_by: string | null
  may_remove: boolean
  gap: string | null
}

export interface ShortlistBlock {
  type: 'shortlist'
  partner: string | null
  homes: (ListedHome & { comments: number })[]
  notes: string[]
}

export interface ReportHome {
  home: Home
  place: number
  monthly: number
  over_limit: number
  hours: number[]
  missing: string[]
  wins: number | null
  worth: number | null
  votes: { mine: VoteChoice; theirs: VoteChoice | null } | null
  against: string | null
}

export interface ReportBlock {
  type: 'report'
  date: string
  best: string
  headline: string
  why: string
  basis: string
  asked: string[]
  about: string | null
  considered: number
  left_out: string[]
  names: string[]
  voter: string | null
  homes: ReportHome[]
  changes: { kind: string; text: string }[]
  tested: string
  checks: string[]
  visits: { stops: { address: string; arrive: number }[]; finish: number; driving: number }
  notes: string[]
}

export interface ListComment {
  id: number
  by: string
  mine: boolean
  text: string
  created: string
}

export type SharedHome = ListedHome & { comments: ListComment[] }

/** The list two people vote on, as this visitor sees it. */
export interface SharedList {
  partner: string | null
  homes: SharedHome[]
  notes: string[]
  summary: string
  started_it: boolean
  invited_until: string | null
}

export interface RankingBlock {
  type: 'ranking'
  verdict: string
  considered: number
  homes: Scored[]
  moved: Record<string, number>
  changes: string
  trade_offs: string[]
  tipping_point: { home: string; over: string; hour_value: number; direction: 'above' | 'below' } | null
  settings: {
    hour_value: number
    hour_from: 'you' | 'choices' | 'default'
    learned: string[]
    wishes: string[]
    monthly_limit: number | null
    places: { name: string; trips: number }[]
    rate: number
    down_payment: number | null
    down_percent: number
  }
  notes: string[]
}

export type Block =
  | { type: 'homes'; title: string; total: number; homes: Home[]; minutes?: Record<string, number> }
  | { type: 'empty'; title: string; ideas: string[] }
  | { type: 'home'; home: Home; cost: Cost; travel: Travel[] }
  | { type: 'comparison'; best: string; homes: Scored[]; trade_offs: string[] }
  | RankingBlock
  | TogetherBlock
  | HorizonBlock
  | OfferBlock
  | TourBlock
  | ShortlistBlock
  | ReportBlock
  | ({ type: 'learning' } & Learning)
  | {
      type: 'cost'
      title: string
      home: string | null
      cost: Cost
      price?: number
      down_payment?: number
      loan?: number
      rate?: number
      years?: number
      notes: string[]
    }
  | {
      type: 'affordability'
      income: number
      monthly_debts: number
      savings: number
      comfortable_price: number
      stretch_price: number
      comfortable_payment: number
      stretch_payment: number
      limit: string
      cash_needed: number
      down_payment: number
      notes: string[]
    }
  | { type: 'rates'; as_of: string; rates: Record<string, number>; year_ago: Record<string, number> }
  | { type: 'travel'; rows: { home: Home; travel: Travel[] }[] }
  | {
      type: 'nearby'
      kind: string
      around: { name: string; lat: number; lon: number }
      places: { name: string; lat: number; lon: number; miles: number }[]
    }
  | {
      type: 'area'
      areas: {
        name: string
        zip: string
        median_home_value: number
        median_rent: number
        median_year_built: number
        homes_for_sale: number
      }[]
      price_index: [string, number][]
      change: { year: number; five_years: number }
    }
  | { type: 'profile'; profile: Profile }
  | { type: 'saved'; home: Home; saved: boolean }

export interface Source {
  label: string
  url: string
}

export interface Answer {
  id: number
  text: string
  blocks: Block[]
  sources: Source[]
  follow_ups: string[]
  plan: Step[]
}

export interface Message extends Omit<Answer, 'id'> {
  id: number | string
  role: 'user' | 'assistant'
}

export interface ChatSummary {
  id: string
  title: string
  updated: string
}

export interface Filters {
  deal: 'sale' | 'rent'
  price_max?: number
  beds_min?: number
  areas: string[]
  features: string[]
  kinds: string[]
  sort: string
}

export interface Page {
  kind: 'home' | 'search' | 'saved' | 'chat'
  home?: string
  filters?: Filters
}

export interface Options {
  areas: { name: string; lat: number; lon: number }[]
  features: string[]
  kinds: string[]
  sorts: string[]
  /** What visitors should know. Older agents don't send it. */
  about?: { sample_homes: boolean; model_host: string | null; keep_days: number | null }
}
