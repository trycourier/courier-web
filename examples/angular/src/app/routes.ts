import { Routes } from '@angular/router';
import { examples } from './catalog';
import { LayoutComponent } from './layout.component';
import { ExamplesComponent } from './pages/examples.component';
import { HomeComponent } from './pages/home.component';
import { ToastCustomComponent } from './pages/toast-custom.component';

export const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      { path: '', component: HomeComponent },
      { path: 'examples', component: ExamplesComponent },
      ...examples.map(example => ({ path: example.path.slice(1), component: example.component })),
      // Older links point here.
      { path: 'examples/toast', component: ToastCustomComponent },
    ],
  },
];
