// Middleware de Vercel: solo actúa si se abre la app directo en *.vercel.app.
// En appsurgicorperu.com la API ya la resuelve el Worker de Cloudflare (IIS) y esto no interviene.
// Reenvía las rutas de la API a BACKEND_URL (Vercel -> Settings -> Environment Variables).
import { next, rewrite } from '@vercel/functions';

export const config = {
  matcher: [
    '/api/:path*',
    '/StockInventario/:path*',
    '/Stock_ERP/:path*',
    '/StockAprobado/:path*',
    '/SI_Grupo/:path*',
    '/SI_Linea/:path*',
    '/SI_Transito/:path*',
  ],
};

export default function middleware(request) {
  const backend = (process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');
  if (!backend) return next();
  const url = new URL(request.url);
  return rewrite(new URL(url.pathname + url.search, backend));
}
