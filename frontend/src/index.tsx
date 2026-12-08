import { faUsers } from '@fortawesome/free-solid-svg-icons';
import { Extension, ExtensionContext } from 'shared';
import EmptyState from '@/elements/feedback/EmptyState.tsx';
import PickerCreateButton from './PickerCreateButton.tsx';

// /server/<id>/subusers, the only page whose empty state we change.
const SUBUSERS_PATH = /^\/server\/[^/]+\/subusers\/?$/;

class DevTylerbravinSubuserpickerExtension extends Extension {
  public cardConfigurationPage: React.FC | null = null;
  public cardComponent: React.FC | null = null;

  public initialize(ctx: ExtensionContext): void {
    ctx.extensionRegistry.enterPages((pages) =>
      pages.enterServer((server) =>
        server.enterSubusers((subusers) =>
          // Swap the page's Create button for one that opens the picker. Interceptors run
          // during render, so this stays pure: the button does its own data fetching. The
          // page leaves contentRight empty while it has no subusers, and so do we.
          subusers.container.addPropsInterceptor((props) =>
            props.contentRight === undefined ? props : { ...props, contentRight: <PickerCreateButton /> },
          ),
        ),
      ),
    );

    // With no subusers yet, the page shows its own "Create Subuser" button inside an empty
    // state instead. Swap that one too, so every way in opens the picker.
    EmptyState.addPropsInterceptor((props) =>
      props.icon === faUsers && props.children && SUBUSERS_PATH.test(window.location.pathname)
        ? { ...props, children: <PickerCreateButton firstSubuser /> }
        : props,
    );
  }
}

export default new DevTylerbravinSubuserpickerExtension();
