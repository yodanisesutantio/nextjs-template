import { useState } from "react";
import { MousePointer2, RotateCcw, Stamp } from "lucide-react";
import { useLanguage } from "./Language";

const steps = [
  {
    title: "Walk around",
    body: "Drag the joystick, tap the ground, or use WASD or the arrow keys to walk.",
  },
  {
    title: "Pick a destination",
    body: "Tap a sign or a number on the map to walk there automatically. View all info opens the invitation without walking.",
  },
  {
    title: "Visit a checkpoint",
    body: "Inside a ring, tap the place button or press Enter or E. Collect stamps at each stop, send your RSVP, then visit the fountain for your passport.",
  },
] as const;

export default function TownTour({
  close,
  reduced,
}: {
  close: () => void;
  reduced: boolean;
}) {
  const { text } = useLanguage();
  const [index, setIndex] = useState(0);
  const [run, replay] = useState(0);
  const step = steps[index];
  const last = index === steps.length - 1;
  return (
    <section className={`tour-card`} data-step={index}>
      <div aria-live={`polite`} aria-atomic={true}>
        <small>
          {text("Town tour")} · {index + 1} / {steps.length}
        </small>
        <h2>{text(step.title)}</h2>
        <div className={`tour-demo`} key={`${index}-${run}`} aria-hidden={true}>
          {index === 0 ? (
            <>
              <span className={`demo-stick`}>
                <i />
              </span>
              <kbd>←</kbd>
              <kbd>↑</kbd>
              <kbd>↓</kbd>
              <kbd>→</kbd>
            </>
          ) : index === 1 ? (
            <>
              <span className={`demo-dot`}>
                1<MousePointer2 />
              </span>
              <i className={`demo-path`} />
              <span className={`demo-dot`}>2</span>
            </>
          ) : (
            <>
              <kbd>Enter ↵</kbd>
              <Stamp />
            </>
          )}
        </div>
        <p>{text(step.body)}</p>
      </div>
      <div className={`tour-actions`}>
        <button
          type={`button`}
          onClick={() => (index === 0 ? close() : setIndex(index - 1))}
        >
          {index === 0 ? text("Skip tour") : text("Back")}
        </button>
        {!reduced && (
          <button
            type={`button`}
            className={`replay`}
            onClick={() => replay(run + 1)}
          >
            <RotateCcw />
            {text("Replay")}
          </button>
        )}
        <button
          type={`button`}
          className={`rust`}
          onClick={() => (last ? close() : setIndex(index + 1))}
        >
          {last ? text("Done") : text("Next")}
        </button>
      </div>
    </section>
  );
}
