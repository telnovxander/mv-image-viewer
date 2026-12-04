# Spiegelmond

A fast image viewer for Windows 10/11, part of the Moonshine Vibecoder family: open a photo and
see it at once. Only the basics, the picture comes first.

> Status: skeleton (IV-01), the family style (IV-11), languages (IV-12), zoom (IV-02) and browsing the folder (IV-03) — one window, opens an image from the
> command line, the open dialog or by dropping it into the window; light and dark theme, Sichel and
> Vollmond. Zoom, folder browsing, EXIF and the rest follow (IV-02…IV-19).

## Installation

Download `Spiegelmond-Setup-<version>.exe` (the artifact `Spiegelmond-windows` of a CI run) and run
it: **Next → Install → Finish**. It installs for the current user into `%LOCALAPPDATA%\Programs\Spiegelmond`,
without administrator rights and without UAC, in the language of Windows (Russian, English or
German; English otherwise). It adds Spiegelmond to Start and the desktop and to "Open with" of
the file types ticked on the **File types** page (IV-20: JPEG, PNG, GIF, WebP, BMP, AVIF, TIFF,
HEIC, RAW — all ticked at first; a silent install takes all of them, `/FORMATS=jpeg,png` only
those groups). Unticking a type on an update removes only Spiegelmond's own entries for it; the
uninstaller removes them all. The finish page has a box (not ticked) to add `iv` to your PATH; a silent
install does that with `Spiegelmond-Setup-<version>.exe /S /PATH`.

`Spiegelmond-<version>-portable.exe` runs without installing: put it in any folder, start it, or
drop a photo on it, or `Spiegelmond-<version>-portable.exe photo.jpg`.

