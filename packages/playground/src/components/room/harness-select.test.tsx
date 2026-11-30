import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HarnessSelect } from "./harness-select";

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
		for (const radio of screen.getAllByRole("radio")) {
			expect(radio.hasAttribute("disabled")).toBe(true);
		}
	});

	it("shows both harnesses as a toggle with the current one pressed", () => {
		harnesses.list = BOTH;
		render(<HarnessSelect value="claude_code" onChange={() => {}} />);
		expect(
			screen.getByRole("group", { name: "harness.label" }),
		).toBeTruthy();
		expect(
			screen
				.getByRole("radio", { name: "Claude Code" })
				.getAttribute("aria-checked"),
		).toBe("true");
		expect(
			screen
				.getByRole("radio", { name: "SEMOSS native" })
				.getAttribute("aria-checked"),
		).toBe("false");
	});

	it("reports the harness that was clicked, and ignores a click on the active one", () => {
		harnesses.list = BOTH;
		const onChange = vi.fn();
		render(<HarnessSelect onChange={onChange} />);
		fireEvent.click(screen.getByRole("radio", { name: "Claude Code" }));
		expect(onChange).toHaveBeenCalledWith("claude_code");
		onChange.mockClear();
		fireEvent.click(screen.getByRole("radio", { name: "SEMOSS native" }));
		expect(onChange).not.toHaveBeenCalled();
	});

	it("falls back to a dropdown when there are more than three harnesses", () => {
		harnesses.list = [
			...BOTH,
			{ name: "github_copilot_py", label: "GitHub Copilot" },
			{ name: "other", label: "Other" },
		];
		render(<HarnessSelect onChange={() => {}} />);
		expect(screen.getByRole("combobox")).toBeTruthy();
		expect(screen.queryByRole("radio")).toBeNull();
	});
});
