import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
	type AgentRunItem,
	type AgentRunItemEvent,
	type AgentRunSnapshot,
	type AgentRunSubscription,
	AgentStore,
} from "@semoss/sdk";
import { runPixel } from "@semoss/sdk/react";
import type { ThemeMap } from "@semoss/shared";
import { RoomStore } from "../room/room.store";
import {
	harnessTypeForRun,
	reconnectAgentRun,
	usesClaudeCodeHarness,
} from "./agent-harness";
import { ResponseMessageStore } from "./response-message.store";

vi.mock("@semoss/sdk/react", () => ({
	console: vi.fn(),
	getPixelAsyncResult: vi.fn(),
	runPixel: vi.fn(),
	runPixelAsync: vi.fn(),
	uploadInsight: vi.fn(),
}));

vi.mock("@/features/connectors/connector-tools", async (importOriginal) => ({
	...(await importOriginal<
		typeof import("@/features/connectors/connector-tools")
	>()),
	readUserConnectorTools: vi.fn().mockResolvedValue(null),
}));

const SPEND_LIMIT =
	"Your project has reached its configured enforced spend limit.";

/** Every room pixel succeeds with one output per statement. */
const pixelsSucceed = (outputs: unknown[]) =>
	vi.mocked(runPixel).mockResolvedValue({
		errors: [],
		insightId: "insight-test",
		pixelReturn: outputs.map((output) => ({
			output,
			isMeta: false,
			operationType: [],
			pixelExpression: "",
			pixelId: "",
			timeToRun: 0,
		})),
	});

/** An agent room with a model, ready to send a message. */
const createAgentRoom = async () => {
	const room = new RoomStore({
		theme: {} as ThemeMap["playground"],
		roomId: "agent-test",
		insightId: "insight-test",
		panelComponents: {},
	});
	pixelsSucceed([[], {}]);
	await room.initialize({ isNew: true });
	room.setModel({
		engine_id: "model-test",
		engine_name: "Model",
		engine_type: "MODEL",
	});
	room.setMode("agent");
	pixelsSucceed([true]);
	return room;
};

/** Every watched run settles at once with `snapshot`. */
const runsSettleWith = (snapshot: AgentRunSnapshot) =>
	vi
		.spyOn(AgentStore.prototype, "watch")
		.mockImplementation((handlers): AgentRunSubscription => {
			handlers.onReconcile(snapshot);
			return {
				stop: vi.fn(),
				getItems: () => ({ itemsById: {}, itemOrder: [] }),
				pokeNow: vi.fn(),
				done: Promise.resolve(snapshot),
			};
		});

const failedRun = (runId: string): AgentRunSnapshot => ({
	runId,
	roomId: "agent-test",
	status: "FAILED",
	errorMessage: SPEND_LIMIT,
	pendingActions: [],
});

beforeEach(() => {
	vi.clearAllMocks();
});

afterEach(() => {
	vi.restoreAllMocks();
});

test("a failed run shows its error on the room", async () => {
	const room = await createAgentRoom();
	vi.spyOn(AgentStore, "start").mockResolvedValue(
		new AgentStore("agent-test", "insight-test", "run-1"),
	);
	runsSettleWith(failedRun("run-1"));

	await expect(room.askMessage("Plan my week")).rejects.toThrow(SPEND_LIMIT);

	expect(room.error?.message).toBe(SPEND_LIMIT);
	expect(room.isLoading).toBe(false);
});

test("a run that cannot start shows its error on the room", async () => {
	const room = await createAgentRoom();
	vi.spyOn(AgentStore, "start").mockRejectedValue(
		new Error("RunAgent failed"),
	);

	await expect(room.askMessage("Plan my week")).rejects.toThrow(
		"RunAgent failed",
	);

	expect(room.error?.message).toBe("RunAgent failed");
});

