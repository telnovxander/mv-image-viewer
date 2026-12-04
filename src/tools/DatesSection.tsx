import { CalendarClock } from "lucide-react";
import { useReducer, useState } from "react";
import { useTranslation } from "react-i18next";
import { inputToStamp } from "../components/DateEditDialog";
import { transferReport, type TransferReport, datesPreview, isBackendError, manualDatesPreview, datesRows, type ManualDates, type ApplyReport, type DateRow, type Plan, type PlanSummary } from "../lib/backend";
import { tip } from "./TipLayer";
import { ApplyPanel } from "./ApplyPanel";
import { DATE_ACTIONS, datesFlow, filterRows, fixableCount, stampText, visibleRows, withoutDate, type DateAction, type DateFilter, type DatesFlow, type DatesFlowEvent } from "../lib/dates";

const ROW = 22;
const VIEW = 264;

interface DatesSectionProps {
  folder: string;
  recursive: boolean;
  /** A batch was applied: the journal shows it. */
  onApplied: () => void;
}

const baseName = (path: string) => path.split(/[\\/]/).pop() ?? path;

type Preview = { plan: Plan; summary: PlanSummary };
const START: DatesFlow<Preview> = { chosen: new Set(), preview: null, previewOf: null };
type Flow = DatesFlow<Preview>;
type FlowEvent = DatesFlowEvent<Preview>;
const flow = (state: Flow, event: FlowEvent): Flow => datesFlow(state, event);

/**
 * IV-14: dates of the indexed folder — EXIF, file name, file time — with mismatches lit, three
 * filters, and fixing through the shared preview and journal (IV-13): totals first, batches of at
 * most 500 (a trial of 10 for 100+), each confirmed with its number of files.
 */
