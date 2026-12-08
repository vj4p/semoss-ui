import { CheckIcon, XCircleIcon } from "lucide-react";
import { useTranslation } from "@semoss/i18n";
import { Spinner } from "@semoss/ui/next";
import type { PixelMessageCompactionPart } from "@/types";

interface ResponseMessageCompactionProps {
	part: PixelMessageCompactionPart;
}

/**
 * One line saying a harness run is compacting its context, then how that went.
 * It is a status note, not a card: nothing opens from it, and it has no
 * persisted state, so it is gone after a reload.
 */
export const ResponseMessageCompaction: React.FC<
	ResponseMessageCompactionProps
> = ({ part }) => {
	const { t } = useTranslation("tool");
	const { status, preTokens, postTokens } = part.compaction;

	let text: string;
	let icon: React.ReactNode;
	if (status === "RUNNING") {
		text = t("compaction.running");
		icon = <Spinner />;
	} else if (status === "FAILED") {
		text = t("compaction.failed");
		icon = <XCircleIcon className="size-4" />;
	} else {
		text =
			typeof preTokens === "number" && typeof postTokens === "number"
				? t("compaction.completedTokens", {
						before: preTokens.toLocaleString(),
						after: postTokens.toLocaleString(),
					})
				: t("compaction.completed");
		icon = <CheckIcon className="size-4" />;
	}

	return (
		<div className="text-muted-foreground flex items-center gap-2 text-sm">
			{icon}
			<span>{text}</span>
		</div>
	);
};
