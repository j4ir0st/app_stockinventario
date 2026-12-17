import { HttpClient, HttpErrorResponse, HttpEventType, HttpParams, HttpResponse } from '@angular/common/http';

/**
 * Descarga un archivo que el backend genera en streaming (los Excel de exportación) y lo guarda
 * con el nombre que envía el servidor en Content-Disposition.
 * El servidor no conoce el tamaño final, así que el avance se estima con los bytes recibidos.
 */
export function descargarArchivo(
  http: HttpClient,
  url: string,
  params: HttpParams,
  alProgresar?: (porcentaje: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    http.get(url, {
      params,
      responseType: 'blob',
      observe: 'events',
      reportProgress: true,
      headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
    }).subscribe({
      next: evento => {
        if (evento.type === HttpEventType.DownloadProgress) {
          const porcentaje = evento.total
            ? (evento.loaded / evento.total) * 100
            : 99 * (1 - Math.exp(-evento.loaded / 400_000));
          alProgresar?.(Math.min(99, Math.round(porcentaje)));
        } else if (evento.type === HttpEventType.Response) {
          guardar(evento);
          alProgresar?.(100);
          resolve();
        }
      },
      error: async (error: HttpErrorResponse) => reject(new Error(await mensajeDeError(error)))
    });
  });
}

function guardar(respuesta: HttpResponse<Blob>): void {
  const disposicion = respuesta.headers.get('Content-Disposition') || '';
  const coincidencia = /filename\*=(?:UTF-8'')?([^;]+)|filename="?([^";]+)"?/i.exec(disposicion);
  const nombre = coincidencia
    ? decodeURIComponent((coincidencia[1] || coincidencia[2]).trim())
    : `Reporte_${new Date().toISOString().split('T')[0]}.xlsx`;

  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(respuesta.body!);
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 60_000);
}

async function mensajeDeError(error: HttpErrorResponse): Promise<string> {
  const generico = 'Error al generar el archivo Excel';
  if (error.error instanceof Blob) {
    try {
      const datos = JSON.parse(await error.error.text());
      return datos.detail || datos.mensaje_personalizado || generico;
    } catch {
      return generico;
    }
  }
  return error.status === 0 ? 'No se pudo conectar con el servidor' : generico;
}
