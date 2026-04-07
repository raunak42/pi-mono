import { getDocsPath } from "../config.js";

export type PromptAuthErrorReason = "missing_auth" | "reauth_required";

export class PromptAuthError extends Error {
	readonly provider: string;
	readonly reason: PromptAuthErrorReason;

	constructor(provider: string, reason: PromptAuthErrorReason, message: string) {
		super(message);
		this.name = "PromptAuthError";
		this.provider = provider;
		this.reason = reason;
		Object.setPrototypeOf(this, new.target.prototype);
	}
}

export function createReauthenticationRequiredError(provider: string): PromptAuthError {
	return new PromptAuthError(
		provider,
		"reauth_required",
		`Authentication failed for "${provider}". ` +
			`Credentials may have expired or network is unavailable. ` +
			`Run '/login ${provider}' to re-authenticate.`,
	);
}

export function createMissingAuthError(provider: string): PromptAuthError {
	return new PromptAuthError(
		provider,
		"missing_auth",
		`No API key found for ${provider}.\n\n` +
			`Use /login or set an API key environment variable. See ${getDocsPath()}/providers.md`,
	);
}

export function isPromptAuthError(error: unknown): error is PromptAuthError {
	return error instanceof PromptAuthError;
}
