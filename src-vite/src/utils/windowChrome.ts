import { LogicalPosition } from '@tauri-apps/api/window';
import { platform } from '@tauri-apps/plugin-os';

/**
 * Where macOS puts the traffic lights in every window. Keep `y` in sync with
 * `trafficLightPosition` in `src-tauri/tauri.macos.conf.json` (the main window),
 * and the clearance with `--traffic-light-inset` in `App.css`.
 */
const TRAFFIC_LIGHT_POSITION = { x: 10, y: 23 };

/**
 * Window options for the app's custom chrome: native traffic lights over the
 * page on macOS, no decorations elsewhere (the page draws its own controls).
 */
export function customWindowChrome({ minimizable }: { minimizable?: boolean } = {}) {
  const isMac = platform() === 'macos';
  return {
    decorations: isMac,
    ...(isMac && {
      titleBarStyle: 'overlay' as const,
      hiddenTitle: true,
      ...(minimizable !== undefined && { minimizable }),
      trafficLightPosition: new LogicalPosition(TRAFFIC_LIGHT_POSITION.x, TRAFFIC_LIGHT_POSITION.y),
    }),
  };
}
