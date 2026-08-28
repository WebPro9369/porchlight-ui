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
  hour_value: number
  wishes: string[]
}

export interface RankingBlock {
  type: 'ranking'
  considered: number
  homes: Scored[]
  moved: Record<string, number>
  changes: string
  trade_offs: string[]
  tipping_point: { home: string; over: string; hour_value: number; direction: 'above' | 'below' } | null
  settings: {
    hour_value: number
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
}
