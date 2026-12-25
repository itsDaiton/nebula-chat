import { Link } from '@tanstack/react-router';
import { resources } from '@/resources';

/** The way out of a card, as its last line. */
export const BackToSignIn = () => (
  <p className="mt-4 text-center text-sm max-sm:mt-1 max-sm:-mb-3">
    <Link
      to="/auth"
      className="inline-flex items-center rounded-sm text-muted-foreground hover:text-foreground max-sm:min-h-11"
    >
      {resources.auth.page.backToSignIn}
    </Link>
  </p>
);