test("a run that fails after a reload shows its error on the room", async () => {
	const room = await createAgentRoom();
	runsSettleWith(failedRun("run-2"));
	vi.spyOn(console, "error").mockImplementation(() => undefined);
	const response = new ResponseMessageStore(room, {
		io: "OUTPUT",
		messageId: "response-1",
		visible: true,
		platform_generated: true,
		modelId: "model-test",
		modelType: "",
		dateCreated: "",
		parts: [],
		tokens: 0,
		agentRun: { runId: "run-2" },
		ornaments: {},
		pruneToolsAbove: false,
	});

	reconnectAgentRun(response);

	await vi.waitFor(() => expect(room.error?.message).toBe(SPEND_LIMIT));
	expect(room.isLoading).toBe(false);
});

test("a run starts with the harness picked for the room", () => {
	expect(harnessTypeForRun({ harnessType: "claude_code" })).toBe(
		"claude_code",
	);
	expect(harnessTypeForRun({ harnessType: "semoss" })).toBe("semoss");
});

test("a run sends no harness when none was picked", () => {
	expect(harnessTypeForRun({})).toBeUndefined();
	expect(harnessTypeForRun({ harnessType: "" })).toBeUndefined();
});

test("a saved agent keeps its own harness, so the room's pick is not sent", () => {
	expect(
		harnessTypeForRun({
			harnessType: "semoss",
			workspace: { workspace_id: "app-builder" },
		}),
	).toBeUndefined();
});

const completedSnapshot = (runId: string): AgentRunSnapshot => ({
	runId,
	roomId: "agent-test",
	status: "COMPLETED",
	pendingActions: [],
});

const itemEvent = (
	sequence: number,
	type: "item.started" | "item.completed",
	item: AgentRunItem,
): AgentRunItemEvent => ({
	version: 1,
	eventId: `evt-${sequence}`,
	sequence,
	runId: "run-1",
	timestamp: "2026-01-01T00:00:00Z",
	type,
	item,
});

/**
 * Every watched run delivers `events` one at a time, then settles with
 * `snapshot`. `afterEach` is called after each event so a test can look at
 * the room between them.
 */
const runsDeliver = (
	events: AgentRunItemEvent[],
	snapshot: AgentRunSnapshot,
	afterEach: (index: number) => void = () => undefined,
) =>
	vi
		.spyOn(AgentStore.prototype, "watch")
		.mockImplementation((handlers): AgentRunSubscription => {
			events.forEach((event, index) => {
				handlers.onEvent(event, { itemsById: {}, itemOrder: [] });
				afterEach(index);
			});
			handlers.onReconcile(snapshot);
			return {
				stop: vi.fn(),
				getItems: () => ({ itemsById: {}, itemOrder: [] }),
				pokeNow: vi.fn(),
				done: Promise.resolve(snapshot),
			};
		});

/** The compaction parts on the response being streamed (the room's tail). */
const liveCompactionParts = (room: RoomStore) =>
	((room.tail as ResponseMessageStore).parts ?? []).filter(
		(part) => part.type === "COMPACTION",
	);

const startRun = async () => {
	const room = await createAgentRoom();
	vi.spyOn(AgentStore, "start").mockResolvedValue(
		new AgentStore("agent-test", "insight-test", "run-1"),
	);
	return room;
};

test("a context report moves the usage ring to the run's real context", async () => {
	const room = await startRun();
	runsDeliver(
		[
			itemEvent(1, "item.completed", {
				id: "run-1:context",
				kind: "context_usage",
				totalTokens: 2000,
				lastInputTokens: 5000,
				maxTokens: 32000,
			}),
			itemEvent(2, "item.completed", {
				id: "run-1:context",
				kind: "context_usage",
				lastInputTokens: 9000,
				maxTokens: 32000,
			}),
		],
		completedSnapshot("run-1"),
	);

	await room.askMessage("hello");

	expect(room.agentContextUsage).toEqual({ used: 9000, max: 32000 });
	expect(room.tokensUsed).toBe(9000);
});