**Spiegelmond as the default program for photos.** Windows does not let a program make itself the
default silently (since Windows 8 the choice is the user's and protected), and the installer never
makes Spiegelmond the default of any type by itself, not even of one no program owns (IV-25: Chrome
blocked the 0.6.0 download as harmful while it did; an update takes such a default back). So (IV-21):

- the finish page has a box, ticked, **Make Spiegelmond the default for photos**: Finish opens
  Settings → Apps → Default apps at Spiegelmond (`ms-settings:defaultapps?registeredAppUser=Spiegelmond`;
  Windows 10 opens the Default apps page), choose **Set default** there, or a program for each type;
- the same page later: Settings of Spiegelmond → **Make Spiegelmond the default…**;
- or right-click a photo → Open with → Choose another app → Spiegelmond → "Always".

A silent install never opens Settings.

**From the command line.** With the PATH box ticked, a new terminal opens images with
`iv photo.jpg` or `iv "D:\Fotos\2026\IMG_0001.HEIC"` (a running Spiegelmond shows it in its window).

### Uninstalling

Settings → Apps → Installed apps → Spiegelmond → Uninstall (or Start → Spiegelmond → "Uninstall
Spiegelmond", or Control Panel → Programs). Two clicks, no UAC, in the language of Windows; a
running Spiegelmond is closed first. Removed: the program, its shortcuts, "Open with" and Default
apps entries, the PATH entry and the thumbnail cache (`%LOCALAPPDATA%\Spiegelmond\cache`). Kept:
your settings (the box "Also delete my settings" removes them too), the journal of metadata changes
(`%LOCALAPPDATA%\Spiegelmond\journal`, your way back) and, of course, your photos. If Spiegelmond
was the default program, Windows asks which program to use the next time you open such a photo.
A Spiegelmond button pinned to the taskbar stops working; Windows removes it or it can be unpinned
with a right click. Installing again afterwards starts from scratch.

### If Windows blocks the installation

The installer is not signed: a code signing certificate costs money, and free ways are still being
checked (MV-12). Windows therefore shows one of two windows. The text below can be forwarded as it is.

**Если Windows блокирует установку (по-русски)**

- *Синее окно «Windows защитила ваш компьютер»* (SmartScreen): нажмите «Подробнее», затем
  «Выполнить в любом случае». Это нормально для программ без платной подписи.
- *Окно «Интеллектуальное управление приложениями заблокировало…»* (Smart App Control): кнопки
  «всё равно запустить» нет, исключений для отдельных программ Windows не делает. Пока программа не
  подписана, поставить её можно только выключив эту функцию: «Пуск → Безопасность Windows →
  Управление приложениями/браузером → Параметры интеллектуального управления приложениями → Выкл.»
  Это снижает защиту компьютера; решайте сами, нужна ли вам эта программа настолько.

**If Windows blocks the installation (English)**

- *Blue window "Windows protected your PC"* (SmartScreen): click "More info", then "Run anyway".
  This is normal for programs without a paid signature.
- *"Smart App Control blocked …"*: there is no "run anyway", and Windows makes no exceptions for
  single programs. Until the program is signed, the only way is to turn the feature off: "Start →
  Windows Security → App & browser control → Smart App Control settings → Off". This lowers the
  protection of the computer; decide whether you need the program that much.

**Wenn Windows die Installation blockiert (Deutsch)**

- *Blaues Fenster „Der Computer wurde durch Windows geschützt"* (SmartScreen): auf „Weitere
  Informationen" klicken, dann auf „Trotzdem ausführen". Das ist bei Programmen ohne kostenpflichtige
  Signatur normal.
- *„Die intelligente App-Steuerung hat … blockiert"* (Smart App Control): Es gibt kein „Trotzdem
  ausführen", und Windows macht keine Ausnahmen für einzelne Programme. Solange das Programm nicht
  signiert ist, geht es nur, wenn die Funktion ausgeschaltet wird: „Start → Windows-Sicherheit →
  App- & Browsersteuerung → Einstellungen für die intelligente App-Steuerung → Aus". Das senkt den
  Schutz des Computers; entscheiden Sie selbst, ob Sie das Programm so dringend brauchen.

The names of the menu items can differ slightly between Windows versions. The program never asks
to turn anything off by itself, and it does not try to get around these checks.

## Where the data is

Settings: `%LOCALAPPDATA%\Spiegelmond\settings.json` (theme, background behind the image,
language, sort order, slideshow interval — 3 seconds by default —, film strip; every start begins in Sichel); thumbnails: `%LOCALAPPDATA%\Spiegelmond\cache`;
journal of metadata changes: `%LOCALAPPDATA%\Spiegelmond\journal`; the portable build keeps them in `Spiegelmond-data` next to its exe if that folder can
be written. Spiegelmond never changes your files without an explicit command; deleting goes only to
the Recycle Bin (see `CLAUDE.md`, "Safety").

## Licences

Spiegelmond itself: see the repository. HEIC decoding uses **libheif** and **libde265**, both under
the GNU LGPL 3.0, as separate DLLs loaded at run time (unchanged, dynamically linked). Their licence
texts, versions and where their sources are ship with the program in `licenses\heif\` of the
program folder (in the repository: `vendor/heif/`, made by the manual workflow `heif-dlls`).

## Keyboard shortcuts

Generated from `src/lib/hotkeys.json` (`node scripts/hotkeys-markdown.mjs --write`); the "?" / F1 help
reads the same table.

<!-- hotkeys:begin (generated by scripts/hotkeys-markdown.mjs) -->
| Key | Action |
|---|---|
| ← → · PgUp PgDn | Previous · next image in the folder |
| Home · End | First · last image |
| wheel | Previous · next image with the mouse wheel |
| Ctrl+wheel · Ctrl++ · Ctrl+− | Zoom in · out (Ctrl+wheel and pinch — to the cursor) |
| Ctrl+0 | Fit to the window |
| 1 | Actual size (100 %) |
| double-click | Fit ↔ 100 % at the click |
| Ctrl+click · Ctrl+Alt+click | Zoom in one step · out one step at the clicked point |
| drag · W A S D · ↑ ↓ | Move an enlarged image (← → always browse) |
| F · F11 | Full screen (Esc — leave) |
| Space | Slideshow: start · pause |
| B | Background behind the image: theme · black · checkerboard |
| R · Shift+R | Rotate right · left (view only) |
| Ctrl+S | Write the view rotation into the file (with a preview) |
| I | Information panel |
| E | Set the date taken by hand (preview, undo) |
| T | Thumbnail strip |
| Delete | Delete to the Recycle Bin |
| Ctrl+Z | Undo the deletion |
| Ctrl+C | Copy the image |
| Ctrl+Shift+C | Copy the path |
| Ctrl+O | Open an image |
| Ctrl+M | Switch between Sichel and Vollmond |
| ? · F1 | These keyboard shortcuts |
| Esc | Close a dialog · leave full screen |
<!-- hotkeys:end -->

Opening: `iv path\to\photo.jpg`, a double-click on a file once Spiegelmond is the default viewer
(IV-10), or drag and drop into the window. A second start hands the file to the open window.

Only the image is on screen: the top bar (open, mode, Vollmond tools, language, settings) appears
when the mouse moves and hides after two seconds. Settings: theme (System / Light / Dark), the
background behind the image (as the theme — indigo or silver —, black, checkerboard), language,
About.

Languages: English, Russian, German (`locales/`, MV/I18N.md); the first start follows Windows,
the dropdown in the top bar switches at once. Screenshots: `docs/screenshots/iv-12/`.

Formats: shown by WebView2 itself — JPG, PNG, GIF (animated), WebP (animated), BMP, AVIF; rendered
by `iv-core` and served through the `ivimg` protocol — TIFF (the first page, its orientation
applied) and camera RAW built on TIFF (DNG, CR2, NEF, NRW, ARW, SRW, ORF, RW2, PEF, ERF, 3FR: the
largest embedded JPEG preview, turned like the RAW says). A damaged file shows a placeholder with
its name; browsing goes on. HEIC / HEIF (iPhone photos) are decoded by libheif with libde265, which
the installer puts next to `iv.exe` (`heif.dll`, `libde265.dll`); no codec from the Microsoft Store
is needed. The portable build shows HEIC when those two DLLs lie next to it (copy them from the
program folder); without them a HEIC file shows "no decoder" and browsing goes on.

## Browsing a folder

Opening an image shows it at once; the other images of its folder are listed in the background
(by name in natural order — 2 before 10 —, by date modified, or by date taken once IV-04 reads
EXIF; the order is a setting). There is no wrap-around: at the ends a short hint appears. The two
images on each side are decoded ahead, within a memory budget (`cacheMb`, 512 MB by default,
least recently used out first). Files added or removed meanwhile are picked up on the next
step; a vanished file is skipped.

**T** shows the film strip: thumbnails of the folder along the bottom, the current one lit and in
the middle, a click goes there. Only the thumbnails in view exist in the page, so a folder of
10 000 photos scrolls as smoothly as one of 10. Thumbnails come from the photo's EXIF thumbnail
when it has one, otherwise from a scaled copy; they are built in the background (what is on screen
first) and kept on disk (`%LOCALAPPDATA%\Spiegelmond\cache\thumbs`, at most 256 MB; a changed
photo gets a new thumbnail).

## Vollmond: tools for a photo archive (IV-13)

Spiegelmond always starts in Sichel (IV-29). Ctrl+M switches to Vollmond; the Tools button opens its window (loaded only then, so the viewer
starts as fast as without it). Choose the folder of the archive (with or without subfolders) and
**Read the folder** (called "Index" before 0.6.0): in the background, with progress and **Stop**, Spiegelmond reads which images are there
and their EXIF, then a fingerprint of each file's content (for duplicates), then the thumbnails
(the same cache as the film strip). Nothing is changed in the photos. Opening the same folder again
is instant: only new and changed files are read again (50 000 files: 3.7 s the first time, 0.13 s
again, measured with tiny synthetic files). The index lives in `%LOCALAPPDATA%\Spiegelmond\cache`.

The window explains itself (IV-24): a line at the top says what the tools are for and that nothing
changes without a preview; under each tool's title one or two lines say what it is for; until a
folder is chosen and read, the window says what to press next and lists the tools that will appear;
every button, box, field and column header has a hint (the mouse rests on it ~0.3 s, or the
keyboard reaches it with Tab; screen readers read it as its description), one hint layer for the
whole window (`src/tools/TipLayer.tsx`).

Every tool that will change files (dates, duplicates, batch processing: IV-14…IV-19) works the
same safe way: a preview "before → after" with totals first; at most 500 files at once, and for
100 files or more a trial batch of 10 first; a warning for folders synced to a cloud (OneDrive,
kDrive, Google Drive, Dropbox…) or on the network; the old values go to the journal of changes
(`%LOCALAPPDATA%\Spiegelmond\journal\operations.jsonl`) before a file is touched; each file is
written next to the original, checked (the picture must stay exactly the same, the new values must
read back) and only then put in place; the first problem stops the batch. The journal is shown in
the Tools window; undoing an operation applies the old values back the same safe way (each tool
adds its Undo button there).

### Dates (IV-14)

After reading the folder, **Show the dates**: for every photo the date taken (EXIF), the date in its file
name (Xiaomi and other Android cameras `IMG_20230512_143000`, Pixel `PXL_…`, WhatsApp
`IMG-20230512-WA0001`, Telegram `photo_2023-05-12_14-30-00`, screenshots, Dropbox
`2023-05-12 14.30.00`) and the file date that phone galleries sort by. Mismatches are marked; the
filters show all files, only mismatches or files without a date taken. With no photo ticked,
**Fix the dates in the folder: N files…** shows what would change: a missing date taken is added from the name (JPEG; written so that every other
piece of metadata and the picture stay exactly as they were), the file date is set to the date
taken. An existing date taken is never changed; dates in the future or before 1990 are left out
unless you tick them. "Yes, change" writes (batch by batch for many files), and every batch can be
undone from the journal.

**One way to start a change (IV-29).** Every Vollmond tool has one main button that names the
result — "Change the dates of 3 files…", "Move 4 files to the Recycle Bin…", "Make the copies…". It
opens the preview "before → after", which asks once: "Yes, …" writes, Cancel writes nothing. A
preview never resets the ticked photos; ticking others or changing the way of setting dates closes
a preview that no longer matches.

### Dates by hand (IV-15)

In the dates table, tick the photos (or "Choose all shown") and set their dates: **file dates from
the date taken** (IV-29, the first choice — the file dates "created" and "modified" become the date
taken from EXIF, or from the file name when EXIF has none; the date taken itself stays; "created"
is set on Windows only), one date for all,
a start date with a step (each next photo a minute later, so the order stays), a shift of every date
taken (a camera left in another time zone), or an approximate date — a year, a month or a season
("summer 2005"): the middle of the period is written and the journal says it was approximate. In
the viewer, **D** (or "Change the date taken" in the I panel) does the same for the current photo.
Replacing a date taken a photo already has is your explicit choice; the preview says so, and undo
brings the old one back.

### Videos and the phone (IV-16)

The dates tools handle videos too (MP4, MOV, M4V, 3GP): their creation time inside the file
(QuickTime, stored in UTC) is read and written in place — only those few bytes change, the video
data is checked to stay the same. Spiegelmond still does not play videos.

**Why photos land on the wrong day on a phone, and what helps.** Android's media index takes the
date taken from inside the file — EXIF `DateTimeOriginal` for photos, the creation time for videos.
Without it, galleries fall back to the file date or to the day the file was added, and copying
from a PC often resets the file date. One report about the Xiaomi Gallery (MIUI/HyperOS) even
shows files without a date inside staying on the day of copying although their file dates were
restored. So:

1. **Tools → Prepare for the phone** before copying: the report lists what would sort wrong; the
   fixes write the date taken into every JPEG and video that has one in its name and set every
   file date to the date taken. PNG screenshots cannot hold a date inside — only their file date
   helps them; files with no date at all need one by hand.
2. Copy as usual (USB cable, Explorer). If the order on the phone is still wrong for some files,
   copy the folder as a ZIP and unpack it on the phone with its file manager: unpacking keeps the
   file dates. Then let the gallery rescan (or restart the phone).

Not checked on a real Xiaomi phone yet: try a small folder first.

## Performance (IV-09)

Measured 2026-11-20 in the cloud: Linux, headless Chromium (the engine of WebView2) **without a
GPU**, so drawing is done in software — a Windows PC with a graphics card is at least as fast.

| What | Result |
|---|---|
| Listing a folder, 5 000 / 20 000 files (`cargo test -p iv-core --release -- --ignored --nocapture`) | ~11 ms / ~50 ms |
| Opening a 50 / 100 / 200 MP JPEG until it is on screen | ~0.2 s each |
| Zooming (Ctrl+wheel, to 32×) and panning a 50 MP photo | 60 frames/s; one 83 ms pause at the first zoom step |
| The same, 100 MP | 60 frames/s; one 133 ms pause at the first zoom step |
| The same, 200 MP | 60 frames/s between pauses of 1–1.5 s (software drawing; a PC with a graphics card is expected to pause less) |
| Film strip of 10 000 files, fast scrolling | 60 frames/s (median frame 16.7 ms, slowest 17.7 ms) |
| Memory over 1 000 images in a row (12 MP each, ±2 decoded ahead, 512 MB budget) | the cache stays at 504 MB; the whole browser grows to ~1.3 GB by image 700 and stays there — no leak |

**No tiling (decision 2026-11-21).** The photo is drawn as one image scaled by the WebView; there is
no pyramid of levels and no drawing in tiles. Up to 100 MP this is smooth. At 200 MP zooming and
panning work but can pause for a moment, and one decoded 200 MP photo takes about 800 MB of memory
(more than the whole 512 MB cache budget, so neighbours of such a photo are not kept decoded ahead).
Tiling (a pyramid from `iv-core`, drawing in pieces) is a separate task, to be done only if photos
of this size really stutter on the PC in daily use.

## Writing a rotation into a file

Only on an explicit Ctrl+S with a preview ("now → after", the number of files). For a JPEG with an
EXIF orientation tag only the 2 bytes of that tag change: the picture, camera data, GPS, colour
profile and Maker Notes stay byte for byte as they were (checked after writing, not assumed). The
old value goes to the journal (`%LOCALAPPDATA%\Spiegelmond\journal\journal.jsonl`) before the file
is touched; the new file is written next to the original, checked and only then put in its place,
and checked again. "Undo" in the notice writes the old value back the same way. Files without the
tag (and other formats) are refused, unchanged. `testdata/orientation-1…8.jpg` show an upright F
in every orientation.

## Build

Requirements: Node.js 22, Rust (stable), on Linux the Tauri system libraries
(`libwebkit2gtk-4.1-dev libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev`).

```
npm ci
npm run tauri dev      # run in development mode (npm run tauri dev -- -- path\to\photo.jpg)
npm run tauri build    # Windows: target/release/bundle/nsis/*-setup.exe and target/release/iv.exe
```

The installer picture (Lumi on the Welcome and Finish pages, MV-15) is `assets/brand/installer/spiegelmond-installer-sidebar.bmp`, an unchanged copy of MV `projects/MV/brand/installer/` (made there from the splash screen by `make-installer-images.py`).

Icons: `scripts/make-icons.sh` rebuilds `src-tauri/icons` from `assets/brand/icon.svg` (32 px and
up) and `assets/brand/icon-small.svg` (16 and 24 px, without craters and glow). The look of the
interface: screenshots in `docs/screenshots/iv-11/` (two themes × two modes, dialogs, splash).
In the browser preview (`npm run dev`, then `http://localhost:1421/?demo`) a demo picture is shown.

## Tests

```
cargo test -p iv-core    # image logic, any OS, no GUI
cargo test --workspace   # all Rust tests
npm test                 # interface logic (Vitest)
npm run lint             # tsc --noEmit, cargo fmt --check, cargo clippy -D warnings
python3 scripts/make-testdata.py   # regenerate testdata/
```

Tests use only the files of `testdata/` (generated by `scripts/make-testdata.py`), copied into a
temporary folder.

CI (GitHub Actions): Linux — lint, `iv-core` and interface tests; Windows — workspace tests,
installer and portable exe as the artifact `Spiegelmond-windows`.
