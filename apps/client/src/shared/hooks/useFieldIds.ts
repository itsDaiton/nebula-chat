import { useId } from 'react';

/** The id and the aria wiring that tie a field to its error message; unique per mounted instance. */
export const useFieldIds = (hasError: boolean) => {
  const id = useId();
  const errorId = `${id}-error`;

  return {
    id,
    errorId,
    fieldProps: {
      id,
      'aria-invalid': hasError,
      'aria-errormessage': hasError ? errorId : undefined,
    },
  };
};
