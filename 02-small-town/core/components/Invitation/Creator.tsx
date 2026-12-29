import { Shuffle, ArrowRight } from "lucide-react";
import { world } from "@/data/site";
import type { Look } from "@/core/lib/config";
import { useLanguage } from "./Language";
const choices = {
  skin: ["#f9dabc", "#eab48d", "#c68863", "#975a3b", "#5d362a"],
  hair: ["short", "long", "bun", "hijab"],
  hairColor: ["#281f20", "#462b23", "#985331", "#e3ad67", "#9a8583"],
  outfit: ["#bf5340", "#e69b39", "#688556", "#518799", "#925888"],
  accessory: ["none", "hat", "flower", "glasses"],
};
const labels = {
  skin: ["Skin tone", "Warna kulit"],
  hair: ["Hair", "Rambut"],
  hairColor: ["Hair color", "Warna rambut"],
  outfit: ["Outfit", "Pakaian"],
  accessory: ["Accessory", "Aksesori"],
};
const bahasa: Record<string, string> = {
  short: "Pendek",
  long: "Panjang",
  bun: "Cepol",
  hijab: "Hijab",
  none: "Tanpa",
  hat: "Topi",
  flower: "Bunga",
  glasses: "Kacamata",
};
export default function Creator({
  look,
  change,
  start,
  ready,
}: {
  look: Look;
  change: (v: Look) => void;
  start: () => void;
  ready: boolean;
}) {
  const id = useLanguage().language === "id";
  const keys = Object.keys(choices) as (keyof Look)[];
  function random() {
    const next = { ...look };
    for (const k of keys)
      Object.assign(next, {
        [k]: choices[k][Math.floor(Math.random() * choices[k].length)],
      });
    change(next);
  }
  return (
    <section className={`creator`}>
      <button
        className={`shuffle`}
        onClick={random}
        aria-label={id ? "Acak" : "Randomize"}
      >
        <Shuffle />
      </button>
      <h2>{id ? "Pilih gayamu" : "Make it yours"}</h2>
      {keys.map((k) =>
        k === "hairColor" && look.hair === "hijab" ? null : (
          <fieldset key={k}>
            <legend>{labels[k][+id]}</legend>
            {Array.from(new Set([...choices[k], world.guest[k]])).map(
              (value) => (
                <button
                  key={value}
                  aria-pressed={value === look[k]}
                  onClick={() => change({ ...look, [k]: value })}
                  aria-label={
                    value.startsWith("#")
                      ? labels[k][+id] + " " + value
                      : undefined
                  }
                  className={value.startsWith("#") ? "swatch" : ""}
                  style={
                    value.startsWith("#") ? { background: value } : undefined
                  }
                >
                  {!value.startsWith("#") && (id ? bahasa[value] : value)}
                </button>
              ),
            )}
          </fieldset>
        ),
      )}
      <button className={`rust`} disabled={!ready} onClick={start}>
        {ready
          ? id
            ? "Mulai menjelajah"
            : "Start exploring"
          : id
            ? "Memuat kota…"
            : "Loading town…"}
        <ArrowRight />
      </button>
    </section>
  );
}
