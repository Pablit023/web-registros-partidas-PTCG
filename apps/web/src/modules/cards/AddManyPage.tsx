import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { TcgdexFailed } from '../../components/CardBrowser';
import { Segmented } from '../../components/Segmented';
import { PageHeader } from '../../components/ui';
import { useCatalog } from '../../data/catalog';
import { useOwned } from '../../data/hooks';
import { useT } from '../../i18n';
import { AddPanel, type Chosen } from './AddPanel';
import { ListImport, type ListRow } from './ListImport';
import { SetHeader, SetList } from './SetList';
import { SetPicker } from './SetPicker';

const PAGE = '/coleccion/anadir';

/** Añadir muchas cartas de golpe a la colección: marcándolas en su expansión o pegando una lista. */
export function AddManyPage() {
  const t = useT();
  const catalog = useCatalog();
  const owned = useOwned();
  const [params, setParams] = useSearchParams();
  const setId = params.get('expansion');
  const mode = params.has('lista') ? 'list' : 'set';
  // Lo marcado aguanta al cambiar de expansión, para guardarlo todo junto.
  const [marked, setMarked] = useState<Chosen>(() => new Map());
  const [rows, setRows] = useState<ListRow[] | null>(null);
  const [text, setText] = useState('');

  const fromList: Map<string, number> = new Map();
  for (const { cardId, quantity } of rows ?? []) {
    fromList.set(cardId, (fromList.get(cardId) ?? 0) + quantity);
  }

  return (
    <>
      <PageHeader title={t.addMany.pageTitle}>
        <Segmented
          label={t.addMany.how}
          options={[
            { value: 'set', label: t.addMany.bySet },
            { value: 'list', label: t.addMany.byList },
          ]}
          value={mode}
          onChange={(next) => setParams(next === 'list' ? { lista: '1' } : {})}
        />
      </PageHeader>
      {catalog.failed ? (
        <TcgdexFailed onRetry={catalog.retry} />
      ) : !catalog.data ? (
        <p className="muted" role="status">
          {t.cards.loadingCatalog}
        </p>
      ) : (
        <div className="split add-many">
          <div>
            {mode === 'list' ? (
              <ListImport
                catalog={catalog.data}
                text={text}
                onText={setText}
                rows={rows}
                onRows={setRows}
              />
            ) : setId ? (
              <>
                <SetHeader setId={setId} owned={owned} page={PAGE} />
                <SetPicker
                  key={setId}
                  catalog={catalog.data}
                  setId={setId}
                  owned={owned}
                  marked={marked}
                  onMarked={setMarked}
                />
              </>
            ) : (
              <>
                <p className="muted">{t.addMany.chooseSet}</p>
                <SetList catalog={catalog.data} owned={owned} page={PAGE} />
              </>
            )}
          </div>
          <div className="split-end add-many-end">
            <AddPanel
              catalog={catalog.data}
              chosen={mode === 'list' ? fromList : marked}
              onDone={() => {
                if (mode === 'list') {
                  setRows(null);
                  setText('');
                } else setMarked(new Map());
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
