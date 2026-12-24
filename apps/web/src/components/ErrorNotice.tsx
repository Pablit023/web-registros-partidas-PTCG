import { useEffect, useState } from 'react';
import { ApiError, type ApiErrorCode } from '../data/api';
import { useT } from '../i18n';
import { playSound } from '../sound';

/**
 * El aviso de que algo no se ha podido guardar. Recoge los errores de la API que ninguna pantalla ha
 * tratado, para que un cambio perdido nunca pase en silencio.
 */
export function ErrorNotice() {
  const t = useT();
  const [error, setError] = useState<ApiErrorCode | null>(null);

  useEffect(() => {
    const onRejection = (event: PromiseRejectionEvent) => {
      if (!(event.reason instanceof ApiError)) return;
      event.preventDefault();
      setError(event.reason.code);
      playSound('error');
    };
    window.addEventListener('unhandledrejection', onRejection);
    return () => window.removeEventListener('unhandledrejection', onRejection);
  }, []);

  if (error === null) return null;
  return (
    <div className="error-notice" role="alert">
      <span>
        <strong>{t.errors.notSaved}</strong> {t.errors[error]}
      </span>
      <button type="button" onClick={() => setError(null)}>
        {t.common.close}
      </button>
    </div>
  );
}
