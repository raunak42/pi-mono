export type StartupPrompt<TImages = undefined> = {
	text: string;
	images?: TImages;
};

export async function processStartupPrompts<TImages>(
	prompts: StartupPrompt<TImages>[],
	options: {
		sendPrompt: (prompt: StartupPrompt<TImages>) => Promise<void>;
		onError: (errorMessage: string) => void;
		isAuthError: (error: unknown) => boolean;
	},
): Promise<StartupPrompt<TImages>[]> {
	for (const [index, prompt] of prompts.entries()) {
		try {
			await options.sendPrompt(prompt);
		} catch (error: unknown) {
			const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
			options.onError(errorMessage);
			if (options.isAuthError(error)) {
				return prompts.slice(index);
			}
		}
	}

	return [];
}

export async function replayStartupPrompts<TImages>(
	prompts: StartupPrompt<TImages>[],
	options: {
		sendPrompt: (prompt: StartupPrompt<TImages>) => Promise<void>;
		onError: (errorMessage: string) => void;
	},
): Promise<StartupPrompt<TImages>[]> {
	for (const [index, prompt] of prompts.entries()) {
		try {
			await options.sendPrompt(prompt);
		} catch (error: unknown) {
			const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
			options.onError(errorMessage);
			return prompts.slice(index);
		}
	}

	return [];
}
