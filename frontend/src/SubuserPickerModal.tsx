import { faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import { Group, ModalProps, Text } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { useMemo } from 'react';
import { z } from 'zod';
import { axiosInstance, httpErrorToHuman } from '@/api/axios.ts';
import createSubuser from '@/api/server/subusers/createSubuser.ts';
import Button from '@/elements/buttons/Button.tsx';
import Captcha, { useCaptcha } from '@/elements/captcha/Captcha.tsx';
import Avatar from '@/elements/data-display/Avatar.tsx';
import Alert from '@/elements/feedback/Alert.tsx';
import Autocomplete from '@/elements/input/Autocomplete.tsx';
import IgnoredFilesInput from '@/elements/input/IgnoredFilesInput.tsx';
import Stack from '@/elements/layout/Stack.tsx';
import FormModal from '@/elements/modals/FormModal.tsx';
import { ModalFooter } from '@/elements/modals/Modal.tsx';
import PermissionSelector from '@/elements/PermissionSelector.tsx';
import { appendInheritedIgnoredFiles } from '@/lib/domain/subusers.ts';
import { ignorePasswordManagerProps } from '@/lib/passwordManager.ts';
import { queryKeys } from '@/lib/queryKeys.ts';
import { serverSubuserCreateSchema } from '@/lib/schemas/server/subusers.ts';
import { useModalForm } from '@/plugins/form/useModalForm.ts';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';
import { useServerStore } from '@/stores/server.ts';

interface Candidate {
  uuid: string;
  username: string;
  email: string;
  avatar: string | null;
}

interface SearchResponse {
  users: Candidate[];
  scope: 'all' | 'shared';
}

const searchCandidates = async (serverUuid: string, search: string): Promise<SearchResponse> => {
  const { data } = await axiosInstance.get(
    `/api/client/servers/${serverUuid}/extensions/dev.tylerbravin.subuserpicker/users`,
    { params: { search } },
  );
  return data;
};

/** The same form as the panel's own Create Subuser modal, with a searchable email field. */
export default function SubuserPickerModal({ ...props }: ModalProps) {
  const { t } = useTranslations();
  const { addToast } = useToast();
  const server = useServerStore((state) => state.server);
  const availablePermissions = useGlobalStore((state) => state.availablePermissions);
  const passwordLoginEnabled = useGlobalStore((state) => state.settings.app.passwordLoginEnabled);
  const queryClient = useQueryClient();

  const grantablePermissions = server.permissions.includes('*') ? undefined : server.permissions;

  const captcha = useCaptcha();

  const ignoredFilesDescription =
    t('pages.server.subusers.modal.createSubuser.form.ignoredFilesDescription', {}) +
    (server.ignoredFiles.length > 0
      ? ` ${t('pages.server.subusers.modal.createSubuser.form.ignoredFilesInherited', {})}`
      : '');

  const { form, handleClose, handleSubmit, loading, isDirty } = useModalForm<z.infer<typeof serverSubuserCreateSchema>>(
    {
      initialValues: {
        email: '',
        permissions: [],
        ignoredFiles: [],
      },
      validate: zod4Resolver(serverSubuserCreateSchema),
      onClose: props.onClose,
      onSubmit: async (values) => {
        const captchaToken = await captcha.getToken();
        await createSubuser(server.uuid, {
          email: values.email,
          permissions: Array.from(values.permissions),
          ignoredFiles: appendInheritedIgnoredFiles(values.ignoredFiles, server.ignoredFiles),
          captcha: captchaToken,
        });
        queryClient.invalidateQueries({
          queryKey: queryKeys.server(server.uuid).subusers.all(),
        });
        addToast(t('pages.server.subusers.modal.createSubuser.toast.created', {}), 'success');
      },
      onError: (err) => {
        const message = httpErrorToHuman(err);

        if (isAxiosError(err) && err.response?.status === 404) {
          if (message === 'user not found, they must sign in before being added') {
            addToast(t('pages.server.subusers.modal.createSubuser.toast.userMustSignIn', {}), 'error');
            return;
          }
          if (message === 'user not found, an administrator must create their account') {
            addToast(t('pages.server.subusers.modal.createSubuser.toast.userMustBeCreatedByAdmin', {}), 'error');
            return;
          }
        }

        addToast(message, 'error');
      },
    },
  );

  const [debouncedEmail] = useDebouncedValue(form.values.email.trim(), 250);

  const { data: results, isFetching } = useQuery({
    queryKey: [
      ...queryKeys.server(server.uuid).subusers.all(),
      'dev.tylerbravin.subuserpicker',
      'search',
      debouncedEmail,
    ],
    queryFn: () => searchCandidates(server.uuid, debouncedEmail),
    enabled: props.opened,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });

  const byEmail = useMemo(() => new Map((results?.users ?? []).map((u) => [u.email, u])), [results]);
  const picked = byEmail.get(form.values.email.trim());
  const nothingFound = !isFetching && debouncedEmail.length > 0 && results?.users.length === 0;

  return (
    <FormModal
      title={t('pages.server.subusers.modal.createSubuser.title', {})}
      isDirty={isDirty}
      loading={loading}
      size='95%'
      {...props}
      onClose={handleClose}
      onSubmit={handleSubmit}
    >
      <Stack>
        {!passwordLoginEnabled && (
          <Alert color='blue' icon={faCircleInfo}>
            {t('pages.server.subusers.modal.createSubuser.alert.existingAccountRequired', {})}
          </Alert>
        )}

        <Autocomplete
          withAsterisk
          label={t('common.form.email', {})}
          placeholder='Search by username or email, or type an email'
          description={
            picked
              ? `Adding ${picked.username}`
              : nothingFound
                ? 'No matching account. The email you typed is used as-is.'
                : results?.scope === 'all'
                  ? 'Searching every account on the panel.'
                  : 'Showing people you already share a server with.'
          }
          data={(results?.users ?? []).map((u) => ({ value: u.email, label: u.email }))}
          // The server already filtered; show its results as they are.
          filter={({ options }) => options}
          limit={10}
          maxDropdownHeight={320}
          renderOption={({ option }) => {
            const user = byEmail.get(option.value);
            if (!user) return option.value;
            return (
              <Group gap='sm' wrap='nowrap'>
                <Avatar size={28} src={user.avatar ?? undefined} name={user.username} />
                <div style={{ minWidth: 0 }}>
                  <Text size='sm' fw={500} truncate>
                    {user.username}
                  </Text>
                  <Text size='xs' c='dimmed' truncate>
                    {user.email}
                  </Text>
                </div>
              </Group>
            );
          }}
          leftSection={
            picked ? <Avatar size={20} src={picked.avatar ?? undefined} name={picked.username} /> : undefined
          }
          {...ignorePasswordManagerProps}
          {...form.getInputProps('email')}
        />

        <PermissionSelector
          label={t('pages.server.subusers.modal.createSubuser.form.permissions', {})}
          permissionsMapType='serverPermissions'
          permissions={availablePermissions.serverPermissions}
          grantablePermissions={grantablePermissions}
          selectedPermissions={form.values.permissions}
          setSelectedPermissions={(permissions) => form.setFieldValue('permissions', permissions)}
        />

        <IgnoredFilesInput
          serverUuid={server.uuid}
          label={t('common.form.ignoredFiles', {})}
          description={ignoredFilesDescription}
          value={form.values.ignoredFiles}
          onChange={(value) => form.setFieldValue('ignoredFiles', value)}
        />

        <ModalFooter>
          <div className='mr-auto w-full sm:w-auto'>
            <Captcha {...captcha.props} />
          </div>

          <Button type='submit' loading={loading} disabled={!form.isValid() || !captcha.isValid}>
            {t('common.button.create', {})}
          </Button>
          <Button variant='default' onClick={handleClose}>
            {t('common.button.close', {})}
          </Button>
        </ModalFooter>
      </Stack>
    </FormModal>
  );
}
