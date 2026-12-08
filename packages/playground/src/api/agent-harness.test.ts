import { beforeEach, expect, test, vi } from "vitest";
import { runPixel } from "@semoss/sdk";
import { getAgentHarnessViability } from "./agent-harness";

vi.mock("@semoss/sdk", () => ({ runPixel: vi.fn() }));

const run = vi.mocked(runPixel);

beforeEach(() => {
	run.mockReset();
});

test("asks the backend about the model and returns its answer", async () => {
	run.mockResolvedValue({
		errors: [],
		insightId: "i",
		pixelReturn: [{ output: { status: "WARN", effectiveWindow: 32000 } }],
	} as never);

	await expect(getAgentHarnessViability("model-1")).resolves.toEqual({
		status: "WARN",
		effectiveWindow: 32000,
	});
	expect(run).toHaveBeenCalledWith(
		'GetAgentHarnessViability(model=["model-1"]);',
	);
});

test("quotes the model id so it cannot end the statement early", async () => {
	run.mockResolvedValue({
		errors: [],
		insightId: "i",
		pixelReturn: [{ output: { status: "OK" } }],
	} as never);

	await getAgentHarnessViability('a"]); Other(');

	expect(run).toHaveBeenCalledWith(
		'GetAgentHarnessViability(model=["a\\"]); Other("]);',
	);
});

test("rejects when the pixel reports errors", async () => {
	run.mockResolvedValue({
		errors: ["no access"],
		insightId: "i",
		pixelReturn: [],
	} as never);

	await expect(getAgentHarnessViability("model-1")).rejects.toThrow(
		"no access",
	);
});
