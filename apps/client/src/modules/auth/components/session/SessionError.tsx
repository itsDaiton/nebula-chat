import { TriangleAlertIcon } from 'lucide-react';
import { resources } from '@/resources';
import { StateMessage } from '@/shared/components/states/StateMessage';
import { Button } from '@/shared/components/ui/button';

const { sessionFailed: text } = resources.auth;

export const SessionError = () => (
  <div className="flex h-dvh bg-background text-foreground">
    <StateMessage
      role="alert"
      icon={TriangleAlertIcon}
      title={text.title}
      description={text.hint}
      action={
        <Button variant="secondary" onClick={() => window.location.reload()}>
          {text.refresh}
        </Button>
      }
    />
  </div>
);
