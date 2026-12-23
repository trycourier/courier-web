'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

/**
 * Shown instead of signing in when an internal environment has no URLs. Its URLs
 * would fall back to production, and its API key must not be sent there.
 */
export function EnvironmentUnavailable({
  environment,
  onUseProduction,
}: {
  environment: string;
  onUseProduction: () => void;
}) {
  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <Alert variant="destructive" className="max-w-md">
        <AlertDescription>
          The &quot;{environment}&quot; environment isn&apos;t available. Its URLs failed to load or aren&apos;t
          set up on this server. Reload to try again.
          <Button variant="outline" size="sm" className="mt-3" onClick={onUseProduction}>
            Use production
          </Button>
        </AlertDescription>
      </Alert>
    </div>
  );
}
