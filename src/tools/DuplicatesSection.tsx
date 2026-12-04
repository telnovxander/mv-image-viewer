import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { Copy, Lock } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cancelJob, duplicatesPreview, findDuplicates, isBackendError, thumbUrl, type ApplyReport, type DuplicateGroup, type Plan, type PlanSummary } from "../lib/backend";
import { defaultChoice, isProtected, toggleChoice, withoutFiles } from "../lib/duplicates";
import { formatSize } from "../lib/format";
import { tip } from "./TipLayer";
import { ApplyPanel } from "./ApplyPanel";
import { stampText } from "../lib/dates";

/** Groups shown at once; more with "Show more" (a page stays light with thousands of groups). */
const PAGE = 100;

let nextJob = 1000;

interface DuplicatesSectionProps {
  folder: string;
  recursive: boolean;
  protectedFolders: string[];
  onProtectedChange: (folders: string[]) => void;
  onApplied: () => void;
}

/**
 * IV-17: exact duplicates of the indexed folder side by side, the original kept automatically
 * (changeable), protected folders never touched; the rest to the Recycle Bin after a preview, in
 * confirmed batches, with undo from the journal.
 */
export function DuplicatesSection({ folder, recursive, protectedFolders, onProtectedChange, onApplied }: DuplicatesSectionProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const [groups, setGroups] = useState<DuplicateGroup[] | null>(null);
  const [choice, setChoice] = useState<string[][]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [shown, setShown] = useState(PAGE);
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
    setProgress({ done: 0, total: 0 });
    void findDuplicates(id, folder, recursive, (event) => {
      if (job.current !== id) return;
      if (event.event === "progress") setProgress(event.progress);
      else {
        if (event.event === "done") {
          setGroups(event.groups);
          setChoice(defaultChoice(event.groups, protectedFolders));
          setShown(PAGE);
        } else setError(errorText(event.error));
        setProgress(null);
        job.current = null;
      }
    });
  };

  const makePreview = async () => {
    if (!groups) return;
    setError(null);
    try {
      setPreviewId((n) => n + 1);
      setPreview(await duplicatesPreview(groups, choice, protectedFolders));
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

  const addProtected = async () => {
    const chosen = await openDialog({ directory: true, multiple: false });
    if (typeof chosen === "string" && !protectedFolders.includes(chosen)) {
      const next = [...protectedFolders, chosen];
      onProtectedChange(next);
      // Files in the new protected folder leave the current choice at once.
      setChoice((current) => current.map((paths) => paths.filter((p) => !isProtected(p, next))));
      setPreview(null);
    }
  };

  const chosenCount = choice.reduce((n, c) => n + c.length, 0);

  return (
    <section className="tools__section" aria-labelledby="tools-duplicates">
      <h3 id="tools-duplicates" className="tools__heading">
        <Copy size={16} aria-hidden="true" />
        {t("duplicates.title")}
      </h3>
      <p className="dialog__text tools__why">{t("duplicates.why")}</p>
      <div className="tools__row">
        <button type="button" className="button" disabled={progress !== null} onClick={search} {...tip(t("tips.dup_find"))}>
          {t("duplicates.find")}
        </button>
        {progress && (
          <>
            <progress max={Math.max(1, progress.total)} value={progress.done} />
            <button type="button" className="button" onClick={() => job.current !== null && void cancelJob(job.current)} {...tip(t("tips.stop"))}>
              {t("tools.stop")}
            </button>
          </>
        )}
      </div>
      <div className="tools__row tools__protected">
        <Lock size={14} aria-hidden="true" />
        <span>{protectedFolders.length === 0 ? t("duplicates.no_protected") : t("duplicates.protected")}</span>
        {protectedFolders.map((f) => (
          <span key={f} className="tools__chip mono">
            {f}
            <button type="button" className="icon-button" aria-label={t("duplicates.unprotect", { path: f })} {...tip(t("tips.unprotect"))} onClick={() => onProtectedChange(protectedFolders.filter((x) => x !== f))}>
              ×
            </button>
          </span>
        ))}
        <button type="button" className="link-button" onClick={() => void addProtected()} {...tip(t("tips.protect"))}>
          {t("duplicates.add_protected")}
        </button>
      </div>
      {groups && (
        <p className="dialog__text dialog__muted">
          {t("duplicates.found", { count: groups.length })} {t("duplicates.groups_hint")}
        </p>
      )}
      {groups?.slice(0, shown).map((group, gi) => (
        <div key={group.files[0].path} className="dup__group">
          {group.files.map((f) => {
            const locked = isProtected(f.path, protectedFolders);
            const remove = choice[gi]?.includes(f.path) ?? false;
            return (
              <label key={f.path} className={`dup__file${remove ? " dup__file--remove" : ""}`} title={f.path}>
                <img src={thumbUrl(f.path)} alt="" loading="lazy" />
                <span className="dup__info">
                  <span className="mono">{f.path}</span>
                  <span className="dialog__muted">
                    {stampText(f.taken, language)} · {formatSize(f.size, language, t)}
                  </span>
                </span>
                {locked ? (
                  <Lock size={14} aria-label={t("duplicates.locked")} />
                ) : (
                  <span className="dup__toggle" {...tip(t("tips.dup_choose"))}>
                    <input
                      type="checkbox"
                      checked={remove}
                      onChange={() => {
                        setChoice((current) => toggleChoice(current, groups, gi, f.path));
                        setPreview(null);
                      }}
                    />
                    {t(remove ? "duplicates.to_bin" : "duplicates.keep")}
                  </span>
                )}
              </label>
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
    </section>
  );
}
