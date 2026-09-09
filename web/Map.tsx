import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Plan } from "../src/social/model";
export default function NearbyMap({
  plans,
  selected,
  onSelect,
  active,
  center,
  onMove,
  theme,
}: {
  plans: Plan[];
  selected: string;
  onSelect: (id: string) => void;
  active: boolean;
  center: [number, number];
  onMove: (c: [number, number]) => void;
  theme: "light" | "dark";
}) {
  const container = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    layer = useRef<L.LayerGroup | null>(null);
  const tiles = useRef<L.TileLayer | null>(null);
  const [error, setError] = useState(false);
  const callbacks = useRef({ onMove, onSelect });
  callbacks.current = { onMove, onSelect };
  const [zoom, setZoom] = useState(14);
  useEffect(() => {
    if (!container.current) return;
    const m = L.map(container.current, {
      zoomControl: false,
      scrollWheelZoom: false,
    }).setView(center, 14);
    map.current = m;
    L.control.zoom({ position: "topright" }).addTo(m);
    tiles.current = L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>',
        maxZoom: 19,
      },
    )
      .on("tileerror", () => setError(true))
      .addTo(m);
    layer.current = L.layerGroup().addTo(m);
    m.on("dragend", () => {
      const c = m.getCenter();
      callbacks.current.onMove([c.lat, c.lng]);
    });
    m.on("zoomend", () => setZoom(m.getZoom()));
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    setError(false);
    tiles.current?.setUrl(
      `https://{s}.basemaps.cartocdn.com/${theme === "dark" ? "dark_all" : "light_all"}/{z}/{x}/{y}{r}.png`,
    );
  }, [theme]);
  useEffect(() => {
    if (active) setTimeout(() => map.current?.invalidateSize(), 50);
  }, [active]);
  useEffect(() => {
    map.current?.setView(center, map.current.getZoom(), {
      animate: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
  }, [center]);
  useEffect(() => {
    const group = layer.current;
    const m = map.current;
    if (!group || !m) return;
    group.clearLayers();
    const symbols: Record<string, string> = {
      Basketball: "◉",
      Coffee: "☕",
      Photography: "◎",
      Hiking: "△",
      Studying: "▤",
    };
    const bins = new Map<string, Plan[]>();
    plans.forEach((p) => {
      const point = m.project([p.lat, p.lng], zoom);
      const key =
        p.id === selected
          ? "selected:" + p.id
          : Math.round(point.x / 58) + "," + Math.round(point.y / 58);
      bins.set(key, [...(bins.get(key) || []), p]);
    });
    const tooltip = (text: string) => {
      const node = document.createElement("span");
      node.textContent = text;
      return node;
    };
    bins.forEach((items) => {
      const p = items[0];
      if (items.length > 1) {
        L.marker(
          [
            items.reduce((n, p) => n + p.lat, 0) / items.length,
            items.reduce((n, p) => n + p.lng, 0) / items.length,
          ],
          {
            icon: L.divIcon({
              className: "guild-cluster",
              html: `<span>${items.length}</span>`,
              iconSize: [42, 42],
            }),
            title: `${items.length} plans — zoom in`,
            keyboard: true,
          },
        )
          .on("click", () => {
            callbacks.current.onSelect(p.id);
            m.setView([p.lat, p.lng], Math.min(19, zoom + 2));
          })
          .addTo(group);
      } else {
        L.circleMarker([p.lat, p.lng], {
          radius: 19,
          color: "#869584",
          weight: 1,
          fillColor: "#fff",
          fillOpacity: 0.5,
        })
          .bindTooltip(tooltip(p.place + " · Public venue"))
          .addTo(group);
        const marker = L.marker([p.lat, p.lng], {
          icon: L.divIcon({
            className: "guild-map-pin " + (p.id === selected ? "selected" : ""),
            html: `<span>${symbols[p.activity] || "+"}</span>${p.circle ? "<b>●</b>" : ""}`,
            iconSize: [42, 46],
            iconAnchor: [21, 40],
          }),
          title: `${p.title} · ${p.activity}${p.circle ? " · Circle meetup" : ""}`,
          keyboard: true,
        })
          .on("click", () => callbacks.current.onSelect(p.id))
          .addTo(group);
        marker.bindTooltip(tooltip(p.title), {
          direction: "top",
          offset: [0, -35],
        });
      }
    });
  }, [plans, selected, zoom]);
  return (
    <>
      <div
        className="leaflet-surface"
        ref={container}
        aria-label="Map of public plans and meeting venues"
      />
      {error && (
        <div className="map-error">
          Map tiles couldn’t load. The plan list is still available.
        </div>
      )}
    </>
  );
}
