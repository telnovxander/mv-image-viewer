import { ImageOff } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { thumbUrl, type FolderEntry } from "../lib/backend";
import { CELL, centeredScroll, followScroll, visibleRange } from "../lib/strip";

interface FilmstripProps {
  entries: FolderEntry[];
  index: number;
  onChoose: (index: number) => void;
}

/** The folder part of a path (either separator). */
function folderOf(path: string): string {
  return path.slice(0, Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")));
}

/** One thumbnail; a file that cannot be shown gets a placeholder (a failed request is retried
 * when the cell comes back into view). */
function Thumb({ entry }: { entry: FolderEntry }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <ImageOff size={20} aria-hidden="true" className="filmstrip__missing" />
  ) : (
    <img src={thumbUrl(entry.path)} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} />
  );
}

/** T: the thumbnails of the folder along the bottom, the current one lit and kept in view. */
export function Filmstrip({ entries, index, onChoose }: FilmstripProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ left: 0, width: 0 });

  useLayoutEffect(() => {
    const strip = ref.current;
    if (!strip) return;
    const measure = () => setView({ left: strip.scrollLeft, width: strip.clientWidth });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    return () => observer.disconnect();
  }, []);

  // When the strip appears or the folder changes, the current image starts in the middle; after
  // that the strip follows it like FastStone's (IV-28): still while the current one and its
  // neighbours are in view, a glide of one cell past an edge, a jump only for a far move.
  // A re-read of the same folder (a deleted file, a refresh) keeps the place; only another folder
  // starts over.
  const shownFolder = useRef<string | null>(null);
  const folder = folderOf(entries[0]?.path ?? "");
  useEffect(() => {
    const strip = ref.current;
    if (!strip) return;
    if (shownFolder.current !== folder) {
      shownFolder.current = folder;
      strip.scrollTo({ left: centeredScroll(index, strip.clientWidth, entries.length), behavior: "instant" });
      return;
    }
    const { left, far } = followScroll(index, strip.scrollLeft, strip.clientWidth, entries.length);
    if (Math.abs(left - strip.scrollLeft) < 1) return;
    const still = far || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    strip.scrollTo({ left, behavior: still ? "instant" : "smooth" });
  }, [index, entries.length, folder]);

  const [first, last] = visibleRange(view.left, view.width, entries.length);
  const cells = [];
  for (let i = first; i < last; i++) {
    const entry = entries[i];
    cells.push(
      <button
        key={entry.path}
        type="button"
        className={`filmstrip__cell${i === index ? " filmstrip__cell--current" : ""}`}
        style={{ transform: `translateX(${i * CELL}px)` }}
        title={entry.name}
        aria-label={entry.name}
        aria-current={i === index}
        tabIndex={-1}
        onClick={() => onChoose(i)}
      >
        <Thumb entry={entry} />
      </button>,
    );
  }

  return (
    <nav
      ref={ref}
      className="filmstrip"
      aria-label={t("strip.label")}
      onScroll={(event) => setView({ left: event.currentTarget.scrollLeft, width: event.currentTarget.clientWidth })}
      onWheel={(event) => {
        // The wheel scrolls the strip sideways; it does not page through the images.
        event.stopPropagation();
        if (event.deltaY !== 0) event.currentTarget.scrollLeft += event.deltaY;
      }}
    >
      <div className="filmstrip__track" style={{ width: entries.length * CELL }}>
        {cells}
      </div>
    </nav>
  );
}
