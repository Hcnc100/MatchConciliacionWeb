import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { environment } from '../environment';

type Columnas = { clave: string; nombre: string; percepciones: string; deducciones: string; neto: string };
interface Resultado { expira_en: string; archivos: { comparacion: { nombre: string; url: string }; pdf_convertido: { nombre: string; url: string } } }

@Component({ selector: 'app-nomina', imports: [FormsModule, DatePipe], templateUrl: './nomina.html', styleUrls: ['./compare-component/compare-component.css', './nomina.css'] })
export class NominaComponent {
  pdf?: File; excel?: File; hojaTipo = 'primera'; hoja = ''; loading = false; error = ''; resultado?: Resultado;
  excelColumnas: Columnas = { clave: 'Clave', nombre: 'Nombre completo', percepciones: 'Total de percepciones', deducciones: 'Total de deducciones', neto: 'Neto final a pagar' };
  pdfColumnas: Columnas = { clave: 'Clave', nombre: 'Nombre del trabajador', percepciones: 'Total percep.', deducciones: 'Total deduc.', neto: 'Neto pagado' };
  campos: { key: keyof Columnas; label: string }[] = [{key:'clave', label:'Clave'}, {key:'nombre', label:'Nombre'}, {key:'percepciones', label:'Percepciones'}, {key:'deducciones', label:'Deducciones'}, {key:'neto', label:'Neto'}];
  seleccionar(event: Event, tipo: 'pdf' | 'excel') { const archivo = (event.target as HTMLInputElement).files?.[0]; this[tipo] = archivo; this.resultado = undefined; }
  url(path: string) { return new URL(path, environment.apiUrl + '/').href; }
  async enviar() {
    this.error = ''; this.resultado = undefined;
    if (!this.pdf || !this.excel) { this.error = 'Selecciona el PDF y el archivo Excel.'; return; }
    if (this.hojaTipo !== 'primera' && (!this.hoja.trim() || (this.hojaTipo === 'numero' && !/^[1-9]\d*$/.test(this.hoja.trim())))) { this.error = 'Indica un nombre de hoja o un número entero mayor que cero.'; return; }
    if ([...Object.values(this.excelColumnas), ...Object.values(this.pdfColumnas)].some(x => !x.trim())) { this.error = 'Completa todos los nombres de columnas.'; return; }
    const datos = new FormData(); datos.append('pdf', this.pdf); datos.append('excel', this.excel);
    if (this.hojaTipo !== 'primera') datos.append(this.hojaTipo === 'numero' ? 'hoja_numero' : 'hoja_nombre', this.hoja.trim());
    datos.append('columnas_excel', JSON.stringify(this.excelColumnas)); datos.append('columnas_pdf', JSON.stringify(this.pdfColumnas));
    this.loading = true;
    try {
      const respuesta = await fetch(this.url('/comparacion-nomina'), { method: 'POST', body: datos });
      if (!respuesta.ok) { let detail: unknown; try { detail = (await respuesta.json()).detail; } catch { /* sin JSON */ } throw new Error(typeof detail === 'string' ? detail : detail ? JSON.stringify(detail) : `El servidor respondió con el código ${respuesta.status}.`); }
      this.resultado = await respuesta.json() as Resultado;
    } catch (e) { this.error = e instanceof Error ? e.message : 'No fue posible procesar la nómina.'; } finally { this.loading = false; }
  }
}


