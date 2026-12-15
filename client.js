window.__ModuleLoader__.load({
  id: 'dsh-cc-sessions-hub',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const PANEL_ID = 'cc-sessions'
    const ENDPOINT = '/_ccpanel/sessions'
    const SESSION_API = '/_ccpanel/session'
    const WAIT_STEP_MS = 60

    // Host OS decides path rules and the label of the "reveal" verb. The
    // renderer runs on the same machine as the host, so userAgent is a safe
    // first guess; /_ccpanel/diag then confirms it.
    let HOST_PLATFORM = /Windows/i.test(String(globalThis.navigator?.userAgent ?? '')) ? 'win32' : ''
    const IS_WIN = () => HOST_PLATFORM === 'win32'
    const REVEAL_LABEL = () => (IS_WIN() ? '资源管理器' : 'Finder')
    /** Absolute as either OS spells it: /x, ~/x, C:\x, C:/x, \\server\share. */
    function isAbsolutePath(text) {
      return (
        /^[A-Za-z]:[\\/]/.test(text) ||
        text.startsWith('\\\\') ||
        text.startsWith('/') ||
        text.startsWith('~/') ||
        text.startsWith('~\\')
      )
    }
    /** Directory part of a path, in either separator style. */
    function dirName(path) {
      return String(path ?? '').replace(/[\\/][^\\/]*$/, '')
    }

    // All colours come from the host theme tokens (authoritative names from
    // @deepseek-ai/dsh-client-ui-theme). Fallbacks only cover a renamed token.
    const T = {
      text: 'var(--dsw-alias-label-primary, currentColor)',
      sub: 'var(--dsw-alias-label-secondary, rgba(128,128,128,0.95))',
      faint: 'var(--dsw-alias-label-tertiary, rgba(128,128,128,0.75))',
      caption: 'var(--dsw-alias-label-caption, rgba(128,128,128,0.62))',
      line: 'var(--dsw-alias-border-l3, rgba(128,128,128,0.20))',
      lineStrong: 'var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
      base: 'var(--dsw-alias-bg-base, transparent)',
      layer1: 'var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.05))',
      layer2: 'var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.09))',
      card: 'var(--dsw-alias-settings-card-fill, rgba(128,128,128,0.05))',
      cardStroke: 'var(--dsw-alias-settings-card-stroke, rgba(128,128,128,0.20))',
      hover: 'var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,0.10))',
      active: 'var(--dsw-alias-interactive-bg-active, rgba(128,128,128,0.16))',
      accent: 'var(--dsw-alias-brand-primary, #4d6bfe)',
      accentText: 'var(--dsw-alias-brand-text, #4d6bfe)',
      ghostFill: 'var(--dsw-alias-button-ghost-active-fill, rgba(128,128,128,0.14))',
      ghostBorder: 'var(--dsw-alias-button-ghost-active-border, rgba(128,128,128,0.32))',
      ok: 'var(--dsw-alias-state-success-primary, #23a55a)',
      warn: 'var(--dsw-alias-state-warn-primary, #e5a11a)',
      err: 'var(--dsw-alias-state-error-primary, #e5544b)',
      idle: 'var(--dsw-alias-state-idle-primary, rgba(128,128,128,0.9))',
    }
    const FONT = 'var(--dsh-font-family-text, inherit)'
    const MONO = 'var(--dsh-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace)'
    const FS = 'var(--dsh-content-font-size, 13px)'
    const FS2 = 'var(--dsh-content-font-size-secondary, 12px)'
    const HAIRLINE = 'var(--dsh-hairline-width, 0.5px)'
    // Calm workstation: soft surfaces, one accent, quiet motion.
    const R = { ctl: 8, card: 12, pill: 999 }
    const SHADOW = {
      card: '0 1px 2px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.05)',
      hover: '0 2px 6px rgba(15,23,42,0.06), 0 14px 34px rgba(15,23,42,0.09)',
      pop: '0 4px 12px rgba(15,23,42,0.08), 0 24px 56px rgba(15,23,42,0.12)',
    }
    const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'
    const TRANS = `background 140ms ${EASE}, border-color 140ms ${EASE}, box-shadow 180ms ${EASE}, transform 160ms ${EASE}, color 140ms ${EASE}`
    const ACCENT_SOFT = 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 10%, transparent)'
    const ACCENT_LINE = 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 30%, transparent)'
    const FS_TITLE = 'var(--dsh-content-font-size, 13px)'
    const NUM = { fontVariantNumeric: 'tabular-nums' }

    /* One line-icon set for the whole panel: 16px box, 1.5 stroke, inherits the
       text colour. The panel used to draw its icons as text glyphs (★ ≡ ● ○ ⌫ ✎ ⋯),
       which render at different optical sizes and weights depending on the
       platform font, so the rail and the row actions never lined up. */
    const ICON_PATHS = {
      star: ['M11.53 3.2a.53.53 0 0 1 .94 0l2.31 4.68a2.12 2.12 0 0 0 1.6 1.16l5.16.75a.53.53 0 0 1 .3.9l-3.74 3.64a2.12 2.12 0 0 0-.61 1.88l.88 5.14a.53.53 0 0 1-.77.56l-4.62-2.43a2.12 2.12 0 0 0-1.97 0L6.4 21.9a.53.53 0 0 1-.77-.56l.88-5.14a2.12 2.12 0 0 0-.61-1.88L2.16 10.7a.53.53 0 0 1 .29-.9l5.17-.75a2.12 2.12 0 0 0 1.6-1.16z'],
      list: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3.5 6h.01', 'M3.5 12h.01', 'M3.5 18h.01'],
      activity: ['M22 12h-4l-3 9L9 3l-3 9H2'],
      clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3.5 2'],
      trash: ['M3 6h18', 'M19 6v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2', 'M10 11v6', 'M14 11v6'],
      pencil: ['M21.2 6.8a2.8 2.8 0 0 0-4-4L4 16l-1 5 5-1z'],
      chevron: ['M6 9l6 6 6-6'],
      plus: ['M12 5v14', 'M5 12h14'],
    }

    function Icon({ name, size = 16, fill = false }) {
      const paths = ICON_PATHS[name] || []
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: fill ? 'currentColor' : 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          focusable: 'false',
          style: { flex: 'none', display: 'block' },
        },
        ...paths.map((d, index) => h('path', { key: index, d })),
      )
    }

    // Client services resolve lazily at call time: capturing them during apply()
    // freezes whatever the loader had mounted at that instant.
    let ROOT = null
    function svc(name) {
      try {
        const found = ROOT?.get?.(name)
        if (found) return found
      } catch {
        /* not mounted yet */
      }
      return null
    }

    /** Sessions this page opened a terminal for — the only honest concurrency source. */
    const OPENED = new Map()

    /* ── helpers ─────────────────────────────────────────────────────── */

    const PANEL_CSS = `
@keyframes ccs-shimmer { 0% { opacity: .55 } 50% { opacity: 1 } 100% { opacity: .55 } }
.ccs-skel { animation: ccs-shimmer 1.4s ease-in-out infinite; }
.ccs-btn { transition: ${TRANS}; }
.ccs-btn:hover:not(:disabled) { box-shadow: 0 6px 18px rgba(15,23,42,0.08) !important; transform: translateY(-1px); }
.ccs-btn:active:not(:disabled) { transform: translateY(0); box-shadow: none; }
.ccs-ctl:focus-visible { outline: 2px solid ${T.accent}; outline-offset: 2px; }
.ccs-card { transition: ${TRANS}; }
.ccs-card:hover { box-shadow: ${SHADOW.hover} !important; }
.ccs-focus:focus-within { box-shadow: 0 0 0 3px ${ACCENT_SOFT}, ${SHADOW.card}; border-color: ${ACCENT_LINE}; }
.ccs-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
.ccs-scroll::-webkit-scrollbar-thumb { background: ${T.lineStrong}; border-radius: 999px; }
.ccs-scroll::-webkit-scrollbar-track { background: transparent; }
@media (prefers-reduced-motion: reduce) {
  .ccs-skel { animation: none; }
  .ccs-btn, .ccs-row, .ccs-card { transition: none; }
  .ccs-btn:hover:not(:disabled) { transform: none; }
}
`

    /* ── 档案柜布局（方向 A）：细线分区、侧栏视图、金色只给收藏与备注 ── */
    const REDESIGN_CSS = `
.ccs-shell { height: 100%; min-height: 0; position: relative; box-sizing: border-box; padding-top: var(--dsh-frame-top-clearance, 0px); }
.ccs-app {
  --ccs-line: var(--dsw-alias-border-l3, rgba(128,128,128,.20));
  --ccs-line-strong: var(--dsw-alias-border-l2, rgba(128,128,128,.32));
  --ccs-surface: var(--dsw-alias-bg-base, transparent);
  --ccs-soft: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.05));
  --ccs-hover: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.10));
  --ccs-gold: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #a86400) 70%, var(--dsw-alias-label-primary, #1a1a1a));
  --ccs-gold-soft: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #a86400) 13%, transparent);
  --ccs-accent: var(--dsw-alias-brand-primary, #4d6bfe);
  --ccs-accent-soft: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 9%, transparent);
  display: grid; grid-template-columns: 178px minmax(0, 1fr);
  height: 100%; min-height: 0;
  color: var(--dsw-alias-label-primary, currentColor);
  background: var(--ccs-surface);
  font-family: var(--dsh-font-family-text, inherit);
  font-size: var(--dsh-content-font-size, 13px);
}
.ccs-serif { font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", SimSun, serif; }
.ccs-mono { font-family: var(--dsh-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); font-variant-numeric: tabular-nums; }

/* rail */
.ccs-rail {
  display: flex; flex-direction: column; gap: 2px;
  padding: 16px 10px 12px; min-height: 0; overflow: hidden;
  background: var(--ccs-soft);
  border-right: 1px solid var(--ccs-line);
}
.ccs-rail-head { display: flex; flex-direction: column; gap: 2px; padding: 0 8px 12px; }
.ccs-rail-head h2 { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.3; letter-spacing: .01em; }
.ccs-rail-head span { font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); font-variant-numeric: tabular-nums; }
.ccs-views { display: flex; flex-direction: column; gap: 1px; }
.ccs-view {
  display: grid; grid-template-columns: 16px 1fr auto; align-items: center; gap: 8px;
  appearance: none; border: 1px solid transparent;
  background: transparent; color: var(--dsw-alias-label-secondary, rgba(128,128,128,.95));
  padding: 6px 8px; border-radius: 8px; text-align: left; font: inherit; font-size: 13px;
  cursor: pointer;
}
.ccs-view .vi { display: grid; place-items: center; color: inherit; }
.ccs-view .vc { font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); font-variant-numeric: tabular-nums; }
.ccs-view:hover { background: var(--ccs-hover); }
.ccs-view.is-on { background: var(--ccs-surface); color: var(--dsw-alias-label-primary, currentColor); border-color: var(--ccs-line); }
.ccs-view:focus-visible { outline: 2px solid var(--ccs-accent); outline-offset: 1px; }
.ccs-rail-sep { height: 1px; background: var(--ccs-line); margin: 12px 8px 10px; }
.ccs-rail-label { padding: 0 8px 6px; font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }
.ccs-taglist { display: flex; flex-direction: column; gap: 1px; min-height: 0; overflow: auto; }
.ccs-tag-btn {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  appearance: none; border: 0; background: transparent; color: var(--dsw-alias-label-secondary, rgba(128,128,128,.95));
  padding: 4px 8px; border-radius: 8px; text-align: left; font: inherit; font-size: 12px; cursor: pointer;
}
.ccs-tag-btn span { font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); font-variant-numeric: tabular-nums; }
.ccs-tag-btn:hover { background: var(--ccs-hover); }
.ccs-tag-btn.is-on { background: var(--ccs-gold-soft); color: var(--dsw-alias-label-primary, currentColor); }
.ccs-tag-btn:focus-visible { outline: 2px solid var(--ccs-accent); outline-offset: 1px; }
.ccs-rail-empty { padding: 2px 8px; font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }
.ccs-rail-foot { margin-top: auto; padding: 10px 8px 0; border-top: 1px solid var(--ccs-line); font-size: 10.5px; line-height: 1.6; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }

/* main */
.ccs-main { display: flex; flex-direction: column; min-width: 0; min-height: 0; position: relative; }
.ccs-head { display: flex; align-items: flex-end; gap: 18px; flex-wrap: wrap; padding: 20px 22px 12px; border-bottom: 1px solid var(--ccs-line); }
.ccs-head-main { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.ccs-head-main h1 { margin: 0; font-size: 23px; line-height: 1.2; font-weight: 600; letter-spacing: -.01em; }
.ccs-head-main p { margin: 0; font-size: 12px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); font-variant-numeric: tabular-nums; }
.ccs-head-tools { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.ccs-search input {
  width: 250px; padding: 6px 10px; border-radius: 8px; outline: none;
  border: 1px solid var(--ccs-line); background: var(--ccs-surface); color: inherit;
  font: inherit; font-size: 12.5px;
}
.ccs-search input::placeholder { color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }
.ccs-search input:focus-visible { border-color: color-mix(in srgb, var(--ccs-accent) 35%, var(--ccs-line)); box-shadow: 0 0 0 3px var(--ccs-accent-soft); }
.ccs-action {
  appearance: none; border: 1px solid var(--ccs-line); background: var(--ccs-surface); color: var(--dsw-alias-label-secondary, rgba(128,128,128,.95));
  display: inline-flex; align-items: center; gap: 5px;
  padding: 4px 10px; border-radius: 8px; font: inherit; font-size: 12px; white-space: nowrap; cursor: pointer;
}
.ccs-action:hover { border-color: var(--ccs-line-strong); color: var(--dsw-alias-label-primary, currentColor); }
.ccs-action:focus-visible { outline: 2px solid var(--ccs-accent); outline-offset: 1px; }
.ccs-action:disabled { opacity: .5; cursor: default; }
/* Text on a brand-filled control is the base surface colour: in the light theme
   brand is near-black and base is white; in the dark theme brand is near-white and
   base is near-black. Hardcoding #fff made the label vanish on dark themes. */
.ccs-action.is-primary { background: var(--ccs-accent); border-color: var(--ccs-accent); color: var(--ccs-surface, #fff); }
.ccs-action.is-primary:hover { filter: brightness(1.06); color: var(--ccs-surface, #fff); }
.ccs-action.is-danger { color: var(--dsw-alias-state-error-primary, #e5544b); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5544b) 35%, var(--ccs-line)); }
.ccs-action.is-quiet { border-color: transparent; background: transparent; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }

/* stats */
.ccs-stats { display: flex; align-items: center; gap: 22px; flex-wrap: wrap; padding: 8px 22px; border-bottom: 1px solid var(--ccs-line); background: var(--ccs-soft); font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }
.ccs-stats b { color: var(--dsw-alias-label-primary, currentColor); font-weight: 600; font-variant-numeric: tabular-nums; margin-left: 4px; }

/* notice */
.ccs-notice { display: flex; align-items: center; gap: 10px; padding: 7px 22px; font-size: 11.5px; border-bottom: 1px solid var(--ccs-line); background: var(--ccs-soft); }
.ccs-notice button { appearance: none; border: 0; background: transparent; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); cursor: pointer; padding: 0 2px; font-size: 13px; line-height: 1; }
.ccs-platform { padding: 7px 22px; font-size: 11.5px; color: var(--dsw-alias-state-warn-primary, #e5a11a); background: var(--ccs-soft); border-bottom: 1px solid var(--ccs-line); }

/* list */
.ccs-scroll { flex: 1 1 auto; overflow: auto; min-height: 0; }
.ccs-group { display: flex; align-items: baseline; gap: 10px; padding: 18px 22px 6px; }
.ccs-group .g-title { font-size: 13px; color: var(--dsw-alias-label-secondary, rgba(128,128,128,.95)); }
.ccs-group .g-line { flex: 1 1 auto; height: 1px; background: var(--ccs-line); }
.ccs-group .g-count { font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); font-variant-numeric: tabular-nums; }

.ccs-row {
  display: grid; grid-template-columns: 20px 20px 74px minmax(0, 1fr) 56px 104px;
  align-items: center; gap: 10px; padding: 10px 22px; border-bottom: 1px solid var(--ccs-line);
  background: transparent; cursor: pointer;
}
.ccs-row:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.08)); }
.ccs-row.is-checked { background: var(--ccs-accent-soft); box-shadow: inset 2px 0 0 var(--ccs-accent); }
.ccs-row.is-open { background: var(--ccs-soft); }
.ccs-row .ccs-actions { opacity: 0; transition: opacity 120ms cubic-bezier(.2,.8,.2,1); }
.ccs-row:hover .ccs-actions, .ccs-row.is-open .ccs-actions, .ccs-row:focus-within .ccs-actions { opacity: 1; }

.ccs-check { display: inline-flex; align-items: center; position: relative; }
.ccs-check input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.ccs-check span { width: 13px; height: 13px; border-radius: 4px; border: 1px solid var(--ccs-line-strong); background: var(--ccs-surface); display: inline-block; }
.ccs-check input:checked + span { background: var(--ccs-accent); border-color: var(--ccs-accent); }
.ccs-check input:checked + span::after { content: ""; display: block; width: 3px; height: 6px; margin: 1px 0 0 4px; border: solid var(--ccs-surface, #fff); border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
.ccs-check input:focus-visible + span { outline: 2px solid var(--ccs-accent); outline-offset: 2px; }

.ccs-star { appearance: none; border: 0; background: transparent; padding: 0; display: grid; place-items: center; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); cursor: pointer; }
.ccs-star:hover { color: var(--ccs-gold); }
.ccs-star.is-on { color: var(--ccs-gold); }
.ccs-star:focus-visible { outline: 2px solid var(--ccs-accent); outline-offset: 2px; border-radius: 3px; }

.ccs-status { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); white-space: nowrap; }
.ccs-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); flex: none; }
.ccs-dot.is-live { background: var(--dsw-alias-state-success-primary, #23a55a); }
.ccs-dot.is-warn { background: var(--dsw-alias-state-warn-primary, #e5a11a); }
.ccs-dot.is-err { background: var(--dsw-alias-state-error-primary, #e5544b); }

.ccs-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ccs-line1 { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.ccs-name { font-size: 13px; line-height: 1.5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ccs-row[data-live="1"] .ccs-name { font-weight: 500; }
.ccs-name.is-link { text-decoration: underline dotted transparent; text-underline-offset: 3px; }
.ccs-name-input { width: min(320px, 60%); padding: 2px 6px; border: 1px solid color-mix(in srgb, var(--ccs-accent) 35%, var(--ccs-line)); border-radius: 8px; background: var(--ccs-surface); color: inherit; font: inherit; font-size: 13px; outline: none; box-shadow: 0 0 0 3px var(--ccs-accent-soft); }
.ccs-rename { appearance: none; border: 0; background: transparent; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); cursor: pointer; padding: 0 2px; display: grid; place-items: center; line-height: 1; opacity: 0; transition: opacity 120ms cubic-bezier(.2,.8,.2,1); flex: none; }
.ccs-row:hover .ccs-rename, .ccs-row.is-open .ccs-rename, .ccs-row:focus-within .ccs-rename { opacity: 1; }
.ccs-rename:hover { color: var(--dsw-alias-label-primary, currentColor); }
.ccs-rename:focus-visible { outline: 2px solid var(--ccs-accent); outline-offset: 2px; border-radius: 3px; }
.ccs-name.is-link:hover { text-decoration-color: var(--ccs-line-strong); }
.ccs-chips { display: flex; gap: 4px; flex: none; }
.ccs-chip { font-size: 11px; line-height: 16px; padding: 0 6px; border-radius: 6px; border: 1px solid var(--ccs-line); color: var(--dsw-alias-label-secondary, rgba(128,128,128,.95)); background: var(--ccs-surface); white-space: nowrap; }
.ccs-note { display: flex; gap: 7px; align-items: baseline; min-width: 0; font-size: 12px; color: var(--dsw-alias-label-secondary, rgba(128,128,128,.95)); }
.ccs-note-k { flex: none; font-size: 10.5px; color: var(--ccs-gold); border-left: 2px solid var(--ccs-gold); padding-left: 5px; line-height: 1.4; }
.ccs-note-t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ccs-meta { display: flex; gap: 8px; align-items: baseline; min-width: 0; font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }
.ccs-meta span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ccs-meta .ccs-sep { flex: none; color: var(--ccs-line-strong); }
.ccs-time { font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ccs-actions { display: flex; gap: 4px; justify-content: flex-end; }
.ccs-actions .ccs-action { padding: 4px 10px; font-size: 12px; border-radius: 8px; }
.ccs-none { font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); white-space: nowrap; }

/* expanded */
.ccs-detail { grid-column: 1 / -1; padding: 10px 0 4px 44px; cursor: default; }
.ccs-dl { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 6px 12px; margin: 0; font-size: 11.5px; color: var(--dsw-alias-label-secondary, rgba(128,128,128,.95)); }
.ccs-dl dt { color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); font-size: 11px; }
.ccs-dl dd { margin: 0; min-width: 0; word-break: break-word; }
.ccs-detail-actions { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
.ccs-editor { margin-top: 12px; padding: 12px; border: 1px solid var(--ccs-line); border-radius: 8px; background: var(--ccs-surface); display: flex; flex-direction: column; gap: 8px; }
.ccs-editor-title { font-size: 11px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }
.ccs-editor .ccs-chip { background: var(--ccs-gold-soft); border-color: color-mix(in srgb, var(--ccs-gold) 30%, var(--ccs-line)); color: var(--dsw-alias-label-primary, currentColor); }
.ccs-chip-x { appearance: none; border: 0; background: transparent; color: inherit; cursor: pointer; padding: 0; margin-left: 4px; font-size: 11px; line-height: 1; }
.ccs-input, .ccs-textarea { width: 100%; border: 1px solid var(--ccs-line); border-radius: 8px; background: var(--ccs-surface); color: inherit; padding: 5px 8px; font: inherit; font-size: 12px; outline: none; }
.ccs-textarea { resize: vertical; min-height: 48px; }
.ccs-input:focus-visible, .ccs-textarea:focus-visible { border-color: color-mix(in srgb, var(--ccs-accent) 35%, var(--ccs-line)); box-shadow: 0 0 0 3px var(--ccs-accent-soft); }
.ccs-editor-foot { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ccs-hint { margin-left: auto; font-size: 10.5px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }
.ccs-confirm { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 12px; padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5544b) 30%, var(--ccs-line)); border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5544b) 6%, transparent); }
.ccs-confirm span { flex: 1 1 220px; font-size: 12px; line-height: 1.55; }
.ccs-digest-wrap { margin-top: 10px; }

/* empty */
.ccs-empty { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 64px 22px; text-align: center; }
.ccs-empty h3 { margin: 0; font-size: 18px; font-weight: 600; }
.ccs-empty p { margin: 0; font-size: 12px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }

/* trash */
.ccs-trash { padding: 16px 22px; }
.ccs-trash-head { display: flex; align-items: baseline; gap: 10px; padding-bottom: 10px; border-bottom: 1px solid var(--ccs-line); }
.ccs-trash-head h2 { margin: 0; font-size: 16px; font-weight: 600; }
.ccs-trash-head p { margin: 0; font-size: 11.5px; color: var(--dsw-alias-label-caption, rgba(128,128,128,.62)); }
.ccs-trash-head .spacer { flex: 1 1 auto; }
.ccs-trash-row { display: grid; grid-template-columns: minmax(0, 1fr) 90px auto; gap: 12px; align-items: center; padding: 12px 2px; border-bottom: 1px solid var(--ccs-line); }
.ccs-trash-row .ccs-name { font-size: 13px; }
.ccs-trash-row .ccs-actions { opacity: 1; }
.ccs-trash-confirm { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ccs-trash-confirm span { font-size: 11px; color: var(--dsw-alias-state-error-primary, #e5544b); }

/* batch bar */
.ccs-batch { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); display: flex; align-items: center; gap: 8px; padding: 8px 10px 8px 14px; border-radius: 10px; background: var(--ccs-surface); border: 1px solid var(--ccs-line-strong); box-shadow: 0 6px 24px rgba(15,23,42,.14); z-index: 20; font-size: 12px; }
.ccs-batch .count { color: var(--dsw-alias-label-secondary, rgba(128,128,128,.95)); font-variant-numeric: tabular-nums; margin-right: 4px; }
.ccs-batch .divider { width: 1px; height: 18px; background: var(--ccs-line); margin: 0 2px; }
.ccs-batch .ccs-action { padding: 3px 9px; font-size: 11.5px; }

/* merge panel */
.ccs-merge { display: flex; flex-direction: column; gap: 6px; margin: 10px 22px 0; padding: 10px 12px; border: 1px solid var(--ccs-line); border-radius: 8px; background: var(--ccs-soft); font-size: 11.5px; }
.ccs-merge pre { margin: 0; max-height: 220px; overflow: auto; white-space: pre-wrap; word-break: break-word; font-family: var(--dsh-font-family-code, ui-monospace, Menlo, monospace); font-size: 11.5px; line-height: 1.6; }

/* 不收缩：消息区再多也不能把待应答区挤扁（曾设 flex:0 1 auto，结果被压成一条缝） */
.ccs-pending { display: flex; flex-direction: column; gap: 10px; flex: 0 0 auto; max-height: min(60vh, 560px); overflow-y: auto; overscroll-behavior: contain; padding-right: 2px; }
.ccs-pending > * { flex: 0 0 auto; }
.ccs-pending::-webkit-scrollbar { width: 8px; }
.ccs-pending::-webkit-scrollbar-thumb { background: var(--ccs-line-strong, var(--dsw-alias-border-l2, rgba(128,128,128,.32))); border-radius: 999px; }
.ccs-pending::-webkit-scrollbar-track { background: transparent; }

/* narrow panels: rail becomes a top strip, favorites entry stays visible */
.ccs-app[data-narrow="1"] { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); }
.ccs-app[data-narrow="1"] .ccs-rail { flex-direction: row; align-items: center; gap: 12px; padding: 8px 14px; border-right: 0; border-bottom: 1px solid var(--ccs-line); overflow-x: auto; }
.ccs-app[data-narrow="1"] .ccs-rail-head,
.ccs-app[data-narrow="1"] .ccs-rail-foot,
.ccs-app[data-narrow="1"] .ccs-rail-sep,
.ccs-app[data-narrow="1"] .ccs-rail-label { display: none; }
.ccs-app[data-narrow="1"] .ccs-views { flex-direction: row; gap: 2px; }
.ccs-app[data-narrow="1"] .ccs-view { grid-template-columns: auto auto auto; border-left: 0; border-bottom: 2px solid transparent; border-radius: 0; padding: 3px 8px 5px; white-space: nowrap; }
.ccs-app[data-narrow="1"] .ccs-view.is-on { background: transparent; border-bottom-color: var(--ccs-accent); }
.ccs-app[data-narrow="1"] .ccs-taglist { flex-direction: row; gap: 4px; overflow: visible; }
.ccs-app[data-narrow="1"] .ccs-tag-btn { padding: 2px 7px; border: 1px solid var(--ccs-line); border-radius: 999px; white-space: nowrap; }
.ccs-app[data-narrow="1"] .ccs-head { padding: 14px 14px 10px; }
.ccs-app[data-narrow="1"] .ccs-head-tools { width: 100%; margin-left: 0; }
.ccs-app[data-narrow="1"] .ccs-search { flex: 1 1 160px; }
.ccs-app[data-narrow="1"] .ccs-search input { width: 100%; min-width: 120px; }
.ccs-app[data-narrow="1"] .ccs-stats { padding: 8px 14px; }
.ccs-app[data-narrow="1"] .ccs-group { padding: 16px 14px 6px; }
.ccs-app[data-narrow="1"] .ccs-row { grid-template-columns: 20px 20px minmax(0, 1fr) 52px auto; padding: 10px 14px; }
.ccs-app[data-narrow="1"] .ccs-status { display: none; }
.ccs-app[data-narrow="1"] .ccs-actions { opacity: 1; }
.ccs-app[data-narrow="1"] .ccs-time { grid-column: 4; }
.ccs-app[data-narrow="1"] .ccs-detail { padding-left: 40px; }
.ccs-app[data-narrow="1"] .ccs-notice, .ccs-app[data-narrow="1"] .ccs-platform { padding: 7px 14px; }
.ccs-app[data-narrow="1"] .ccs-batch { max-width: calc(100% - 20px); flex-wrap: wrap; }

@media (prefers-reduced-motion: reduce) {
  .ccs-row .ccs-actions { transition: none; }
}
`

    function PanelStyle() {
      return h('style', { dangerouslySetInnerHTML: { __html: PANEL_CSS + REDESIGN_CSS } })
    }

    function waitFor(probe, timeoutMs) {
      const deadline = Date.now() + timeoutMs
      return new Promise((resolve) => {
        const tick = () => {
          let value
          try {
            value = probe()
          } catch {
            value = undefined
          }
          if (value !== undefined && value !== null && value !== false) {
            resolve(value)
            return
          }
          if (Date.now() >= deadline) {
            resolve(undefined)
            return
          }
          setTimeout(tick, WAIT_STEP_MS)
        }
        tick()
      })
    }

    const shortId = (id) => {
      const value = String(id ?? '')
      return value.length > 10 ? `${value.slice(0, 8)}…` : value
    }

    function relativeTime(ms) {
      const when = Number(ms)
      if (!Number.isFinite(when) || when <= 0) return '—'
      const diff = Date.now() - when
      if (diff < 0) return '刚刚'
      const minute = 60_000
      const hour = 60 * minute
      const day = 24 * hour
      if (diff < minute) return '刚刚'
      if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`
      if (diff < day) return `${Math.floor(diff / hour)} 小时前`
      const days = Math.floor(diff / day)
      if (days < 30) return `${days} 天前`
      return new Date(when).toLocaleDateString()
    }

    function absoluteTime(ms) {
      const when = Number(ms)
      if (!Number.isFinite(when) || when <= 0) return '—'
      return new Date(when).toLocaleString()
    }

    const shortDir = (cwd) => String(cwd ?? '').replace(/^\/Users\/[^/]+/, '~') || '—'

    function sizeText(bytes) {
      const value = Number(bytes)
      if (!Number.isFinite(value) || value <= 0) return '—'
      if (value < 1024) return `${value} B`
      if (value < 1024 ** 2) return `${(value / 1024).toFixed(0)} KB`
      return `${(value / 1024 ** 2).toFixed(1)} MB`
    }

    function statusOf(row) {
      if (!row.live) return { label: '归档', color: T.faint, kind: 'idle' }
      if (row.status === 'busy') return { label: '运行中', color: T.ok, kind: 'busy' }
      if (row.status === 'blocked') return { label: '阻塞', color: T.err, kind: 'blocked' }
      if (row.status === 'idle') return { label: '空闲', color: T.idle, kind: 'idle' }
      if (row.kind === 'background') return { label: '后台', color: T.warn, kind: 'warn' }
      return { label: String(row.status ?? '在线'), color: T.ok, kind: 'busy' }
    }

    /** A ready-made sentence the user can paste into the dsh conversation. */
    const dshInstruction = (row) =>
      `用 cc_session_digest 读取 cc 会话 ${row.id}（${row.title || row.firstPrompt || '该会话'}）的上下文摘要，然后基于它继续工作。`

    const resumeCommand = (row) => `claude --resume ${row.id}`

    /** dsh terminal backend hardcodes TERM=dumb, which degrades cc's TUI; re-enable 256 colours. */
    const withTerm = (command) => `TERM=xterm-256color ${command}`
    const forkCommand = (row) => `claude --resume ${row.id} --fork-session`

    /**
     * 复制兜底：某些渲染进程里 navigator.clipboard 不可用（非安全上下文／无权限），
     * 直接返回 false 会让调用方"点了没反应"。用隐藏 textarea + execCommand 再试一次。
     */
    function fallbackCopy(value) {
      try {
        const area = document.createElement('textarea')
        area.value = value
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.top = '-1000px'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(area)
        return ok
      } catch {
        return false
      }
    }

    function copyText(text) {
      const value = String(text)
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          return navigator.clipboard.writeText(value).then(
            () => true,
            () => fallbackCopy(value),
          )
        }
      } catch {
        /* 走兜底 */
      }
      return Promise.resolve(fallbackCopy(value))
    }

    /**
     * Fetch + parse with a clear failure mode: an empty 404 body means the Host
     * half has not been restarted since the route was added, not that the data
     * is missing.
     */
    async function fetchJson(url) {
      const response = await fetch(url)
      const text = await response.text()
      if (!response.ok) {
        if (response.status === 404 && text.trim() === '') {
          throw new Error('后端路由未加载 —— 面板已是新代码，但 host 半部还没随重启生效，请重启 dsh')
        }
        let detail = text
        try {
          const parsed = JSON.parse(text)
          detail = parsed?.error || text
        } catch {
          /* keep the raw text */
        }
        throw new Error(detail ? String(detail).slice(0, 200) : `HTTP ${response.status}`)
      }
      try {
        return JSON.parse(text)
      } catch {
        throw new Error(`返回不是 JSON：${text.slice(0, 120) || '(空响应)'}`)
      }
    }

    /** Current dsh session id, from the client session adapter. */
    function currentSessionId() {
      try {
        const current = svc('uiSession')?.adapter?.current?.getSnapshot?.()
        return current?.key ?? current?.id
      } catch {
        return undefined
      }
    }

    /** Create a fresh dsh conversation and send one seed message into it. */
    async function sendToNewConversation(text) {
      const layout = svc('layout')
      try {
        if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(null)
      } catch {
        /* already on the conversation */
      }
      await waitFor(() => (svc('uiWorkspace') ? true : undefined), 2000)
      const uiWorkspace = svc('uiWorkspace')
      const sessions = svc('sessions')
      const conversation = svc('conversation')
      if (!uiWorkspace || !conversation) {
        return { ok: false, message: `会话接口不可用（uiWorkspace=${Boolean(uiWorkspace)} conversation=${Boolean(conversation)}）` }
      }
      const before = currentSessionId()
      try {
        uiWorkspace.startSession(undefined, {})
      } catch (error) {
        return { ok: false, message: `新对话创建失败：${String(error?.message ?? error)}` }
      }
      const newId = await waitFor(() => {
        const id = currentSessionId()
        return id && id !== before ? id : undefined
      }, 8000)
      if (!newId) return { ok: false, message: '新对话创建超时（8 秒未切换）' }
      const binding = await waitFor(() => {
        try {
          return sessions?.binding?.(newId)
        } catch {
          return undefined
        }
      }, 5000)
      if (!binding?.session) return { ok: false, message: '解析不到新对话的会话实体' }
      try {
        await conversation.sendSession(binding.session, text, [], 'queue')
        return { ok: true, message: '已开新对话' }
      } catch (error) {
        return { ok: false, message: `发送失败：${String(error?.message ?? error)}` }
      }
    }

    /**
     * Open a NEW dsh conversation seeded with the selected cc sessions.
     *
     * This is the "team briefing" tier: the panel gathers each session's context
     * locally (free), then hands one briefing to a fresh conversation where dsh
     * is the main agent. No batch dispatch, no state, no automatic rounds — the
     * user drives from there.
     */
    async function startTeamConversation(rows) {
      const layout = svc('layout')
      try {
        if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(null)
      } catch {
        /* already on the conversation */
      }
      await waitFor(() => (svc('uiWorkspace') ? true : undefined), 2000)

      const uiWorkspace = svc('uiWorkspace')
      const sessions = svc('sessions')
      const conversation = svc('conversation')
      if (!uiWorkspace || !conversation) {
        return { ok: false, message: `会话接口不可用（uiWorkspace=${Boolean(uiWorkspace)} conversation=${Boolean(conversation)}）` }
      }

      // ① gather context locally — no cc call, no cost
      const ids = rows.map((row) => row.id).join(',')
      let merged = ''
      try {
        const payload = await fetchJson(`${ENDPOINT.replace('/sessions', '')}/merge?ids=${encodeURIComponent(ids)}`)
        if (payload?.error) throw new Error(payload.error)
        merged = String(payload.text ?? '')
      } catch (error) {
        return { ok: false, message: `汇总上下文失败：${String(error?.message ?? error)}` }
      }

      // ② create a fresh conversation
      const before = currentSessionId()
      try {
        uiWorkspace.startSession(undefined, {})
      } catch (error) {
        return { ok: false, message: `新对话创建失败：${String(error?.message ?? error)}` }
      }
      const newId = await waitFor(() => {
        const id = currentSessionId()
        return id && id !== before ? id : undefined
      }, 8000)
      if (!newId) return { ok: false, message: '新对话创建超时（8 秒未切换）' }

      const binding = await waitFor(() => {
        try {
          return sessions?.binding?.(newId)
        } catch {
          return undefined
        }
      }, 5000)
      const hostSession = binding?.session
      if (!hostSession) return { ok: false, message: '解析不到新对话的会话实体' }

      // ③ seed it with the roster + digests
      const roster = rows
        .map((row, index) => `${index + 1}. \`${row.id}\` — ${row.title || row.firstPrompt || '（无标题）'}`)
        .join('\n')
      const text = [
        `我在 CC sessions 面板里选了 ${rows.length} 个 Claude Code 会话，作为这次工作的编队：`,
        '',
        roster,
        '',
        '它们的上下文摘要（面板本地读取，未调用 cc、未产生费用）：',
        '',
        merged,
        '',
        '---',
        '请先做三件事：',
        `1. 逐个用一句话说明这 ${rows.length} 个会话各自在做什么，`,
        '2. 指出它们之间重复的工作、口径冲突、以及缺口',
        '3. 然后停下等我下一步指令',
        '',
        '提示：需要更新某个会话的细节时，用 cc_session_digest 现取；不要凭摘要猜数字。',
      ].join('\n')

      try {
        await conversation.sendSession(hostSession, text, [], 'queue')
        return { ok: true, message: `已建队并开新对话（${rows.length} 个会话）` }
      } catch (error) {
        return { ok: false, message: `发送编队简报失败：${String(error?.message ?? error)}` }
      }
    }

    function GhostButton({ children, onClick, tone, disabled, title }) {
      const [hover, setHover] = React.useState(false)
      const [down, setDown] = React.useState(false)
      const color = tone ?? (hover ? T.text : T.sub)
      return h(
        'button',
        {
          type: 'button',
          className: 'ccs-ctl ccs-btn',
          title,
          disabled,
          onClick: (event) => {
            event.stopPropagation()
            if (!disabled) onClick?.()
          },
          onMouseEnter: () => setHover(true),
          onMouseLeave: () => { setHover(false); setDown(false) },
          onMouseDown: () => setDown(true),
          onMouseUp: () => setDown(false),
          style: {
            appearance: 'none',
            fontFamily: 'inherit',
            fontSize: FS2,
            height: 28,
            padding: '0 11px',
            borderRadius: R.ctl,
            cursor: disabled ? 'default' : 'pointer',
            color: disabled ? T.faint : color,
            background: hover && !disabled ? T.hover : 'transparent',
            border: `1px solid ${hover && !disabled ? T.lineStrong : T.line}`,
            whiteSpace: 'nowrap',
            boxShadow: down && !disabled ? 'none' : undefined,
          },
        },
        children,
      )
    }

    function PrimaryButton({ children, onClick, disabled }) {
      const [hover, setHover] = React.useState(false)
      const [down, setDown] = React.useState(false)
      return h(
        'button',
        {
          type: 'button',
          className: 'ccs-ctl ccs-btn',
          disabled,
          onClick: (event) => {
            event.stopPropagation()
            if (!disabled) onClick?.()
          },
          onMouseEnter: () => setHover(true),
          onMouseLeave: () => { setHover(false); setDown(false) },
          onMouseDown: () => setDown(true),
          onMouseUp: () => setDown(false),
          style: {
            appearance: 'none',
            fontFamily: 'inherit',
            fontSize: FS2,
            height: 28,
            padding: '0 13px',
            borderRadius: R.ctl,
            cursor: disabled ? 'default' : 'pointer',
            color: disabled ? T.faint : '#fff',
            background: disabled ? T.layer2 : T.accent,
            filter: hover && !disabled ? 'brightness(1.04)' : 'none',
            border: `1px solid ${disabled ? T.line : 'transparent'}`,
            boxShadow: disabled ? 'none' : '0 6px 16px color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 28%, transparent)',
            whiteSpace: 'nowrap',
          },
        },
        children,
      )
    }

    function CopyButton({ label, value }) {
      const [state, setState] = React.useState('idle')
      const timer = React.useRef(null)
      React.useEffect(
        () => () => {
          if (timer.current) clearTimeout(timer.current)
        },
        [],
      )
      const flash = (next) => {
        setState(next)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => setState('idle'), 1500)
      }
      const text =
        state === 'done' ? '已复制' : state === 'fail' ? '复制失败' : label
      return h(
        GhostButton,
        {
          tone: state === 'done' ? T.ok : state === 'fail' ? T.err : undefined,
          onClick: () => copyText(value).then((ok) => flash(ok ? 'done' : 'fail')),
        },
        text,
      )
    }

    /** Shimmer placeholders that match the list row geometry. */
    function SkeletonRows() {
      return h(
        'div',
        null,
        ...[0, 1, 2, 3, 4, 5].map((index) =>
          h(
            'div',
            {
              key: index,
              style: {
                display: 'grid',
                gridTemplateColumns: GRID,
                gap: 10,
                alignItems: 'center',
                padding: '9px 16px 9px 12px',
                borderBottom: `${HAIRLINE} solid ${T.line}`,
              },
            },
            h('span', null),
            h('span', {
              className: 'ccs-skel',
              style: { height: 10, width: 46, borderRadius: 4, background: T.layer2 },
            }),
            h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: 5 } },
              h('span', {
                className: 'ccs-skel',
                style: { height: 10, width: `${68 - index * 6}%`, borderRadius: 4, background: T.layer2 },
              }),
              h('span', {
                className: 'ccs-skel',
                style: { height: 8, width: '42%', borderRadius: 4, background: T.layer1 },
              }),
            ),
            h('span', {
              className: 'ccs-skel',
              style: { height: 9, width: '70%', borderRadius: 4, background: T.layer1 },
            }),
            h('span', {
              className: 'ccs-skel',
              style: { height: 9, width: 52, borderRadius: 4, background: T.layer1, justifySelf: 'end' },
            }),
            h('span', {
              className: 'ccs-skel',
              style: { height: 20, width: 64, borderRadius: R.ctl, background: T.layer1, justifySelf: 'end' },
            }),
          ),
        ),
      )
    }

    function Stat({ label, value, tone, onClick, active }) {
      const [hover, setHover] = React.useState(false)
      const clickable = typeof onClick === 'function'
      return h(
        'div',
        {
          onClick: clickable ? onClick : undefined,
          onMouseEnter: () => setHover(true),
          onMouseLeave: () => setHover(false),
          title: clickable ? '点开看明细' : undefined,
          className: clickable ? 'ccs-card' : undefined,
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            minWidth: 72,
            cursor: clickable ? 'pointer' : 'default',
            padding: '8px 12px',
            borderRadius: 10,
            border: `1px solid ${active ? ACCENT_LINE : T.line}`,
            background: active ? ACCENT_SOFT : T.layer1,
            boxShadow: active ? SHADOW.card : 'none',
          },
        },
        h(
          'span',
          { style: { fontSize: 19, fontWeight: 600, color: tone ?? T.text, lineHeight: '24px', ...NUM } },
          String(value),
        ),
        h(
          'span',
          {
            style: {
              fontSize: 10,
              letterSpacing: '0.06em',
              color: active ? T.text : T.caption,
              textDecoration: clickable && hover ? 'underline' : 'none',
            },
          },
          label,
        ),
      )
    }

    function StatusPill({ row }) {
      const status = statusOf(row)
      return h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 } },
        h('span', {
          style: {
            width: 7,
            height: 7,
            borderRadius: 999,
            background: status.color,
            flex: '0 0 auto',
          },
        }),
        h(
          'span',
          { style: { fontSize: FS2, color: row.live ? T.sub : T.faint, whiteSpace: 'nowrap' } },
          status.label,
        ),
      )
    }

    function Segmented({ value, onChange, options }) {
      return h(
        'div',
        {
          style: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: 2,
            borderRadius: 8,
            background: T.layer1,
            border: `${HAIRLINE} solid ${T.line}`,
          },
        },
        ...options.map((option) => {
          const selected = option.key === value
          return h(
            'button',
            {
              key: option.key,
              type: 'button',
              onClick: () => onChange(option.key),
              style: {
                appearance: 'none',
                fontFamily: 'inherit',
                fontSize: FS2,
                lineHeight: '20px',
                padding: '2px 10px',
                borderRadius: 6,
                cursor: 'pointer',
                border: 'none',
                color: selected ? T.text : T.sub,
                background: selected ? T.base : 'transparent',
                boxShadow: selected ? `0 0 0 ${HAIRLINE} ${T.line}` : 'none',
                whiteSpace: 'nowrap',
              },
            },
            `${option.label}${option.count === undefined ? '' : ` ${option.count}`}`,
          )
        }),
      )
    }

    /* ── terminal takeover ───────────────────────────────────────────── */

    async function takeOver(row, fork) {
      const layout = svc('layout')
      const sidebarRight = svc('sidebarRight')
      const webTerminals = svc('webTerminals')
      if (!sidebarRight || !webTerminals) {
        return {
          ok: false,
          message: `终端服务不可用（sidebarRight=${Boolean(sidebarRight)} webTerminals=${Boolean(webTerminals)}）`,
        }
      }
      const command = fork ? forkCommand(row) : resumeCommand(row)

      try {
        if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(null)
      } catch {
        /* keeping the panel open only means the terminal cannot open */
      }

      const sessionId = await waitFor(() => {
        const id = sidebarRight.mounted?.getSnapshot?.()
        return typeof id === 'string' && id.length > 0 ? id : undefined
      }, 3000)
      if (!sessionId) {
        await copyText(command)
        return { ok: false, message: '没有选中的对话，命令已复制到剪贴板' }
      }

      try {
        sidebarRight.openTab('terminal')
      } catch {
        await copyText(command)
        return { ok: false, message: '终端标签打开失败，命令已复制到剪贴板' }
      }

      const tab = await waitFor(() => {
        const active = typeof sidebarRight.active === 'function' ? sidebarRight.active() : undefined
        return active && active.kind === 'terminal' && active.id ? active : undefined
      }, 3000)
      if (!tab) {
        await copyText(command)
        return { ok: false, message: '终端标签未就绪，命令已复制到剪贴板' }
      }

      let view
      try {
        view = webTerminals.view(sessionId, tab.id, tab.contentId)
      } catch {
        view = undefined
      }
      if (!view) {
        await copyText(command)
        return { ok: false, message: '终端会话创建失败，命令已复制到剪贴板' }
      }

      const writable = await waitFor(() => {
        try {
          return view.state?.getSnapshot?.()?.writable === true ? true : undefined
        } catch {
          return undefined
        }
      }, 5000)
      if (!writable) {
        await copyText(command)
        return { ok: false, message: '终端输入未就绪，命令已复制到剪贴板' }
      }

      try {
        view.write(`${withTerm(command)}\n`)
      } catch {
        await copyText(command)
        return { ok: false, message: '写入终端失败，命令已复制到剪贴板' }
      }
      return {
        ok: true,
        message: fork ? '已在终端打开 fork 会话' : '已在终端接管该会话',
        record: { view, tabId: tab.id, at: Date.now(), fork },
      }
    }

    /* ── primitives ──────────────────────────────────────────────────── */

    /* ── running band (concurrency) ──────────────────────────────────── */

    /**
     * 本页面开过的终端，靠 `sidebarRight.openTabs` 对账。
     *
     * 2026-11-09 修：`OPENED` 以前只在点 band 的「关闭」时删，终端自己退出、标签被关、
     * 进程结束都不清理——实测 ps 里一个 cc 都没有，面板仍报「运行中 2 个」，是假状态。
     * 判据取真实源：openTabs 快照里没有这个 tabId，就当它已不在。
     * （标签还在 ≠ 进程还在，所以文案也改成「本页打开的终端标签」，不写"运行中"。）
     */
    function reconcileOpened() {
      let tabs = null
      try {
        tabs = svc('sidebarRight')?.openTabs?.getSnapshot?.() ?? null
      } catch {
        tabs = null
      }
      if (!Array.isArray(tabs)) return false
      const alive = new Set(tabs.map((tab) => tab?.tabId).filter(Boolean))
      let changed = false
      for (const [sessionId, entry] of [...OPENED.entries()]) {
        if (!entry?.tabId || !alive.has(entry.tabId)) {
          OPENED.delete(sessionId)
          changed = true
        }
      }
      return changed
    }

    function ManagedBand({ onChange }) {
      const entries = [...OPENED.entries()]
      if (entries.length === 0) return null
      const crowded = entries.length >= 4
      const stop = (entry) => {
        try {
          entry.view.write('\u0003')
        } catch {
          /* already exited */
        }
      }
      const close = (sessionId, entry) => {
        try {
          svc('sidebarRight')?.close?.(entry.tabId)
        } catch {
          /* tab already gone */
        }
        OPENED.delete(sessionId)
        onChange()
      }
      return h(
        'div',
        {
          style: {
            margin: '12px 16px 0',
            border: `${HAIRLINE} solid ${crowded ? T.warn : T.cardStroke}`,
            borderRadius: R.card,
            background: T.card,
            overflow: 'hidden',
          },
        },
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              borderBottom: `${HAIRLINE} solid ${T.line}`,
            },
          },
          h('span', {
            style: { width: 6, height: 6, borderRadius: 99, background: crowded ? T.warn : T.ok },
          }),
          h(
            'span',
            { style: { fontSize: FS2, color: T.text, fontWeight: 500 } },
            '本页打开的终端标签',
          ),
          h(
            'span',
            { style: { fontSize: 11, color: T.caption } },
            crowded
              ? `${entries.length} 个 —— 每个占一个 PTY 与一路 API，注意成本`
              : `${entries.length} 个`,
          ),
        ),
        ...entries.map(([sessionId, entry]) =>
          h(
            'div',
            {
              key: sessionId,
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 12px',
                borderBottom: `${HAIRLINE} solid ${T.line}`,
              },
            },
            h('span', { style: { fontFamily: MONO, fontSize: FS2, color: T.text } }, shortId(sessionId)),
            h(
              'span',
              { style: { fontSize: 11, color: T.caption } },
              `${entry.fork ? 'fork' : '接管'} · ${relativeTime(entry.at)}`,
            ),
            h('span', { style: { flex: '1 1 auto' } }),
            h(GhostButton, { onClick: () => stop(entry) }, '停止'),
            h(GhostButton, { onClick: () => close(sessionId, entry) }, '关闭标签'),
          ),
        ),
      )
    }

    /* ── rows ────────────────────────────────────────────────────────── */

    const GRID = '26px 86px minmax(150px,1.5fr) minmax(110px,1fr) 92px auto'

    /** Marks ride on the row; keep every field shaped even for old host payloads. */
    function metaOf(row) {
      const meta = row?.meta
      return {
        favorite: meta?.favorite === true,
        tags: Array.isArray(meta?.tags) ? meta.tags : [],
        note: typeof meta?.note === 'string' ? meta.note : '',
        name: typeof meta?.name === 'string' ? meta.name : '',
      }
    }
    function dayBucket(ms) {
      if (!ms) return 'earlier'
      const now = new Date()
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
      if (ms >= start) return 'today'
      if (ms >= start - 86400000) return 'yesterday'
      return 'earlier'
    }

    /** Small button used inside rows; stops row toggling and row selection clicks. */
    /**
     * 菜单里的「复制…」按钮：复用 Action 的外形，但点完要有反馈。
     * 之前是直接调 copyText() 就把菜单关了，用户看不出成没成。
     */
    function CopyAction({ label, value, title }) {
      const [state, setState] = React.useState('idle')
      const timer = React.useRef(null)
      React.useEffect(
        () => () => {
          if (timer.current) clearTimeout(timer.current)
        },
        [],
      )
      const flash = (next) => {
        setState(next)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => setState('idle'), 1800)
      }
      return h(
        Action,
        {
          title: title ?? '复制后到终端粘贴执行',
          danger: state === 'fail',
          onClick: () => copyText(value).then((ok) => flash(ok ? 'done' : 'fail')),
        },
        // 复制成功后直接把"下一步"写在按钮上，不靠 tooltip
        state === 'done' ? '已复制 ✓ 到终端粘贴' : state === 'fail' ? '复制失败（权限受限）' : label,
      )
    }

    function Action({ children, onClick, primary, danger, quiet, disabled, title }) {
      return h(
        'button',
        {
          type: 'button',
          className: `ccs-action${primary ? ' is-primary' : ''}${danger ? ' is-danger' : ''}${quiet ? ' is-quiet' : ''}`,
          disabled,
          title,
          onClick: (event) => {
            event.stopPropagation()
            if (!disabled) onClick?.()
          },
        },
        children,
      )
    }

    function Row({ row, selected, onToggleSelect, onTakeOver, onOpen, onRelease, onSubagents, onMeta, onDelete, tagOptions }) {
      const [open, setOpen] = React.useState(false)
      const [busy, setBusy] = React.useState(false)
      const [showDigest, setShowDigest] = React.useState(false)
      const [editing, setEditing] = React.useState(false)
      const [confirmDelete, setConfirmDelete] = React.useState(false)
      const [metaBusy, setMetaBusy] = React.useState(false)
      const [tagDraft, setTagDraft] = React.useState([])
      const [tagInput, setTagInput] = React.useState('')
      const [noteDraft, setNoteDraft] = React.useState('')
      const resumable = Boolean(row.path)
      const topic = row.title || row.firstPrompt || row.preview || ''
      const title = topic || row.name || shortId(row.id)
      const meta = metaOf(row)
      const status = statusOf(row)
      const displayTitle = meta.name || title
      const [renaming, setRenaming] = React.useState(false)
      const [nameDraft, setNameDraft] = React.useState('')
      const skipNameBlur = React.useRef(false)

      const run = (fork) => {
        if (busy) return
        setBusy(true)
        Promise.resolve(onTakeOver(row, fork))
          .catch(() => {})
          .finally(() => setBusy(false))
      }

      const runMeta = (body) => {
        if (metaBusy) return Promise.resolve(null)
        setMetaBusy(true)
        return Promise.resolve(onMeta?.(row, body))
          .catch(() => null)
          .finally(() => setMetaBusy(false))
      }

      const toggleFavorite = () => runMeta({ action: 'favorite', ids: [row.id], value: !meta.favorite })

      const openEditor = () => {
        setTagDraft(meta.tags.slice())
        setNoteDraft(meta.note)
        setTagInput('')
        setOpen(true)
        setEditing(true)
      }

      const commitTag = () => {
        const value = tagInput.trim().replace(/\s+/g, ' ').slice(0, 24)
        if (!value) return
        setTagDraft((list) => (list.includes(value) || list.length >= 12 ? list : [...list, value]))
        setTagInput('')
      }

      /** A tag typed but not yet committed with Enter must not be lost on save. */
      const pendingTag = () => {
        const value = tagInput.trim().replace(/\s+/g, ' ').slice(0, 24)
        return value && !tagDraft.includes(value) && tagDraft.length < 12 ? value : ''
      }

      const saveEditor = () => {
        const pending = pendingTag()
        const tags = pending ? [...tagDraft, pending] : tagDraft
        return runMeta({ action: 'edit', ids: [row.id], tags, note: noteDraft }).then((payload) => {
          if (!payload) return
          setTagDraft(tags)
          setTagInput('')
          setEditing(false)
        })
      }

      const startRename = () => {
        setNameDraft(meta.name)
        setOpen(true)
        setRenaming(true)
      }

      const saveName = () =>
        runMeta({ action: 'rename', ids: [row.id], name: nameDraft }).then((payload) => {
          if (payload) setRenaming(false)
          return payload
        })

      const cancelRename = () => {
        skipNameBlur.current = true
        setRenaming(false)
      }

      const removeRow = () => {
        setMetaBusy(true)
        Promise.resolve(onDelete?.(row))
          .catch(() => {})
          .finally(() => {
            setMetaBusy(false)
            setConfirmDelete(false)
          })
      }

      return h(
        'article',
        {
          className: `ccs-row${selected ? ' is-checked' : ''}${open ? ' is-open' : ''}`,
          'data-live': row.live ? '1' : '0',
          onClick: (event) => {
            if (event.target.closest('button, input, label, textarea, .ccs-detail')) return
            setOpen((value) => !value)
          },
        },
        h(
          'label',
          { className: 'ccs-check', onClick: (event) => event.stopPropagation() },
          h('input', { type: 'checkbox', checked: selected, onChange: () => onToggleSelect(row.id) }),
          h('span', null),
        ),
        h(
          'button',
          {
            type: 'button',
            className: `ccs-star${meta.favorite ? ' is-on' : ''}`,
            title: meta.favorite ? '取消收藏' : '收藏',
            'aria-pressed': meta.favorite ? 'true' : 'false',
            onClick: (event) => {
              event.stopPropagation()
              toggleFavorite()
            },
          },
          h(Icon, { name: 'star', size: 15, fill: meta.favorite }),
        ),
        h(
          'div',
          { className: 'ccs-status' },
          h('i', { className: `ccs-dot${status.kind === 'busy' ? ' is-live' : ''}${status.kind === 'warn' ? ' is-warn' : ''}${status.kind === 'blocked' ? ' is-err' : ''}` }),
          status.label,
        ),
        h(
          'div',
          { className: 'ccs-body' },
          h(
            'div',
            { className: 'ccs-line1' },
            renaming
              ? h('input', {
                  className: 'ccs-name-input',
                  value: nameDraft,
                  placeholder: topic || '给它起个名字',
                  maxLength: 80,
                  autoFocus: true,
                  onClick: (event) => event.stopPropagation(),
                  onChange: (event) => setNameDraft(event.target.value),
                  onKeyDown: (event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      saveName()
                    } else if (event.key === 'Escape') {
                      event.preventDefault()
                      cancelRename()
                    }
                  },
                  onBlur: () => {
                    if (skipNameBlur.current) {
                      skipNameBlur.current = false
                      return
                    }
                    saveName()
                  },
                })
              : h(
                  'span',
                  {
                    className: `ccs-name${resumable && onOpen ? ' is-link' : ''}`,
                    title: `${meta.name ? `原题：${topic} · ` : ''}${resumable && onOpen ? '点击进入对话；' : ''}行尾铅笔可改名`,
                    onClick:
                      resumable && onOpen
                        ? (event) => {
                            event.stopPropagation()
                            onOpen(row)
                          }
                        : undefined,
                  },
                  displayTitle,
                ),
            renaming
              ? null
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'ccs-rename',
                    title: '重命名',
                    onClick: (event) => {
                      event.stopPropagation()
                      startRename()
                    },
                  },
                  h(Icon, { name: 'pencil', size: 14 }),
                ),
            meta.tags.length > 0
              ? h(
                  'span',
                  { className: 'ccs-chips' },
                  ...meta.tags.map((tag) => h('span', { key: `tag-${tag}`, className: 'ccs-chip', title: `标签：${tag}` }, tag)),
                )
              : null,
          ),
          meta.note
            ? h(
                'div',
                { className: 'ccs-note' },
                h('span', { className: 'ccs-note-k' }, '备注'),
                h('span', { className: 'ccs-note-t', title: meta.note }, meta.note),
              )
            : null,
          h(
            'div',
            { className: 'ccs-meta' },
            h('span', { className: 'ccs-mono' }, shortId(row.id)),
            h('span', { className: 'ccs-sep' }, '·'),
            h('span', null, row.kind || 'session'),
            row.cwd ? h('span', { className: 'ccs-sep' }, '·') : null,
            row.cwd ? h('span', { className: 'ccs-mono' }, shortDir(row.cwd)) : null,
          ),
        ),
        h('div', { className: 'ccs-time' }, relativeTime(row.mtime ?? row.startedAt)),
        h(
          'div',
          { className: 'ccs-actions' },
          resumable && onOpen ? h(Action, { primary: true, onClick: () => onOpen(row), title: '在面板里看完整对话并继续' }, '对话') : null,
          resumable
            ? h(
                Action,
                { onClick: () => setOpen((value) => !value), title: open ? '收起详情' : '展开详情' },
                h(
                  'span',
                  {
                    style: {
                      display: 'grid',
                      transform: open ? 'rotate(180deg)' : 'none',
                      transition: 'transform 140ms cubic-bezier(.2,.8,.2,1)',
                    },
                  },
                  h(Icon, { name: 'chevron', size: 16 }),
                ),
              )
            : h('span', { className: 'ccs-none' }, '无记录'),
        ),
        open
          ? h(
              'div',
              { className: 'ccs-detail' },
              h(
                'dl',
                { className: 'ccs-dl' },
                h('dt', null, '会话'),
                h('dd', { className: 'ccs-mono' }, row.id),
                h('dt', null, '工作目录'),
                h('dd', { className: 'ccs-mono' }, row.cwd || '—'),
                h('dt', null, '最后活动'),
                h('dd', null, `${absoluteTime(row.mtime ?? row.startedAt)} · ${sizeText(row.size)}`),
                h('dt', null, '最后一问'),
                h('dd', null, row.preview || '—'),
                meta.name && topic && meta.name !== topic ? h('dt', null, '原题') : null,
                meta.name && topic && meta.name !== topic ? h('dd', null, topic) : null,
              ),
              h(
                'div',
                { className: 'ccs-detail-actions' },
                row.subagents > 0 && onSubagents
                  ? h(Action, { onClick: () => onSubagents(row) }, `子代理（${row.subagents}）`)
                  : null,
                row.panelOwned === true && onRelease
                  ? h(Action, { onClick: () => onRelease(row) }, '结束面板会话')
                  : null,
                resumable
                  ? h(
                      Action,
                      {
                        onClick: () => run(!row.live),
                        disabled: busy || row.panelOwned === true,
                        title: row.live ? '该会话还开着，fork 一份新的最安全' : '在新终端里接着这个会话干',
                      },
                      busy ? '启动中…' : row.live ? 'fork 打开' : '接管终端',
                    )
                  : null,
                resumable
                  ? h(CopyAction, {
                      label: '复制 resume 命令',
                      value: resumeCommand(row),
                      title: `复制后在终端粘贴：${resumeCommand(row)}（在原会话上继续）`,
                    })
                  : null,
                resumable
                  ? h(CopyAction, {
                      label: '复制 fork 命令',
                      value: forkCommand(row),
                      title: `复制后在终端粘贴：${forkCommand(row)}（复制一份新会话，原会话不动）`,
                    })
                  : null,
                h(Action, { onClick: () => setShowDigest((value) => !value) }, showDigest ? '收起摘要' : '摘要'),
                h(Action, { onClick: startRename }, '重命名'),
                h(Action, { onClick: openEditor }, '标签与备注'),
                resumable
                  ? h(
                      Action,
                      {
                        danger: true,
                        onClick: () => {
                          setConfirmDelete(true)
                          setOpen(true)
                        },
                      },
                      '删除…',
                    )
                  : null,
              ),
              editing
                ? h(
                    'div',
                    { className: 'ccs-editor' },
                    h('div', { className: 'ccs-editor-title' }, '标签与备注 · 只存在本机'),
                    h(
                      'div',
                      { className: 'ccs-chips' },
                      ...tagDraft.map((tag) =>
                        h(
                          'span',
                          { key: `draft-${tag}`, className: 'ccs-chip' },
                          tag,
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'ccs-chip-x',
                              title: '移除',
                              onClick: (event) => {
                                event.stopPropagation()
                                setTagDraft((list) => list.filter((item) => item !== tag))
                              },
                            },
                            '×',
                          ),
                        ),
                      ),
                    ),
                    h('input', {
                      className: 'ccs-input',
                      value: tagInput,
                      list: `ccs-tags-${row.id}`,
                      placeholder: tagDraft.length >= 12 ? '已达 12 个上限' : '加标签（回车确认，保存时也会收下）',
                      onChange: (event) => setTagInput(event.target.value),
                      onBlur: commitTag,
                      onClick: (event) => event.stopPropagation(),
                      onKeyDown: (event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          commitTag()
                        }
                      },
                    }),
                    h(
                      'datalist',
                      { id: `ccs-tags-${row.id}` },
                      ...(tagOptions || [])
                        .filter((tag) => !tagDraft.includes(tag))
                        .map((tag) => h('option', { key: `opt-${tag}`, value: tag })),
                    ),
                    h('textarea', {
                      className: 'ccs-textarea',
                      value: noteDraft,
                      rows: 2,
                      maxLength: 500,
                      placeholder: '备注：为什么留着它／下次从哪接着做（只在列表里给自己看）',
                      onChange: (event) => setNoteDraft(event.target.value),
                      onClick: (event) => event.stopPropagation(),
                    }),
                    h(
                      'div',
                      { className: 'ccs-editor-foot' },
                      h(Action, { primary: true, onClick: saveEditor, disabled: metaBusy }, metaBusy ? '保存中…' : '保存'),
                      h(Action, { onClick: () => setEditing(false) }, '取消'),
                      h('span', { className: 'ccs-hint' }, `${tagDraft.length}/12 个标签 · 备注 ${noteDraft.length}/500`),
                    ),
                  )
                : null,
              confirmDelete
                ? h(
                    'div',
                    { className: 'ccs-confirm' },
                    h('span', null, `删除「${displayTitle}」？转录、子代理过程、文件历史会移进回收站，可在「回收站」恢复。`),
                    h(Action, { danger: true, onClick: removeRow, disabled: metaBusy }, metaBusy ? '处理中…' : '移入回收站'),
                    h(Action, { onClick: () => setConfirmDelete(false) }, '取消'),
                  )
                : null,
              showDigest ? h('div', { className: 'ccs-digest-wrap' }, h(DigestView, { row })) : null,
            )
          : null,
      )
    }

    /** One entry in the trash view: restore, or purge after an explicit confirm. */
    function TrashRow({ entry, onRestore, onPurge, busy, confirming, onConfirm, onCancel }) {
      const stamp = Date.parse(entry.deletedAt)
      const title = entry.title || shortId(entry.id)
      return h(
        'div',
        { className: 'ccs-trash-row' },
        h(
          'div',
          { style: { minWidth: 0 } },
          h('div', { className: 'ccs-name', title }, title),
          h(
            'div',
            { className: 'ccs-meta' },
            h('span', { className: 'ccs-mono' }, shortId(entry.id)),
            h('span', { className: 'ccs-sep' }, '·'),
            h('span', null, sizeText(entry.size)),
            entry.project ? h('span', { className: 'ccs-sep' }, '·') : null,
            entry.project ? h('span', { className: 'ccs-mono' }, entry.project) : null,
          ),
        ),
        h('div', { className: 'ccs-time' }, Number.isFinite(stamp) ? absoluteTime(stamp) : String(entry.deletedAt || '')),
        confirming
          ? h(
              'div',
              { className: 'ccs-trash-confirm' },
              h('span', null, '彻底删除后无法恢复'),
              h(Action, { danger: true, onClick: onPurge, disabled: busy }, busy ? '删除中…' : '确认彻底删除'),
              h(Action, { onClick: onCancel, disabled: busy }, '取消'),
            )
          : h(
              'div',
              { className: 'ccs-actions' },
              h(Action, { onClick: onRestore, disabled: busy }, busy ? '恢复中…' : '恢复'),
              h(Action, { danger: true, onClick: onConfirm, disabled: busy }, '彻底删除'),
            ),
      )
    }

    /** Per-row digest state, isolated so a failure never blanks the list. */
    function DigestView({ row }) {
      const [state, setState] = React.useState({ status: 'loading' })
      React.useEffect(() => {
        let alive = true
        fetch(`${ENDPOINT.replace('/sessions', '')}/digest?id=${encodeURIComponent(row.id)}&maxChars=3000`)
          .then((response) => {
            if (response.status === 404) {
              throw new Error('后端路由未加载 —— 面板已是新代码，但 host 半部还没随重启生效')
            }
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            return response.json()
          })
          .then((payload) => {
            if (!alive) return
            if (payload && payload.error) throw new Error(payload.error)
            setState({ status: 'ready', payload })
          })
          .catch((cause) => {
            if (alive) setState({ status: 'error', message: String(cause?.message ?? cause) })
          })
        return () => {
          alive = false
        }
      }, [row.id])
      if (state.status === 'loading') {
        return h('div', { style: { fontSize: 11, color: T.caption } }, '读取摘要…')
      }
      if (state.status === 'error') {
        return h('div', { style: { fontSize: 11, color: T.err } }, `摘要读取失败：${state.message}`)
      }
      const payload = state.payload
      return h(
        'div',
        {
          style: {
            border: `${HAIRLINE} solid ${T.line}`,
            borderRadius: 8,
            background: T.base,
            maxHeight: 220,
            overflowY: 'auto',
            padding: '8px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          },
        },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 8 } },
          h(
            'span',
            { style: { fontSize: 11, color: T.caption } },
            `预览 · ${payload.turns} 轮 · ${payload.digest.length} 字`,
          ),
          h('span', { style: { flex: '1 1 auto' } }),
          h(CopyButton, { label: '复制', value: payload.digest }),
        ),
        h(
          'pre',
          {
            style: {
              margin: 0,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontFamily: FONT,
              fontSize: FS2,
              color: T.sub,
              lineHeight: 1.6,
            },
          },
          payload.digest || '（该会话尾部没有可提取的对话文本）',
        ),
      )
    }

    /* ── chat ────────────────────────────────────────────────────────── */

    const CHAT = '/_ccpanel/chat'
    const CHAT_FILE = '/_ccpanel/file'

    async function readJson(response) {
      const text = await response.text()
      let payload = null
      try {
        payload = text ? JSON.parse(text) : null
      } catch {
        payload = null
      }
      if (!response.ok) {
        const error = new Error(payload?.error || `HTTP ${response.status}`)
        error.status = response.status
        error.payload = payload
        throw error
      }
      return payload
    }

    /**
     * Per-process token. A web page cannot read this cross-origin response and
     * cannot set the header on a no-cors request, so writes from other pages fail.
     */
    let CHAT_TOKEN = ''

    async function ensureToken() {
      if (CHAT_TOKEN) return CHAT_TOKEN
      const response = await fetch(`${CHAT}/token`, { headers: { accept: 'application/json' } })
      const payload = await readJson(response)
      CHAT_TOKEN = String(payload?.token ?? '')
      return CHAT_TOKEN
    }

    function authHeaders(extra) {
      return CHAT_TOKEN ? { ...extra, 'x-cc-hub-token': CHAT_TOKEN } : extra
    }

    async function getJson(url) {
      if (!CHAT_TOKEN) await ensureToken().catch(() => {})
      return fetch(url, { headers: authHeaders({ accept: 'application/json' }) }).then(readJson)
    }

    async function postJson(url, body) {
      if (!CHAT_TOKEN) await ensureToken().catch(() => {})
      return fetch(url, {
        method: 'POST',
        headers: authHeaders({ 'content-type': 'application/json' }),
        body: JSON.stringify(body ?? {}),
      }).then(readJson)
    }

    function looksLikePath(value) {
      const text = String(value ?? '').trim()
      if (!text || /\s/.test(text) || text.includes('://')) return false
      if (isAbsolutePath(text)) return true
      return /^[\w.@+-]+[/\\][\w.@+/-]+$/.test(text)
    }

    function resolvePath(value, cwd) {
      const text = String(value ?? '').trim()
      if (!text) return ''
      if (isAbsolutePath(text)) return text
      if (!cwd) return ''
      // Join with the separator the working directory already uses, so a
      // Windows cwd does not grow POSIX slashes (and vice versa).
      const sep = cwd.includes('\\') && !cwd.includes('/') ? '\\' : '/'
      return `${cwd.replace(/[\\/]+$/, '')}${sep}${text}`
    }

    const CODE_STYLE = {
      fontFamily: MONO,
      fontSize: '0.92em',
      padding: '1px 4px',
      background: T.layer2,
      border: `${HAIRLINE} solid ${T.line}`,
    }

    function inlineNodes(text, keyPrefix, onOpenPath, cwd) {
      const nodes = []
      const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^)\s]+\))/g
      // POSIX paths are recognised by their well-known roots; Windows ones need
      // no root list, the drive letter (or UNC prefix) is the marker.
      const pathPattern = /(^|[\s(（"'])((?:[A-Za-z]:[\\/][^\s)）`,;，。；"']*|\\\\[^\s)）`,;，。；"']*|\/(?:Users|private|tmp|opt|Applications|Volumes)\/[^\s)）`,;，。；]+))/g
      const pushPlain = (plain, key) => {
        let cursor = 0
        let pIndex = 0
        let pMatch
        pathPattern.lastIndex = 0
        while ((pMatch = pathPattern.exec(plain)) !== null) {
          const start = pMatch.index + pMatch[1].length
          if (start > cursor) nodes.push(plain.slice(cursor, start))
          const target = pMatch[2]
          nodes.push(
            h(
              'span',
              {
                key: `${key}-p${pIndex++}`,
                title: onOpenPath ? `预览 ${target}` : undefined,
                onClick: onOpenPath ? () => onOpenPath(target) : undefined,
                style: onOpenPath
                  ? { color: T.accentText, textDecoration: 'underline dotted', cursor: 'pointer' }
                  : { color: T.text },
              },
              target,
            ),
          )
          cursor = start + target.length
        }
        if (cursor < plain.length) nodes.push(plain.slice(cursor))
      }
      let last = 0
      let index = 0
      let match
      while ((match = pattern.exec(text)) !== null) {
        if (match.index > last) pushPlain(text.slice(last, match.index), `${keyPrefix}-t${index}`)
        const token = match[0]
        const key = `${keyPrefix}-i${index++}`
        if (token.startsWith('`')) {
          const code = token.slice(1, -1)
          const target = looksLikePath(code) ? resolvePath(code, cwd) : ''
          if (target) {
            nodes.push(
              h(
                'code',
                {
                  key,
                  title: onOpenPath ? `预览 ${target}` : undefined,
                  onClick: onOpenPath ? () => onOpenPath(target) : undefined,
                  className: 'ccs-path',
                  style: onOpenPath
                    ? { ...CODE_STYLE, cursor: 'pointer', color: T.accentText, textDecoration: 'underline dotted' }
                    : CODE_STYLE,
                },
                code,
              ),
            )
          } else {
            nodes.push(h('code', { key, style: CODE_STYLE }, code))
          }
        } else if (token.startsWith('**')) {
          nodes.push(h('strong', { key, style: { fontWeight: 650 } }, token.slice(2, -2)))
        } else if (token.startsWith('*')) {
          nodes.push(h('em', { key }, token.slice(1, -1)))
        } else {
          const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token)
          nodes.push(
            h(
              'a',
              { key, href: link ? link[2] : token, target: '_blank', rel: 'noreferrer', style: { color: T.accentText } },
              link ? link[1] : token,
            ),
          )
        }
        last = pattern.lastIndex
      }
      if (last < text.length) pushPlain(text.slice(last), `${keyPrefix}-end`)
      return nodes
    }

    /** Small Markdown subset; every node is React-built, no raw HTML. */
    function markdownBlocks(text, onOpenPath, cwd) {
      // Transcripts written on Windows carry CRLF; a stray \r at the end of a
      // line makes `.` (which never matches \r) fail the heading test while the
      // loop guards still match the prefix — that combination used to spin the
      // paragraph loop forever and take the renderer down with it.
      const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n')
      const nodes = []
      let i = 0
      let key = 0
      const isList = (line) => /^\s*([-*+])\s+/.test(line)
      const isOrdered = (line) => /^\s*\d+\.\s+/.test(line)
      while (i < lines.length) {
        const line = lines[i]
        if (/^```/.test(line.trim())) {
          const lang = line.trim().slice(3).trim()
          const buf = []
          i += 1
          while (i < lines.length && !/^```/.test(lines[i].trim())) {
            buf.push(lines[i])
            i += 1
          }
          i += 1
          nodes.push(
            h(
              'div',
              { key: `b${key++}`, style: { position: 'relative', margin: '6px 0' } },
              lang ? h('span', { style: { fontSize: 10, color: T.caption, fontFamily: MONO } }, lang) : null,
              h(
                'pre',
                {
                  style: {
                    margin: '2px 0 0',
                    padding: '8px 10px',
                    overflowX: 'auto',
                    background: T.layer1,
                    border: `${HAIRLINE} solid ${T.line}`,
                    fontFamily: MONO,
                    fontSize: 11.5,
                    lineHeight: 1.55,
                    whiteSpace: 'pre',
                  },
                },
                h('code', null, buf.join('\n')),
              ),
            ),
          )
          continue
        }
        const heading = /^(#{1,6})\s+(.*)$/.exec(line)
        if (heading) {
          nodes.push(
            h(
              'div',
              { key: `b${key++}`, style: { fontWeight: 650, fontSize: heading[1].length <= 2 ? 14.5 : 13, margin: '8px 0 3px' } },
              inlineNodes(heading[2], `h${key}`, onOpenPath, cwd),
            ),
          )
          i += 1
          continue
        }
        const isTableRow = (value) => /^\s*\|.*\|\s*$/.test(value)
        if (isTableRow(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/.test(lines[i + 1])) {
          const splitRow = (value) =>
            value
              .trim()
              .replace(/^\|/, '')
              .replace(/\|$/, '')
              .split('|')
              .map((cell) => cell.trim())
          const head = splitRow(line)
          i += 2
          const body = []
          while (i < lines.length && isTableRow(lines[i])) {
            body.push(splitRow(lines[i]))
            i += 1
          }
          nodes.push(
            h(
              'table',
              { key: `b${key++}`, style: { borderCollapse: 'collapse', margin: '6px 0', fontSize: 11.5, width: '100%' } },
              h(
                'thead',
                null,
                h(
                  'tr',
                  null,
                  head.map((cell, idx) =>
                    h(
                      'th',
                      {
                        key: idx,
                        style: { border: `${HAIRLINE} solid ${T.line}`, padding: '3px 7px', textAlign: 'left', background: T.layer1 },
                      },
                      inlineNodes(cell, `th${key}-${idx}`, onOpenPath, cwd),
                    ),
                  ),
                ),
              ),
              h(
                'tbody',
                null,
                body.map((row, rowIdx) =>
                  h(
                    'tr',
                    { key: rowIdx },
                    row.map((cell, idx) =>
                      h(
                        'td',
                        { key: idx, style: { border: `${HAIRLINE} solid ${T.line}`, padding: '3px 7px', verticalAlign: 'top' } },
                        inlineNodes(cell, `td${key}-${rowIdx}-${idx}`, onOpenPath, cwd),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          )
          continue
        }
        if (isList(line) || isOrdered(line)) {
          const ordered = isOrdered(line)
          const items = []
          while (i < lines.length && (ordered ? isOrdered(lines[i]) : isList(lines[i]))) {
            items.push(lines[i].replace(ordered ? /^\s*\d+\.\s+/ : /^\s*[-*+]\s+/, ''))
            i += 1
          }
          nodes.push(
            h(
              ordered ? 'ol' : 'ul',
              { key: `b${key++}`, style: { margin: '4px 0', paddingLeft: 20 } },
              items.map((item, idx) =>
                h('li', { key: idx, style: { margin: '2px 0' } }, inlineNodes(item, `l${key}-${idx}`, onOpenPath, cwd)),
              ),
            ),
          )
          continue
        }
        if (/^>\s?/.test(line)) {
          const buf = []
          while (i < lines.length && /^>\s?/.test(lines[i])) {
            buf.push(lines[i].replace(/^>\s?/, ''))
            i += 1
          }
          nodes.push(
            h(
              'div',
              {
                key: `b${key++}`,
                style: {
                  borderLeft: `3px solid ${T.lineStrong}`,
                  paddingLeft: 10,
                  color: T.sub,
                  margin: '4px 0',
                  whiteSpace: 'pre-wrap',
                },
              },
              inlineNodes(buf.join('\n'), `q${key}`, onOpenPath, cwd),
            ),
          )
          continue
        }
        if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
          nodes.push(h('hr', { key: `b${key++}`, style: { border: 'none', borderTop: `${HAIRLINE} solid ${T.line}`, margin: '8px 0' } }))
          i += 1
          continue
        }
        if (!line.trim()) {
          i += 1
          continue
        }
        const buf = []
        while (
          i < lines.length &&
          lines[i].trim() &&
          !/^(#{1,6})\s|^```|^\s*([-*+])\s+|^\s*\d+\.\s+|^>/.test(lines[i])
        ) {
          buf.push(lines[i])
          i += 1
        }
        if (buf.length === 0) {
          // Nothing above claimed this line and the loop refuses it: step past
          // it instead of leaving `i` untouched. Every branch must advance, or
          // one odd line freezes the whole panel.
          buf.push(line)
          i += 1
        }
        nodes.push(
          h(
            'div',
            { key: `b${key++}`, style: { whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: '2px 0', lineHeight: 1.65 } },
            inlineNodes(buf.join('\n'), `p${key}`, onOpenPath, cwd),
          ),
        )
      }
      return nodes
    }

    function toolSummary(item) {
      const input = item?.input && typeof item.input === 'object' ? item.input : {}
      const text = (value) => (typeof value === 'string' ? value : '')
      if (input.command) return text(input.command)
      if (input.file_path) return text(input.file_path)
      if (input.notebook_path) return text(input.notebook_path)
      if (input.path) return text(input.path)
      if (input.pattern) return `${text(input.pattern)}${input.glob ? ` · ${text(input.glob)}` : ''}`
      if (input.description) return text(input.description)
      if (input.query) return text(input.query)
      if (input.url) return text(input.url)
      const first = Object.values(input).find((value) => typeof value === 'string')
      return first ? String(first).slice(0, 140) : ''
    }

    /** Compact renderer for one subagent transcript item. */
    function SubagentItem({ item, result, cwd, onOpenPath }) {
      if (item.kind === 'tool') {
        return h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
          h(
            'div',
            { style: { display: 'flex', gap: 7, alignItems: 'baseline', minWidth: 0 } },
            h(
              'span',
              { style: { fontSize: 9, letterSpacing: '0.06em', textTransform: 'uppercase', color: T.caption, background: T.layer2, borderRadius: 4, padding: '1px 5px' } },
              item.name,
            ),
            h(
              'span',
              { style: { fontFamily: MONO, fontSize: 10.5, color: T.sub, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
              toolSummary(item),
            ),
          ),
          result
            ? h(
                'pre',
                { style: { margin: 0, maxHeight: 130, overflow: 'auto', padding: '5px 7px', background: T.layer1, border: `1px solid ${result.isError ? T.err : T.line}`, borderRadius: 6, fontFamily: MONO, fontSize: 10.5, color: result.isError ? T.err : T.sub, whiteSpace: 'pre-wrap', wordBreak: 'break-word' } },
                result.text || '(无输出)',
              )
            : null,
        )
      }
      if (item.kind === 'result') return null
      if (item.kind === 'thinking') {
        return h('div', { style: { fontSize: 10.5, color: T.faint, whiteSpace: 'pre-wrap' } }, item.text)
      }
      if (item.kind === 'image') {
        return h('div', { style: { fontSize: 10.5, color: T.caption } }, `图片 ×${item.count ?? 1}`)
      }
      if (item.kind === 'notice') {
        return h('div', { style: { fontSize: 10.5, color: T.caption, fontFamily: MONO } }, item.text)
      }
      return h(
        'div',
        {
          style: {
            fontSize: FS2,
            lineHeight: 1.6,
            color: item.role === 'user' ? T.sub : T.text,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            borderLeft: item.role === 'user' ? `2px solid ${T.lineStrong}` : 'none',
            paddingLeft: item.role === 'user' ? 8 : 0,
          },
        },
        markdownBlocks(item.text, onOpenPath, cwd),
      )
    }

    function ToolCard({ item, result, onOpenPath, cwd, sid }) {
      const [open, setOpen] = React.useState(false)
      const [full, setFull] = React.useState(null)
      const [fullLoading, setFullLoading] = React.useState(false)
      const [fullError, setFullError] = React.useState('')
      const isAgentTool =
        item.name === 'Task' || item.name === 'Agent' || Boolean(item.input && typeof item.input.subagent_type === 'string')
      const [subOpen, setSubOpen] = React.useState(false)
      const [sub, setSub] = React.useState(null)
      const [subError, setSubError] = React.useState('')
      React.useEffect(() => {
        if (!subOpen) return undefined
        let alive = true
        let timer = null
        const tick = async () => {
          try {
            const payload = await getJson(
              `${CHAT}/subagent?session=${encodeURIComponent(sid)}&toolId=${encodeURIComponent(item.toolId)}`,
            )
            if (!alive) return
            setSub(payload)
            setSubError('')
            if (!payload?.finished) timer = setTimeout(tick, 1200)
          } catch (cause) {
            if (alive) setSubError(String(cause?.message ?? cause))
          }
        }
        tick()
        return () => {
          alive = false
          if (timer) clearTimeout(timer)
        }
      }, [subOpen, item.toolId, sid])
      const subResults = React.useMemo(() => {
        const map = new Map()
        for (const entry of sub?.items ?? []) {
          if (entry.kind === 'result' && entry.toolId) map.set(entry.toolId, entry)
        }
        return map
      }, [sub])
      const loadFull = async () => {
        if (fullLoading) return
        setFullLoading(true)
        setFullError('')
        try {
          const payload = await getJson(
            `${CHAT}/tool?id=${encodeURIComponent(sid)}&toolId=${encodeURIComponent(item.toolId)}`,
          )
          setFull(payload)
          setOpen(true)
        } catch (cause) {
          setFullError(String(cause?.message ?? cause))
        } finally {
          setFullLoading(false)
        }
      }
      const input = item.input && typeof item.input === 'object' ? item.input : {}
      const filePath = input.file_path || input.notebook_path || input.path
      const summary = toolSummary(item)
      return h(
        'div',
        {
          className: 'ccs-card',
          style: {
            border: `1px solid ${T.line}`,
            background: T.base,
            borderRadius: 10,
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
            boxShadow: SHADOW.card,
          },
        },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'baseline', gap: 8, minWidth: 0 } },
          h('span', { style: { fontSize: 9.5, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.caption, background: T.layer2, borderRadius: 4, padding: '2px 6px' } }, item.name),
          h(
            'span',
            {
              title: summary,
              style: {
                flex: '1 1 auto',
                minWidth: 0,
                fontFamily: MONO,
                fontSize: FS2,
                color: T.sub,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              },
            },
            summary,
          ),
          filePath ? h(GhostButton, { onClick: () => onOpenPath(resolvePath(filePath, cwd || '') || filePath) }, '预览') : null,
          result?.truncated || item.inputTruncated
            ? h(GhostButton, { onClick: loadFull, disabled: fullLoading }, fullLoading ? '读取…' : '完整内容')
            : null,
          isAgentTool
            ? h(GhostButton, { onClick: () => setSubOpen((value) => !value) }, subOpen ? '收起子代理' : '子代理过程')
            : null,
          h(GhostButton, { onClick: () => setOpen((value) => !value) }, open ? '收起' : '详情'),
        ),
        open
          ? h(
              'pre',
              {
                style: {
                  margin: 0,
                  maxHeight: 260,
                  overflow: 'auto',
                  fontFamily: MONO,
                  fontSize: 11,
                  color: T.sub,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                },
              },
              JSON.stringify(full?.input ?? input, null, 2),
              fullError ? `\n（完整内容读取失败：${fullError}）` : '',
            )
          : null,
        result
          ? h(
              'pre',
              {
                style: {
                  margin: 0,
                  maxHeight: open ? 360 : 120,
                  overflow: 'auto',
                  padding: '6px 8px',
                  background: T.base,
                  border: `${HAIRLINE} solid ${result.isError ? T.err : T.line}`,
                  fontFamily: MONO,
                  fontSize: 11,
                  lineHeight: 1.5,
                  color: result.isError ? T.err : T.sub,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                },
              },
              (full?.result ?? result?.text) || '(无输出)',
            )
          : null,
        subOpen
          ? h(
              'div',
              {
                style: {
                  borderTop: `1px solid ${T.line}`,
                  paddingTop: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  maxHeight: 360,
                  overflow: 'auto',
                },
              },
              subError
                ? h('div', { style: { fontSize: 10.5, color: T.err } }, `子代理过程读取失败：${subError}`)
                : !sub
                  ? h('div', { style: { fontSize: 10.5, color: T.caption } }, '读取子代理过程…')
                  : [
                      h(
                        'div',
                        { key: 'subhead', style: { fontSize: 10.5, color: T.caption, position: 'sticky', top: 0, background: T.base, paddingBottom: 2 } },
                        `${sub.agentType || '子代理'}${sub.description ? ` · ${sub.description}` : ''} · ${sub.finished ? '已完成' : '运行中'}`,
                      ),
                      ...sub.items.slice(-150).map((subItem) =>
                        h(SubagentItem, {
                          key: subItem.key,
                          item: subItem,
                          result: subResults.get(subItem.toolId),
                          cwd,
                          onOpenPath,
                        }),
                      ),
                    ],
            )
          : null,
      )
    }

    function MessageList({ items, partial, cwd, onOpenPath, sid }) {
      const body = React.useMemo(() => {
        const toolIds = new Set(items.filter((item) => item.kind === 'tool' && item.toolId).map((item) => item.toolId))
        const results = new Map()
        for (const item of items) {
          if (item.kind === 'result' && item.toolId && toolIds.has(item.toolId)) results.set(item.toolId, item)
        }
        const nodes = []
        for (const item of items) {
          if (item.kind === 'result' && item.toolId && toolIds.has(item.toolId)) continue
          if (item.kind === 'notice') {
            nodes.push(
              h(
                'div',
                {
                  key: item.key,
                  style: {
                    fontSize: 11,
                    fontFamily: MONO,
                    color: item.level === 'warning' || item.level === 'suggestion' ? T.warn : T.caption,
                    background: T.layer1,
                    border: `${HAIRLINE} solid ${T.line}`,
                    padding: '5px 9px',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  },
                },
                item.text,
              ),
            )
            continue
          }
          if (item.kind === 'image') {
            nodes.push(
              h(
                'div',
                {
                  key: item.key,
                  style: {
                    alignSelf: 'flex-end',
                    fontSize: 11,
                    color: T.sub,
                    border: `${HAIRLINE} solid ${T.cardStroke}`,
                    background: T.card,
                    padding: '4px 9px',
                  },
                },
                `图片 ×${item.count ?? 1}`,
              ),
            )
            continue
          }
          if (item.kind === 'tool') {
            nodes.push(h(ToolCard, { key: item.key, item, result: results.get(item.toolId), onOpenPath, cwd, sid }))
            continue
          }
          if (item.kind === 'result') {
            // A tool_use outside the loaded window: show its output as output,
            // not as assistant prose.
            nodes.push(
              h(
                'div',
                {
                  key: item.key,
                  style: {
                    fontSize: 11,
                    fontFamily: MONO,
                    color: item.isError ? T.err : T.faint,
                    borderLeft: `3px solid ${T.line}`,
                    paddingLeft: 8,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  },
                },
                `工具输出${item.name ? ` · ${item.name}` : ''}\n${item.text || '(无输出)'}`,
              ),
            )
            continue
          }
          if (item.kind === 'thinking') {
            nodes.push(
              h(
                'details',
                {
                  key: item.key,
                  style: {
                    fontSize: FS2,
                    color: T.caption,
                    background: T.layer1,
                    border: `1px solid ${T.line}`,
                    borderRadius: 9,
                    padding: '7px 10px',
                  },
                },
                h('summary', { style: { cursor: 'pointer' } }, '思考过程'),
                h('div', { style: { whiteSpace: 'pre-wrap', marginTop: 4, color: T.faint } }, item.text),
              ),
            )
            continue
          }
          const inner = h('div', null, markdownBlocks(item.text, onOpenPath, cwd))
          if (item.role === 'user') {
            nodes.push(
              h(
                'div',
                {
                  key: item.key,
                  style: {
                    alignSelf: 'flex-end',
                    maxWidth: '86%',
                    padding: '9px 13px',
                    background: ACCENT_SOFT,
                    border: `1px solid ${ACCENT_LINE}`,
                    borderRadius: R.card,
                    boxShadow: SHADOW.card,
                  },
                },
                inner,
              ),
            )
          } else {
            nodes.push(h('div', { key: item.key, style: { maxWidth: '100%' } }, inner))
          }
        }
        return nodes
      }, [items, cwd, onOpenPath, sid])
      if (!partial) return body
      return [
        ...body,
        h(
          'div',
          { key: 'partial', style: { color: T.text, whiteSpace: 'pre-wrap', wordBreak: 'break-word' } },
          partial.text,
          h('span', { style: { color: T.accent } }, '▍'),
        ),
      ]
    }

    const CHAT_STATUS = {
      draft: { label: '草稿', color: T.caption },
      archived: { label: '历史 · 可续聊', color: T.sub },
      'live-readonly': { label: '终端运行中 · 只读', color: T.warn },
      idle: { label: '就绪', color: T.ok },
      running: { label: '运行中', color: T.accent },
      waiting: { label: '等待审批', color: T.warn },
      error: { label: '出错', color: T.err },
      closed: { label: '已结束', color: T.caption },
    }

    function chatStatus(snap, draft) {
      if (draft && !snap) return CHAT_STATUS.draft
      const status = snap?.status ?? 'draft'
      return CHAT_STATUS[status] ?? { label: status, color: T.sub }
    }

    /** AskUserQuestion is a tool call: the answer rides back as updatedInput.answers. */
    function QuestionCard({ pending, busy, onDecide }) {
      const questions = Array.isArray(pending?.questions) ? pending.questions : []
      const [selected, setSelected] = React.useState({})
      const [free, setFree] = React.useState({})
      const choose = (index, label, multi) => {
        setSelected((prev) => {
          const current = prev[index]
          if (multi) {
            const list = Array.isArray(current) ? current : []
            return { ...prev, [index]: list.includes(label) ? list.filter((value) => value !== label) : [...list, label] }
          }
          return { ...prev, [index]: label }
        })
      }
      const submit = () => {
        const answers = {}
        questions.forEach((question, index) => {
          const typed = String(free[index] ?? '').trim()
          if (typed) {
            answers[question.question] = typed
            return
          }
          const value = selected[index]
          if (Array.isArray(value) && value.length > 0) answers[question.question] = value.join(', ')
          else if (typeof value === 'string' && value) answers[question.question] = value
        })
        if (Object.keys(answers).length === 0) return
        onDecide('allow', pending.requestId, answers)
      }
      return h(
        'div',
        {
          style: {
            margin: '0 16px 10px',
            padding: '12px 14px',
            border: `1px solid ${ACCENT_LINE}`,
            borderRadius: R.card,
            background: T.base,
            boxShadow: SHADOW.pop,
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
          },
        },
        h('div', { style: { fontSize: FS2, fontWeight: 600 } }, '需要你选择'),
        questions.map((question, index) =>
          h(
            'div',
            { key: index, style: { display: 'flex', flexDirection: 'column', gap: 6 } },
            h(
              'div',
              { style: { fontSize: FS2, color: T.text } },
              question.header
                ? h('span', { style: { color: T.caption, marginRight: 6 } }, question.header)
                : null,
              question.question,
            ),
            (Array.isArray(question.options) ? question.options : []).map((option) => {
              const current = selected[index]
              const active = Array.isArray(current) ? current.includes(option.label) : current === option.label
              return h(
                'button',
                {
                  key: option.label,
                  type: 'button',
                  onClick: () => choose(index, option.label, question.multiSelect === true),
                  style: {
                    appearance: 'none',
                    textAlign: 'left',
                    padding: '8px 10px',
                    background: active ? ACCENT_SOFT : T.layer1,
                    border: `1px solid ${active ? ACCENT_LINE : T.line}`,
                    borderRadius: 9,
                    color: T.text,
                    fontFamily: 'inherit',
                    fontSize: FS2,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                    transition: TRANS,
                  },
                },
                h('span', { style: { fontWeight: 600 } }, option.label),
                option.description
                  ? h('span', { style: { color: T.caption, whiteSpace: 'pre-wrap' } }, option.description)
                  : null,
              )
            }),
            h('input', {
              value: free[index] ?? '',
              onChange: (event) => setFree((prev) => ({ ...prev, [index]: event.target.value })),
              placeholder: '其他（可直接输入答案）',
              style: {
                padding: '4px 8px',
                fontFamily: 'inherit',
                fontSize: FS2,
                color: T.text,
                background: T.layer1,
                border: `${HAIRLINE} solid ${T.line}`,
                outline: 'none',
              },
            }),
          ),
        ),
        h(
          'div',
          { style: { display: 'flex', gap: 6 } },
          h(PrimaryButton, { onClick: submit, disabled: busy || questions.length === 0 }, '提交选择'),
          h(GhostButton, { onClick: () => onDecide('deny', pending.requestId), disabled: busy }, '跳过'),
        ),
      )
    }

    function PermissionCard({ pending, busy, onDecide }) {
      const input = pending?.input && typeof pending.input === 'object' ? pending.input : {}
      const detail = input.command || input.file_path || input.url || JSON.stringify(input, null, 2)
      const destinations = Array.isArray(pending?.destinations) ? pending.destinations : []
      return h(
        'div',
        {
          style: {
            margin: '0 16px 10px',
            padding: '12px 14px',
            border: `1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e5a11a) 45%, transparent)`,
            borderRadius: R.card,
            background: T.base,
            boxShadow: SHADOW.pop,
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
          },
        },
        h('div', { style: { fontSize: FS2, fontWeight: 600 } }, `需要你确认：${pending?.toolName || 'tool'}`),
        pending?.defaultToNo
          ? h('div', { style: { fontSize: 11, color: T.warn } }, '这一项建议默认拒绝——请先看清内容再决定。')
          : null,
        h(
          'pre',
          {
            style: {
              margin: 0,
              maxHeight: 160,
              overflow: 'auto',
              padding: '6px 8px',
              background: T.base,
              fontFamily: MONO,
              fontSize: 11,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            },
          },
          String(detail).slice(0, 1600),
        ),
        destinations.length > 0
          ? h(
              'div',
              { style: { fontSize: 10.5, color: T.caption } },
              `「始终允许」会写入：${destinations.join(' / ')}`,
            )
          : null,
        h(
          'div',
          { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
          h(PrimaryButton, { onClick: () => onDecide('allow', pending?.requestId), disabled: busy }, '允许'),
          pending?.allowAlways !== false && pending?.suggestions > 0
            ? h(
                GhostButton,
                { onClick: () => onDecide('allow_always', pending?.requestId), disabled: busy },
                '始终允许',
              )
            : null,
          h(GhostButton, { onClick: () => onDecide('deny', pending?.requestId), disabled: busy }, '拒绝'),
        ),
      )
    }

    /** PDF / Office preview through a Blob URL: the app's custom scheme is not
     * guaranteed to hand a PDF to Chromium's viewer, a blob URL is. */
    function PdfFrame({ path }) {
      const [url, setUrl] = React.useState('')
      const [error, setError] = React.useState('')
      React.useEffect(() => {
        let objectUrl = ''
        let alive = true
        setUrl('')
        setError('')
        ;(async () => {
          try {
            if (!CHAT_TOKEN) await ensureToken()
            const response = await fetch(`${CHAT_FILE}/pdf?path=${encodeURIComponent(path)}`, {
              headers: authHeaders({}),
            })
            if (!response.ok) {
              const text = await response.text()
              throw new Error(text.slice(0, 300) || `HTTP ${response.status}`)
            }
            const blob = await response.blob()
            objectUrl = URL.createObjectURL(blob)
            if (alive) setUrl(objectUrl)
          } catch (cause) {
            if (alive) setError(String(cause?.message ?? cause))
          }
        })()
        return () => {
          alive = false
          if (objectUrl) URL.revokeObjectURL(objectUrl)
        }
      }, [path])
      if (error) {
        return h('div', { style: { padding: 12, fontSize: FS2, color: T.err, whiteSpace: 'pre-wrap' } }, `PDF 预览失败：${error}`)
      }
      if (!url) {
        return h('div', { style: { padding: 12, fontSize: FS2, color: T.caption } }, '正在转换 / 加载 PDF…')
      }
      return h('iframe', {
        title: path,
        src: url,
        style: { width: '100%', minHeight: '60vh', border: 'none', background: '#fff' },
      })
    }

    function PreviewPane({ path, onClose, onOpenPath }) {
      const [state, setState] = React.useState({ status: 'loading' })
      React.useEffect(() => {
        let alive = true
        setState({ status: 'loading' })
        getJson(`${CHAT_FILE}?path=${encodeURIComponent(path)}`)
          .then((payload) => {
            if (alive) setState({ status: 'ready', value: payload })
          })
          .catch((error) => {
            if (alive) setState({ status: 'error', message: String(error?.message ?? error) })
          })
        return () => {
          alive = false
        }
      }, [path])

      const open = (reveal) => {
        postJson('/_ccpanel/open', { path, reveal })
          .then((payload) => {
            setState((prev) => ({
              ...prev,
              actionError: '',
              actionNote: reveal
                ? `已在${REVEAL_LABEL()}中显示`
                : payload?.editor
                  ? '系统没有默认应用，已用文本编辑器打开'
                  : '已交给系统默认应用打开',
            }))
          })
          .catch((error) =>
            setState((prev) => ({
              ...prev,
              actionNote: '',
              actionError: String(error?.message ?? error),
            })),
          )
      }

      return h(
        'div',
        {
          style: {
            flex: '0 0 42%',
            minWidth: 300,
            maxWidth: 760,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            borderLeft: `1px solid ${T.line}`,
            background: T.base,
            boxShadow: '-12px 0 32px rgba(15,23,42,0.06)',
          },
        },
        h(
          'div',
          {
            style: {
              padding: '8px 10px',
              borderBottom: `${HAIRLINE} solid ${T.line}`,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            },
          },
          h(
            'span',
            { title: path, style: { flex: '1 1 auto', minWidth: 0, fontFamily: MONO, fontSize: 11, color: T.sub, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
            path,
          ),
          h(
            GhostButton,
            {
              onClick: () => open(false),
              title: '用系统默认应用打开（没有默认应用时用文本编辑器）',
            },
            '打开',
          ),
          h(GhostButton, { onClick: () => open(true), title: `在${REVEAL_LABEL()}中显示` }, REVEAL_LABEL()),
          h(GhostButton, { onClick: onClose }, '关闭'),
        ),
        state.actionError
          ? h(
              'div',
              {
                style: {
                  padding: '5px 10px',
                  fontSize: 11,
                  color: T.err,
                  background: T.layer1,
                  borderBottom: `${HAIRLINE} solid ${T.line}`,
                  whiteSpace: 'pre-wrap',
                },
              },
              state.actionError,
            )
          : state.actionNote
            ? h(
                'div',
                {
                  style: {
                    padding: '5px 10px',
                    fontSize: 11,
                    color: T.ok,
                    background: T.layer1,
                    borderBottom: `${HAIRLINE} solid ${T.line}`,
                  },
                },
                state.actionNote,
              )
            : null,
        h(
          'div',
          { style: { flex: '1 1 auto', minHeight: 0, overflow: 'auto' } },
          state.status === 'loading'
            ? h('div', { style: { padding: 12, fontSize: FS2, color: T.caption } }, '读取中…')
            : state.status === 'error'
              ? h('div', { style: { padding: 12, fontSize: FS2, color: T.err } }, `预览失败：${state.message}`)
              : state.value?.kind === 'image'
                ? h('img', {
                    src: `${CHAT_FILE}/raw?path=${encodeURIComponent(path)}`,
                    alt: path,
                    style: { maxWidth: '100%', display: 'block', margin: '10px auto', borderRadius: 8, boxShadow: SHADOW.card },
                  })
                : state.value?.kind === 'markdown'
                  ? h(
                      'div',
                      { style: { padding: '10px 14px', fontSize: FS, color: T.text, lineHeight: 1.65 } },
                      markdownBlocks(state.value.text, onOpenPath ?? (() => {}), dirName(path)),
                      state.value.truncated ? h('div', { style: { color: T.caption, fontSize: 11 } }, '…（文件过大，只显示前 600KB）') : null,
                    )
                  : state.value?.kind === 'html'
                    ? h('iframe', {
                        title: path,
                        sandbox: '',
                        srcDoc: state.value.text,
                        style: { width: '100%', minHeight: '60vh', border: 'none', background: '#fff' },
                      })
                    : state.value?.kind === 'pdf' || state.value?.kind === 'office'
                      ? h(
                          'div',
                          { style: { display: 'flex', flexDirection: 'column', minHeight: '60vh' } },
                          state.value?.kind === 'office'
                            ? h(
                                'div',
                                { style: { padding: '4px 10px', fontSize: 10.5, color: T.caption } },
                                'Word/ODT 已用本机 LibreOffice 转为 PDF 预览',
                              )
                            : null,
                          h(PdfFrame, { path }),
                        )
                      : state.value?.kind === 'text'
                        ? h(
                            'pre',
                            {
                              style: {
                                margin: 0,
                                padding: '10px 12px',
                                fontFamily: MONO,
                                fontSize: 11.5,
                                lineHeight: 1.55,
                                color: T.text,
                                whiteSpace: 'pre-wrap',
                                wordBreak: 'break-word',
                              },
                            },
                            state.value.text,
                            state.value.truncated ? '\n…（文件过大，只显示前 600KB）' : '',
                          )
                        : h(
                            'div',
                            { style: { padding: 12, fontSize: FS2, color: T.caption } },
                            state.value?.reason || '该文件不支持内置预览，可用「打开」交给系统应用。',
                          ),
        ),
      )
    }

    const MODE_OPTIONS = [
      { value: 'default', label: '默认（逐次确认）' },
      { value: 'plan', label: '计划（只读）' },
      { value: 'auto', label: '自动（分类器）' },
      { value: 'acceptEdits', label: '接受编辑' },
      { value: 'dontAsk', label: '不询问（未授权即拒）' },
    ]

    const EFFORT_OPTIONS = [
      { value: 'inherit', label: 'effort：跟随设置' },
      { value: 'low', label: 'low' },
      { value: 'medium', label: 'medium' },
      { value: 'high', label: 'high' },
      { value: 'xhigh', label: 'xhigh' },
      { value: 'max', label: 'max' },
    ]

    function MiniSelect({ value, onChange, options, title, disabled }) {
      return h(
        'select',
        {
          value,
          title,
          disabled: Boolean(disabled),
          onChange: (event) => onChange(event.target.value),
          style: {
            appearance: 'none',
            height: 24,
            padding: '0 6px',
            fontFamily: 'inherit',
            fontSize: 11,
            color: T.sub,
            background: T.layer1,
            border: `${HAIRLINE} solid ${T.line}`,
            outline: 'none',
            cursor: disabled ? 'default' : 'pointer',
            opacity: disabled ? 0.5 : 1,
          },
        },
        options.map((option) => h('option', { key: option.value, value: option.value }, option.label)),
      )
    }

    /** Session-level subagent explorer: independent of which Task cards are in the window. */
    function SubagentPane({ sessionId, list, selected, onSelect, onClose, cwd, onOpenPath, floating }) {
      const [data, setData] = React.useState(null)
      const [error, setError] = React.useState('')
      React.useEffect(() => {
        if (!selected?.toolUseId) {
          setData(null)
          setError('')
          return undefined
        }
        let alive = true
        let timer = null
        const tick = async () => {
          try {
            const payload = await getJson(
              `${CHAT}/subagent?session=${encodeURIComponent(sessionId)}&toolId=${encodeURIComponent(selected.toolUseId)}`,
            )
            if (!alive) return
            setData(payload)
            setError('')
            if (!payload?.finished) timer = setTimeout(tick, 1200)
          } catch (cause) {
            if (alive) setError(String(cause?.message ?? cause))
          }
        }
        tick()
        return () => {
          alive = false
          if (timer) clearTimeout(timer)
        }
      }, [sessionId, selected?.toolUseId])
      const results = React.useMemo(() => {
        const map = new Map()
        for (const entry of data?.items ?? []) {
          if (entry.kind === 'result' && entry.toolId) map.set(entry.toolId, entry)
        }
        return map
      }, [data])
      return h(
        'div',
        {
          style: floating
            ? {
                flex: '1 1 auto',
                minWidth: 0,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                background: T.base,
              }
            : {
                flex: '0 0 42%',
                minWidth: 300,
                maxWidth: 760,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                borderLeft: `1px solid ${T.line}`,
                background: T.base,
                boxShadow: '-12px 0 32px rgba(15,23,42,0.06)',
              },
        },
        h(
          'div',
          { style: { padding: '10px 12px', borderBottom: `1px solid ${T.line}`, display: 'flex', alignItems: 'center', gap: 6 } },
          selected
            ? h(GhostButton, { onClick: () => onSelect(null) }, '← 列表')
            : h('span', { style: { fontSize: FS2, fontWeight: 600, color: T.text } }, `子代理（${list.length}）`),
          selected
            ? h(
                'span',
                { title: selected.description, style: { flex: '1 1 auto', minWidth: 0, fontSize: 11, color: T.sub, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                selected.description || selected.id,
              )
            : h('span', { style: { flex: '1 1 auto' } }),
          h(GhostButton, { onClick: onClose }, '关闭'),
        ),
        h(
          'div',
          { style: { flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 } },
          !selected
            ? list.length === 0
              ? h('div', { style: { fontSize: FS2, color: T.caption } }, '这个会话没有子代理记录')
              : list.map((entry) =>
                  h(
                    'button',
                    {
                      key: entry.id,
                      type: 'button',
                      onClick: () => onSelect(entry),
                      style: {
                        appearance: 'none',
                        textAlign: 'left',
                        padding: '8px 10px',
                        background: T.layer1,
                        border: `1px solid ${T.line}`,
                        borderRadius: 9,
                        color: T.text,
                        fontFamily: 'inherit',
                        fontSize: FS2,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                        transition: TRANS,
                      },
                    },
                    h('span', { style: { fontWeight: 600 } }, entry.description || entry.id),
                    h(
                      'span',
                      { style: { fontSize: 10.5, color: T.caption } },
                      `${entry.agentType || '子代理'} · ${entry.finished ? '已完成' : '运行中'}`,
                    ),
                  ),
                )
            : error
              ? h('div', { style: { fontSize: FS2, color: T.err } }, `读取失败：${error}`)
              : !data
                ? h('div', { style: { fontSize: FS2, color: T.caption } }, '读取子代理过程…')
                : [
                    h(
                      'div',
                      { key: 'head', style: { fontSize: 10.5, color: T.caption } },
                      `${data.agentType || '子代理'} · ${data.finished ? '已完成' : '运行中'}${data.description ? ` · ${data.description}` : ''}`,
                    ),
                    ...data.items.slice(-200).map((entry) =>
                      h(SubagentItem, {
                        key: entry.key,
                        item: entry,
                        result: results.get(entry.toolId),
                        cwd,
                        onOpenPath,
                      }),
                    ),
                  ],
        ),
      )
    }

    /** Floating shell so the list can open a session's subagents without entering it. */
    function SubagentDrawer({ view, onClose }) {
      const [selected, setSelected] = React.useState(null)
      return h(
        'div',
        { style: { position: 'absolute', inset: 0, zIndex: 80 } },
        h('div', {
          onClick: onClose,
          style: { position: 'absolute', inset: 0, background: 'rgba(15,23,42,0.18)' },
        }),
        h(
          'div',
          {
            style: {
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              width: 'min(680px, 100%)',
              minWidth: 320,
              display: 'flex',
              flexDirection: 'column',
              background: T.base,
              borderLeft: `1px solid ${T.line}`,
              boxShadow: '-18px 0 48px rgba(0,0,0,0.20)',
            },
          },
          h(SubagentPane, {
            floating: true,
            sessionId: view.sessionId,
            list: view.list,
            selected,
            onSelect: setSelected,
            onClose,
            cwd: view.cwd,
          }),
        ),
      )
    }

    /** Absolute host path of a picked/dropped/pasted File in the DSH desktop shell. */
    function hostPathOf(file) {
      try {
        const bridge = globalThis.__DSH_HOST_PATHS__
        return typeof bridge?.pathFor === 'function' ? String(bridge.pathFor(file) ?? '') : ''
      } catch {
        return ''
      }
    }

    /** file:// URLs from a paste (text/uri-list) → decoded absolute paths. */
    function fileUrisToPaths(text) {
      const out = []
      for (const line of String(text ?? '').split(/\r?\n/)) {
        const value = line.trim()
        if (!value || value.startsWith('#')) continue
        try {
          const url = new URL(value)
          if (url.protocol !== 'file:') continue
          let path = decodeURIComponent(url.pathname)
          if (url.host && url.host !== 'localhost') {
            // file://server/share/x → \\server\share\x
            path = `\\\\${url.host}${path.replace(/\//g, '\\')}`
          } else if (/^\/[A-Za-z]:[\\/]/.test(path)) {
            // file:///C:/x → C:/x
            path = path.slice(1)
          }
          if (path) out.push(path)
        } catch {
          /* not a URL */
        }
      }
      return out
    }

    /** A pasted plain string that is clearly a local absolute path. */
    function isLikelyPastedPath(value) {
      const text = String(value ?? '').trim()
      if (!text || text.includes('\n')) return false
      if (/^[A-Za-z]:[\\/]/.test(text) || text.startsWith('\\\\')) return true
      return (
        /^\/(?:Users|tmp|private|Volumes|opt|Applications|var|etc|home|root)\//.test(text) ||
        /^~[\\/]/.test(text)
      )
    }

    /** Message suffix that hands file paths to CC instead of uploading bytes. */
    function attachmentBlock(list) {
      if (!Array.isArray(list) || list.length === 0) return ''
      const lines = list.map((item) => `- \`${String(item.path).replace(/[`\r\n]/g, '')}\``)
      return `\n\n附件（请先读取）：\n${lines.join('\n')}`
    }

    /** Inline screenshots are re-encoded so a Retina paste stays under the body cap. */
    const INLINE_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp'])
    const INLINE_IMAGE_EDGE = 1568
    const INLINE_IMAGE_QUALITY = 0.85

    async function compressInlineImage(file) {
      if (typeof createImageBitmap !== 'function') return file
      const bitmap = await createImageBitmap(file)
      try {
        const scale = Math.min(1, INLINE_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height))
        const width = Math.max(1, Math.round(bitmap.width * scale))
        const height = Math.max(1, Math.round(bitmap.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        if (!context) return file
        context.drawImage(bitmap, 0, 0, width, height)
        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', INLINE_IMAGE_QUALITY),
        )
        if (!blob) return file
        // Re-encoding a small PNG can grow it; keep whichever is smaller.
        return blob.size < file.size ? blob : file
      } finally {
        bitmap.close?.()
      }
    }

    function ChatView({ target, onBack }) {
      const [sid, setSid] = React.useState(target.id)
      const [snap, setSnap] = React.useState(null)
      const [draft, setDraft] = React.useState(target.draft === true)
      const [cwd, setCwd] = React.useState(target.cwd || '')
      const [text, setText] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState('')
      const [notice, setNotice] = React.useState('')
      const [preview, setPreview] = React.useState(null)
      const [commands, setCommands] = React.useState([])
      const [showCommands, setShowCommands] = React.useState(false)
      const [showSettings, setShowSettings] = React.useState(false)
      const [subagents, setSubagents] = React.useState([])
      const [subPane, setSubPane] = React.useState(false)
      const [subSelected, setSubSelected] = React.useState(null)
      const [live, setLive] = React.useState(null)
      const [older, setOlder] = React.useState([])
      const [olderStart, setOlderStart] = React.useState(0)
      const [loadingOlder, setLoadingOlder] = React.useState(false)
      const [thinking, setThinking] = React.useState(false)
      const [images, setImages] = React.useState([])
      const [attachments, setAttachments] = React.useState([])
      const [processingImages, setProcessingImages] = React.useState(0)
      const [streamEpoch, setStreamEpoch] = React.useState(0)
      const [warnDismissed, setWarnDismissed] = React.useState(() => {
        try {
          return String(localStorage.getItem('ccs-cli-warning-dismissed') || '')
        } catch {
          return ''
        }
      })
      const listRef = React.useRef(null)
      const fileRef = React.useRef(null)
      const stickRef = React.useRef(true)
      const draftRef = React.useRef(draft)
      const lastItemsTotal = React.useRef(-1)
      draftRef.current = draft

      const fetchState = React.useCallback(
        async ({ quiet = false } = {}) => {
          try {
            const payload = await getJson(
              `${CHAT}/state?id=${encodeURIComponent(sid)}&thinking=${thinking ? 1 : 0}`,
            )
            setSnap((prev) => {
              if (prev && payload.itemsRev === prev.itemsRev && payload.itemsTotal === prev.itemsTotal) {
                return { ...payload, items: prev.items }
              }
              return payload
            })
            setError('')
            return payload
          } catch (cause) {
            if (cause.status === 404 && draftRef.current) return null
            if (!quiet) setError(String(cause?.message ?? cause))
            return null
          }
        },
        [sid, thinking],
      )

      React.useEffect(() => {
        let alive = true
        let timer = null
        const schedule = (ms) => {
          if (alive) timer = setTimeout(tick, ms)
        }
        const tick = async () => {
          const payload = await fetchState()
          if (!alive) return
          const status = payload?.status
          const running = status === 'running' || status === 'waiting'
          schedule(running ? 2500 : status === 'live-readonly' ? 3000 : 5000)
        }
        tick()
        return () => {
          alive = false
          if (timer) clearTimeout(timer)
        }
      }, [fetchState])

      // Live text/status over SSE. The full item list still comes from `state`,
      // fetched only when the stream reports a new item count.
      React.useEffect(() => {
        let closed = false
        let controller = null
        let reconnect = null
        let retryMs = 1200
        const connect = async () => {
          if (closed) return
          controller = new AbortController()
          let sawLive = false
          let notLive = false
          try {
            if (!CHAT_TOKEN) await ensureToken()
            const response = await fetch(`${CHAT}/stream?id=${encodeURIComponent(sid)}`, {
              headers: authHeaders({ accept: 'text/event-stream' }),
              signal: controller.signal,
            })
            if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)
            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let buffer = ''
            while (!closed) {
              const { value, done } = await reader.read()
              if (done) break
              buffer += decoder.decode(value, { stream: true })
              let index
              while ((index = buffer.indexOf('\n\n')) >= 0) {
                const chunk = buffer.slice(0, index)
                buffer = buffer.slice(index + 2)
                const line = chunk.split('\n').find((row) => row.startsWith('data: '))
                if (!line) continue
                let payload
                try {
                  payload = JSON.parse(line.slice(6))
                } catch {
                  continue
                }
                if (!payload.live) {
                  setLive(null)
                  notLive = true
                  break
                }
                sawLive = true
                retryMs = 1200
                setLive(payload)
                if (payload.itemsTotal !== lastItemsTotal.current) {
                  lastItemsTotal.current = payload.itemsTotal
                  fetchState({ quiet: true })
                }
              }
            }
          } catch (cause) {
            if (closed || controller?.signal?.aborted) return
          }
          if (notLive && !closed) {
            reconnect = setTimeout(connect, 2000)
            return
          }
          if (!closed) {
            if (!sawLive) retryMs = Math.min(5000, Math.round(retryMs * 1.5))
            reconnect = setTimeout(connect, retryMs)
          }
        }
        connect()
        return () => {
          closed = true
          if (reconnect) clearTimeout(reconnect)
          try {
            controller?.abort()
          } catch {
            /* already gone */
          }
        }
      }, [sid, fetchState, streamEpoch])

      React.useEffect(() => {
        const el = listRef.current
        if (el && stickRef.current) el.scrollTop = el.scrollHeight
      }, [snap, live])

      // Commands come from the runtime's init when available; the static scan
      // covers drafts and sessions that have not started yet.
      React.useEffect(() => {
        let alive = true
        getJson(`${CHAT}/commands?id=${encodeURIComponent(sid)}`)
          .then((payload) => {
            if (alive && Array.isArray(payload?.commands)) setCommands(payload.commands)
          })
          .catch(() => {})
        return () => {
          alive = false
        }
      }, [sid])

      React.useEffect(() => {
        let alive = true
        getJson(`${CHAT}/subagents?session=${encodeURIComponent(sid)}`)
          .then((payload) => {
            if (alive) setSubagents(Array.isArray(payload?.subagents) ? payload.subagents : [])
          })
          .catch(() => {})
        return () => {
          alive = false
        }
      }, [sid])

      const runtimeCommands = snap?.settings?.commands
      React.useEffect(() => {
        if (Array.isArray(runtimeCommands) && runtimeCommands.length > 0) setCommands(runtimeCommands)
      }, [runtimeCommands && runtimeCommands.length])

      const onScroll = () => {
        const el = listRef.current
        if (!el) return
        stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90
      }

      const send = async () => {
        const body = text.trim()
        const inlineImages = images
        const pathAttachments = attachments
        const outgoing = `${body}${attachmentBlock(pathAttachments)}`.trim()
        if ((!outgoing && inlineImages.length === 0) || busy) return
        if (!cwd && draft) {
          setError('先选一个工作目录')
          return
        }
        setBusy(true)
        setError('')
        setNotice('')
        const optimisticKey = `local-${Date.now()}`
        const optimistic = []
        if (outgoing) optimistic.push({ key: optimisticKey, role: 'user', kind: 'text', text: outgoing })
        if (inlineImages.length > 0) {
          optimistic.push({ key: `${optimisticKey}-img`, role: 'user', kind: 'image', count: inlineImages.length })
        }
        setSnap((prev) =>
          prev
            ? { ...prev, status: 'running', items: [...(prev.items || []), ...optimistic] }
            : { id: sid, cwd, status: 'running', items: optimistic, source: 'panel' },
        )
        setText('')
        setImages([])
        setAttachments([])
        stickRef.current = true
        try {
          const payload = await postJson(`${CHAT}/send`, {
            id: sid,
            text: outgoing,
            cwd: cwd || undefined,
            images: inlineImages.map((image) => ({ media_type: image.media_type, data: image.data })),
          })
          setSnap(payload)
          lastItemsTotal.current = payload.itemsTotal ?? -1
          setStreamEpoch((value) => value + 1)
          setDraft(false)
        } catch (cause) {
          setError(String(cause?.message ?? cause))
          setText(body)
          setImages(inlineImages)
          setAttachments(pathAttachments)
          setSnap((prev) =>
            prev
              ? { ...prev, items: (prev.items || []).filter((item) => item.key !== optimisticKey && item.key !== `${optimisticKey}-img`) }
              : prev,
          )
        } finally {
          setBusy(false)
        }
      }

      const loadOlder = async () => {
        if (loadingOlder || boundary <= 0) return
        setLoadingOlder(true)
        try {
          const payload = await getJson(
            `${CHAT}/history?id=${encodeURIComponent(sid)}&before=${boundary}&limit=250&thinking=${thinking ? 1 : 0}`,
          )
          const el = listRef.current
          const beforeHeight = el ? el.scrollHeight : 0
          setOlder((prev) => [...(payload.items || []), ...prev])
          setOlderStart(payload.from ?? 0)
          requestAnimationFrame(() => {
            if (el) el.scrollTop += el.scrollHeight - beforeHeight
          })
        } catch (cause) {
          setError(String(cause?.message ?? cause))
        } finally {
          setLoadingOlder(false)
        }
      }

      const closeSession = async () => {
        if (busy) return
        setBusy(true)
        try {
          await postJson(`${CHAT}/dispose`, { id: sid })
          setLive(null)
          setOlder([])
          setOlderStart(0)
          await fetchState({ quiet: true })
          setNotice('已结束面板会话进程；记录保留，再次发送会 resume')
        } catch (cause) {
          setError(String(cause?.message ?? cause))
        } finally {
          setBusy(false)
        }
      }

      const toggleThinking = async () => {
        const next = !thinking
        setThinking(next)
        // A terminal-held session cannot take options; its transcript can still
        // be re-read with thinking, which the state fetch does.
        if (readonly && snap?.status === 'live-readonly') return
        try {
          const payload = await postJson(`${CHAT}/options`, {
            id: sid,
            cwd: cwd || undefined,
            thinking: next,
          })
          setSnap((prev) =>
            prev ? { ...prev, thinking: next, mode: payload?.mode ?? prev.mode, effort: payload?.effort ?? prev.effort } : prev,
          )
        } catch (cause) {
          setError(String(cause?.message ?? cause))
          setThinking(!next)
        }
      }

      /** Screenshots (no source path) are the only attachments kept inline. */
      const addInlineImage = async (file) => {
        const type = String(file.type || '')
        if (type && !INLINE_IMAGE_TYPES.has(type)) {
          setError(`不支持的图片类型：${type}`)
          return
        }
        if (file.size > 20 * 1024 * 1024) {
          setError('截图超过 20MB，未处理')
          return
        }
        setProcessingImages((count) => count + 1)
        try {
          const blob = await compressInlineImage(file)
          if (blob.size > 1.5 * 1024 * 1024) {
            setError('截图压缩后仍超过 1.5MB，请缩小后重试')
            return
          }
          await new Promise((resolve) => {
            const reader = new FileReader()
            reader.onload = () => {
              const dataUrl = String(reader.result ?? '')
              const comma = dataUrl.indexOf(',')
              if (comma >= 0) {
                setImages((prev) =>
                  prev.length >= 4
                    ? prev
                    : [
                        ...prev,
                        {
                          id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
                          media_type: blob.type || 'image/jpeg',
                          data: dataUrl.slice(comma + 1),
                          name: file.name || '截图',
                        },
                      ],
                )
              }
              resolve()
            }
            reader.onerror = () => {
              setError('截图读取失败')
              resolve()
            }
            reader.readAsDataURL(blob)
          })
        } catch (cause) {
          setError(`截图处理失败：${String(cause?.message ?? cause)}`)
        } finally {
          setProcessingImages((count) => Math.max(0, count - 1))
        }
      }

      const addPaths = (paths) => {
        setAttachments((prev) => {
          const merged = [...prev]
          for (const path of paths) {
            if (!path || merged.some((item) => item.path === path)) continue
            if (merged.length >= 20) break
            merged.push({
              id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
              path,
              name: String(path).split(/[/\\]/).pop() || path,
            })
          }
          return merged
        })
      }

      /** Files that exist on disk become paths; only path-less images stay inline. */
      const addFiles = (fileList, fallbackPaths = []) => {
        const files = Array.from(fileList ?? []).filter(Boolean)
        if (files.length === 0 && fallbackPaths.length === 0) return
        const bridge = globalThis.__DSH_HOST_PATHS__
        const hasBridge = typeof bridge?.pathFor === 'function'
        const paths = [...fallbackPaths]
        let unresolved = 0
        let unresolvedName = ''
        for (const file of files) {
          const path = hostPathOf(file)
          if (path) {
            paths.push(path)
            continue
          }
          if (String(file.type || '').startsWith('image/')) {
            addInlineImage(file)
            continue
          }
          unresolved += 1
          if (!unresolvedName) unresolvedName = file.name || '未命名文件'
        }
        if (unresolved > 0 && fallbackPaths.length === 0) {
          setError(
            hasBridge
              ? `取不到文件路径：${unresolvedName}`
              : '文件路径仅桌面端支持；截图可直接粘贴为内联图片',
          )
        }
        if (paths.length > 0) addPaths(paths)
      }

      const onPaste = (event) => {
        const data = event.clipboardData
        if (!data) return
        // Clipboard exposes the same file through both items and files; keep one,
        // preferring a copy that resolves to a host path.
        const byKey = new Map()
        const push = (file) => {
          if (!file) return
          const key = `${file.name || ''}|${file.size}|${file.type || ''}`
          const existing = byKey.get(key)
          if (!existing) {
            byKey.set(key, file)
            return
          }
          if (!hostPathOf(existing) && hostPathOf(file)) byKey.set(key, file)
        }
        for (const item of Array.from(data.items ?? [])) {
          if (item.kind === 'file') push(item.getAsFile())
        }
        for (const file of Array.from(data.files ?? [])) push(file)
        const files = [...byKey.values()]
        const fallbackPaths = fileUrisToPaths(data.getData('text/uri-list') || '')
        // Some shells expose a copied file only as its absolute path string.
        const plain = String(data.getData('text/plain') || '').trim()
        if (isLikelyPastedPath(plain)) {
          fallbackPaths.push(plain)
        }
        if (files.length > 0) {
          event.preventDefault()
          addFiles(files, fallbackPaths)
          return
        }
        if (fallbackPaths.length > 0) {
          event.preventDefault()
          addPaths(fallbackPaths)
        }
      }

      const onDrop = (event) => {
        const files = Array.from(event.dataTransfer?.files ?? [])
        if (files.length === 0) return
        event.preventDefault()
        addFiles(files)
      }

      const onDragOver = (event) => {
        if (Array.from(event.dataTransfer?.types ?? []).includes('Files')) event.preventDefault()
      }

      const stop = async () => {
        try {
          const payload = await postJson(`${CHAT}/stop`, { id: sid })
          setSnap(payload)
        } catch (cause) {
          setError(String(cause?.message ?? cause))
        }
      }

      const decide = async (decision, requestId, answers) => {
        setBusy(true)
        try {
          const payload = await postJson(`${CHAT}/permission`, { id: sid, requestId, decision, answers })
          setSnap(payload)
        } catch (cause) {
          setError(String(cause?.message ?? cause))
        } finally {
          setBusy(false)
        }
      }

      const fork = async () => {
        setBusy(true)
        setError('')
        try {
          const payload = await postJson(`${CHAT}/fork`, { id: sid, cwd: cwd || undefined })
          setSid(payload.id)
          setSnap(payload)
          setDraft(false)
          setNotice('已 fork 到面板，可以继续对话；原会话不受影响')
        } catch (cause) {
          setError(String(cause?.message ?? cause))
        } finally {
          setBusy(false)
        }
      }

      const pickDir = async () => {
        setError('')
        try {
          const payload = await postJson('/_ccpanel/pick-dir', {})
          if (payload?.path) setCwd(payload.path)
          else setNotice('已取消选择')
        } catch (cause) {
          setError(`目录选择器不可用：${String(cause?.message ?? cause)}（可直接输入绝对路径）`)
        }
      }

      const setOption = async (patch) => {
        if (draft && !cwd) {
          setError('先选工作目录，再改会话设置')
          return
        }
        setBusy(true)
        setError('')
        try {
          const payload = await postJson(`${CHAT}/options`, { id: sid, cwd: cwd || undefined, ...patch })
          setSnap(payload)
        } catch (cause) {
          setError(String(cause?.message ?? cause))
        } finally {
          setBusy(false)
        }
      }

      const insertCommand = (name) => {
        setText(`/${name} `)
        setShowCommands(false)
        setError('')
      }

      const displayStatus = live?.status ?? snap?.status
      const readonly = displayStatus === 'live-readonly' || (snap === null && target.live === true)
      const slashQuery = /^\/(\S*)$/.exec(text)
      const commandList = commands
        .filter((name) => !slashQuery || slashQuery[1] === '' || String(name).toLowerCase().includes(slashQuery[1].toLowerCase()))
        .slice(0, 80)
      const showCommandList = !readonly && (showCommands || Boolean(slashQuery))

      const status = chatStatus({ ...(snap || {}), status: displayStatus }, draft)
      const baseItems = snap?.items ?? []
      const items = older.length > 0 ? [...older, ...baseItems] : baseItems
      const boundary = older.length > 0 ? olderStart : (snap?.itemsFrom ?? 0)
      const rawPartial = live ? live.partial : snap?.partial
      const lastAssistantText = [...items]
        .reverse()
        .find((item) => item.role === 'assistant' && item.kind === 'text')?.text
      const partial =
        rawPartial && rawPartial.text && !(lastAssistantText && lastAssistantText.includes(rawPartial.text.trim()))
          ? rawPartial
          : null
      const title = target.title || snap?.title || shortId(sid)
      const pending = Array.isArray(live?.pending)
        ? live.pending
        : Array.isArray(snap?.pending)
          ? snap.pending
          : []
      const runningStatus = displayStatus === 'running' || displayStatus === 'waiting'

      return h(
        'div',
        {
          style: {
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            color: T.text,
            fontSize: FS,
            fontFamily: FONT,
            background: T.base,
          },
        },
        h(PanelStyle, null),
        h(
          'div',
          {
            style: {
              padding: '14px 18px',
              // On macOS the collapsed sidebar puts traffic lights + controls over
              // the top-left corner; pad by the frame's published clearance.
              paddingLeft: 'max(18px, var(--dsh-frame-leading-clearance, 18px))',
              borderBottom: `1px solid ${T.line}`,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'nowrap',
            },
          },
          h(GhostButton, { onClick: onBack }, '← 列表'),
          h(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, flex: '1 1 0' } },
            h(
              'span',
              { title, style: { fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
              title,
            ),
            h(
              'span',
              { style: { fontSize: 10.5, color: T.caption, fontFamily: MONO, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
              `${shortId(sid)}${snap?.model ? ` · ${snap.model}` : ''}${snap?.ccVersion ? ` · cc ${snap.ccVersion}` : ''}`,
            ),
          ),
          h(
            'span',
            {
              style: {
                fontSize: 10.5,
                color: status.color,
                border: `1px solid color-mix(in srgb, ${status.color} 35%, transparent)`,
                background: T.layer1,
                borderRadius: R.pill,
                padding: '3px 9px',
                whiteSpace: 'nowrap',
              },
            },
            status.label,
          ),
          subagents.length > 0
            ? h(
                GhostButton,
                {
                  onClick: () => {
                    setSubPane((value) => !value)
                    setSubSelected(null)
                  },
                },
                `子代理（${subagents.length}）`,
              )
            : null,
          h(
            GhostButton,
            { onClick: () => setShowSettings((value) => !value) },
            showSettings ? '收起设置' : '设置',
          ),
          runningStatus ? h(GhostButton, { onClick: stop }, '停止') : null,
          readonly ? h(GhostButton, { onClick: fork, disabled: busy }, 'fork 到面板') : null,
          snap?.source === 'panel'
            ? h(
                GhostButton,
                { onClick: closeSession, disabled: busy, title: '结束面板持有的进程；会话记录保留' },
                '结束会话',
              )
            : null,
        ),
        snap?.versionWarning && warnDismissed !== String(snap?.ccVersion || snap.versionWarning)
          ? h(
              'div',
              {
                style: {
                  padding: '6px 16px',
                  fontSize: 11.5,
                  color: T.warn,
                  background: T.layer1,
                  borderBottom: `${HAIRLINE} solid ${T.line}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                },
              },
              h('span', { style: { flex: '1 1 auto' } }, snap.versionWarning),
              h(
                'button',
                {
                  type: 'button',
                  title: '这个版本不再提示',
                  onClick: () => {
                    const key = String(snap?.ccVersion || snap.versionWarning)
                    try {
                      localStorage.setItem('ccs-cli-warning-dismissed', key)
                    } catch {
                      /* storage unavailable: dismiss for this view only */
                    }
                    setWarnDismissed(key)
                  },
                  style: {
                    appearance: 'none',
                    border: 'none',
                    background: 'transparent',
                    color: T.warn,
                    fontFamily: 'inherit',
                    fontSize: 11.5,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    whiteSpace: 'nowrap',
                  },
                },
                '知道了',
              ),
            )
          : null,
        showSettings
          ? h(
              'div',
              {
                style: {
                  margin: '10px 16px',
                  padding: '12px 14px',
                  border: `1px solid ${T.line}`,
                  borderRadius: R.card,
                  background: T.layer1,
                  boxShadow: SHADOW.card,
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr',
                  gap: '5px 12px',
                  fontSize: 11,
                  color: T.sub,
                },
              },
              h(
                'div',
                { style: { gridColumn: '1 / -1', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', paddingBottom: 4 } },
                !readonly
                  ? h('span', { style: { color: T.caption } }, '权限模式')
                  : h('span', { style: { color: T.caption } }, '只读会话'),
                !readonly
                  ? h(MiniSelect, {
                      value: snap?.mode ?? 'auto',
                      options:
                        snap?.mode && !MODE_OPTIONS.some((option) => option.value === snap.mode)
                          ? [{ value: snap.mode, label: `${snap.mode}（实际生效）` }, ...MODE_OPTIONS]
                          : MODE_OPTIONS,
                      onChange: (value) => setOption({ mode: value }),
                      title: '权限模式（与终端 /permissions 等价）',
                      disabled: busy,
                    })
                  : null,
                !readonly ? h('span', { style: { color: T.caption } }, 'effort') : null,
                !readonly
                  ? h(MiniSelect, {
                      value: snap?.effort ?? 'max',
                      options: EFFORT_OPTIONS,
                      onChange: (value) => setOption({ effort: value }),
                      title: 'DeepSeek 下 xhigh 会降为 high；要顶格选 max',
                      disabled: busy,
                    })
                  : null,
                h(
                  GhostButton,
                  { onClick: toggleThinking, title: '读取/显示转录里的 thinking 块' },
                  thinking
                    ? `思考：开（${items.filter((item) => item.kind === 'thinking').length}）`
                    : '思考：关',
                ),
              ),
              readonly
                ? h(
                    'div',
                    { style: { gridColumn: '1 / -1', fontSize: 10.5, color: T.caption } },
                    '该会话由终端持有：模式与 effort 以终端为准；这里只读转录。',
                  )
                : null,
              h(
                'div',
                { style: { gridColumn: '1 / -1', fontSize: 10.5, color: T.caption } },
                '思考开关只影响「是否显示」；模型是否思考由 effort 和模型决定。effort xhigh 在 DeepSeek 上会降为 high，要顶格选 max。',
              ),
              thinking && items.filter((item) => item.kind === 'thinking').length === 0
                ? h(
                    'div',
                    { style: { gridColumn: '1 / -1', fontSize: 10.5, color: T.caption } },
                    '本会话没有可显示的思考内容（DeepSeek 多数思考块为空）。',
                  )
                : null,
              ...(readonly
                ? []
                : [
                ['模型', snap?.settings?.model ?? snap?.model ?? '—'],
                ['cc 版本', snap?.settings?.ccVersion ?? snap?.ccVersion ?? '—'],
                ['权限模式（CLI 生效）', snap?.mode ?? snap?.settings?.permissionMode ?? '—'],
                ['effort', snap?.effort ?? (snap?.settings ? '跟随设置' : '—')],
                ['工具', snap?.settings ? `${snap.settings.tools} 个` : '—'],
                ['skills', snap?.settings ? `${snap.settings.skills.length} 个` : '—'],
                ['命令', snap?.settings ? `${snap.settings.commands.length} 个` : '—'],
                [
                  'MCP',
                  snap?.settings?.mcpServers?.length
                    ? snap.settings.mcpServers.map((server) => `${server.name}:${server.status}`).join(' · ')
                    : '无',
                ],
                [
                  '插件',
                  snap?.settings?.plugins?.length
                    ? snap.settings.plugins
                        .map((plugin) => `${plugin.name}${plugin.version ? `@${plugin.version}` : ''}`)
                        .join(' · ')
                    : '无',
                ],
                ['hooks 已执行', snap?.hookEvents ? `${snap.hookEvents} 次` : '—'],
                ['设置来源', 'user / project / local（与终端一致）'],
                ['工作目录', snap?.cwd || cwd || '—'],
                ...(snap?.settings ? [] : [['说明', '会话未启动：发送一条消息后这里显示 CLI 实际加载的设置']]),
              ]).flatMap(([label, value]) => [
                h('span', { key: label, style: { color: T.caption } }, label),
                h('span', { key: `${label}-v`, style: { wordBreak: 'break-all' } }, value),
              ]),
            )
          : null,
        h(
          'div',
          {
            style: {
              padding: '6px 16px',
              borderBottom: `${HAIRLINE} solid ${T.line}`,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 11,
              color: T.caption,
              flexWrap: 'wrap',
            },
          },
          h('span', { style: { fontFamily: MONO, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' } }, cwd || (snap?.cwd ?? '未指定工作目录')),
          draft
            ? h(GhostButton, { onClick: pickDir }, '选择目录')
            : null,
          draft
            ? h('input', {
                value: cwd,
                onChange: (event) => setCwd(event.target.value),
                placeholder: '/Users/…',
                style: {
                  flex: '1 1 200px',
                  minWidth: 160,
                  boxSizing: 'border-box',
                  padding: '3px 8px',
                  fontSize: 11,
                  fontFamily: MONO,
                  color: T.text,
                  background: T.layer1,
                  border: `${HAIRLINE} solid ${T.line}`,
                  outline: 'none',
                },
              })
            : null,
        ),
        notice
          ? h('div', { style: { padding: '6px 16px', fontSize: 11, color: T.ok, borderBottom: `${HAIRLINE} solid ${T.line}` } }, notice)
          : null,
        error
          ? h('div', { style: { padding: '6px 16px', fontSize: 11, color: T.err, borderBottom: `${HAIRLINE} solid ${T.line}` } }, error)
          : null,
        h(
          'div',
          { style: { flex: '1 1 auto', minHeight: 0, display: 'flex' } },
          h(
            'div',
            { style: { flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' } },
            h(
              'div',
              {
                ref: listRef,
                onScroll,
                style: {
                  flex: '1 1 auto',
                  minHeight: 0,
                  overflowY: 'auto',
                  padding: '16px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                },
              },
              boundary > 0
                ? h(
                    'div',
                    { style: { textAlign: 'center', paddingBottom: 4 } },
                    h(
                      GhostButton,
                      { onClick: loadOlder, disabled: loadingOlder },
                      loadingOlder ? '加载中…' : `加载更早（还有 ${boundary} 条）`,
                    ),
                  )
                : null,
              boundary === 0 && snap?.itemsTotal > items.length
                ? h(
                    'div',
                    { style: { fontSize: 10.5, color: T.caption, textAlign: 'center', paddingBottom: 2 } },
                    `仅显示最近 ${items.length} 条，共 ${snap.itemsTotal} 条`,
                  )
                : null,
              items.length === 0 && !partial
                ? h(
                    'div',
                    { style: { padding: '40px 0', textAlign: 'center', color: T.caption, fontSize: FS2 } },
                    draft ? '新会话：选好工作目录，直接输入第一句话' : '这个会话还没有可显示的内容',
                  )
                : h(MessageList, { items, partial, cwd: snap?.cwd || cwd, onOpenPath: setPreview, sid }),
            ),
            pending.length > 0
              ? h(
                  'div',
                  { className: 'ccs-pending' },
                  ...pending.map((entry) =>
                    entry.kind === 'question'
                      ? h(QuestionCard, { key: entry.requestId, pending: entry, busy, onDecide: decide })
                      : h(PermissionCard, { key: entry.requestId, pending: entry, busy, onDecide: decide }),
                  ),
                )
              : null,
            h(
              'div',
              {
                style: {
                  borderTop: `1px solid ${T.line}`,
                  padding: '12px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  background: T.base,
                },
              },
              showCommandList
                ? h(
                    'div',
                    {
                      style: {
                        border: `${HAIRLINE} solid ${T.line}`,
                        background: T.base,
                        maxHeight: 200,
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                      },
                    },
                    commandList.length === 0
                      ? h('div', { style: { padding: '6px 10px', fontSize: 11, color: T.caption } }, '没有匹配的命令')
                      : commandList.map((name) =>
                          h(
                            'button',
                            {
                              key: name,
                              type: 'button',
                              onClick: () => insertCommand(name),
                              onMouseEnter: (event) => {
                                event.currentTarget.style.background = T.hover
                              },
                              onMouseLeave: (event) => {
                                event.currentTarget.style.background = 'transparent'
                              },
                              style: {
                                appearance: 'none',
                                border: 'none',
                                borderBottom: `${HAIRLINE} solid ${T.line}`,
                                background: 'transparent',
                                color: T.sub,
                                fontFamily: MONO,
                                fontSize: 11,
                                textAlign: 'left',
                                padding: '5px 10px',
                                cursor: 'pointer',
                              },
                            },
                            `/${name}`,
                          ),
                        ),
                  )
                : null,
              readonly
                ? h('div', { style: { fontSize: FS2, color: T.warn } }, '该会话正在终端运行：面板只读。点上方「fork 到面板」继续。')
                : h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                    attachments.length > 0
                      ? h(
                          'div',
                          { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                          attachments.map((item) =>
                            h(
                              'div',
                              {
                                key: item.id,
                                title: item.path,
                                style: {
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  maxWidth: 280,
                                  padding: '4px 6px 4px 9px',
                                  border: `1px solid ${T.line}`,
                                  borderRadius: 8,
                                  background: T.layer1,
                                  fontSize: 11,
                                  color: T.sub,
                                },
                              },
                              h(
                                'span',
                                {
                                  style: {
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  },
                                },
                                item.name,
                              ),
                              h(
                                'button',
                                {
                                  type: 'button',
                                  onClick: () =>
                                    setAttachments((prev) => prev.filter((entry) => entry.id !== item.id)),
                                  title: '移除',
                                  style: {
                                    appearance: 'none',
                                    border: 'none',
                                    background: 'transparent',
                                    color: T.caption,
                                    cursor: 'pointer',
                                    padding: 0,
                                    fontSize: 12,
                                    lineHeight: 1,
                                  },
                                },
                                '×',
                              ),
                            ),
                          ),
                        )
                      : null,
                    images.length > 0
                      ? h(
                          'div',
                          { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                          images.map((image) =>
                            h(
                              'div',
                              { key: image.id, style: { position: 'relative', display: 'inline-flex' } },
                              h('img', {
                                src: `data:${image.media_type};base64,${image.data}`,
                                alt: image.name,
                                style: { height: 56, borderRadius: 8, border: `1px solid ${T.line}`, objectFit: 'cover', boxShadow: SHADOW.card },
                              }),
                              h(
                                'button',
                                {
                                  type: 'button',
                                  onClick: () => setImages((prev) => prev.filter((item) => item.id !== image.id)),
                                  title: '移除',
                                  style: {
                                    position: 'absolute',
                                    top: -6,
                                    right: -6,
                                    width: 16,
                                    height: 16,
                                    lineHeight: '14px',
                                    padding: 0,
                                    border: `${HAIRLINE} solid ${T.lineStrong}`,
                                    background: T.base,
                                    color: T.sub,
                                    cursor: 'pointer',
                                    fontSize: 11,
                                  },
                                },
                                '×',
                              ),
                            ),
                          ),
                        )
                      : null,
                    h(
                    'div',
                    { style: { display: 'flex', gap: 8, alignItems: 'flex-end' } },
                    h('textarea', {
                      value: text,
                      onChange: (event) => setText(event.target.value),
                      onPaste,
                      onDrop,
                      onDragOver,
                      onKeyDown: (event) => {
                        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
                          event.preventDefault()
                          send()
                        }
                      },
                      rows: 3,
                      placeholder: '给 CC 发消息…（Enter 发送；可拖入或粘贴文件，截图直接粘）',
                      className: 'ccs-focus',
                      style: {
                        flex: '1 1 auto',
                        resize: 'vertical',
                        minHeight: 66,
                        maxHeight: 220,
                        padding: '10px 12px',
                        boxSizing: 'border-box',
                        fontFamily: FONT,
                        fontSize: FS,
                        lineHeight: 1.6,
                        color: T.text,
                        background: T.layer1,
                        border: `1px solid ${T.line}`,
                        borderRadius: R.card,
                        outline: 'none',
                        boxShadow: SHADOW.card,
                        transition: TRANS,
                      },
                    }),
                    h(
                      'div',
                      { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                      h(
                        PrimaryButton,
                        {
                          onClick: send,
                          disabled:
                            busy ||
                            processingImages > 0 ||
                            (!text.trim() && images.length === 0 && attachments.length === 0),
                        },
                        busy ? '…' : processingImages > 0 ? '处理中' : '发送',
                      ),
                      h(
                        GhostButton,
                        {
                          onClick: () => fileRef.current?.click(),
                          title: '选择任意文件；桌面端把绝对路径交给 CC（截图可直接粘贴）',
                        },
                        '文件',
                      ),
                      h('input', {
                        ref: fileRef,
                        type: 'file',
                        multiple: true,
                        style: { display: 'none' },
                        onChange: (event) => {
                          addFiles(event.target.files ?? [])
                          event.target.value = ''
                        },
                      }),
                      h(GhostButton, { onClick: () => setShowCommands((value) => !value) }, '命令'),
                    ),
                    ),
                  ),
              h(
                'div',
                { style: { fontSize: 10.5, color: T.faint } },
                snap?.result?.turns ? `本轮 ${snap.result.turns} 轮 · ${Math.round((snap.result.durationMs ?? 0) / 100) / 10}s` : '',
              ),
            ),
          ),
          preview
            ? h(PreviewPane, { path: preview, onClose: () => setPreview(null), onOpenPath: setPreview })
            : subPane
              ? h(SubagentPane, {
                  sessionId: sid,
                  list: subagents,
                  selected: subSelected,
                  onSelect: setSubSelected,
                  onClose: () => {
                    setSubPane(false)
                    setSubSelected(null)
                  },
                  cwd: snap?.cwd || cwd,
                  onOpenPath: setPreview,
                })
              : null,
        ),
      )
    }

    /* ── panel ───────────────────────────────────────────────────────── */

    function SessionsPanel() {
      const [data, setData] = React.useState(null)
      const [error, setError] = React.useState('')
      const [loading, setLoading] = React.useState(false)
      const [query, setQuery] = React.useState('')
      const [filter, setFilter] = React.useState('all')
      const [notice, setNotice] = React.useState(null)
      const [selected, setSelected] = React.useState([])
      const [tick, setTick] = React.useState(0)
      const [chat, setChat] = React.useState(null)
      const [subView, setSubView] = React.useState(null)
      const [chatEnabled, setChatEnabled] = React.useState(true)
      const [platformWarning, setPlatformWarning] = React.useState('')
      const [limit, setLimit] = React.useState(200)
      const [trashView, setTrashView] = React.useState(false)
      const [trashEntries, setTrashEntries] = React.useState(null)
      const [trashError, setTrashError] = React.useState('')
      const [trashBusy, setTrashBusy] = React.useState('')
      const [trashConfirm, setTrashConfirm] = React.useState(null)
      const [batchTag, setBatchTag] = React.useState({ open: false, value: '' })
      const [batchDelete, setBatchDelete] = React.useState(false)
      const [tagFilter, setTagFilter] = React.useState(null)
      const [narrow, setNarrow] = React.useState(false)
      const shellRef = React.useRef(null)

      const load = React.useCallback(() => {
        setLoading(true)
        setError('')
        fetch(`${ENDPOINT}?limit=${limit}`, { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            return response.json()
          })
          .then((payload) => {
            if (payload && payload.error) throw new Error(payload.error)
            setData(payload)
          })
          .catch((cause) => setError(String(cause?.message ?? cause)))
          .finally(() => setLoading(false))
      }, [limit])

      React.useEffect(() => {
        load()
      }, [load])

      // Notices are transient: an operation's result should not sit on screen
      // forever. Errors keep twice as long as confirmations, and the bar has a ×.
      React.useEffect(() => {
        if (!notice) return undefined
        const timer = setTimeout(() => setNotice(null), notice.tone === T.err ? 8000 : 4000)
        return () => clearTimeout(timer)
      }, [notice])

      // The panel can be wide or a narrow side slot; the rail becomes a top strip
      // under 860px so the favorites entry never falls off-screen.
      React.useEffect(() => {
        const node = shellRef.current
        if (!node || typeof ResizeObserver === 'undefined') return undefined
        const observer = new ResizeObserver((entries) => {
          const width = entries[0]?.contentRect?.width ?? 0
          setNarrow(width > 0 && width < 860)
        })
        observer.observe(node)
        return () => observer.disconnect()
      }, [chat, trashView])

      // Chat is a host-side opt-out; the UI follows whatever the host reports.
      React.useEffect(() => {
        getJson('/_ccpanel/diag')
          .then((payload) => {
            setChatEnabled(payload?.chat !== false)
            setPlatformWarning(String(payload?.platformWarning ?? ''))
            if (payload?.platform) {
              HOST_PLATFORM = String(payload.platform)
              setTick((value) => value + 1)
            }
          })
          .catch(() => {})
      }, [])

      // OPENED 对账：真实源是 sidebarRight.openTabs，不是"我记得我开过"。
      React.useEffect(() => {
        const sync = () => {
          if (reconcileOpened()) setTick((value) => value + 1)
        }
        sync()
        let unsubscribe = null
        try {
          const store = svc('sidebarRight')?.openTabs
          if (store && typeof store.subscribe === 'function') unsubscribe = store.subscribe(sync)
        } catch {
          unsubscribe = null
        }
        const timer = unsubscribe ? null : setInterval(sync, 5000)
        return () => {
          if (timer) clearInterval(timer)
          if (typeof unsubscribe === 'function') {
            try {
              unsubscribe()
            } catch {
              /* listener already gone */
            }
          }
        }
      }, [])

      const onTakeOver = React.useCallback((row, fork) => {
        setNotice({ text: fork ? '正在打开 fork 终端…' : '正在打开终端…', tone: T.sub })
        return takeOver(row, fork).then((result) => {
          setNotice({ text: result.message, tone: result.ok ? T.ok : T.err })
          if (result.ok && result.record) {
            OPENED.set(row.id, { ...result.record, sessionId: row.id })
            setTick((value) => value + 1)
          }
        })
      }, [])

      const all = (data && data.sessions) || []
      // 2026-11-08：MAX_RECORDED=40 只截断列表，真实转录数在 counts.recordedTotal。
      const recordedTotal = data?.counts?.recordedTotal ?? null
      const liveRows = all.filter((row) => row.live)
      const archived = all.filter((row) => !row.live)

      const rows = React.useMemo(() => {
        let base =
          filter === 'live'
            ? liveRows
            : filter === 'archived'
              ? archived
              : filter === 'favorite'
                ? all.filter((row) => metaOf(row).favorite)
                : all
        if (tagFilter) base = base.filter((row) => metaOf(row).tags.includes(tagFilter))
        const needle = query.trim().toLowerCase()
        if (!needle) return base
        return base.filter((row) =>
          [
            row.name,
            row.id,
            row.cwd,
            row.title,
            row.firstPrompt,
            row.preview,
            row.status,
            row.kind,
            metaOf(row).tags.join(' '),
            metaOf(row).note,
            metaOf(row).name,
          ]
            .filter(Boolean)
            .some((field) => String(field).toLowerCase().includes(needle)),
        )
      }, [all, filter, query, tagFilter])

      const tagCounts = React.useMemo(() => {
        const counts = new Map()
        for (const row of all) {
          for (const tag of metaOf(row).tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
        }
        return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh'))
      }, [all])

      const groups = React.useMemo(() => {
        const out = []
        let current = null
        for (const row of rows) {
          const bucket = row.live ? 'online' : dayBucket(row.mtime ?? row.startedAt)
          if (!current || current.key !== bucket) {
            current = {
              key: bucket,
              label: bucket === 'online' ? '在线' : bucket === 'today' ? '今天' : bucket === 'yesterday' ? '昨天' : '更早',
              rows: [],
            }
            out.push(current)
          }
          current.rows.push(row)
        }
        return out
      }, [rows])

      const [mergeState, setMergeState] = React.useState({ status: 'idle' })

      const runMerge = React.useCallback((rows) => {
        const ids = rows.map((row) => row.id).join(',')
        setMergeState({ status: 'running', count: rows.length })
        fetch(`${ENDPOINT.replace('/sessions', '')}/merge?ids=${encodeURIComponent(ids)}`)
          .then((response) =>
            response.json().then((payload) => {
              if (!response.ok || payload?.error) throw new Error(payload?.error || `HTTP ${response.status}`)
              return payload
            }),
          )
          .then((payload) => setMergeState({ status: 'ready', payload }))
          .catch((error) => setMergeState({ status: 'error', message: String(error?.message ?? error) }))
      }, [])

      const selectedRows = React.useMemo(
        () => all.filter((row) => selected.includes(row.id)),
        [all, selected],
      )
      const toggleSelect = (id) =>
        setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))
      const clearSelect = () => {
        setSelected([])
        setBatchDelete(false)
        setBatchTag({ open: false, value: '' })
      }

      const chooseView = (key) => {
        setTagFilter(null)
        clearSelect()
        if (key === 'trash') {
          setTrashView(true)
          loadTrash()
          return
        }
        setTrashView(false)
        setFilter(key)
      }

      const chooseTag = (tag) => {
        setTagFilter((previous) => (previous === tag ? null : tag))
        setTrashView(false)
        setFilter('all')
        clearSelect()
      }

      /** Patch rows in place instead of re-fetching: marks are tiny and the list keeps its expanded rows. */
      const applyMetaPayload = React.useCallback((payload) => {
        if (!payload || !payload.updated) return
        setData((previous) =>
          previous
            ? {
                ...previous,
                tags: Array.isArray(payload.tags) ? payload.tags : previous.tags,
                sessions: previous.sessions.map((row) =>
                  payload.updated[row.id] ? { ...row, meta: payload.updated[row.id] } : row,
                ),
              }
            : previous,
        )
      }, [])

      const runMeta = React.useCallback(
        (row, body) =>
          postJson(`${SESSION_API}/meta`, body)
            .then((payload) => {
              applyMetaPayload(payload)
              if (body?.action === 'edit') setNotice({ text: '已保存标签与备注', tone: T.ok })
              return payload
            })
            .catch((cause) => {
              setNotice({ text: `保存失败：${String(cause?.message ?? cause)}`, tone: T.err })
              throw cause
            }),
        [applyMetaPayload],
      )

      const runBatchMeta = React.useCallback(
        (body) =>
          postJson(`${SESSION_API}/meta`, body).then((payload) => {
            applyMetaPayload(payload)
            return payload
          }),
        [applyMetaPayload],
      )

      const deleteRows = React.useCallback(
        (ids) =>
          postJson(`${SESSION_API}/delete`, { ids })
            .then((payload) => {
              const deleted = Array.isArray(payload?.deleted) ? payload.deleted : []
              const failed = Array.isArray(payload?.failed) ? payload.failed : []
              if (failed.length > 0) {
                setNotice({
                  text: `${failed.length} 个没删成：${failed[0].reason}`,
                  tone: T.err,
                })
              } else {
                setNotice({ text: `已把 ${deleted.length} 个会话移进回收站，可在「回收站」恢复`, tone: T.ok })
              }
              if (deleted.length > 0) load()
              return payload
            })
            .catch((cause) => {
              setNotice({ text: `删除失败：${String(cause?.message ?? cause)}`, tone: T.err })
              throw cause
            }),
        [load],
      )

      const deleteOne = React.useCallback((row) => deleteRows([row.id]), [deleteRows])

      const toggleBatchFavorite = () => {
        const ids = selectedRows.map((row) => row.id)
        if (ids.length === 0) return
        const value = !selectedRows.every((row) => metaOf(row).favorite)
        runBatchMeta({ action: 'favorite', ids, value })
          .then(() => setNotice({ text: value ? '已收藏' : '已取消收藏', tone: T.ok }))
          .catch((cause) => setNotice({ text: String(cause?.message ?? cause), tone: T.err }))
      }

      const addBatchTag = () => {
        const tag = batchTag.value.trim().replace(/\s+/g, ' ').slice(0, 24)
        if (!tag || selectedRows.length === 0) return
        const ids = selectedRows.map((row) => row.id)
        runBatchMeta({ action: 'tags', ids, add: [tag] })
          .then(() => {
            setBatchTag({ open: false, value: '' })
            setNotice({ text: `已给 ${ids.length} 个会话加标签「${tag}」`, tone: T.ok })
          })
          .catch((cause) => setNotice({ text: String(cause?.message ?? cause), tone: T.err }))
      }

      const deleteSelected = () => {
        const ids = selectedRows.map((row) => row.id)
        deleteRows(ids).then((payload) => {
          setBatchDelete(false)
          if (payload?.deleted?.length > 0) clearSelect()
        })
      }

      const loadTrash = React.useCallback(() => {
        setTrashBusy('load')
        setTrashError('')
        getJson(`${SESSION_API}/trash`)
          .then((payload) => setTrashEntries(Array.isArray(payload?.entries) ? payload.entries : []))
          .catch((cause) => setTrashError(String(cause?.message ?? cause)))
          .finally(() => setTrashBusy(''))
      }, [])

      const restoreEntry = React.useCallback(
        (entry) => {
          setTrashBusy(entry.entry)
          postJson(`${SESSION_API}/trash/restore`, { entry: entry.entry })
            .then(() => {
              setNotice({ text: '已恢复到原位置', tone: T.ok })
              loadTrash()
              load()
            })
            .catch((cause) => setNotice({ text: `恢复失败：${String(cause?.message ?? cause)}`, tone: T.err }))
            .finally(() => setTrashBusy(''))
        },
        [loadTrash, load],
      )

      const purgeEntry = React.useCallback(
        (entry) => {
          setTrashBusy(entry.entry)
          postJson(`${SESSION_API}/trash/purge`, { entry: entry.entry })
            .then(() => {
              setNotice({ text: '已彻底删除', tone: T.ok })
              setTrashConfirm(null)
              loadTrash()
            })
            .catch((cause) => setNotice({ text: `删除失败：${String(cause?.message ?? cause)}`, tone: T.err }))
            .finally(() => setTrashBusy(''))
        },
        [loadTrash],
      )

      const releaseSession = React.useCallback(
        async (row) => {
          try {
            await postJson(`${CHAT}/dispose`, { id: row.id })
            setNotice({ text: '已结束面板会话进程；记录保留', tone: T.ok })
            load()
          } catch (cause) {
            setNotice({ text: String(cause?.message ?? cause), tone: T.err })
          }
        },
        [load],
      )

      const openChat = React.useCallback((row) => {
        setChat({
          id: row.id,
          cwd: row.cwd || '',
          title: row.title || row.firstPrompt || row.preview || '',
          live: row.live === true,
        })
      }, [])

      const openSubagents = React.useCallback((row) => {
        getJson(`${CHAT}/subagents?session=${encodeURIComponent(row.id)}`)
          .then((payload) => {
            setSubView({
              sessionId: row.id,
              cwd: row.cwd || '',
              list: Array.isArray(payload?.subagents) ? payload.subagents : [],
            })
          })
          .catch((cause) =>
            setNotice({ text: `读取子代理失败：${String(cause?.message ?? cause)}`, tone: T.err }),
          )
      }, [])

      const openDraft = React.useCallback(async () => {
        try {
          const picked = await postJson('/_ccpanel/pick-dir', {})
          if (picked?.path) {
            setChat({ id: crypto.randomUUID(), cwd: picked.path, title: '', draft: true })
          } else {
            setNotice({ text: '已取消目录选择', tone: T.caption })
          }
        } catch (cause) {
          setChat({ id: crypto.randomUUID(), cwd: '', title: '', draft: true })
          setNotice({
            text: `目录选择器不可用：${String(cause?.message ?? cause)}。可在对话页手动填路径。`,
            tone: T.err,
          })
        }
      }, [])

      if (chat) {
        return h(ChatView, { key: chat.id, target: chat, onBack: () => setChat(null) })
      }

      const viewKey = trashView ? 'trash' : filter
      const viewTitle = trashView
        ? '回收站'
        : tagFilter
          ? `标签 · ${tagFilter}`
          : filter === 'favorite'
            ? '收藏'
            : filter === 'live'
              ? '在线'
              : filter === 'archived'
                ? '历史'
                : '全部会话'
      const viewSub = trashView
        ? '删除的会话可在这里恢复或彻底删除'
        : tagFilter
          ? `${rows.length} 个会话带「${tagFilter}」标签`
          : filter === 'favorite'
            ? `${rows.length} 个会话`
            : `${rows.length} 个会话`
      const favoriteCount = all.filter((row) => metaOf(row).favorite).length
      const views = [
        { key: 'favorite', icon: 'star', label: '收藏', count: favoriteCount },
        { key: 'all', icon: 'list', label: '全部', count: all.length },
        { key: 'live', icon: 'activity', label: '在线', count: liveRows.length },
        { key: 'archived', icon: 'clock', label: '历史', count: archived.length },
        { key: 'trash', icon: 'trash', label: '回收站', count: trashEntries ? trashEntries.length : null },
      ]
      const emptyTitle = filter === 'favorite' && !tagFilter ? '还没有收藏的会话' : '没有匹配的会话'
      const emptyHint =
        filter === 'favorite' && !tagFilter ? '点行首的星标收藏；收藏后会统一出现在这里。' : '换个筛选条件，或清空搜索词'

      return h(
        'div',
        { className: 'ccs-shell', ref: shellRef },
        h(PanelStyle, null),
        platformWarning ? h('div', { className: 'ccs-platform' }, platformWarning) : null,
        h(
          'div',
          { className: 'ccs-app', 'data-narrow': narrow ? '1' : '0' },
          h(
            'aside',
            { className: 'ccs-rail' },
            h(
              'div',
              { className: 'ccs-rail-head' },
              h('h2', { className: 'ccs-serif' }, '会话'),
              h('span', null, `${recordedTotal ?? all.length} 个转录 · ${liveRows.length} 个在线`),
            ),
            h(
              'nav',
              { className: 'ccs-views' },
              ...views.map((view) =>
                h(
                  'button',
                  {
                    key: view.key,
                    type: 'button',
                    className: `ccs-view${viewKey === view.key ? ' is-on' : ''}`,
                    onClick: () => chooseView(view.key),
                    title: view.key === 'trash' ? '删除的会话可恢复或彻底删除' : undefined,
                  },
                  h('span', { className: 'vi' }, h(Icon, { name: view.icon, size: 16 })),
                  h('span', { className: 'vl' }, view.label),
                  view.count === null || view.count === undefined ? null : h('span', { className: 'vc' }, view.count),
                ),
              ),
            ),
            h('div', { className: 'ccs-rail-sep' }),
            h('div', { className: 'ccs-rail-label' }, '标签'),
            tagCounts.length === 0
              ? h('div', { className: 'ccs-rail-empty' }, '还没有标签')
              : h(
                  'div',
                  { className: 'ccs-taglist' },
                  ...tagCounts.map(([tag, count]) =>
                    h(
                      'button',
                      {
                        key: tag,
                        type: 'button',
                        className: `ccs-tag-btn${tagFilter === tag ? ' is-on' : ''}`,
                        onClick: () => chooseTag(tag),
                      },
                      tag,
                      h('span', null, count),
                    ),
                  ),
                ),
            h(
              'div',
              { className: 'ccs-rail-foot' },
              data ? `数据源 ${String(data.liveSource ?? '').replace(/\s+--[\w-]+/g, '')}` : '正在读取…',
              h('br'),
              data ? `更新于 ${new Date(data.generatedAt).toLocaleTimeString()}` : '',
            ),
          ),
          h(
            'main',
            { className: 'ccs-main' },
            h(
              'header',
              { className: 'ccs-head' },
              h(
                'div',
                { className: 'ccs-head-main' },
                h('h1', { className: 'ccs-serif' }, viewTitle),
                h('p', null, viewSub),
              ),
              h(
                'div',
                { className: 'ccs-head-tools' },
                h(
                  'label',
                  { className: 'ccs-search' },
                  h('input', {
                    value: query,
                    onChange: (event) => setQuery(event.target.value),
                    placeholder: '搜索会话 / 路径 / 标签 / 备注',
                  }),
                ),
                recordedTotal && recordedTotal > all.length
                  ? h(Action, { onClick: () => setLimit((value) => value + 200), disabled: loading }, '加载更多')
                  : null,
                h(Action, { onClick: load, disabled: loading }, loading ? '刷新中…' : '刷新'),
                chatEnabled ? h(Action, { primary: true, onClick: openDraft }, h(Icon, { name: 'plus', size: 15 }), '新会话') : null,
              ),
            ),
            h(
              'div',
              { className: 'ccs-stats' },
              h('span', null, '在线', h('b', null, liveRows.length)),
              h('span', null, '可接管', h('b', null, all.filter((row) => row.path).length)),
              h('span', null, '转录', h('b', null, recordedTotal ?? all.length)),
              h('span', null, '收藏', h('b', null, favoriteCount)),
            ),
            notice
              ? h(
                  'div',
                  { className: 'ccs-notice' },
                  h('span', { style: { flex: '1 1 auto', color: notice.tone } }, notice.text),
                  h('button', { type: 'button', title: '关闭提示', onClick: () => setNotice(null) }, '×'),
                )
              : null,
            error ? h('div', { className: 'ccs-notice', style: { color: T.err } }, `读取失败：${error}`) : null,
            mergeState.status === 'running'
              ? h('div', { className: 'ccs-merge' }, `正在合并 ${mergeState.count} 个会话的上下文…`)
              : null,
            mergeState.status === 'error'
              ? h('div', { className: 'ccs-merge', style: { color: T.err } }, `合并失败：${mergeState.message}`)
              : null,
            mergeState.status === 'ready'
              ? h(
                  'div',
                  { className: 'ccs-merge' },
                  h(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                    h('span', { style: { fontWeight: 600 } }, `合并摘要 · ${mergeState.payload.parts.length} 个会话 · ${mergeState.payload.text.length} 字`),
                    h('span', { style: { flex: '1 1 auto' } }),
                    h(CopyButton, { label: '复制全部', value: mergeState.payload.text }),
                    h(Action, { onClick: () => setMergeState({ status: 'idle' }) }, '收起'),
                  ),
                  h('pre', null, mergeState.payload.text),
                )
              : null,
            h(
              'div',
              { className: 'ccs-scroll' },
              trashView
                ? h(
                    'div',
                    { className: 'ccs-trash' },
                    h(
                      'div',
                      { className: 'ccs-trash-head' },
                      h('h2', { className: 'ccs-serif' }, '回收站'),
                      h('p', null, '删除的会话在这里，恢复会放回原位置'),
                      h('span', { className: 'spacer' }),
                      h(Action, { onClick: loadTrash, disabled: trashBusy === 'load' }, trashBusy === 'load' ? '读取中…' : '刷新'),
                    ),
                    trashError ? h('div', { className: 'ccs-notice', style: { color: T.err } }, `读取失败：${trashError}`) : null,
                    !trashEntries
                      ? h(SkeletonRows, null)
                      : trashEntries.length === 0
                        ? h(
                            'div',
                            { className: 'ccs-empty' },
                            h('h3', { className: 'ccs-serif' }, '回收站是空的'),
                            h('p', null, '删除的会话会出现在这里，可恢复或彻底删除'),
                          )
                        : trashEntries.map((entry) =>
                            h(TrashRow, {
                              key: entry.entry,
                              entry,
                              busy: trashBusy === entry.entry || trashBusy === 'load',
                              confirming: trashConfirm === entry.entry,
                              onRestore: () => restoreEntry(entry),
                              onPurge: () => purgeEntry(entry),
                              onConfirm: () => setTrashConfirm(entry.entry),
                              onCancel: () => setTrashConfirm(null),
                            }),
                          ),
                  )
                : loading && !data
                  ? h(SkeletonRows, null)
                  : groups.length === 0
                    ? h(
                        'div',
                        { className: 'ccs-empty' },
                        h('h3', { className: 'ccs-serif' }, emptyTitle),
                        h('p', null, emptyHint),
                      )
                    : groups.map((group) =>
                        h(
                          React.Fragment,
                          { key: group.key },
                          h(
                            'div',
                            { className: 'ccs-group' },
                            h('span', { className: 'g-title ccs-serif' }, group.label),
                            h('span', { className: 'g-line' }),
                            h('span', { className: 'g-count' }, group.rows.length),
                          ),
                          ...group.rows.map((row) =>
                            h(Row, {
                              key: row.id,
                              row,
                              selected: selected.includes(row.id),
                              onToggleSelect: toggleSelect,
                              onTakeOver,
                              onRelease: releaseSession,
                              onOpen: chatEnabled ? openChat : undefined,
                              onSubagents: chatEnabled ? openSubagents : undefined,
                              onMeta: runMeta,
                              onDelete: deleteOne,
                              tagOptions: data?.tags ?? [],
                            }),
                          ),
                        ),
                      ),
            ),
            !trashView && selectedRows.length > 0
              ? h(
                  'div',
                  { className: 'ccs-batch' },
                  ...(batchDelete
                    ? [
                        h('span', { key: 'text', style: { color: T.err } }, '确认移进回收站？'),
                        h(Action, { key: 'ok', danger: true, onClick: deleteSelected, disabled: loading }, '确认移入'),
                        h(Action, { key: 'no', onClick: () => setBatchDelete(false) }, '取消'),
                      ]
                    : batchTag.open
                      ? [
                          h('input', {
                            key: 'tag',
                            className: 'ccs-input',
                            style: { width: 150 },
                            autoFocus: true,
                            value: batchTag.value,
                            placeholder: '标签名，回车确认',
                            onChange: (event) => setBatchTag({ open: true, value: event.target.value }),
                            onKeyDown: (event) => {
                              if (event.key === 'Enter') {
                                event.preventDefault()
                                addBatchTag()
                              }
                            },
                          }),
                          h(Action, { key: 'ok', primary: true, onClick: addBatchTag }, '确定'),
                          h(Action, { key: 'no', onClick: () => setBatchTag({ open: false, value: '' }) }, '取消'),
                        ]
                      : [
                          h('span', { key: 'count', className: 'count' }, `已选 ${selectedRows.length} 个会话`),
                          h('span', { key: 'd1', className: 'divider' }),
                          h(
                            Action,
                            { key: 'fav', onClick: toggleBatchFavorite },
                            selectedRows.every((row) => metaOf(row).favorite) ? '取消收藏' : '收藏',
                          ),
                          h(Action, { key: 'tag', onClick: () => setBatchTag({ open: true, value: '' }) }, '加标签'),
                          h(
                            Action,
                            {
                              key: 'team',
                              primary: true,
                              onClick: () => {
                                if (selectedRows.length > 6) return
                                setNotice({ text: '正在建队…', tone: T.sub })
                                startTeamConversation(selectedRows).then((result) => {
                                  setNotice({ text: result.message, tone: result.ok ? T.ok : T.err })
                                })
                              },
                              disabled: selectedRows.length > 6,
                              title: selectedRows.length > 6 ? '一次最多 6 个会话' : '开一条新对话，把这几份上下文交给 dsh 主 agent',
                            },
                            '建队开新对话',
                          ),
                          h(
                            Action,
                            { key: 'merge', onClick: () => runMerge(selectedRows), disabled: mergeState.status === 'running' },
                            mergeState.status === 'running' ? '合并中…' : '只看摘要',
                          ),
                          h(Action, { key: 'del', danger: true, onClick: () => setBatchDelete(true) }, '删除…'),
                          h('span', { key: 'd2', className: 'divider' }),
                          h(Action, { key: 'clear', onClick: clearSelect }, '清空'),
                        ]),
                )
              : null,
          ),
        ),
        subView
          ? h(SubagentDrawer, {
              key: subView.sessionId,
              view: subView,
              onClose: () => setSubView(null),
            })
          : null,
      )
    }


    function PanelIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round',
          'aria-hidden': true, style: { display: 'block' },
        },
        h('rect', { x: 2.5, y: 3.5, width: 19, height: 17, rx: 0 }),
        h('path', { d: 'M2.5 8.5h19' }),
        h('path', { d: 'M6 12.5h6M6 16.5h9' }),
        h('path', { d: 'M16.5 12.5l2 2-2 2' }),
      )
    }

    return {
      inject: ['slots'],
      __test: {
        SessionsPanel,
        Row,
        TrashRow,
        ChatView,
        MessageList,
        QuestionCard,
        ToolCard,
        SubagentDrawer,
        hostPathOf,
        fileUrisToPaths,
        isLikelyPastedPath,
        attachmentBlock,
      },
      apply(ctx) {
        ROOT = ctx
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, SessionsPanel))
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 20, label: () => 'CC Sessions Hub' }, PanelIcon),
        )
      },
    }
  },
})
