import { createRouter, createWebHistory } from 'vue-router';
import Examples from './Examples.vue';
import Home from './Home.vue';
import Layout from './Layout.vue';
import ToastCustom from './ToastCustom.vue';
import { examples } from './catalog';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: Layout,
      children: [
        { path: '', component: Home },
        { path: '/examples', component: Examples },
        ...examples.map(example => ({ path: example.path, component: example.component })),
        // Older links point here.
        { path: '/examples/toast', component: ToastCustom },
      ],
    },
  ],
});
