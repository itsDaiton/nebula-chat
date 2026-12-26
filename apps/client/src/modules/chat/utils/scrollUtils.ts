export const scrollToBottom = (
  ref: React.RefObject<HTMLDivElement | null>,
  behavior: ScrollBehavior,
) => {
  ref.current?.scrollIntoView({ behavior });
};
