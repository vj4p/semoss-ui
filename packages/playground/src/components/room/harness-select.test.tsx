import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const harnesses = vi.hoisted(() => ({
	list: [] as { name: string; label: string }[],
}));

vi.mock("@semoss/shared", async (importOriginal) => ({
	...(await importOriginal<typeof import("@semoss/shared")>()),
	useAgentHarnesses: () => ({
		harnesses: harnesses.list.map((h) => ({
			...h,
			description: "",
			isDefault: h.name === "semoss",
		})),
		loading: false,
	}),
}));

const { HarnessSelect } = await import("./harness-select");

afterEach(cleanup);

const BOTH = [
	{ name: "semoss", label: "SEMOSS native" },
	{ name: "claude_code", label: "Claude Code" },
];

describe("HarnessSelect", () => {
	it("shows the SEMOSS native harness when the room has none", () => {
		harnesses.list = BOTH;
		render(<HarnessSelect onChange={() => {}} />);
		expect(screen.getAllByText(/SEMOSS native/).length).toBeGreaterThan(0);
	});

	it("shows the harness the room already has", () => {
		harnesses.list = BOTH;
		render(<HarnessSelect value="claude_code" onChange={() => {}} />);
		expect(screen.getAllByText(/Claude Code/).length).toBeGreaterThan(0);
	});

	it("offers nothing to choose when the backend has a single harness", () => {
		harnesses.list = [BOTH[0]];
		const { container } = render(<HarnessSelect onChange={() => {}} />);
		expect(container.firstChild).toBeNull();
	});

	it("is locked once the chat has started", () => {
		harnesses.list = BOTH;
		render(<HarnessSelect disabled onChange={() => {}} />);
		expect(screen.getByRole("combobox").hasAttribute("disabled")).toBe(
			true,
		);
	});
});
