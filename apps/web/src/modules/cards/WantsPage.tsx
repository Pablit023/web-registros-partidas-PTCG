import { VISIBILITIES } from '@pokehub/domain/social';
import { Link } from 'react-router';
import { Segmented } from '../../components/Segmented';
import { Empty, PageHeader } from '../../components/ui';
import { useWants } from '../../data/hooks';
import { savePrivacy, usePeople } from '../../data/people';
import { useT } from '../../i18n';
import { WantEditor } from './WantEditor';
import { WantGrid } from './WantGrid';

/** Las cartas que buscas y quién puede ver la lista. */
export function WantsPage() {
  const t = useT();
  const wants = useWants();
  const privacy = usePeople()?.privacy;
  if (!wants) return null;
  return (
    <>
      <PageHeader title={t.nav.wants}>
        <Link className="button primary" to="/cartas">
          {t.collection.addCards}
        </Link>
      </PageHeader>
      <p className="muted">{t.wants.help}</p>
      {privacy && (
        <div className="visibility-rows">
          <Segmented
            label={t.wants.whoSees}
            options={VISIBILITIES.map((value) => ({ value, label: t.profile.visibilities[value] }))}
            value={privacy.wants}
            onChange={(value) => void savePrivacy({ wants: value })}
          />
        </div>
      )}
      {wants.length === 0 ? (
        <Empty>
          {t.wants.empty} <Link to="/cartas">{t.nav.cards}</Link>
        </Empty>
      ) : (
        <WantGrid wants={wants}>{(want, name) => <WantEditor want={want} name={name} />}</WantGrid>
      )}
    </>
  );
}
