import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentHarnessViability } from "@/api/agent-harness";
import { HarnessSelect } from "./harness-select";

const harnesses = vi.hoisted(() => ({
	list: [] as { name: string; label: string }[],
}));

const viability = vi.hoisted(() => ({
	current: null as AgentHarnessViability | null,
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

vi.mock("@/hooks/use-agent-harness-viability", () => ({
	useAgentHarnessViability: (modelId: string | undefined) =>
		modelId ? viability.current : null,
}));

beforeEach(() => {
	viability.current = null;
});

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
	describe("Claude Code's fit with the model", () => {
		const WARN: AgentHarnessViability = {
			status: "WARN",
			effectiveWindow: 32000,
			minimumWindow: 15000,
			recommendedWindow: 64000,
		};

		it("warns once Claude Code is picked and the window is small", () => {
			harnesses.list = BOTH;
			viability.current = WARN;
			render(
				<HarnessSelect
					value="claude_code"
					modelId="model-1"
					onChange={() => {}}
				/>,
			);
			expect(
				screen.getByRole("img", { name: /harness\.viability\.warn/ }),
			).toBeTruthy();
			// a warning does not take the choice away
			expect(
				screen
					.getByRole("radio", { name: "Claude Code" })
					.hasAttribute("disabled"),
			).toBe(false);
		});

		it("stays quiet about a small window while SEMOSS native is picked", () => {
			harnesses.list = BOTH;
			viability.current = WARN;
			render(<HarnessSelect modelId="model-1" onChange={() => {}} />);
			expect(screen.queryByRole("img")).toBeNull();
		});

		it("disables Claude Code and says why when the window is too small", () => {
			harnesses.list = BOTH;
			viability.current = {
				status: "BLOCKED",
				effectiveWindow: 8000,
				minimumWindow: 15000,
				recommendedWindow: 64000,
			};
			const onChange = vi.fn();
			render(<HarnessSelect modelId="model-1" onChange={onChange} />);
			const claude = screen.getByRole("radio", { name: "Claude Code" });
			expect(claude.hasAttribute("disabled")).toBe(true);
			expect(
				screen
					.getByRole("radio", { name: "SEMOSS native" })
					.hasAttribute("disabled"),
			).toBe(false);
			expect(
				screen.getByRole("img", {
					name: /harness\.viability\.blocked/,
				}),
			).toBeTruthy();
			fireEvent.click(claude);
			expect(onChange).not.toHaveBeenCalled();
		});

		it.each([
			[
				"a window that is fine",
				{ status: "OK" } as AgentHarnessViability,
			],
			["a window nobody could determine", null],
		])("shows nothing and blocks nothing for %s", (_, result) => {
			harnesses.list = BOTH;
			viability.current = result;
			render(
				<HarnessSelect
					value="claude_code"
					modelId="model-1"
					onChange={() => {}}
				/>,
			);
			expect(screen.queryByRole("img")).toBeNull();
			for (const radio of screen.getAllByRole("radio")) {
				expect(radio.hasAttribute("disabled")).toBe(false);
			}
		});
	});
});
