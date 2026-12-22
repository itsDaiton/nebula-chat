import { createFileRoute } from '@tanstack/react-router';

// An open Session; the `_chat` layout renders the page, whose own queries load it.
export const Route = createFileRoute('/_app/_chat/s/$id')();