export function DatesSection({ folder, recursive, onApplied }: DatesSectionProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const [rows, setRows] = useState<DateRow[] | null>(null);
  const [filter, setFilter] = useState<DateFilter>("mismatches");
  const [top, setTop] = useState(0);
  /** IV-29: the chosen photos and the open preview (a preview never resets the choice). */
  const [{ chosen, preview, previewOf }, dispatch] = useReducer(flow, START);
  /** The way the preview was made, for its summary line. */
  const [previewAction, setPreviewAction] = useState<DateAction | "folder">("folder");
  const [withSuspicious, setWithSuspicious] = useState(false);
  const [busy, setBusy] = useState(false);
  /** A new preview starts a new apply panel. */
  const [previewId, setPreviewId] = useState(0);
  /** IV-27: the files were changed: the table shows them as they are now. */
  const [fixed, setFixed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  /** IV-16: the report before copying to a phone. */
  const [transfer, setTransfer] = useState<TransferReport | null>(null);
  const [manualMode, setManualMode] = useState<DateAction>("from_metadata");
  /** A setting of the dates changed: a preview made with the old one closes (IV-29). */
  const changed = () => dispatch({ type: "settings_changed" });
  const [manualDate, setManualDate] = useState("");
  const [stepMinutes, setStepMinutes] = useState(1);
  const [shiftHours, setShiftHours] = useState(0);
  const [shiftMinutes, setShiftMinutes] = useState(0);
  const [approxYear, setApproxYear] = useState(2005);
  const [approxPart, setApproxPart] = useState(0);

  const errorText = (e: unknown) =>
    isBackendError(e) ? t(`error.${e.code}`, { path: e.path }) : String(e);

  /** Read the dates again: IV-27, from the files as they are now (the index is brought up to date first). */
  const readRows = async () => {
    setBusy(true);
    try {
      setRows(await datesRows(folder, recursive));
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };

  const load = async () => {
    setError(null);
    dispatch({ type: "close_preview" });
    setFixed(0);
    await readRows();
  };

  /** A batch was written: the journal and the table show it at once (the preview stays for the next batch). */
  const afterBatch = (done: ApplyReport) => {
    onApplied();
    setFixed((n) => n + done.applied);
    void readRows();
  };

  const makePreview = async (suspicious = withSuspicious) => {
    setError(null);
    try {
      const made = await datesPreview(folder, recursive, suspicious);
      setPreviewId((n) => n + 1);
      setPreviewAction("folder");
      dispatch({ type: "preview", preview: made, of: "folder" });
    } catch (e) {
      setError(errorText(e));
    }
  };

  const manualHow = (): ManualDates | null => {
    if (manualMode === "from_metadata") return { mode: "from_metadata" };
    if (manualMode === "shift") return { mode: "shift", seconds: shiftHours * 3600 + shiftMinutes * 60 };
    if (manualMode === "approximate") {
      // 1–12: a month; 13–16: spring, summer, autumn, winter; 0: the whole year.
      if (approxPart >= 13) return { mode: "approximate", year: approxYear, season: approxPart - 12 };
      return { mode: "approximate", year: approxYear, ...(approxPart > 0 ? { month: approxPart } : {}) };
    }
    const stamp = inputToStamp(manualDate);
    if (!stamp) return null;
    return manualMode === "same" ? { mode: "same", date: stamp } : { mode: "step", start: stamp, step_seconds: stepMinutes * 60 };
  };

  const manualPreview = async (suspicious = withSuspicious) => {
    const how = manualHow();
    if (!how || !rows) return;
    setError(null);
    const paths = rows.filter((r) => chosen.has(r.path)).map((r) => r.path);
    try {
      const made = await manualDatesPreview(paths, how, suspicious);
      setPreviewId((n) => n + 1);
      setPreviewAction(manualMode);
      dispatch({ type: "preview", preview: made, of: "chosen" });
    } catch (e) {
      setError(errorText(e));
    }
  };

  const toggle = (path: string) => dispatch({ type: "toggle", path });

  const shown = rows ? filterRows(rows, filter) : [];
  const [first, last] = visibleRows(top, VIEW, shown.length, ROW);

  return (
    <section className="tools__section" aria-labelledby="tools-dates">
      <h3 id="tools-dates" className="tools__heading">
        <CalendarClock size={16} aria-hidden="true" />
        {t("dates.title")}
      </h3>
      <p className="dialog__text tools__why">{t("dates.why")}</p>
      <div className="tools__row">
        <button type="button" className="button" disabled={busy} onClick={() => void load()} {...tip(t("tips.dates_show"))}>
          {t(rows ? "dates.reload" : "dates.show")}
        </button>
        <button
          type="button"
          className="button"
          {...tip(t("tips.transfer"))}
          onClick={() => {
            setError(null);
            void transferReport(folder, recursive)
              .then(setTransfer)
              .catch((e: unknown) => setError(errorText(e)));
          }}
        >
          {t("transfer.prepare")}
        </button>
        {rows && (
          <div className="segmented" role="radiogroup" aria-label={t("dates.filter")} {...tip(t("tips.filter"))}>
            {(["all", "mismatches", "no_date_taken"] as const).map((f) => (
              <label key={f} className={`segmented__item${filter === f ? " segmented__item--on" : ""}`}>
                <input type="radio" name="dates-filter" checked={filter === f} onChange={() => setFilter(f)} />
                {t(`dates.filter_${f}`)}
              </label>
            ))}
          </div>
        )}
      </div>
      {transfer && (
        <div className="tools__preview" role="status">
          <p className="dialog__text">{t("transfer.total", { count: transfer.total, ready: transfer.ready })}</p>
          <ul className="tools__journal">
            {transfer.fixable_taken > 0 && <li>{t("transfer.fixable_taken", { count: transfer.fixable_taken })}</li>}
            {transfer.fixable_file_date > 0 && <li>{t("transfer.fixable_file_date", { count: transfer.fixable_file_date })}</li>}
            {transfer.file_date_only.length > 0 && <li>{t("transfer.file_date_only", { count: transfer.file_date_only.length })}</li>}
            {transfer.no_date.length > 0 && <li>{t("transfer.no_date", { count: transfer.no_date.length })}</li>}
            {transfer.suspicious > 0 && <li>{t("transfer.suspicious", { count: transfer.suspicious })}</li>}
          </ul>
          <p className="dialog__text dialog__muted">{t("transfer.advice")}</p>
          {(transfer.fixable_taken > 0 || transfer.fixable_file_date > 0) && (
            <button
              type="button"
              className="button button--primary"
              {...tip(t("tips.dates_fix_folder"))}
              onClick={() => {
                if (!rows) void load();
                void makePreview();
              }}
            >
              {t("dates.fix_folder_action")}
            </button>
          )}
        </div>
      )}
      {rows && (
        <>
          <p className="dialog__text dialog__muted">{t("dates.count", { count: shown.length, total: rows.length })}</p>
          <div className="dates__table" role="table" aria-label={t("dates.title")}>
            <div className="dates__row dates__row--head" role="row">
              <span role="columnheader" {...tip(t("tips.choose_shown"))}>
                <input
                  type="checkbox"
                  aria-label={t("dates.choose_shown")}
                  checked={shown.length > 0 && shown.every((r) => chosen.has(r.path))}
                  onChange={(event) => dispatch({ type: "choose", paths: event.target.checked ? shown.map((r) => r.path) : [] })}
                />{" "}
                {t("dates.file")}
              </span>
              <span role="columnheader" tabIndex={0} {...tip(t("tips.col_taken"))}>{t("dates.taken")}</span>
              <span role="columnheader" tabIndex={0} {...tip(t("tips.col_from_name"))}>{t("dates.from_name")}</span>
              <span role="columnheader" tabIndex={0} {...tip(t("tips.col_modified"))}>{t("dates.modified")}</span>
              <span role="columnheader" tabIndex={0} {...tip(t("tips.col_proposed"))}>{t("dates.proposed")}</span>
            </div>
            <div className="dates__body" style={{ height: VIEW }} onScroll={(event) => setTop(event.currentTarget.scrollTop)}>
              <div style={{ height: shown.length * ROW, position: "relative" }}>
                {shown.slice(first, last).map((r, i) => (
                  <div
                    key={r.path}
                    role="row"
                    className={`dates__row${r.mismatch ? " dates__row--mismatch" : ""}${r.suspicious ? " dates__row--suspicious" : ""}`}
                    style={{ transform: `translateY(${(first + i) * ROW}px)` }}
                    title={r.path}
                  >
                    <span>
                      <input type="checkbox" aria-label={baseName(r.path)} {...tip(t("tips.dates_row"))} checked={chosen.has(r.path)} onChange={() => toggle(r.path)} /> {baseName(r.path)}
                    </span>
                    <span className={r.fixes.includes("taken") ? "mono dates__cell--fix" : "mono"}>{stampText(r.taken, language)}</span>
                    <span className="mono">{stampText(r.from_name?.stamp ?? null, language)}</span>
                    <span className={r.fixes.includes("file_modified") ? "mono dates__cell--fix" : "mono"}>{stampText(r.modified, language)}</span>
                    <span className="mono">
                      {stampText(r.proposed, language)}
                      {r.suspicious && ` ⚠ ${t("dates.suspicious")}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="dialog__text dialog__muted">
            <span className="dates__legend" aria-hidden="true" /> {t("dates.legend")}
          </p>
        </>
      )}
      {rows && (
        // IV-29: one block says what will be done, with one main button that names the result.
        <div className="tools__manual">
          {chosen.size === 0 ? (
            <>
              <p className="dialog__text">{t("dates.nothing_chosen")}</p>
              <div className="tools__row">
                <button type="button" className="button button--primary" disabled={busy || fixableCount(rows, withSuspicious) === 0} onClick={() => void makePreview()} {...tip(t("tips.dates_fix_folder"))}>
                  {t("dates.fix_folder", { count: fixableCount(rows, withSuspicious) })}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="dialog__text">{t("dates.manual_title", { count: chosen.size })}</p>
              <div className="tools__row">
                <select
                  className="select"
                  aria-label={t("dates.manual_how")}
                  {...tip(t("tips.manual_how"))}
                  value={manualMode}
                  onChange={(event) => {
                    setManualMode(event.target.value as DateAction);
                    changed();
                  }}
                >
                  {DATE_ACTIONS.map((m) => (
                    <option key={m} value={m}>
                      {t(`dates.manual_${m}`)}
                    </option>
                  ))}
                </select>
                {(manualMode === "same" || manualMode === "step") && (
                  <input
                    type="datetime-local"
                    step={1}
                    aria-label={t("date_edit.date")}
                    {...tip(t("tips.manual_date"))}
                    value={manualDate}
                    onChange={(event) => {
                      setManualDate(event.target.value);
                      changed();
                    }}
                  />
                )}
                {manualMode === "step" && (
                  <label className="field field--row tools__inline">
                    <span>{t("dates.manual_step_minutes")}</span>
                    <input
                      className="number-input"
                      type="number"
                      min={1}
                      {...tip(t("tips.manual_step"))}
                      value={stepMinutes}
                      onChange={(event) => {
                        setStepMinutes(Math.max(1, Number(event.target.value)));
                        changed();
                      }}
                    />
                  </label>
                )}
                {manualMode === "shift" && (
                  <>
                    <label className="field field--row tools__inline">
                      <span>{t("dates.manual_hours")}</span>
                      <input
                        className="number-input"
                        type="number"
                        {...tip(t("tips.manual_shift"))}
                        value={shiftHours}
                        onChange={(event) => {
                          setShiftHours(Number(event.target.value));
                          changed();
                        }}
                      />
                    </label>
                    <label className="field field--row tools__inline">
                      <span>{t("dates.manual_minutes")}</span>
                      <input
                        className="number-input"
                        type="number"
                        {...tip(t("tips.manual_shift"))}
                        value={shiftMinutes}
                        onChange={(event) => {
                          setShiftMinutes(Number(event.target.value));
                          changed();
                        }}
                      />
                    </label>
                  </>
                )}
                {manualMode === "approximate" && (
                  <>
                    <input
                      className="number-input"
                      type="number"
                      aria-label={t("date_edit.year")}
                      {...tip(t("tips.approx_year"))}
                      min={1826}
                      max={2200}
                      value={approxYear}
                      onChange={(event) => {
                        setApproxYear(Number(event.target.value));
                        changed();
                      }}
                    />
                    <select
                      className="select"
                      aria-label={t("date_edit.month")}
                      {...tip(t("tips.approx_part"))}
                      value={approxPart}
                      onChange={(event) => {
                        setApproxPart(Number(event.target.value));
                        changed();
                      }}
                    >
                      <option value={0}>{t("date_edit.whole_year")}</option>
                      {[1, 2, 3, 4].map((season) => (
                        <option key={`s${season}`} value={12 + season}>
                          {t(`dates.season_${season}`)}
                        </option>
                      ))}
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {new Intl.DateTimeFormat(language, { month: "long" }).format(new Date(2000, i, 1))}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>
              <p className="dialog__text dialog__muted">{t(`dates.manual_${manualMode}_hint`)}</p>
              {manualMode === "from_metadata" && withoutDate(rows, chosen) > 0 && (
                <p className="dialog__text tools__warning">⚠ {t("dates.without_date", { count: withoutDate(rows, chosen) })}</p>
              )}
              <div className="tools__row">
                <button type="button" className="button button--primary" disabled={busy || manualHow() === null} onClick={() => void manualPreview()} {...tip(t("tips.manual_preview"))}>
                  {t("dates.change_chosen", { count: chosen.size })}
                </button>
                <button type="button" className="link-button" onClick={() => dispatch({ type: "choose", paths: [] })} {...tip(t("tips.unchoose"))}>
                  {t("dates.unchoose")}
                </button>
              </div>
            </>
          )}
          <label className="field field--row tools__inline" {...tip(t("tips.with_suspicious"))}>
            <input
              type="checkbox"
              checked={withSuspicious}
              onChange={(event) => {
                setWithSuspicious(event.target.checked);
                changed();
              }}
            />
            <span>{t("dates.with_suspicious")}</span>
          </label>
        </div>
      )}
      {preview && (
        <div className="tools__actions">
          <ApplyPanel key={previewId} preview={preview} texts="dates" onBatchDone={afterBatch} onClose={() => dispatch({ type: "close_preview" })}>
            <p className="dialog__text">
              {t(previewOf === "folder" ? "dates.summary" : `dates.summary_${previewAction}`, { count: preview.summary.files, changes: preview.summary.changes })}
              {preview.summary.suspicious > 0 && ` ${t("dates.summary_suspicious", { count: preview.summary.suspicious })}`}
            </p>
            {preview.plan.changes.some((c) => c.field === "taken" && c.before !== null) && <p className="dialog__text tools__warning">⚠ {t("dates.overwrites")}</p>}
          </ApplyPanel>
        </div>
      )}
      {fixed > 0 && <p className="dialog__text dialog__muted" role="status">{t("dates.applied", { count: fixed })} {t("dates.table_now")}</p>}
      {error && (
        <p className="dialog__text tools__error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
