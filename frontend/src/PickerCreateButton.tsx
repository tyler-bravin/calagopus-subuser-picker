import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import getSubusers from '@/api/server/subusers/getSubusers.ts';
import Button from '@/elements/buttons/Button.tsx';
import { ServerCan } from '@/elements/Can.tsx';
import ConditionalTooltip from '@/elements/overlays/ConditionalTooltip.tsx';
import { queryKeys } from '@/lib/queryKeys.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';
import { useServerStore } from '@/stores/server.ts';
import SubuserPickerModal from './SubuserPickerModal.tsx';

/** `firstSubuser` uses the empty state's wording ("Create Subuser") instead of "Create". */
export default function PickerCreateButton({ firstSubuser = false }: { firstSubuser?: boolean }) {
  const { t } = useTranslations();
  const server = useServerStore((state) => state.server);
  const maxSubuserCount = useGlobalStore((state) => state.settings.server.maxSubuserCount);
  const [opened, setOpened] = useState(false);

  // Kept under the subusers key so the panel's own invalidations refresh it too.
  const { data: total } = useQuery({
    queryKey: [...queryKeys.server(server.uuid).subusers.all(), 'dev.tylerbravin.subuserpicker', 'total'],
    queryFn: async () => (await getSubusers(server.uuid, 1, undefined, 1)).total,
  });

  const atLimit = (total ?? 0) >= maxSubuserCount;

  return (
    <ServerCan action='subusers.create'>
      <ConditionalTooltip
        enabled={atLimit}
        label={t('pages.server.subusers.tooltip.limitReached', { max: maxSubuserCount })}
      >
        <Button
          onClick={() => setOpened(true)}
          color='blue'
          leftSection={<FontAwesomeIcon icon={faPlus} />}
          disabled={total === undefined || atLimit}
        >
          {firstSubuser ? t('pages.server.subusers.button.createFirstSubuser', {}) : t('common.button.create', {})}
        </Button>
      </ConditionalTooltip>
      <SubuserPickerModal opened={opened} onClose={() => setOpened(false)} />
    </ServerCan>
  );
}
