import { Extension, ExtensionContext } from 'shared';
import PickerCreateButton from './PickerCreateButton.tsx';

class DevTylerbravinSubuserpickerExtension extends Extension {
  public cardConfigurationPage: React.FC | null = null;
  public cardComponent: React.FC | null = null;

  public initialize(ctx: ExtensionContext): void {
    ctx.extensionRegistry.enterPages((pages) =>
      pages.enterServer((server) =>
        server.enterSubusers((subusers) =>
          // Swap the page's Create button for one that opens the picker. Interceptors run
          // during render, so this stays pure: the button does its own data fetching.
          subusers.container.addPropsInterceptor((props) => ({
            ...props,
            contentRight: <PickerCreateButton />,
          })),
        ),
      ),
    );
  }
}

export default new DevTylerbravinSubuserpickerExtension();
