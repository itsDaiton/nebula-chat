export const focusComposer = () =>
  document.querySelector<HTMLTextAreaElement>('[data-slot="prompt-input-textarea"]')?.focus();
