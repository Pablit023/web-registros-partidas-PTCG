import {
  CARD_CONDITIONS,
  CARD_LANGUAGES,
  type CardCondition,
  type CardLanguage,
  type CardVariant,
} from '@pokehub/domain/collection';
import { useT } from '../../i18n';
import type { Options } from './copyKeys';

const VARIANTS = ['normal', 'holo', 'reverse'] as const satisfies CardVariant[];

/** Elegir la variante, el idioma y el estado de todas las copias que se añaden juntas. */
export function CopyOptions({
  value: { variant, language, condition },
  onChange,
}: {
  value: Options;
  onChange: (options: Options) => void;
}) {
  const t = useT();
  const change = (changes: Partial<Options>) =>
    onChange({ variant, language, condition, ...changes });
  return (
    <details className="copy-options">
      <summary>
        {[
          variant === null ? t.addMany.usual : t.collection.variants[variant],
          t.collection.languages[language],
          t.collection.conditions[condition],
        ].join(' · ')}
      </summary>
      <label className="field">
        {t.collection.variant}
        <select
          value={variant ?? ''}
          onChange={(e) => change({ variant: (e.target.value || null) as CardVariant | null })}
        >
          <option value="">{t.addMany.usual}</option>
          {VARIANTS.map((one) => (
            <option key={one} value={one}>
              {t.collection.variants[one]}
            </option>
          ))}
        </select>
        {variant !== null && <span className="muted">{t.addMany.variantHelp}</span>}
      </label>
      <label className="field">
        {t.settings.language}
        <select
          value={language}
          onChange={(e) => change({ language: e.target.value as CardLanguage })}
        >
          {CARD_LANGUAGES.map((one) => (
            <option key={one} value={one}>
              {t.collection.languages[one]}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        {t.collection.condition}
        <select
          value={condition}
          onChange={(e) => change({ condition: e.target.value as CardCondition })}
        >
          {CARD_CONDITIONS.map((one) => (
            <option key={one} value={one}>
              {one} · {t.collection.conditions[one]}
            </option>
          ))}
        </select>
      </label>
    </details>
  );
}
