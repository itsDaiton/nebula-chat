---
paths:
  - 'apps/client/src/modules/auth/**'
  - 'apps/client/src/**/*Form*.tsx'
---

# Forms

Forms use [react-hook-form](https://react-hook-form.com) with a [zod](https://zod.dev) schema through
`zodResolver`. `AuthForm` in `modules/auth/components/` is the reference: sign-in, sign-up, forgot and
reset, change password and delete account are one component fed its configs (`auth/utils/authForms.ts`; the Settings ones in `settings/utils/settingsForms.ts`), not copies —
variants of a form differ by config. A config with a `successMessage` replaces the form with it once
submitted; one without clears its fields and calls `onSuccess` (the change-password form stays on `/settings`
and toasts). `header` trims the form's own heading where the page already labels it: `description` under a
dialog's title, `none` inside a labelled settings row or where the field's own label asks for it (delete account).

- **The schema is the source of truth.** It lives in the owning module's `utils/` (`authSchemas.ts`), its
  messages come from `resources.ts`, and the form's value type is `z.infer<typeof schema>` in
  `types/types.ts` — never a hand-written duplicate.
- `useForm({ resolver: zodResolver(schema), mode: 'onTouched' })`: a field validates on first blur, then
  on every change, so an error clears as soon as it is fixed. Set `noValidate` on the `<form>` so the
  browser's own bubbles never pre-empt the schema.
- **A field checked against another** (a confirmation, new ≠ current) sets `comparedWith` in its field
  config, so it re-validates once touched as that other field changes; the rule itself is an object
  refinement in the schema (`compareFields` in `authSchemas.ts`), which zod otherwise skips while any field
  is invalid.
- **Errors render under their field.** Wrap each input in `Field` (`data-invalid={…}`) with its message in
  shadcn's `FieldError`, wired by `useFieldIds(hasError)` (`shared/hooks/useFieldIds.ts`: a unique `id`, `errorId` and
  the `aria-invalid` / `aria-errormessage` props to spread on the input; never a hard-coded DOM id), so tests assert
  with `toHaveAccessibleErrorMessage`. An inline failure that is not a field's (a request error under a row) is
  also a `FieldError` (auth forms wrap it in `AuthFieldError`, which adds the icon), never a hand-written `<p role="alert" className="text-destructive">`.
- **Server failures go through `setServerError`** (`shared/utils/setServerError.ts`): a failure that names a field
  the form has goes under it, anything else to `root.server`, rendered as a `FormAlert` above the fields. Flag that
  mutation `meta: { inlineError: true }` so it is not toasted too.
- **A one-time code is `TotpInput`** (`shared/components/form/`, `size="large"` for the sign-in card); its length is
  `TOTP_CODE_LENGTH` (`shared/config/totp.ts`), also the schema's.
- **Password masking resets itself.** A password `AuthFormField` masks the fields again when it unmounts; callers
  never call `hidePassword()` before a link or a swap, only a form that stays after success does.
- **A sign-in can stop short of a session.** `onSuccess` receives better-auth's result and `onError` the
  `AuthRequestError`; `utils/authOutcome.ts` reads either as an outcome (2FA challenge, Pending deletion,
  banned), and `AuthPage` swaps the form for it through `useAuthPageStore`. The 2FA code form
  (`TwoFactorCodeForm`) is its own react-hook-form form: an OTP input and a checkbox don't fit `AuthForm`'s configs.
- Field values belong to react-hook-form — never mirror them into a Zustand store (the 2FA setup code is a
  `setupCodeSchema` form; `useTwoFactorSetupStore` holds only the step). UI state around a form
  (e.g. password masking) is still a Zustand store.
