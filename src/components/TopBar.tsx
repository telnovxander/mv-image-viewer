import { FolderOpen, Maximize2, Minimize2, Pause, Pin, PinOff, Play, Settings as SettingsIcon, Wrench, ZoomIn, ZoomOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Mode } from "../lib/settings";
import { HelpMenu, type HelpItem } from "./HelpMenu";
import { LanguageSelect } from "./LanguageSelect";
import { ModeIcon } from "./ModeIcon";

interface TopBarProps {
  mode: Mode;
  visible: boolean;
  onOpen: () => void;
  onToggleMode: () => void;
  onTools: () => void;
  onSettings: () => void;
  /** An item of the "?" menu (IV-20). */
  onHelp: (item: HelpItem) => void;
  onHelpMenu: (open: boolean) => void;
  /** The slideshow button (IV-20): start · stop, as Space. */
  slideshow: boolean;
  canSlideshow: boolean;
  onSlideshow: () => void;
  /** The magnifiers (IV-22): one zoom step out (-1) or in (1), as Ctrl+minus / plus. */
  canZoom: boolean;
  onZoom: (direction: 1 | -1) => void;
  /** Full screen (IV-23): the button enters and leaves it, as F11. */
  fullscreen: boolean;
  onFullscreen: () => void;
  onLanguage: (code: string) => void;
  /** The mouse is over the bar. */
  onHover: (inside: boolean) => void;
  /** A button of the bar has the keyboard focus (focus left by a mouse click does not count). */
  onKeyboardFocus: (focused: boolean) => void;
  /** IV-26: the pin: pinned, the bar is always in view; unpinned, while the mouse is at the top. */
  pinned: boolean;
  onPin: () => void;
}

/** The bar over the image: pinned it is always in view, unpinned it shows while the mouse is at the top (IV-26). */
export function TopBar(props: TopBarProps) {
  const { mode, visible, onOpen, onToggleMode, onTools, onSettings, onHelp, onHelpMenu, slideshow, canSlideshow, onSlideshow, canZoom, onZoom, fullscreen, onFullscreen, onLanguage, onHover, onKeyboardFocus, pinned, onPin } = props;
  const { t } = useTranslation();
  const modeName = mode === "sichel" ? "Sichel" : "Vollmond";
  const slideLabel = t(slideshow ? "slideshow.stop" : "slideshow.start", { shortcut: t("keys.Space") });
  return (
    <header
      className={visible ? "topbar topbar--visible" : "topbar"}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onFocus={(event) => onKeyboardFocus(event.target.matches(":focus-visible"))}
      onBlur={() => onKeyboardFocus(false)}
    >
      <button type="button" className="icon-button" onClick={onOpen} title={t("open.button", { shortcut: "Ctrl+O" })} aria-label={t("open.button", { shortcut: "Ctrl+O" })}>
        <FolderOpen size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="topbar__mode"
        onClick={onToggleMode}
        title={t("mode.toggle", { shortcut: "Ctrl+M" })}
        aria-pressed={mode === "vollmond"}
      >
        <ModeIcon mode={mode} />
        <span>{modeName}</span>
      </button>
      {mode === "vollmond" && (
        <button type="button" className="icon-button icon-button--accent" onClick={onTools} title={t("tools.title")} aria-label={t("tools.title")}>
          <Wrench size={16} aria-hidden="true" />
        </button>
      )}
      <button type="button" className="icon-button" onClick={onSlideshow} disabled={!canSlideshow} aria-pressed={slideshow} title={slideLabel} aria-label={slideLabel}>
        {slideshow ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
      </button>
      <button type="button" className="icon-button" onClick={() => onZoom(-1)} disabled={!canZoom} title={t("zoom.out", { shortcut: "Ctrl+−" })} aria-label={t("zoom.out", { shortcut: "Ctrl+−" })}>
        <ZoomOut size={16} aria-hidden="true" />
      </button>
      <button type="button" className="icon-button" onClick={() => onZoom(1)} disabled={!canZoom} title={t("zoom.in", { shortcut: "Ctrl++" })} aria-label={t("zoom.in", { shortcut: "Ctrl++" })}>
        <ZoomIn size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="icon-button"
        onClick={onFullscreen}
        aria-pressed={fullscreen}
        title={t(fullscreen ? "fullscreen.leave" : "fullscreen.enter", { shortcut: "F11" })}
        aria-label={t(fullscreen ? "fullscreen.leave" : "fullscreen.enter", { shortcut: "F11" })}
      >
        {fullscreen ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
      </button>
      <div className="topbar__spacer" />
      <LanguageSelect onChange={onLanguage} />
      <HelpMenu onChoose={onHelp} onOpenChange={onHelpMenu} />
      <button
        type="button"
        className="icon-button"
        onClick={onPin}
        aria-pressed={pinned}
        title={t(pinned ? "topbar.unpin" : "topbar.pin")}
        aria-label={t(pinned ? "topbar.unpin" : "topbar.pin")}
      >
        {pinned ? <Pin size={16} aria-hidden="true" fill="currentColor" /> : <PinOff size={16} aria-hidden="true" />}
      </button>
      <button type="button" className="icon-button" onClick={onSettings} title={t("settings.title")} aria-label={t("settings.title")}>
        <SettingsIcon size={16} aria-hidden="true" />
      </button>
    </header>
  );
}
