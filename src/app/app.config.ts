import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { CompareComponent } from './component/compare-component/compare-component';
import { NominaComponent } from './component/nomina';

export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideRouter([
    { path: '', component: CompareComponent, pathMatch: 'full' },
    { path: 'nomina', component: NominaComponent },
    { path: '**', redirectTo: '' },
  ])]
};
