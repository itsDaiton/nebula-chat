import { Link } from '@tanstack/react-router';
import { ArrowLeftIcon } from 'lucide-react';
import { resources } from '@/resources';
import { buttonVariants } from '@/shared/components/ui/button';

export const BackToSignIn = () => (
  <Link
    to="/auth"
    className={buttonVariants({ variant: 'ghost', className: 'text-muted-foreground' })}
  >
    <ArrowLeftIcon />
    {resources.auth.page.backToSignIn}
  </Link>
);
