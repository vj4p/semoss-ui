import { useEffect, useState } from "react";
import {
	type AgentHarnessViability,
	getAgentHarnessViability,
} from "@/api/agent-harness";

/**
 * How well a model suits the Claude Code harness, or null while that is not
 * known.
 *
 * Advisory, so every way of not knowing (no model yet, a failed call, a
 * status the server could not decide) gives null and nothing is shown or
 * blocked. A harness the server would really refuse still fails loudly when
 * the run starts.
 *
 * @param modelId - the model engine's id; nothing is asked without one
 * @param enabled - false to skip the call, e.g. when Claude Code is not offered
 */
export const useAgentHarnessViability = (
	modelId: string | undefined,
	enabled = true,
): AgentHarnessViability | null => {
	const [viability, setViability] = useState<AgentHarnessViability | null>(
		null,
	);

	useEffect(() => {
		setViability(null);
		if (!modelId || !enabled) {
			return;
		}
		let cancelled = false;
		(async () => {
			try {
				const result = await getAgentHarnessViability(modelId);
				if (!cancelled && result.status !== "UNKNOWN") {
					setViability(result);
				}
			} catch {
				// advisory: no answer means no warning
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [modelId, enabled]);

	return viability;
};
