import { TriangleAlertIcon } from "lucide-react";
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
	ToggleGroup,
	ToggleGroupItem,
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@semoss/ui/next";
import { useAgentHarnessViability } from "@/hooks/use-agent-harness-viability";
import {
	AGENT_HARNESS_TYPE,
	CLAUDE_CODE_HARNESS_TYPE,
} from "@/stores/message/agent-harness";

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
	/**
	 * The model the chat runs, so Claude Code can be checked against its context
	 * window. Without one, nothing is checked.
	 */
	modelId?: string;
	onChange: (harnessType: string) => void;
}

/** Up to this many harnesses show as a toggle; more than this fall back to a dropdown. */
const MAX_TOGGLE_HARNESSES = 3;

/**
 * Picks which agent loop runs an agent-mode chat (SEMOSS native, Claude Code, ...).
 * Two or three harnesses show as a toggle so the choice is always in view; more
 * than that become a dropdown.
 *
 * The list comes from the backend's harness registry, so a harness a deployment
 * registers appears here without a UI change. Renders nothing when there is only
 * one harness to choose from.
 *
 * Claude Code is checked against the model's context window: a small one gets a
 * warning once Claude Code is picked, and one too small to run it disables the
 * item. The check is advisory, so a model it cannot judge changes nothing.
 */
export function HarnessSelect({
	value,
	disabled,
	modelId,
	onChange,
}: HarnessSelectProps) {
	const { t } = useTranslation("room");
	const selectId = useId();
	const { harnesses } = useAgentHarnesses({ fallback: FALLBACK_HARNESSES });
	const viability = useAgentHarnessViability(
		modelId,
		harnesses.some((h) => h.name === CLAUDE_CODE_HARNESS_TYPE),
	);

	if (harnesses.length < 2) {
		return null;
	}

	const current = value || AGENT_HARNESS_TYPE;
	const label = harnesses.find((h) => h.name === current)?.label ?? current;

	const claudeCodeBlocked = viability?.status === "BLOCKED";
	const numbers = {
		window: (viability?.effectiveWindow ?? 0).toLocaleString(),
		minimum: (viability?.minimumWindow ?? 0).toLocaleString(),
		recommended: (viability?.recommendedWindow ?? 0).toLocaleString(),
	};
	// a warning matters once Claude Code is the pick; a block explains why the
	// item is disabled, so it shows whichever harness is picked
	const note = claudeCodeBlocked
		? t("harness.viability.blocked", numbers)
		: viability?.status === "WARN" && current === CLAUDE_CODE_HARNESS_TYPE
			? t("harness.viability.warn", numbers)
			: null;
	const isHarnessDisabled = (name: string) =>
		name === CLAUDE_CODE_HARNESS_TYPE && claudeCodeBlocked;
	const noteIcon = note ? (
		<Tooltip>
			<TooltipTrigger asChild>
				<span
					role="img"
					aria-label={note}
					className="text-warning inline-flex h-8 items-center px-1"
				>
					<TriangleAlertIcon className="size-4" aria-hidden />
				</span>
			</TooltipTrigger>
			<TooltipContent className="max-w-64">{note}</TooltipContent>
		</Tooltip>
	) : null;

	if (harnesses.length <= MAX_TOGGLE_HARNESSES) {
		return (
			<span
				className="inline-flex min-w-0 items-center"
				data-tour="tour-harness"
				title={disabled ? t("harness.lockedAfterStart") : undefined}
			>
				<ToggleGroup
					type="single"
					variant="outline"
					size="sm"
					value={current}
					disabled={disabled}
					aria-label={t("harness.label")}
					// a click on the active item reports "", which would clear the choice
					onValueChange={(next) => next && onChange(next)}
					className="h-8"
				>
					{harnesses.map((harness) => (
						<ToggleGroupItem
							key={harness.name}
							value={harness.name}
							disabled={isHarnessDisabled(harness.name)}
							className="h-8 px-2 text-[11px]"
						>
							{harness.label}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
				{noteIcon}
			</span>
		);
	}

	return (
		<span
			className="inline-flex min-w-0 items-center"
			data-tour="tour-harness"
		>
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
						<SelectItem
							key={harness.name}
							value={harness.name}
							disabled={isHarnessDisabled(harness.name)}
						>
							{harness.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			{noteIcon}
		</span>
	);
}
