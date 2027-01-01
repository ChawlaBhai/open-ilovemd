type Extension = { chrome?: { runtime?: { id?: string; getURL?: (path: string) => string } } };

/** True in the browser extension, where the same converters run in the popup. */
export const inExtension = () => !!(globalThis as Extension).chrome?.runtime?.id && globalThis.location?.protocol === "chrome-extension:";

/** The address of a file we ship ourselves: on the site it is in public/, in the extension in the extension's own folder. */
export const ownFile = (path: string) => (inExtension() ? (globalThis as Extension).chrome!.runtime!.getURL!(path.slice(1)) : new URL(path, location.origin).href);
