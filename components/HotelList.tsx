import Link from "next/link";
import type { Hotel } from "../lib/types.ts";

export function HotelList({ hotels }: { hotels: Hotel[] }) {
  return (
    <ul className="grid">
      {hotels.map((h) => (
        <li key={h.slug} className="card">
          <h3><Link href={`/hotels/${h.slug}`}>{h.name}</Link></h3>
          <p className="muted">{h.city}, {h.country} · from ${h.price_usd} a night</p>
          <p>{h.highlights}</p>
        </li>
      ))}
    </ul>
  );
}
