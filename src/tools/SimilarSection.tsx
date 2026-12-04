import { Images, Star } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cancelJob, duplicatesPreview, findSimilar, isBackendError, thumbUrl, type ApplyReport, type Plan, type PlanSummary, type SimilarGroup } from "../lib/backend";
import { isProtected, toggleChoice, withoutFiles } from "../lib/duplicates";
import { formatSize, numberText } from "../lib/format";
import { tip } from "./TipLayer";
import { ApplyPanel } from "./ApplyPanel";
import { CompareDialog } from "./CompareDialog";

const PAGE = 100;

/**
 * IV-27: three plain choices instead of the "how similar" slider (2…20 differing bits of the
 * picture fingerprint, where a bigger number meant *less* alike). The middle one is the old default.
 */
export const SIMILARITY = [
  { name: "near", bits: 4 },
  { name: "similar", bits: 10 },
  { name: "loose", bits: 16 },
] as const;
let nextJob = 2000;

interface SimilarSectionProps {
  folder: string;
  recursive: boolean;
  protectedFolders: string[];
  onApplied: () => void;
}

/**
 * IV-18: similar photos (bursts, other sizes and qualities, edited copies) with a threshold. The
 * best frame is only suggested (★); nothing is chosen for deletion until the user ticks it (point
 * 18). Two ticked or chosen frames can be compared side by side with one zoom.
 */
