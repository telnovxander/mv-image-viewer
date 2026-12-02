import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { applyBatch, isBackendError, type ApplyReport, type Plan, type PlanSummary } from "../lib/backend";
import { changeLines, MAX_LINES } from "../lib/apply";
import { tip } from "./TipLayer";

/** The texts of one tool: its namespace holds apply_batch, confirm, confirm_yes and all_done. */
export type ApplyTexts = "dates" | "duplicates" | "batch";

const TIPS: Record<ApplyTexts, { apply: string; confirm: string }> = {
  dates: { apply: "tips.apply", confirm: "tips.confirm" },
  duplicates: { apply: "tips.apply_bin", confirm: "tips.confirm_bin" },
  batch: { apply: "tips.apply_copies", confirm: "tips.confirm_copies" },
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
}

/**
 * IV-27: the one place where a Vollmond tool changes files. It sits at the bottom of the window
 * (sticky), so the next step is always in view: the preview "now → after" of every change
 * (point 6), the batches (point 5, a trial of 10 for 100+, point 14), the confirmation with the
 * number of files, and after the last batch what was done and where to undo it.
 */
export function ApplyPanel({ preview, texts, children, list = true, onBatchDone }: ApplyPanelProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const [nextBatch, setNextBatch] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const batches = preview.summary.batches;
  const batch = batches[nextBatch];

  const applyNext = async () => {
    if (!batch) return;
    const [start, end] = batch;
    setBusy(true);
    setConfirming(false);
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
      {batch && !confirming && (
        <button type="button" className="button button--primary" disabled={busy || preview.summary.changes === 0} onClick={() => setConfirming(true)} {...tip(t(TIPS[texts].apply))}>
          {t(`${texts}.apply_batch`, { n: nextBatch + 1, of: batches.length, count: batch[1] - batch[0] })}
        </button>
      )}
      {batch && confirming && (
        <div className="tools__row">
          <span>{t(`${texts}.confirm`, { count: batch[1] - batch[0] })}</span>
          <button type="button" className="button button--primary" disabled={busy} onClick={() => void applyNext()} {...tip(t(TIPS[texts].confirm))}>
            {t(`${texts}.confirm_yes`)}
          </button>
          <button type="button" className="button" onClick={() => setConfirming(false)} {...tip(t("tips.cancel"))}>
            {t("common.cancel")}
          </button>
        </div>
      )}
      {goingOn && <p className="dialog__text dialog__muted">{t("tools.applied_so_far", { count: applied })}</p>}
      {allDone && (
        <p className="dialog__text tools__done" role="status">
          ✓ {t(`${texts}.all_done`)}
        </p>
      )}
      {error && (
        <p className="dialog__text tools__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
