import { isTauri } from './tauri';

/** The only places the app ever sends a person to. The desktop shell refuses any other address (see commands.rs). */
export const ABOUT_LINKS = {
  portfolio: 'https://vipul-portfolio-blgs.onrender.com/',
  github: 'https://github.com/VipulSharma143',
  linkedin: 'https://www.linkedin.com/in/vipul-sharma-b82215193/',
} as const;

/**
 * Opens a web address in the system's default browser. The desktop window is not a browser, so inside it the
 * request goes to the shell's `open_external` command; in a plain browser tab (development) it is an ordinary new tab.
 */
export async function openExternal(url: string): Promise<void> {
  if (!isTauri()) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('open_external', { url });
}
