import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { formatDate, PageHeader } from '../components/ui';
import { db, exportBackup, importBackup, saveSettings } from '../data/db';
import { disableDiskSync, enableDiskSync, fetchDiskData, useDiskStatus } from '../data/diskSync';
import { usePlayerName } from '../data/hooks';
import {
  applyLanguage,
  getMessages,
  isLanguage,
  LANGUAGE_NAMES,
  LANGUAGES,
  type Language,
  useT,
} from '../i18n';
import { DEFAULT_VOLUME, playSound } from '../sound';
import { applyTheme, type Theme } from '../theme';

export function SettingsPage() {
  const t = useT();
  const playerName = usePlayerName();
  return (
    <>
      <PageHeader title={t.settings.title} />
      <LanguageSection />
      <ThemeSection />
      <SoundSection />
      <PlayerNameForm key={playerName} initial={playerName} />
      <DiskSection />
      <BackupSection />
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
          onClick={() => void saveSettings({ playerName: name.trim() }).then(() => setSaved(true))}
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
