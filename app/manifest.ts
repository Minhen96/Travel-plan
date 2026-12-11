import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '杭州上海苏州行程',
    short_name: '江南行程',
    start_url: '/',
    display: 'standalone',
    background_color: '#f3f2ee',
    theme_color: '#b8362b',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
