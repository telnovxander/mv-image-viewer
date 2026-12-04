import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { applyBatch, isBackendError, type ApplyReport, type Plan, type PlanSummary } from "../lib/backend";
import { changeLines, MAX_LINES } from "../lib/apply";
import { tip } from "./TipLayer";

/** The texts of one tool: its namespace holds confirm, confirm_yes and all_done. */
export type ApplyTexts = "dates" | "duplicates" | "batch";

const TIPS: Record<ApplyTexts, string> = {
  dates: "tips.confirm",
  duplicates: "tips.confirm_bin",
  batch: "tips.confirm_copies",
};

interface ApplyPanelProps {
  preview: { plan: Plan; summary: PlanSummary };
  texts: ApplyTexts;
  /** The summary of the tool, above the list of changes. */
  children?: ReactNode;
  /** List every change "now → after" (the batch tool lists its copies itself). */
  list?: boolean;
  /** A batch was applied: `paths` are the files it changed (the tool shows them as they are now). */
  onBatchDone: (report: ApplyReport, paths: string[]) => void;
  /** Cancel (nothing written) or Close (after the last batch): the tool hides the preview. */
  onClose: () => void;
}

/**
 * IV-27: the one place where a Vollmond tool changes files. It sits at the bottom of the window
 * (sticky), so the next step is always in view: the preview "now → after" of every change
 * (point 6), the batches (point 5, a trial of 10 for 100+, point 14), the confirmation with the
 * number of files, and after the last batch what was done and where to undo it.
 *
 * IV-29: every tool has one main button that names the result ("Change the dates of 3 files…");
 * it opens this panel, which is the preview and the question at once: "Yes, …" writes the batch,
 * Cancel closes it without writing. No separate "apply" step in between.
 */
export function ApplyPanel({ preview, texts, children, list = true, onBatchDone, onClose }: ApplyPanelProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const [nextBatch, setNextBatch] = useState(0);
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const batches = preview.summary.batches;
  const batch = batches[nextBatch];

  const applyNext = async () => {
    if (!batch) return;
    const [start, end] = batch;
    setBusy(true);
    setError(null);
    try {
      const done = await applyBatch(preview.plan, start, end, null);
      setApplied((n) => n + done.applied);
      const paths = preview.plan.changes.slice(start, start + done.applied).map((c) => c.path);
      if (done.error) setError(t(`error.${done.error.code}`, { path: done.error.path }));
      else setNextBatch((n) => n + 1);
      onBatchDone(done, paths);
    } catch (e) {
      setError(isBackendError(e) ? t(`error.${e.code}`, { path: e.path }) : String(e));
    }
    setBusy(false);
  };

  const lines = list ? changeLines(preview.plan.changes, language, t) : [];
  const moreLines = list && preview.plan.changes.length > MAX_LINES;
  const goingOn = applied > 0 && batch !== undefined;
  const allDone = applied > 0 && batch === undefined;
  return (
    <div className="tools__apply" role="region" aria-label={t("tools.apply_region")}>
      {children}
      {lines.length > 0 && (
        <ul className="tools__changes mono" aria-label={t("tools.changes")}>
          {lines.map((line) => (
            <li key={line.key} className={line.suspicious ? "tools__warning" : undefined} title={line.path}>
              {line.text}
            </li>
          ))}
          {moreLines && <li className="dialog__muted">{t("batch.more", { count: preview.plan.changes.length - MAX_LINES })}</li>}
        </ul>
      )}
      {preview.summary.warnings.map(([path, kind]) => (
        <p key={path} className="dialog__text tools__warning">
          ⚠ {t(`dates.warning_${kind}`, { path })}
        </p>
      ))}
      {batches.length > 1 && <p className="dialog__text dialog__muted">{t("dates.batches", { count: batches.length })}</p>}
      {batch && (
        <div className="tools__row tools__confirm">
          <span>
            {batches.length > 1 && `${t("tools.batch_of", { n: nextBatch + 1, of: batches.length })} `}
            {t(`${texts}.confirm`, { count: batch[1] - batch[0] })}
          </span>
          <button type="button" className="button button--primary" disabled={busy || preview.summary.changes === 0} onClick={() => void applyNext()} {...tip(t(TIPS[texts]))}>
            {t(`${texts}.confirm_yes`)}
          </button>
          <button type="button" className="button" disabled={busy} onClick={onClose} {...tip(t(applied > 0 ? "tips.close_preview" : "tips.cancel"))}>
            {t(applied > 0 ? "common.close" : "common.cancel")}
          </button>
        </div>
      )}
      {preview.summary.changes === 0 && (
        <div className="tools__row">
          <span className="dialog__muted">{t("tools.nothing_to_change")}</span>
          <button type="button" className="button" onClick={onClose} {...tip(t("tips.close_preview"))}>
            {t("common.close")}
          </button>
        </div>
      )}
      {goingOn && <p className="dialog__text dialog__muted">{t("tools.applied_so_far", { count: applied })}</p>}
      {allDone && (
        <div className="tools__row">
          <p className="dialog__text tools__done" role="status">
            ✓ {t(`${texts}.all_done`)}
          </p>
          <button type="button" className="button" onClick={onClose} {...tip(t("tips.close_preview"))}>
            {t("common.close")}
          </button>
        </div>
      )}
      {error && (
        <p className="dialog__text tools__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
