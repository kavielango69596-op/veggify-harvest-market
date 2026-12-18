import { useEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { RefreshCw, Sprout } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { isChunkLoadError, reloadForNewBuild } from '@/lib/utils';

/** Friendly fallback for any error thrown while rendering a route. */
export function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  if (import.meta.env.DEV) console.error(error);
  // A page file from an older deploy: quietly reload into the current one
  useEffect(() => { if (isChunkLoadError(error)) reloadForNewBuild(); }, [error]);
  return (
    <div className="grid min-h-screen place-items-center bg-cream px-6 text-center">
      <div className="max-w-md">
        <Sprout className="mx-auto h-14 w-14 text-forest-600" />
        <h1 className="mt-4 text-3xl font-semibold">{notFound ? 'Page not found' : 'Something went wrong'}</h1>
        <p className="mt-2 text-forest-900/60">{notFound ? "The page you're looking for doesn't exist." : 'An unexpected error occurred. Please reload the page or head back home.'}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="outline" onClick={() => window.location.reload()}><RefreshCw className="h-4 w-4" />Reload</Button>
          <ButtonLink to="/">Go home</ButtonLink>
        </div>
      </div>
    </div>
  );
}
