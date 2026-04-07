import { describe, expect, test, vi } from "vitest";
import {
	createMissingAuthError,
	createReauthenticationRequiredError,
	isPromptAuthError,
} from "../src/core/prompt-auth-error.js";
import {
	processStartupPrompts,
	replayStartupPrompts,
	type StartupPrompt,
} from "../src/modes/interactive/startup-prompt-retry.js";

describe("startup prompt retry", () => {
	test("queues startup prompts after a missing-auth failure and replays them after login", async () => {
		const prompts: StartupPrompt<string[]>[] = [
			{ text: "first prompt", images: ["first.png"] },
			{ text: "second prompt" },
		];

		const authError = createMissingAuthError("anthropic");
		const sendPrompt = vi
			.fn<(prompt: StartupPrompt<string[]>) => Promise<void>>()
			.mockRejectedValueOnce(authError)
			.mockResolvedValueOnce(undefined)
			.mockResolvedValueOnce(undefined);
		const onError = vi.fn();

		const pendingPrompts = await processStartupPrompts(prompts, {
			sendPrompt,
			onError,
			isAuthError: isPromptAuthError,
		});

		expect(sendPrompt).toHaveBeenCalledTimes(1);
		expect(sendPrompt).toHaveBeenCalledWith({ text: "first prompt", images: ["first.png"] });
		expect(onError).toHaveBeenCalledWith(authError.message);
		expect(pendingPrompts).toEqual(prompts);

		const remainingPrompts = await replayStartupPrompts(pendingPrompts, {
			sendPrompt,
			onError,
		});

		expect(sendPrompt).toHaveBeenCalledTimes(3);
		expect(sendPrompt).toHaveBeenNthCalledWith(2, { text: "first prompt", images: ["first.png"] });
		expect(sendPrompt).toHaveBeenNthCalledWith(3, { text: "second prompt" });
		expect(remainingPrompts).toEqual([]);
	});

	test("queues startup prompts for reauthentication-required failures", async () => {
		const prompts: StartupPrompt[] = [{ text: "first prompt" }, { text: "second prompt" }];
		const authError = createReauthenticationRequiredError("anthropic");
		const sendPrompt = vi.fn<(prompt: StartupPrompt) => Promise<void>>().mockRejectedValueOnce(authError);
		const onError = vi.fn();

		const pendingPrompts = await processStartupPrompts(prompts, {
			sendPrompt,
			onError,
			isAuthError: isPromptAuthError,
		});

		expect(pendingPrompts).toEqual(prompts);
		expect(onError).toHaveBeenCalledWith(authError.message);
	});

	test("does not queue startup prompts for non-auth failures", async () => {
		const prompts: StartupPrompt<string[]>[] = [{ text: "first prompt" }, { text: "second prompt" }];
		const sendPrompt = vi
			.fn<(prompt: StartupPrompt<string[]>) => Promise<void>>()
			.mockRejectedValueOnce(new Error("Boom"))
			.mockResolvedValueOnce(undefined);
		const onError = vi.fn();

		const pendingPrompts = await processStartupPrompts(prompts, {
			sendPrompt,
			onError,
			isAuthError: isPromptAuthError,
		});

		expect(sendPrompt).toHaveBeenCalledTimes(2);
		expect(sendPrompt).toHaveBeenNthCalledWith(1, { text: "first prompt" });
		expect(sendPrompt).toHaveBeenNthCalledWith(2, { text: "second prompt" });
		expect(onError).toHaveBeenCalledWith("Boom");
		expect(pendingPrompts).toEqual([]);
	});
});
