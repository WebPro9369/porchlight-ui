export const dollars = (value: number) => `$${Math.round(value).toLocaleString('en-US')}`

export const shortDollars = (value: number) =>
  value >= 1_000_000 ? `$${(value / 1_000_000).toFixed(2)}M` : value >= 10_000 ? `$${Math.round(value / 1000)}k` : dollars(value)

export const plural = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const facts = (home: { beds: number; baths: number; sqft: number }) =>
  `${home.beds} bd · ${home.baths} ba · ${home.sqft.toLocaleString('en-US')} sqft`

/** Minutes after midnight as a time of day. */
export const clock = (minute: number) => `${((Math.floor(minute / 60) + 11) % 12) + 1}:${String(minute % 60).padStart(2, '0')} ${minute % 1440 < 720 ? 'am' : 'pm'}`

export const length = (minutes: number) => [minutes >= 60 && `${Math.floor(minutes / 60)} h`, (minutes % 60 || minutes < 60) && `${minutes % 60} min`].filter(Boolean).join(' ')
