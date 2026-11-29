import { useId } from "react";
import { useTranslation } from "@semoss/i18n";
import { useAgentHarnesses } from "@semoss/shared";
import {
	Label,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@semoss/ui/next";
import { AGENT_HARNESS_TYPE } from "@/stores/message/agent-harness";

/**
 * Offered if the backend cannot be reached, so a failed call degrades to the two
 * harnesses a deployment normally has instead of to an empty picker. The backend
 * validates `harnessType` on every run, so a stale entry fails loudly.
 */
const FALLBACK_HARNESSES = [
	{ name: "semoss", label: "SEMOSS native" },
	{ name: "claude_code", label: "Claude Code" },
] as const;

interface HarnessSelectProps {
	/** The room's harness, or empty for the default. */
	value?: string;
	/** True once the room has messages: a chat keeps the harness it started with. */
	disabled?: boolean;
	onChange: (harnessType: string) => void;
}

/**
 * Picks which agent loop runs an agent-mode chat (SEMOSS native, Claude Code, ...).
 *
 * The list comes from the backend's harness registry, so a harness a deployment
 * registers appears here without a UI change. Renders nothing when there is only
 * one harness to choose from.
 */
export function HarnessSelect({
	value,
	disabled,
	onChange,
}: HarnessSelectProps) {
	const { t } = useTranslation("room");
	const selectId = useId();
	const { harnesses } = useAgentHarnesses({ fallback: FALLBACK_HARNESSES });

	if (harnesses.length < 2) {
		return null;
	}

	const current = value || AGENT_HARNESS_TYPE;
	const label = harnesses.find((h) => h.name === current)?.label ?? current;

	return (
		<span className="inline-flex min-w-0" data-tour="tour-harness">
			<Label htmlFor={selectId} className="sr-only">
				{t("harness.label")} {label}
			</Label>
			<Select
				value={current}
				onValueChange={onChange}
				disabled={disabled}
			>
				<SelectTrigger
					id={selectId}
					className="hover:bg-accent h-8 w-auto max-w-40 gap-1 border-none bg-transparent px-2 text-[11px] shadow-none"
					title={disabled ? t("harness.lockedAfterStart") : undefined}
				>
					<SelectValue />
				</SelectTrigger>
				<SelectContent align="end">
					{harnesses.map((harness) => (
						<SelectItem key={harness.name} value={harness.name}>
							{harness.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</span>
	);
}
