import { Component } from '@angular/core';
import { Routes } from '@angular/router';

@Component({
  standalone: true,
  template: ''
})
class RutaInternaComponent {}

export const routes: Routes = [
  { path: '', component: RutaInternaComponent },
  { path: '**', component: RutaInternaComponent }
];
