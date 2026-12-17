import { Component } from '@angular/core';
import { CompareComponent } from './component/compare-component/compare-component';
import { NominaComponent } from './component/nomina';
@Component({ selector: 'app-root', imports: [CompareComponent, NominaComponent], templateUrl: './app.html', styleUrl: './app.scss' })
export class App { pantalla: 'banco' | 'nomina' = 'banco'; }
