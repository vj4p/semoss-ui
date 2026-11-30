import { expect, test } from "vitest";
import { isToolResultWanted } from "./mcp-utils";

test("an in-chat decision that is not open still keeps its result", () => {
	// the regression: Execute in the chat ran the tool and then dropped the output
	expect(isToolResultWanted({ isOpen: false, status: "INITIAL" })).toBe(true);
});

test("an open tool keeps its result", () => {
	expect(isToolResultWanted({ isOpen: true, status: "INITIAL" })).toBe(true);
	expect(isToolResultWanted({ isOpen: true, status: "LOADING" })).toBe(true);
});

test("a call that was cancelled or finished while it ran is not overwritten", () => {
	for (const status of ["CANCELLED", "SUCCESS", "ERROR"]) {
		expect(isToolResultWanted({ isOpen: false, status })).toBe(false);
	}
});
