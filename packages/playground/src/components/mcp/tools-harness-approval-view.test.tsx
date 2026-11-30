import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { ToolStore } from "@/stores/tool/tool.store";
import { isHarnessNativeAction } from "@/utility/mcp-utils";
import { ToolsHarnessApprovalView } from "./tools-harness-approval-view";

const mocks = vi.hoisted(() => ({
	decide: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/stores/message/agent-harness", () => ({
	decideAgentToolAction: mocks.decide,
}));

const toolWith = (toolArgs: unknown, pending = true) =>
	({
		displayName: "Bash",
		pendingAction: pending
			? { toolArgs, toolMeta: { SMSS_HARNESS_NATIVE: true } }
			: null,
	}) as unknown as ToolStore;

beforeEach(() => mocks.decide.mockClear());
afterEach(cleanup);

test("shows the command that will run and approves it as called", () => {
	const tool = toolWith({ command: "echo hi > a.txt" });
	render(<ToolsHarnessApprovalView tool={tool} />);
	expect(screen.getByText("echo hi > a.txt")).toBeTruthy();
	fireEvent.click(screen.getByRole("button", { name: /approve$/i }));
	expect(mocks.decide).toHaveBeenCalledWith(tool, "submit", undefined);
});

test("reject sends the reject decision and nothing else", () => {
	const tool = toolWith({ command: "rm -rf x" });
	render(<ToolsHarnessApprovalView tool={tool} />);
	fireEvent.click(screen.getByRole("button", { name: /reject$/i }));
	expect(mocks.decide).toHaveBeenCalledWith(tool, "reject", undefined);
});

test("a file call shows its target path", () => {
	render(
		<ToolsHarnessApprovalView
			tool={toolWith({ file_path: "/room/x.md" })}
		/>,
	);
	expect(screen.getByText("/room/x.md")).toBeTruthy();
});

test("a decided call has nothing left to approve", () => {
	render(<ToolsHarnessApprovalView tool={toolWith({}, false)} />);
	expect(screen.queryByRole("button", { name: /approve$/i })).toBeNull();
});

test("only harness-run calls are treated as native", () => {
	expect(
		isHarnessNativeAction({ toolMeta: { SMSS_HARNESS_NATIVE: true } }),
	).toBe(true);
	expect(
		isHarnessNativeAction({ toolMeta: { SMSS_MCP_EXECUTION: "ask" } }),
	).toBe(false);
	expect(isHarnessNativeAction(null)).toBe(false);
});
