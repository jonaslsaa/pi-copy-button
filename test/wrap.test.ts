import assert from "node:assert/strict";
import { test } from "node:test";
import { wrapUpdateContent } from "../wrap.ts";

type Self = { children: string[] };
type Proto = { updateContent: (this: Self, ...args: unknown[]) => void };

const native: Proto["updateContent"] = function () {
	this.children.push("native");
};

// Like pi-cc-extensions' compact thinking: builds the content itself and never calls what it replaced.
const replace = (proto: Proto) => {
	proto.updateContent = function () {
		this.children.push("replaced");
	};
};

test("runs after an updateContent that was replaced before wrapping", () => {
	const proto: Proto = { updateContent: native };
	replace(proto);
	const seen: string[][] = [];
	wrapUpdateContent<Self>(proto, (self) => seen.push([...self.children]));
	const self: Self = { children: [] };
	proto.updateContent.call(self);
	assert.deepEqual(seen, [["replaced"]]);
});

test("restores the previous method, or only passes through once something wraps it", () => {
	const proto: Proto = { updateContent: native };
	let calls = 0;
	const unwrap = wrapUpdateContent<Self>(proto, () => calls++);
	unwrap();
	assert.equal(proto.updateContent, native);

	const unwrapAgain = wrapUpdateContent<Self>(proto, () => calls++);
	const ours = proto.updateContent;
	proto.updateContent = function (...args) {
		ours.apply(this, args);
	};
	const outer = proto.updateContent;
	unwrapAgain();
	assert.equal(proto.updateContent, outer);
	const self: Self = { children: [] };
	proto.updateContent.call(self);
	assert.deepEqual(self.children, ["native"]);
	assert.equal(calls, 0);
});
