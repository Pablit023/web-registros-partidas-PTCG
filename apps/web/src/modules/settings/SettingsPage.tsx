import { useLiveQuery } from 'dexie-react-hooks';
import { type KeyboardEvent, type ReactNode, useState } from 'react';
import { useSearchParams } from 'react-router';
import { formatDate, PageHeader } from '../../components/ui';
import { db, exportBackup, importBackup, savePlayerName, saveSettings } from '../../data/db';
import { disableDiskSync, enableDiskSync, fetchDiskData, useDiskStatus } from '../../data/diskSync';
import { usePlayerName } from '../../data/hooks';
import {
  applyLanguage,
  getMessages,
  isLanguage,
  LANGUAGE_NAMES,
  LANGUAGES,
  type Language,
  useT,
} from '../../i18n';
import { AccountSettings } from '../account/AccountSettings';
import { DEFAULT_VOLUME, playSound } from '../../sound';
import { applyTheme, type Theme } from '../../theme';
import {
  applyFont,
  applyFontSize,
  type Font,
  FONT_NAMES,
  FONT_SIZES,
  FONTS,
  type FontSize,
} from '../../typography';

/** Las secciones de Ajustes, cada una en su pestaña. La elegida va en la URL (?seccion=…). */
const TABS = ['general', 'account', 'appearance', 'sound', 'data'] as const;
type Tab = (typeof TABS)[number];

function isTab(value: unknown): value is Tab {
  return TABS.includes(value as Tab);
}

export function SettingsPage() {
  const t = useT();
  const playerName = usePlayerName();
  const [params, setParams] = useSearchParams();
  const requested = params.get('seccion');
  const tab: Tab = isTab(requested) ? requested : 'general';

  function select(next: Tab) {
    setParams(next === 'general' ? {} : { seccion: next }, { replace: true });
  }

  // Flechas, Inicio y Fin para moverse entre pestañas, como en cualquier lista de pestañas.
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const index = TABS.indexOf(tab);
    const moves: Partial<Record<string, number>> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: TABS.length - 1,
    };
    const move = moves[e.key];
    if (move === undefined) return;
    e.preventDefault();
    const next = TABS[(move + TABS.length) % TABS.length] ?? 'general';
    select(next);
    document.getElementById(`settings-tab-${next}`)?.focus();
  }

  const panels: Record<Tab, ReactNode> = {
    general: (
      <>
        <LanguageSection />
        <PlayerNameForm key={playerName} initial={playerName} />
      </>
    ),
    account: <AccountSettings />,
    appearance: (
      <>
        <ThemeSection />
        <FontSection />
        <FontSizeSection />
      </>
    ),
    sound: <SoundSection />,
    data: (
      <>
        <DiskSection />
        <BackupSection />
      </>
    ),
  };

  return (
    <>
      <PageHeader title={t.settings.title} />
      <div
        className="tabs"
        role="tablist"
        aria-label={t.settings.sectionsLabel}
        onKeyDown={onKeyDown}
      >
        {TABS.map((id) => (
          <button
            key={id}
            id={`settings-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`settings-panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            className={tab === id ? 'active' : undefined}
            onClick={() => select(id)}
          >
            {t.settings.tabs[id]}
          </button>
        ))}
      </div>
      <div id={`settings-panel-${tab}`} role="tabpanel" aria-labelledby={`settings-tab-${tab}`}>
        {panels[tab]}
      </div>
    </>
  );
}

/** Idioma de la app: el del navegador, o uno elegido. Se guarda en la base local. */
function LanguageSection() {
  const t = useT();
  const choice = useLiveQuery(async () => (await db.settings.get('settings'))?.language ?? null);

  async function change(value: string) {
    const language: Language | null = isLanguage(value) ? value : null;
    applyLanguage(language);
    await saveSettings({ language });
  }

  return (
    <section className="card">
      <h2>
        <label htmlFor="language">{t.settings.language}</label>
      </h2>
      <p className="muted">{t.settings.languageHelp}</p>
      <select
        id="language"
        value={choice ?? ''}
        disabled={choice === undefined}
        onChange={(e) => void change(e.target.value)}
      >
        <option value="">{t.settings.languageAuto}</option>
        {LANGUAGES.map((language) => (
          <option key={language} value={language} lang={language}>
            {LANGUAGE_NAMES[language]}
          </option>
        ))}
      </select>
    </section>
  );
}

