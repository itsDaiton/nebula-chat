/** The secret inside a `otpauth://` URI, grouped in fours the way an app asks for it. */
export const manualKey = (totpURI: string) =>
  (new URL(totpURI).searchParams.get('secret') ?? '').replace(/(.{4})(?=.)/g, '$1 ');
