/** Whether the browser is about to act on the whole thread: find in page, select all, or a jump to the top. */
export const needsWholeThread = ({ key, ctrlKey, metaKey, target }: KeyboardEvent) => {
  const chord = ctrlKey || metaKey ? key.toLowerCase() : null;
  if (chord === 'f') return true;
  // In a text field these move the caret or select its own text.
  if (target instanceof Element && target.matches('input, textarea')) return false;
  return key === 'Home' || chord === 'a' || (metaKey && key === 'ArrowUp');
};