export function SimilarSection({ folder, recursive, protectedFolders, onApplied }: SimilarSectionProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const [threshold, setThreshold] = useState(10);
  const [groups, setGroups] = useState<SimilarGroup[] | null>(null);
  const [choice, setChoice] = useState<string[][]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [compare, setCompare] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const [preview, setPreview] = useState<{ plan: Plan; summary: PlanSummary } | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** A new preview starts a new apply panel. */
  const [previewId, setPreviewId] = useState(0);
  const job = useRef<number | null>(null);

  const errorText = (e: unknown) => (isBackendError(e) ? t(`error.${e.code}`, { path: e.path }) : String(e));

  const search = () => {
    const id = nextJob++;
    job.current = id;
    setGroups(null);
    setPreview(null);
    setError(null);
    setCompare([]);
    setProgress({ done: 0, total: 0 });
    void findSimilar(id, folder, recursive, threshold, (event) => {
      if (job.current !== id) return;
      if (event.event === "progress") setProgress(event.progress);
      else {
        if (event.event === "done") {
          setGroups(event.groups);
          // Point 18: nothing is chosen automatically.
          setChoice(event.groups.map(() => []));
          setShown(PAGE);
        } else setError(errorText(event.error));
        setProgress(null);
        job.current = null;
      }
    });
  };

  const asGroups = () => (groups ?? []).map((g) => ({ files: g.files, keep: g.best }));

  const makePreview = async () => {
    setError(null);
    try {
      setPreviewId((n) => n + 1);
      setPreview(await duplicatesPreview(asGroups(), choice, protectedFolders));
    } catch (e) {
      setError(errorText(e));
    }
  };

  /** IV-27: files gone to the Recycle Bin leave the list at once; the journal shows the batch. */
  const afterBatch = (_report: ApplyReport, paths: string[]) => {
    onApplied();
    if (groups) {
      const now = withoutFiles(groups, choice, paths);
      setGroups(now.groups);
      setChoice(now.choice);
    }
  };

  const toggleCompare = (path: string) =>
    setCompare((current) => (current.includes(path) ? current.filter((p) => p !== path) : [...current, path].slice(-2)));

  const chosenCount = choice.reduce((n, c) => n + c.length, 0);

  return (
    <section className="tools__section" aria-labelledby="tools-similar">
      <h3 id="tools-similar" className="tools__heading">
        <Images size={16} aria-hidden="true" />
        {t("similar.title")}
      </h3>
      <p className="dialog__text tools__why">{t("similar.why")}</p>
      <div className="tools__row">
        <label className="field field--row tools__inline" {...tip(t("tips.similar_threshold"))}>
          <span>{t("similar.threshold")}</span>
          <select className="select" value={threshold} onChange={(event) => setThreshold(Number(event.target.value))}>
            {SIMILARITY.map((level) => (
              <option key={level.bits} value={level.bits}>
                {t(`similar.level_${level.name}`)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="button" disabled={progress !== null} onClick={search} {...tip(t("tips.similar_find"))}>
          {t("similar.find")}
        </button>
        {progress && (
          <>
            <progress max={Math.max(1, progress.total)} value={progress.done} />
            <button type="button" className="button" onClick={() => job.current !== null && void cancelJob(job.current)} {...tip(t("tips.stop"))}>
              {t("tools.stop")}
            </button>
          </>
        )}
        <button type="button" className="button" disabled={compare.length !== 2} onClick={() => setComparing(true)} {...tip(t("tips.compare"))}>
          {t("similar.compare", { count: compare.length })}
        </button>
      </div>
      {groups && <p className="dialog__text dialog__muted">{t("similar.found", { count: groups.length })} {t("similar.groups_hint")}</p>}
      {groups?.slice(0, shown).map((group, gi) => (
        <div key={group.files[0].path} className="dup__group">
          {group.files.map((f, fi) => {
            const locked = isProtected(f.path, protectedFolders);
            const remove = choice[gi]?.includes(f.path) ?? false;
            const q = group.qualities[fi];
            return (
              <div key={f.path} className={`dup__file${remove ? " dup__file--remove" : ""}`} title={f.path}>
                <img src={thumbUrl(f.path)} alt="" loading="lazy" />
                <span className="dup__info">
                  <span className="mono">
                    {fi === group.best && <Star size={12} aria-label={t("similar.best")} className="similar__best" />} {f.path}
                  </span>
                  <span className="dialog__muted">
                    {formatSize(f.size, language, t)} · {t("similar.quality", { sharp: numberText(q.sharpness, language), exposure: numberText(q.exposure * 100, language) })}
                  </span>
                </span>
                <span className="dup__toggle">
                  <label {...tip(t("tips.to_compare"))}>
                    <input type="checkbox" checked={compare.includes(f.path)} onChange={() => toggleCompare(f.path)} /> {t("similar.to_compare")}
                  </label>
                  {!locked && (
                    <label {...tip(t("tips.dup_choose"))}>
                      <input
                        type="checkbox"
                        checked={remove}
                        onChange={() => {
                          setChoice((current) => toggleChoice(current, asGroups(), gi, f.path));
                          setPreview(null);
                        }}
                      />{" "}
                      {t("duplicates.to_bin")}
                    </label>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      ))}
      {groups && groups.length > shown && (
        <button type="button" className="link-button" onClick={() => setShown((n) => n + PAGE)} {...tip(t("tips.more"))}>
          {t("duplicates.more", { count: groups.length - shown })}
        </button>
      )}
      {groups && (chosenCount > 0 || preview) && (
        // IV-27: the next step stays at the bottom of the window, however long the list is.
        <div className="tools__actions">
          {!preview && (
            <div className="tools__row tools__inline">
              <button type="button" className="button button--primary" disabled={chosenCount === 0} onClick={() => void makePreview()} {...tip(t("tips.dup_preview"))}>
                {t("duplicates.action", { count: chosenCount })}
              </button>
            </div>
          )}
          {preview && (
            <ApplyPanel key={previewId} preview={preview} texts="duplicates" onBatchDone={afterBatch} onClose={() => setPreview(null)}>
              <p className="dialog__text">{t("duplicates.summary", { count: preview.summary.files })}</p>
            </ApplyPanel>
          )}
        </div>
      )}
      {error && (
        <p className="dialog__text tools__error" role="alert">
          {error}
        </p>
      )}
      {comparing && compare.length === 2 && <CompareDialog left={compare[0]} right={compare[1]} onClose={() => setComparing(false)} />}
    </section>
  );
}
