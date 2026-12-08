import { runPixel } from "@semoss/sdk";

/**
 * How well a model's context window suits the Claude Code harness, as
 * `GetAgentHarnessViability` reports it.
 *
 * - `OK`: the window is comfortable.
 * - `WARN`: it works, but Claude Code compacts often.
 * - `BLOCKED`: too small to run it.
 * - `UNKNOWN`: the window could not be determined, so nothing is claimed.
 */
export interface AgentHarnessViability {
	status: "UNKNOWN" | "OK" | "WARN" | "BLOCKED";
	/** The window the harness would really work against, in tokens. */
	effectiveWindow?: number;
	/** Below this, the harness is blocked. */
	minimumWindow?: number;
	/** At and above this, the harness is comfortable. */
	recommendedWindow?: number;
}

/**
 * Ask the backend whether a model can run the Claude Code harness. The check
 * lives on the server because the usable window depends on how the model is
 * served, which only the server knows.
 *
 * @param modelId - the model engine's id
 * @return the model's viability for Claude Code
 * @throws when the pixel fails, e.g. the model is not visible to the user
 */
export const getAgentHarnessViability = async (
	modelId: string,
): Promise<AgentHarnessViability> => {
	const response = await runPixel<[AgentHarnessViability]>(
		`GetAgentHarnessViability(model=[${JSON.stringify(modelId)}]);`,
	);
	if (response.errors.length > 0) {
		throw new Error(response.errors.join(""));
	}
	return response.pixelReturn[0].output;
};
