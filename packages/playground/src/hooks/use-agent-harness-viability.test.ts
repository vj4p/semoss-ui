import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAgentHarnessViability } from "@/api/agent-harness";
import { useAgentHarnessViability } from "./use-agent-harness-viability";

vi.mock("@/api/agent-harness", () => ({
	getAgentHarnessViability: vi.fn(),
}));

const ask = vi.mocked(getAgentHarnessViability);

beforeEach(() => {
	ask.mockReset();
});

describe("useAgentHarnessViability", () => {
	it("returns what the server says for the model", async () => {
		ask.mockResolvedValue({ status: "WARN", effectiveWindow: 32000 });
		const { result } = renderHook(() => useAgentHarnessViability("m1"));
		await waitFor(() => expect(result.current?.status).toBe("WARN"));
		expect(ask).toHaveBeenCalledWith("m1");
	});

	it("asks nothing without a model, or when turned off", () => {
		renderHook(() => useAgentHarnessViability(undefined));
		renderHook(() => useAgentHarnessViability("m1", false));
		expect(ask).not.toHaveBeenCalled();
	});

	it("gives null when the call fails", async () => {
		ask.mockRejectedValue(new Error("no access"));
		const { result } = renderHook(() => useAgentHarnessViability("m1"));
		await waitFor(() => expect(ask).toHaveBeenCalled());
		expect(result.current).toBeNull();
	});

	it("gives null for a status the server could not decide", async () => {
		ask.mockResolvedValue({ status: "UNKNOWN" });
		const { result } = renderHook(() => useAgentHarnessViability("m1"));
		await waitFor(() => expect(ask).toHaveBeenCalled());
		expect(result.current).toBeNull();
	});

	it("drops the old answer when the model changes", async () => {
		ask.mockResolvedValueOnce({ status: "BLOCKED" });
		const { result, rerender } = renderHook(
			({ id }) => useAgentHarnessViability(id),
			{ initialProps: { id: "m1" } },
		);
		await waitFor(() => expect(result.current?.status).toBe("BLOCKED"));
		ask.mockResolvedValueOnce({ status: "OK" });
		rerender({ id: "m2" });
		await waitFor(() => expect(result.current?.status).toBe("OK"));
	});
});
