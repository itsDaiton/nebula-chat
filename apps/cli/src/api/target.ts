import type { ApiTarget } from '@cli/api/apiFetch';
import type { CliProfile } from '@cli/config/config';
import type { Context } from '@cli/context';
import { AuthError } from '@cli/errors';

/** A request to the profile's server, with a bearer token when there is one. */
export const targetFor = (ctx: Context, profile: CliProfile, token?: string): ApiTarget => ({
  baseUrl: profile.url,
  fetch: ctx.deps.fetch,
  headers: token === undefined ? {} : { Authorization: `Bearer ${token}` },
});

type ProfileTarget = { profile: CliProfile; target: ApiTarget };

/** Admin routes authenticate with the auth session token `nebula login` stored for the profile's server. */
export const adminTarget = async (ctx: Context): Promise<ProfileTarget> => {
  const profile = await ctx.profile();
  const token = await ctx.credentials.load(profile.url);
  if (token === undefined) {
    throw new AuthError(`Not logged in to profile '${profile.name}'. Run \`nebula login\`.`);
  }
  return { profile, target: targetFor(ctx, profile, token) };
};

/**
 * Operator routes authenticate with `NEBULA_OPERATOR_TOKEN`, read from the environment and never
 * stored. Checked before the profile, so a missing token is always the auth error it is.
 */
export const operatorTarget = async (ctx: Context): Promise<ProfileTarget> => {
  const token = ctx.deps.env.NEBULA_OPERATOR_TOKEN?.trim();
  if (!token) {
    throw new AuthError(
      "NEBULA_OPERATOR_TOKEN is not set. Export the deployment's operator token (its OPERATOR_TOKEN) to run operator commands.",
    );
  }
  const profile = await ctx.profile();
  return { profile, target: targetFor(ctx, profile, token) };
};
