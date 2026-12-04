// IV-29: the preview is the question at once — "Yes, …" and Cancel, no separate "apply" step.
import { renderToStaticMarkup } from "react-dom/server";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { beforeAll, describe, expect, it } from "vitest";
import { LOCALES } from "../lib/locales";
import type { Plan, PlanSummary } from "../lib/backend";
import { ApplyPanel } from "./ApplyPanel";
import dates from "./DatesSection.tsx?raw";
import duplicates from "./DuplicatesSection.tsx?raw";
import similar from "./SimilarSection.tsx?raw";
import batch from "./BatchSection.tsx?raw";

beforeAll(async () => {
  await i18n.use(initReactI18next).init({
    resources: Object.fromEntries(Object.entries(LOCALES).map(([code, messages]) => [code, { translation: messages }])),
    lng: "en",
    fallbackLng: "en",
    interpolation: { escapeValue: false },
  });
});

const preview = (files: number, batches: [number, number][]): { plan: Plan; summary: PlanSummary } => ({
  plan: {
    tool: "dates",
    changes: Array.from({ length: files }, (_, i) => ({ path: `/p/${i}.jpg`, field: "file_modified", before: null, after: "2020-01-01T10:00:00", suspicious: false })),
  },
  summary: { files, changes: files, suspicious: 0, batches, warnings: [] },
});

const render = (p: ReturnType<typeof preview>) =>
  renderToStaticMarkup(<ApplyPanel preview={p} texts="dates" onBatchDone={() => undefined} onClose={() => undefined} />);

describe("ApplyPanel (IV-29)", () => {
  it("shows the changes and the question with Yes and Cancel at once", () => {
    const html = render(preview(3, [[0, 3]]));
    expect(html).toContain(i18n.t("dates.confirm", { count: 3 }));
    expect(html).toContain(`>${i18n.t("dates.confirm_yes")}</button>`);
    expect(html).toContain(`>${i18n.t("common.cancel")}</button>`);
    expect(html.match(/<button/g)).toHaveLength(2);
  });

  it("names the batch when there are several", () => {
    const html = render(preview(120, [[0, 10], [10, 120]]));
    expect(html).toContain(i18n.t("tools.batch_of", { n: 1, of: 2 }));
    expect(html).toContain(i18n.t("dates.confirm", { count: 10 }));
  });

  it("with nothing to change it says so and only closes", () => {
    const html = render(preview(0, []));
    expect(html).toContain(i18n.t("tools.nothing_to_change"));
    expect(html).not.toContain(i18n.t("dates.confirm_yes"));
  });

  it("every tool opens it with one main button that names the result", () => {
    expect(dates).toMatch(/button--primary(?:=>|[^>])*>\s*\{t\("dates\.change_chosen"/);
    expect(dates).toMatch(/button--primary(?:=>|[^>])*>\s*\{t\("dates\.fix_folder"/);
    for (const source of [duplicates, similar]) expect(source).toMatch(/button--primary(?:=>|[^>])*>\s*\{t\("duplicates\.action"/);
    expect(batch).toMatch(/button--primary(?:=>|[^>])*>\s*\{t\("batch\.action"\)/);
    for (const source of [dates, duplicates, similar, batch]) expect(source).toMatch(/onClose=\{/);
  });
});
