import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { environment } from '../environment';

type Columnas = { clave: string; nombre: string; percepciones: string; deducciones: string; neto: string };
interface Resultado { expira_en: string; archivos: { comparacion: { nombre: string; url: string }; pdf_convertido: { nombre: string; url: string } } }

@Component({ selector: 'app-nomina', imports: [FormsModule, DatePipe], templateUrl: './nomina.html', styleUrls: ['./compare-component/compare-component.css', './nomina.css'] })
export class NominaComponent {
  pdf?: File; excel?: File; hojaTipo = 'primera'; hoja: string | number = ''; readonly loading = signal(false); readonly error = signal(''); readonly resultado = signal<Resultado | undefined>(undefined);
  excelColumnas: Columnas = { clave: 'Clave', nombre: 'Nombre completo', percepciones: 'Total de percepciones', deducciones: 'Total de deducciones', neto: 'Neto final a pagar' };
  pdfColumnas: Columnas = { clave: 'Clave', nombre: 'Nombre del trabajador', percepciones: 'Total percep.', deducciones: 'Total deduc.', neto: 'Neto pagado' };
  campos: { key: keyof Columnas; label: string }[] = [{ key: 'clave', label: 'Clave' }, { key: 'nombre', label: 'Nombre' }, { key: 'percepciones', label: 'Percepciones' }, { key: 'deducciones', label: 'Deducciones' }, { key: 'neto', label: 'Neto' }];
  seleccionar(event: Event, tipo: 'pdf' | 'excel') { const archivo = (event.target as HTMLInputElement).files?.[0]; this[tipo] = archivo; this.resultado.set(undefined); }
  url(path: string) { return new URL(path, environment.apiUrl + '/').href; }
  async descargar(event: Event, archivo: { nombre: string; url: string }): Promise<void> {
    event.preventDefault();
    this.error.set('');
    try {
      const respuesta = await fetch(this.url(archivo.url));
      if (!respuesta.ok) {
        let detalle = respuesta.status === 404 ? 'El archivo ya no está disponible. Vuelve a comparar los archivos.' : `No fue posible descargar el archivo (código ${respuesta.status}).`;
        try { const cuerpo = await respuesta.json(); if (typeof cuerpo.detail === 'string' && respuesta.status !== 404) detalle = cuerpo.detail; } catch { /* La respuesta puede no ser JSON. */ }
        throw new Error(detalle);
      }
      const objeto = URL.createObjectURL(await respuesta.blob());
      const enlace = document.createElement('a');
      enlace.href = objeto; enlace.download = archivo.nombre; document.body.appendChild(enlace); enlace.click(); enlace.remove();
      setTimeout(() => URL.revokeObjectURL(objeto), 1000);
    } catch (e) {
      this.error.set(e instanceof TypeError ? 'No fue posible conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.' : e instanceof Error ? e.message : 'No fue posible descargar el archivo.');
    }
  }
  async enviar() {
    this.error.set(''); this.resultado.set(undefined);
    if (!this.pdf || !this.excel) { this.error.set('Selecciona el PDF y el archivo Excel.'); return; }
    if (this.pdf.size > 50 * 1024 * 1024 || this.excel.size > 50 * 1024 * 1024) { this.error.set('Cada archivo debe pesar como máximo 50 MB.'); return; }
    if (this.hojaTipo !== 'primera' && (!String(this.hoja ?? '').trim() || (this.hojaTipo === 'numero' && !/^[1-9]\d*$/.test(String(this.hoja ?? '').trim())))) { this.error.set('Indica un nombre de hoja o un número entero mayor que cero.'); return; }
    if ([...Object.values(this.excelColumnas), ...Object.values(this.pdfColumnas)].some(x => !x.trim())) { this.error.set('Completa todos los nombres de columnas.'); return; }
    const datos = new FormData(); datos.append('pdf', this.pdf); datos.append('excel', this.excel);
    if (this.hojaTipo !== 'primera') datos.append(this.hojaTipo === 'numero' ? 'hoja_numero' : 'hoja_nombre', String(this.hoja ?? '').trim());
    datos.append('columnas_excel', JSON.stringify(this.excelColumnas)); datos.append('columnas_pdf', JSON.stringify(this.pdfColumnas));
    this.loading.set(true);
    try {
      const respuesta = await fetch(this.url('/comparacion-nomina'), { method: 'POST', body: datos });
      if (!respuesta.ok) { let detail: unknown; try { detail = (await respuesta.json()).detail; } catch { /* sin JSON */ } throw new Error(typeof detail === 'string' ? detail : detail ? JSON.stringify(detail) : `El servidor respondió con el código ${respuesta.status}.`); }
      this.resultado.set(await respuesta.json() as Resultado);
    } catch (e) { this.error.set(e instanceof Error ? e.message : 'No fue posible procesar la nómina.'); } finally { this.loading.set(false); }
  }
}


