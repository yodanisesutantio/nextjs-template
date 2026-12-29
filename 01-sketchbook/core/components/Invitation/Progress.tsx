import { recall, remember } from "@/core/lib/session";
import { useLanguage } from "./Language";
import { useState, useEffect } from "react";
import { links, type Chapter } from "@/data/chapters";
import { wedding } from "@/data/site";
const key = "sketchbook:" + wedding.names + wedding.date;
export default function Progress({ chapter }: { chapter: Chapter | null }) {
  const { text } = useLanguage();
  const [visited, set] = useState<string[]>([]);
  useEffect(() => {
    if (!chapter) return;
    function add(id: string) {
      const next = Array.from(
        new Set([...(recall(key) || "").split(",").filter(Boolean), id]),
      );
      remember(key, next.join(","));
      set(next);
    }
    const frame = requestAnimationFrame(() => add(chapter));
    const bloom = () => add("sent");
    window.addEventListener("rsvp-complete", bloom);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("rsvp-complete", bloom);
    };
  }, [chapter]);
  return (
    <svg
      className={`progress-flower ${visited.includes("sent") ? "bloom" : ""}`}
      viewBox={`0 0 60 60`}
      role={`img`}
      aria-label={`${text("Chapters visited")} ${links.filter((l) => visited.includes(l)).length}/${links.length}`}
    >
      {[...links, "sent"].map((id, i) => (
        <ellipse
          key={id}
          cx={30}
          cy={14}
          rx={5}
          ry={12}
          transform={`rotate(${(i * 360) / (links.length + 1)} 30 30)`}
          fill={visited.includes(id) ? "var(--rust)" : "#fff8e9"}
          stroke={`#9a805c`}
        />
      ))}
      <circle cx={30} cy={30} r={7} fill={`#e5aa43`} />
    </svg>
  );
}
