import { describe, expect, it } from "vitest";
import installer from "../../src-tauri/nsis/installer.nsi?raw";
import tauriConf from "../../src-tauri/tauri.conf.json";
import english from "../../src-tauri/nsis/languages/English.nsh?raw";
import german from "../../src-tauri/nsis/languages/German.nsh?raw";
import russian from "../../src-tauri/nsis/languages/Russian.nsh?raw";

// MV-14: the same installer code and texts in Halbmond and Spiegelmond (this file is identical in
// both repositories): an installed copy is named on the Welcome page, a stale entry counts as not
// installed, a silent downgrade is refused with an exit code, and the texts are human ones.
describe("an installed copy (MV-14)", () => {
  it("is named on the Welcome page with both versions", () => {
    expect(installer).toMatch(/MUI_PAGE_CUSTOMFUNCTION_PRE MvWelcomePre/);
    expect(installer).toMatch(/MUI_WELCOMEPAGE_TEXT "\$\(\w+WelcomeText\)\$MvWelcomeNote"/);
    expect(installer).toMatch(/Function MvWelcomePre[\s\S]*?mvInstalledSame[\s\S]*?mvInstalledOlder[\s\S]*?FunctionEnd/);
  });

  it("a stale entry (folder deleted by hand) is not an installation", () => {
    const checks = installer.match(/\$\{IfNot\} \$\{FileExists\} "\$4\\uninstall\.exe"/g) ?? [];
    expect(checks).toHaveLength(2);
  });

  it("a silent downgrade is refused with a non-zero exit code", () => {
    expect(tauriConf.bundle.windows.allowDowngrades).toBe(false);
    expect(installer).toMatch(/SetErrorLevel 2[^\n]*\n\s+Abort/);
  });

  it("every language has the texts, with the versions, and no machine-translated leftovers", () => {
    for (const [name, file] of [["English", english], ["German", german], ["Russian", russian]] as const) {
      for (const key of ["mvInstalledSame", "mvInstalledOlder", "appRunning", "appRunningOkKill", "failedToKillApp", "silentDowngrades", "unableToUninstall"]) {
        expect(file, `${name} ${key}`).toMatch(new RegExp(`^LangString ${key} `, "m"));
      }
      expect(file, name).toMatch(/LangString mvInstalledSame [^\n]*\$MvInstalledVersion/);
      expect(file, name).toMatch(/LangString mvInstalledOlder [^\n]*\$MvInstalledVersion[^\n]*\$\{VERSION\}/);
      expect(file, name).not.toMatch(/попробуйте еще раз|Failed to kill|Click OK to kill/);
    }
  });
});

// IV-26: the finish page's PATH box was one line high and cut its two-line German and Russian text.
describe("the boxes of the finish page (IV-26)", () => {
  const show = installer.match(/Function IvFinishShow[\s\S]*?FunctionEnd/)?.[0] ?? "";

  it("the PATH box gets two lines, for every installer, before anything can return", () => {
    const resize = show.indexOf("SetWindowPos(p $mui.FinishPage.ShowReadme");
    expect(resize).toBeGreaterThan(0);
    expect(show).toMatch(/IntOp \$9 \$6 \* 2/);
    expect(resize).toBeLessThan(show.indexOf("Return"));
  });

  it("the Default apps box sits under the two lines and has two lines itself", () => {
    expect(show).toMatch(/IntOp \$7 \$3 \+ \$9/);
    expect(show).toMatch(/NSD_CreateCheckbox\} \$2 \$7 \$8 \$9 "\$\(ivMakeDefault\)"/);
  });

  it("no text of the two boxes needs more than two lines in any language", () => {
    // The box is about 50 characters wide in Segoe UI 8 pt (the German PATH text wrapped after 50).
    for (const [name, file] of [["English", english], ["German", german], ["Russian", russian]] as const) {
      for (const key of ["ivAddToPath", "ivMakeDefault"]) {
        const text = new RegExp(`^LangString ${key} \\S+ "([^"]*)"`, "m").exec(file)?.[1] ?? "";
        expect(text.length, `${name} ${key}`).toBeGreaterThan(10);
        expect(text.length, `${name} ${key}: ${text}`).toBeLessThanOrEqual(90);
      }
    }
  });
});
