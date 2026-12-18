import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { ConfirmProvider } from '@/context/ConfirmContext';
import { router } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartProvider>
          <ConfirmProvider>
            <RouterProvider router={router} />
            <Toaster position="top-center" richColors closeButton toastOptions={{ style: { borderRadius: 18, fontFamily: 'Plus Jakarta Sans' } }} />
          </ConfirmProvider>
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
