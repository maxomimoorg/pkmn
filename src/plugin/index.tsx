/** PKMN plugin entry (built to plugin.js). Default export follows PluginModule of host-api.ts. */
import { HOST_API_VERSION, PKMN_STORAGE_KEYS, type ActivityEventPayload, type HostApiV1, type PluginModule } from "./host-api";
import { createPkmnEngine, type PkmnEngine } from "./engine";
import { makeComponents, POKEDEX_SCREEN_ID } from "./ui";

let active: { host: HostApiV1; engine: PkmnEngine; cleanup: (() => void)[] } | null = null;

const plugin: PluginModule = {
  id: "pkmn",
  apiVersion: HOST_API_VERSION,
  activate(host) {
    if (host.apiVersion !== HOST_API_VERSION) throw new Error(`pkmn: unsupported host API v${String(host.apiVersion)}`);
    if (active) plugin.deactivate();
    const engine = createPkmnEngine({ storage: host.storage, today: () => host.today() });
    const ui = makeComponents({ host, engine });
    const onDone = (p: ActivityEventPayload) => { void engine.handleCompleted(p); };
    const onUndone = (p: ActivityEventPayload) => { engine.handleUncompleted(p); };
    host.events.on("activity.completed", onDone);
    host.events.on("activity.uncompleted", onUndone);
    const cleanup: (() => void)[] = [
      () => host.events.off("activity.completed", onDone),
      () => host.events.off("activity.uncompleted", onUndone),
      host.slots.register("day.actionBar", ui.ActionBar),
      host.slots.register("activity.rowBadge", ui.RowBadge),
      host.slots.register("reward.notify", ui.RewardNotify),
      host.slots.register("settings.section", ui.SettingsSection),
      () => host.screens.close(POKEDEX_SCREEN_ID),
    ];
    const css = host.plugin.resolve("plugin.css");
    if (css && typeof document !== "undefined") {
      const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: css });
      link.dataset["pkmnCss"] = "";
      document.head.appendChild(link);
      cleanup.push(() => link.remove());
    }
    const theme = host.plugin.resolve("theme.css");
    if (theme) { host.theme.apply(theme); cleanup.push(() => host.theme.remove()); }
    active = { host, engine, cleanup };
  },
  deactivate() {
    if (!active) return;
    active.cleanup.reverse().forEach((fn) => fn());
    active = null;
  },
  async uninstall(host) {
    plugin.deactivate();
    await Promise.all(Object.values(PKMN_STORAGE_KEYS).map((k) => host.storage.remove(k)));
  },
};

export default plugin;
