import { rawCdp } from "./browser-runtime.js";

// A discarded tab never answers Runtime.evaluate.
const READ_TIMEOUT_MS = 500;

const READ_SELECTION = `(() => {
  let view = window;
  while (view.document.activeElement?.contentDocument) {
    view = view.document.activeElement.contentWindow;
  }
  const active = view.document.activeElement;
  if (document.visibilityState !== "visible" || !view.document.hasFocus() || active?.tagName === "IFRAME") return null;
  return {
    text: String(view.getSelection()),
    title: document.title,
    url: location.href,
    isEditable: Boolean(active?.isContentEditable || active?.matches("input, textarea")),
  };
})()`;

export type FocusedSelection = {
  text: string;
  title: string;
  url: string;
  isEditable: boolean;
};

/** Ask every tab and cross-origin frame at once; only the focused one answers. */
export async function readFocusedSelection(): Promise<FocusedSelection | null> {
  const targets = await rawCdp("Target.getTargets");
  const reads = targets.result.targetInfos
    .filter(({ type }) => type === "page" || type === "iframe")
    .map(({ targetId }) => readSelection(targetId));
  return Promise.any<FocusedSelection>(reads).catch(() => null);
}

// browserCdp() would also send egoAutomated.enable, which a discarded tab leaves pending for 15 s.
async function readSelection(targetId: string): Promise<FocusedSelection> {
  const attached = await rawCdp("Target.attachToTarget", {
    targetId,
    flatten: true,
  });
  const evaluated = await rawCdp(
    "Runtime.evaluate",
    { expression: READ_SELECTION, returnByValue: true },
    attached.result.sessionId,
    READ_TIMEOUT_MS,
  );
  const selection = evaluated.result.result.value;
  if (!selection) throw new Error("target is not focused");
  return selection;
}
