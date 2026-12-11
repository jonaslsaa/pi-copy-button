/**
 * Wraps `updateContent` on a prototype so `after` runs once the content is built. It wraps whatever method is
 * installed when it is called, so calling it at `session_start` puts it outside extensions that replace
 * `updateContent` while loading or earlier in `session_start` (for example pi-cc-extensions' compact thinking,
 * which builds the content itself and never calls the wrappers beneath it).
 *
 * The returned function puts the previous method back if this wrapper is still outermost. If another extension
 * has wrapped it since, the wrapper stays in that chain but only passes the call through.
 */
export function wrapUpdateContent<T>(proto: { updateContent: (this: T, ...args: unknown[]) => void }, after: (self: T) => void): () => void {
	const inner = proto.updateContent;
	if (typeof inner !== "function") return () => {};
	let live = true;
	const wrapped = function (this: T, ...args: unknown[]) {
		inner.apply(this, args);
		if (live) after(this);
	};
	proto.updateContent = wrapped;
	return () => {
		live = false;
		if (proto.updateContent === wrapped) proto.updateContent = inner;
	};
}
