import { useT } from '../../i18n';

const PARTS = ['stored', 'purpose', 'who', 'time', 'cookies', 'others', 'rights'] as const;

/** Qué se guarda de cada persona, para qué y durante cuánto tiempo. Se lee sin cuenta. */
export function PrivacyPage() {
  const t = useT();
  return (
    <section className="card prose">
      <h1>{t.privacy.title}</h1>
      <p>{t.privacy.intro}</p>
      {PARTS.map((part) => (
        <section key={part}>
          <h2>{t.privacy[part].title}</h2>
          <ul>
            {t.privacy[part].items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
