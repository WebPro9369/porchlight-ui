import L from 'leaflet'
import { useEffect, useRef } from 'react'
import { shortDollars } from './format'
import { useShared } from './shared'
import type { Block, Home, Travel } from './types'

export interface MapData {
  homes: Home[]
  numbered?: boolean
  places: { name: string; lat: number; lon: number }[]
  paths: [number, number][][]
}

/** What the last answer with a location in it puts on the map. */
export function mapData(blocks: Block[]): MapData | null {
  for (const block of [...blocks].reverse()) {
    const routes = (rows: { home: Home; travel: Travel[] }[]): MapData => ({
      homes: rows.map((r) => r.home),
      places: unique(rows.flatMap((r) => r.travel.map((t) => ({ name: t.place, lat: t.lat, lon: t.lon })))),
      paths: rows.flatMap((r) =>
        r.travel.map((t): [number, number][] => (t.path.length ? t.path : [[r.home.lat, r.home.lon], [t.lat, t.lon]])),
      ),
    })
    if (block.type === 'homes') return { homes: block.homes, places: [], paths: [] }
    if (block.type === 'ranking' || block.type === 'comparison') return { ...routes(block.homes), paths: [] }
    if (block.type === 'tour') {
      const stops = [...(block.start ? [block.start] : []), ...block.stops.map((s) => s.home)]
      const legs = block.stops.filter((s) => s.drive)
      return {
        homes: block.stops.map((s) => s.home), numbered: block.stops.length > 1, places: block.start ? [block.start] : [],
        paths: legs.map((s, i) => (s.drive!.path.length ? s.drive!.path : [[stops[i]!.lat, stops[i]!.lon], [s.home.lat, s.home.lon]])),
      }
    }
    if (block.type === 'offer') return { homes: [block.home, block.rival.home], places: [], paths: [] }
    if (block.type === 'report') return { homes: block.homes.map((h) => h.home), places: [], paths: [] }
    if (block.type === 'together') return { homes: block.homes.map((h) => h.home), places: block.places, paths: [] }
    if (block.type === 'travel') return routes(block.rows)
    if (block.type === 'home') return routes([block])
    if (block.type === 'nearby') return { homes: [], places: [block.around, ...block.places], paths: [] }
  }
  return null
}

function unique<T extends { name: string }>(places: T[]): T[] {
  return [...new Map(places.map((p) => [p.name, p])).values()]
}

function label(text: string, kind: string): L.DivIcon {
  const span = document.createElement('span')
  span.textContent = text
  return L.divIcon({ html: span, className: `pin ${kind}`, iconSize: undefined })
}

export function MapView({ data }: { data: MapData }) {
  const { open, openHome, hovered, hover } = useShared()
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const markers = useRef(new Map<string, L.Marker>())

  useEffect(() => {
    const made = L.map(box.current!, { zoomControl: false }).setView([30.29, -97.74], 11)
    L.control.zoom({ position: 'bottomright' }).addTo(made)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(made)
    const resize = new ResizeObserver(() => made.invalidateSize())
    resize.observe(box.current!)
    map.current = made
    return () => {
      resize.disconnect()
      made.remove()
    }
  }, [])

  useEffect(() => {
    const layer = L.layerGroup().addTo(map.current!)
    const pins = markers.current
    for (const path of data.paths) L.polyline(path, { className: 'route', weight: 3 }).addTo(layer)
    for (const place of data.places) L.marker([place.lat, place.lon], { icon: label(place.name, 'place'), keyboard: false }).addTo(layer)
    for (const [i, home] of data.homes.entries()) {
      const pin = L.marker([home.lat, home.lon], { icon: label(data.numbered ? `${i + 1}` : shortDollars(home.price), data.numbered ? 'home stop-pin' : 'home'), title: home.address, alt: home.address })
        .on('click', () => open(home.id))
        .on('mouseover', () => hover(home.id))
        .on('mouseout', () => hover(null))
        .addTo(layer)
      pins.set(home.id, pin)
    }
    const spots = [...data.homes, ...data.places].map((s) => L.latLng(s.lat, s.lon))
    if (spots.length) map.current!.fitBounds(L.latLngBounds(spots), { padding: [44, 44], maxZoom: 14, animate: false })
    return () => {
      layer.remove()
      pins.clear()
    }
  }, [data, open, hover])

  useEffect(() => {
    for (const [id, pin] of markers.current) {
      const on = id === hovered || id === openHome
      pin.getElement()?.classList.toggle('on', on)
      pin.setZIndexOffset(on ? 1000 : 0)
    }
  }, [hovered, openHome, data])

  return <div className="map" ref={box} />
}
