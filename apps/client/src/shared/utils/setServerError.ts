import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

/** Puts a failed request's message under its field when the form has it, else in the form's alert. */
export const setServerError = <Values extends FieldValues>(
  setError: UseFormSetError<Values>,
  fieldNames: readonly Path<Values>[],
  target: string | undefined,
  message: string,
) => {
  const field = fieldNames.find((name) => name === target);
  setError(field ?? 'root.server', { message });
};