/** Tema claro u oscuro, o el del sistema. Se guarda en la base local. */
function ThemeSection() {
  const t = useT();
  const choice = useLiveQuery(async () => (await db.settings.get('settings'))?.theme ?? null);
  const options: { value: Theme | null; label: string }[] = [
    { value: null, label: t.settings.themeAuto },
    { value: 'light', label: t.settings.themeLight },
    { value: 'dark', label: t.settings.themeDark },
  ];

  async function change(value: Theme | null) {
    applyTheme(value);
    await saveSettings({ theme: value });
  }

  return (
    <section className="card">
      <h2 id="theme">{t.settings.theme}</h2>
      <p className="muted">{t.settings.themeHelp}</p>
      <div className="segmented" role="radiogroup" aria-labelledby="theme">
        {options.map((option) => (
          <button
            key={option.value ?? 'auto'}
            type="button"
            role="radio"
            aria-checked={choice === option.value}
            className={choice === option.value ? 'sel-accent' : undefined}
            disabled={choice === undefined}
            onClick={() => void change(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Tipo de letra: la del sistema o una pensada para leer mejor. Se guarda en la base local. */
function FontSection() {
  const t = useT();
  const choice = useLiveQuery(async () => (await db.settings.get('settings'))?.font ?? null);
  const current: Font | undefined = choice === undefined ? undefined : (choice ?? 'system');

  async function change(value: Font) {
    const font = value === 'system' ? null : value;
    applyFont(font);
    await saveSettings({ font });
  }

  return (
    <section className="card">
      <h2 id="font">{t.settings.font}</h2>
      <p className="muted">{t.settings.fontHelp}</p>
      <div className="font-options" role="radiogroup" aria-labelledby="font">
        {FONTS.map((font) => (
          <button
            key={font}
            type="button"
            role="radio"
            aria-checked={current === font}
            className={`font-option font-${font}${current === font ? ' sel-accent' : ''}`}
            disabled={current === undefined}
            onClick={() => void change(font)}
          >
            <span className="font-option-name">
              {font === 'system' ? t.settings.fontSystem : FONT_NAMES[font]}
            </span>
            <span className="font-option-sample">{t.settings.fontSample}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** Tamaño de toda la letra de la app. Se guarda en la base local. */
function FontSizeSection() {
  const t = useT();
  const choice = useLiveQuery(async () => (await db.settings.get('settings'))?.fontSize ?? null);
  const current: FontSize | undefined = choice === undefined ? undefined : (choice ?? 'normal');

  async function change(value: FontSize) {
    const fontSize = value === 'normal' ? null : value;
    applyFontSize(fontSize);
    await saveSettings({ fontSize });
  }

  return (
    <section className="card">
      <h2 id="font-size">{t.settings.fontSize}</h2>
      <p className="muted">{t.settings.fontSizeHelp}</p>
      <div className="segmented wrap" role="radiogroup" aria-labelledby="font-size">
        {FONT_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            role="radio"
            aria-checked={current === size}
            className={current === size ? 'sel-accent' : undefined}
            disabled={current === undefined}
            onClick={() => void change(size)}
          >
            <span className={`size-sample size-${size}`} aria-hidden="true">
              A
            </span>
            {t.settings.fontSizes[size]}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Efectos de sonido: activados o no, y su volumen. Se guarda en la base local. */
function SoundSection() {
  const t = useT();
  const settings = useLiveQuery(async () => (await db.settings.get('settings')) ?? null);
  const loaded = settings !== undefined;
  const on = settings?.sound ?? true;
  const saved = settings?.soundVolume ?? DEFAULT_VOLUME;
  // Mientras se arrastra, el volumen va aquí; al soltar se guarda.
  const [dragging, setDragging] = useState<number | null>(null);
  const volume = dragging ?? saved;

  async function saveVolume(value: number) {
    setDragging(null);
    await saveSettings({ soundVolume: value });
    playSound('prize', { force: true, level: value });
  }

  return (
    <section className="card">
      <h2>{t.settings.sound}</h2>
      <p className="muted">{t.settings.soundHelp}</p>
      <div className="form-actions start">
        <label className="toggle">
          <input
            type="checkbox"
            role="switch"
            checked={on}
            disabled={!loaded}
            onChange={() => void saveSettings({ sound: !on })}
          />
          <span className="toggle-track" aria-hidden="true" />
          {on ? t.settings.on : t.settings.off}
        </label>
      </div>
      <div className="form-actions start sound-volume">
        <label htmlFor="sound-volume">{t.settings.soundVolume}</label>
        <input
          id="sound-volume"
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(volume * 100)}
          disabled={!loaded || !on}
          onChange={(e) => setDragging(Number(e.target.value) / 100)}
          onPointerUp={() => dragging !== null && void saveVolume(dragging)}
          onKeyUp={() => dragging !== null && void saveVolume(dragging)}
          onBlur={() => dragging !== null && void saveVolume(dragging)}
        />
        <span className="muted">{Math.round(volume * 100)}%</span>
        <button
          type="button"
          disabled={!loaded || !on}
          onClick={() => playSound('win', { force: true, level: volume })}
        >
          {t.settings.soundTest}
        </button>
      </div>
    </section>
  );
}

function PlayerNameForm({ initial }: { initial: string }) {
  const t = useT();
  const [name, setName] = useState(initial);
  const [saved, setSaved] = useState(false);
  return (
    <section className="card">
      <h2>{t.settings.playerName}</h2>
      <p className="muted">{t.settings.playerNameHelp}</p>
      <div className="form-actions start">
        <input
          aria-label={t.settings.playerName}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
        />
        <button
          className="primary"
          disabled={name.trim() === '' || name.trim() === initial}
          onClick={() => void savePlayerName(name).then(() => setSaved(true))}
        >
          {t.common.save}
        </button>
        {saved && <span className="ok">{t.common.saved}</span>}
      </div>
    </section>
  );
}

function DiskSection() {
  const t = useT();
  const enabled = useLiveQuery(
    async () => (await db.settings.get('settings'))?.saveToDisk ?? false,
  );
  const status = useDiskStatus();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      if (enabled) {
        await disableDiskSync();
        return;
      }
      const disk = await fetchDiskData();
      const browserGames = await db.games.count();
      let keep: 'disk' | 'browser' = disk ? 'disk' : 'browser';
      if (disk && browserGames > 0) {
        keep = window.confirm(
          getMessages().settings.confirmDisk(
            formatDate(disk.exportedAt),
            disk.games.length,
            browserGames,
          ),
        )
          ? 'disk'
          : 'browser';
      }
      await enableDiskSync(keep);
    } catch (e) {
      setError((e as Error).message);
      playSound('error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <h2>{t.settings.disk}</h2>
      <p className="muted">
        {t.settings.diskHelp.before}
        <code>datos/partidas.json</code>
        {t.settings.diskHelp.middle}
        <code>datos/partidas.anterior.json</code>
        {t.settings.diskHelp.after}
      </p>
      <label className="toggle">
        <input
          type="checkbox"
          role="switch"
          checked={enabled ?? false}
          disabled={busy || enabled === undefined}
          onChange={() => void toggle()}
        />
        <span className="toggle-track" aria-hidden="true" />
        {enabled ? t.settings.on : t.settings.off}
      </label>
      {enabled && status.state === 'saved' && (
        <p className="ok">{t.settings.lastSaved(formatDate(status.at))}</p>
      )}
      {enabled && status.state === 'error' && <p className="warning">{status.message}</p>}
      {error && <p className="warning">{error}</p>}
    </section>
  );
}

function BackupSection() {
  const t = useT();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function download() {
    const backup = await exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${t.settings.backupFile}-${backup.exportedAt.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage({ ok: true, text: t.settings.downloaded(backup.games.length) });
  }

  async function restore(file: File) {
    if (!window.confirm(t.settings.confirmRestore)) return;
    try {
      await importBackup(JSON.parse(await file.text()));
      setMessage({ ok: true, text: t.settings.restored });
    } catch (error) {
      const text = error instanceof SyntaxError ? t.settings.invalidJson : String(error);
      setMessage({ ok: false, text: text.replace(/^Error: /, '') });
      playSound('error');
    }
  }

  return (
    <section className="card">
      <h2>{t.settings.backup}</h2>
      <p className="muted">{t.settings.backupHelp}</p>
      <div className="form-actions start">
        <button className="primary" onClick={() => void download()}>
          {t.settings.download}
        </button>
        <label className="button">
          {t.settings.restore}
          <input
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void restore(file);
            }}
          />
        </label>
      </div>
      {message && <p className={message.ok ? 'ok' : 'warning'}>{message.text}</p>}
    </section>
  );
}
