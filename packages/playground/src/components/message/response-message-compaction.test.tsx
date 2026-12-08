import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { PixelMessageCompactionPart } from "@/types";
import { ResponseMessageCompaction } from "./response-message-compaction";

vi.mock("@semoss/i18n", () => ({
	useTranslation: () => ({
		t: (key: string, values?: Record<string, string>) =>
			values ? `${key} ${JSON.stringify(values)}` : key,
	}),
}));

afterEach(cleanup);

const part = (
	compaction: Partial<PixelMessageCompactionPart["compaction"]>,
): PixelMessageCompactionPart => ({
	type: "COMPACTION",
	compaction: { id: "c1", status: "RUNNING", ...compaction },
});

test("says it is compacting while the compaction runs", () => {
	const { container } = render(<ResponseMessageCompaction part={part({})} />);
	expect(container.textContent).toBe("compaction.running");
});

test("reports the sizes before and after a finished compaction", () => {
	const { container } = render(
		<ResponseMessageCompaction
			part={part({
				status: "COMPLETED",
				preTokens: 18000,
				postTokens: 3000,
			})}
		/>,
	);
	const text = container.textContent;
	expect(text).toContain("compaction.completedTokens");
	expect(text).toContain(`"before":"${(18000).toLocaleString()}"`);
	expect(text).toContain(`"after":"${(3000).toLocaleString()}"`);
});

test("still says it finished when the sizes are not known", () => {
	const { container } = render(
		<ResponseMessageCompaction part={part({ status: "COMPLETED" })} />,
	);
	expect(container.textContent).toBe("compaction.completed");
});

test("says so when the compaction failed", () => {
	const { container } = render(
		<ResponseMessageCompaction part={part({ status: "FAILED" })} />,
	);
	expect(container.textContent).toBe("compaction.failed");
});
