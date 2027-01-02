import { useNavigate } from '@tanstack/react-router';
import { resources } from '@/resources';
import { Galaxy } from '@/shared/components/brand/Galaxy';
import { Button } from '@/shared/components/ui/button';

export const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="relative isolate flex h-dvh flex-col items-center justify-center-safe overflow-x-hidden overflow-y-auto bg-background px-4 pb-5 text-center">
      <Galaxy />
      <div className="star-clearing shrink-0 [--clearing:var(--canvas)] sm:px-20">
        <h1 className="text-2xl leading-[1.1] font-medium tracking-[-0.04em] sm:text-3xl">
          {resources.notFound.title}
        </h1>
        <p className="mt-2 mb-5.5 text-base text-muted-foreground">{resources.notFound.message}</p>
      </div>
      <Button onClick={() => void navigate({ to: '/' })}>{resources.notFound.action}</Button>
    </div>
  );
};
