// Dev builds read public/. The release carries its own data URLs, including
// the Blood module. Opening the HTML never needs a local web server.
declare global {
  interface Window { mareaFiles?: Record<string, string> }
}
export function assetURL(file: string) {
  return window.mareaFiles?.[file] ?? './' + file
}