test("a context report without a size changes nothing", async () => {
	const room = await startRun();
	runsDeliver(
		[
			itemEvent(1, "item.completed", {
				id: "run-1:context",
				kind: "context_usage",
				maxTokens: 32000,
			}),
		],
		completedSnapshot("run-1"),
	);

	await room.askMessage("hello");

	expect(room.agentContextUsage).toBeNull();
});

test("a compaction shows while it runs and then its result", async () => {
	const room = await startRun();
	const seen: unknown[] = [];
	const compactionParts = () => liveCompactionParts(room);
	runsDeliver(
		[
			itemEvent(1, "item.started", {
				id: "run-1:compact:1",
				kind: "compaction",
				status: "RUNNING",
				trigger: "manual",
			}),
			itemEvent(2, "item.completed", {
				id: "run-1:compact:1",
				kind: "compaction",
				status: "COMPLETED",
				trigger: "manual",
				preTokens: 18000,
				postTokens: 3000,
			}),
		],
		completedSnapshot("run-1"),
		() => seen.push(JSON.parse(JSON.stringify(compactionParts()))),
	);

	await room.askMessage("/compact");

	expect(seen[0]).toEqual([
		{
			type: "COMPACTION",
			compaction: { id: "run-1:compact:1", status: "RUNNING" },
		},
	]);
	expect(seen[1]).toEqual([
		{
			type: "COMPACTION",
			compaction: {
				id: "run-1:compact:1",
				status: "COMPLETED",
				preTokens: 18000,
				postTokens: 3000,
			},
		},
	]);
	// one part, changed in place, and the ring drops to the new size
	expect(room.agentContextUsage).toEqual({ used: 3000, max: undefined });
});

test("a failed compaction shows the failure and leaves the ring alone", async () => {
	const room = await startRun();
	const seen: unknown[] = [];
	runsDeliver(
		[
			itemEvent(1, "item.started", {
				id: "run-1:compact:1",
				kind: "compaction",
				status: "RUNNING",
			}),
			itemEvent(2, "item.completed", {
				id: "run-1:compact:1",
				kind: "compaction",
				status: "FAILED",
			}),
		],
		completedSnapshot("run-1"),
		(index) => {
			const parts = liveCompactionParts(room);
			// one part throughout, changed in place
			expect(parts).toHaveLength(1);
			if (index === 1) {
				seen.push(parts[0]);
			}
		},
	);

	await room.askMessage("/compact");

	expect(seen).toHaveLength(1);
	expect(seen[0]).toMatchObject({ compaction: { status: "FAILED" } });
	expect(room.agentContextUsage).toBeNull();
});

test("an item kind this client does not know is ignored", async () => {
	const room = await startRun();
	runsDeliver(
		[
			itemEvent(1, "item.started", {
				id: "x",
				kind: "from_the_future",
			} as unknown as AgentRunItem),
			itemEvent(2, "item.completed", {
				id: "x",
				kind: "from_the_future",
			} as unknown as AgentRunItem),
		],
		completedSnapshot("run-1"),
	);

	await expect(room.askMessage("hello")).resolves.not.toThrow();
	expect(room.agentContextUsage).toBeNull();
	expect(room.error).toBeNull();
});

test("only a room on the Claude Code harness counts as Claude Code", () => {
	const options = (harnessType?: string, workspace?: unknown) => ({
		harnessType,
		workspace,
	});
	expect(
		usesClaudeCodeHarness({
			mode: "agent",
			options: options("claude_code"),
		}),
	).toBe(true);
	expect(
		usesClaudeCodeHarness({ mode: "agent", options: options("semoss") }),
	).toBe(false);
	expect(usesClaudeCodeHarness({ mode: "agent", options: options() })).toBe(
		false,
	);
	// a chat-mode room has no harness, whatever was picked before
	expect(
		usesClaudeCodeHarness({
			mode: "chat",
			options: options("claude_code"),
		}),
	).toBe(false);
	// a saved agent carries its own harness
	expect(
		usesClaudeCodeHarness({
			mode: "agent",
			options: options("claude_code", { workspace_id: "a" }),
		}),
	).toBe(false);
});
