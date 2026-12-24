// https://nuxt.com/docs/api/configuration/nuxt-config
const parseNuxtPublicSentryTracesSampleRate = () => {
  const rawValue = process.env.NUXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE
  const parsedValue = Number.parseFloat(rawValue ?? '0')

  return Number.isFinite(parsedValue) && parsedValue >= 0 && parsedValue <= 1 ? parsedValue : 0
}

export default defineNuxtConfig({
  compatibilityDate: '2025-12-29',
  devtools: {
    enabled: process.env.NUXT_DEVTOOLS === 'true'
  },
  sourcemap: {
    client: 'hidden',
  },
  sentry: {
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    authToken: process.env.SENTRY_AUTH_TOKEN,
    sourcemaps: {
      // OCI uploads explicitly in Dockerfile. The BuildKit secret is unavailable
      // during `npm run build`, so automatic upload would either skip silently or
      // delete maps before the fail-closed upload step can verify them.
      disable: true,
    },
  },
  modules: [
    '@pinia/nuxt',
    '@nuxtjs/tailwindcss',
    '@nuxtjs/sitemap',
    '@nuxt/image',
    '@sentry/nuxt/module',
  ],
  // 이미지 최적화 설정
  image: {
    provider: process.env.NUXT_IMAGE_PROVIDER || 'ipx',
    domains: [
      'k.kakaocdn.net',
      't1.kakaocdn.net',
      'img1.kakaocdn.net',
      'lh3.googleusercontent.com',
    ],
    // 지원 포맷
    format: ['webp', 'avif'],
    // 품질 설정
    quality: 80,
    // 스크린 사이즈
    screens: {
      xs: 320,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      xxl: 1536,
    },
  },
  // Sitemap 설정
  site: {
    url: 'https://maeil1dok.app',
  },
  sitemap: {
    exclude: [
      '/reading',
      '/reading-plan',
      '/profile/**',
      '/groups/**',
      '/friends',
      '/scoreboard',
      '/admin/**',
      '/auth/**',
      '/hasena',
      '/notice/**',
      '/plans/**',
      '/intro/**',
    ],
  },
  css: [
    '~/assets/css/main.css',
    '~/assets/css/global.css',
    '~/assets/css/mobile-nav.css',
    '~/assets/css/themes.css',
    '~/assets/css/bible-page.css'
  ],
  runtimeConfig: {
    internalApiBase: process.env.NUXT_INTERNAL_API_BASE || '',
    cronSecret: process.env.CRON_SECRET || '',
    hasenaCronSecret: process.env.HASENA_CRON_SECRET || '',
    youtubeApiKey: process.env.YOUTUBE_API_KEY || '',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    hasenaPlaylistId: process.env.HASENA_PLAYLIST_ID || '',
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:8019',
      csrfCookieName: process.env.NUXT_PUBLIC_CSRF_COOKIE_NAME || 'csrftoken',
      testMailTransport: process.env.NUXT_PUBLIC_TEST_MAIL_TRANSPORT || '',
      bibleCacheUrl: process.env.NUXT_PUBLIC_BIBLE_CACHE_URL || '',
      cdnBase: process.env.NUXT_PUBLIC_CDN_BASE || '',
      // 성경 캐시 서버 URL (failback용)
      KAKAO_CLIENT_ID: process.env.NUXT_PUBLIC_KAKAO_CLIENT_ID || process.env.KAKAO_CLIENT_ID,
      kakaoJsKey: process.env.NUXT_PUBLIC_KAKAO_JS_KEY || process.env.KAKAO_JS_KEY,
      KAKAO_REDIRECT_URI: process.env.NUXT_PUBLIC_KAKAO_REDIRECT_URI || process.env.KAKAO_REDIRECT_URI,
      GOOGLE_CLIENT_ID: process.env.NUXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID,
      GOOGLE_REDIRECT_URI: process.env.NUXT_PUBLIC_GOOGLE_REDIRECT_URI || process.env.GOOGLE_REDIRECT_URI,
      APPLE_CLIENT_ID: process.env.NUXT_PUBLIC_APPLE_CLIENT_ID || process.env.APPLE_CLIENT_ID,
      APPLE_REDIRECT_URI: process.env.NUXT_PUBLIC_APPLE_REDIRECT_URI || process.env.APPLE_REDIRECT_URI || 'https://maeil1dok.app/auth/apple/callback',
      sentry: {
        dsn: process.env.NUXT_PUBLIC_SENTRY_DSN || '',
        environment: process.env.NUXT_PUBLIC_SENTRY_ENVIRONMENT,
        release: process.env.NUXT_PUBLIC_SENTRY_RELEASE || process.env.SENTRY_RELEASE,
        tracesSampleRate: parseNuxtPublicSentryTracesSampleRate(),
      },
    }
  },
  app: {
    head: {
      htmlAttrs: {
        lang: 'ko',
      },
      title: '매일일독',
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
        { rel: 'manifest', href: '/manifest.json' },
        { rel: 'preconnect', href: 'https://cdn.jsdelivr.net', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard-dynamic-subset.css' },
        // Google Fonts - Noto Serif KR, Noto Sans KR
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400;500;600&display=swap' }
      ],
      meta: [
        { name: 'msapplication-TileColor', content: '#ffffff' },
        { name: 'theme-color', content: '#ffffff' },
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'
        },
        { name: 'description', content: '매일일독과 함께 올해는 성경통독하기!' },
        { property: 'og:title', content: '매일일독' },
        { property: 'og:description', content: '매일일독과 함께 올해는 성경통독하기!' },
        { property: 'og:type', content: 'website' },
        { property: 'og:image', content: 'https://maeil1dok.app/og-image.png' },
        { property: 'og:url', content: 'https://maeil1dok.app' },
        { property: 'og:locale', content: 'ko_KR' },
        { property: 'og:site_name', content: '매일일독' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: '매일일독' },
        { name: 'twitter:description', content: '매일일독과 함께 올해는 성경통독하기!' },
        { name: 'twitter:image', content: 'https://maeil1dok.app/og-image.png' },
        // 검색엔진 인증 메타 태그 (등록 후 인증 코드로 교체 필요)
        // { name: 'google-site-verification', content: 'YOUR_GOOGLE_VERIFICATION_CODE' },
        // { name: 'naver-site-verification', content: 'YOUR_NAVER_VERIFICATION_CODE' },
      ],
      script: [
        {
          innerHTML: `(function(){var t='light';try{var s=localStorage.getItem('readingSettings');if(s){var p=JSON.parse(s);if(p.theme){t=p.theme==='system'?window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light':p.theme}}}catch(e){t=window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)})();`,
          tagPosition: 'head',
        }
      ]
    }
  },
  devServer: {
    host: '0.0.0.0',
    port: 3019
  },
  // 터치 기기 hover 고착 방지 — :hover 규칙을 @media (hover: hover)로 감싼다.
  postcss: {
    plugins: {
      './postcss/hover-guard.mjs': {},
    },
  },
  // Vite 설정 추가
  vite: {
    build: {
      rolldownOptions: {
        checks: {
          pluginTimings: false
        }
      }
    },
    server: {
      // 운영 환경에서는 HMR 관련 설정 비활성화
      hmr: process.env.NODE_ENV === 'production' ? false : {
        protocol: 'ws',
        host: '0.0.0.0',
        port: 3019
      }
    }
  },
  nitro: {
    routeRules: {
      // Vercel 배포에서 브라우저 API 호출을 same-origin으로 프록시한다.
      // NUXT_API_PROXY_TARGET이 있을 때만 활성 — OCI는 cloudflared가 /api를
      // 백엔드로 먼저 라우팅하고, 로컬 dev는 이 변수가 없어 규칙이 생기지 않는다.
      ...(process.env.NUXT_API_PROXY_TARGET
        ? { '/api/v1/**': { proxy: `${process.env.NUXT_API_PROXY_TARGET}/api/v1/**` } }
        : {}),
      '/**': {
        headers: {
          'cache-control': 'no-store',
          'x-frame-options': 'SAMEORIGIN',
          'x-content-type-options': 'nosniff',
          'referrer-policy': 'strict-origin-when-cross-origin',
        }
      },
      '/': {
        headers: {
          'cache-control': 'no-store'
        }
      },
      '/hasena': {
        headers: {
          'cache-control': 'no-store'
        }
      },
      '/bible': {
        headers: {
          'cache-control': 'no-store'
        }
      },
      '/bible/': {
        headers: {
          'cache-control': 'no-store'
        }
      },
      '/bible/search': {
        headers: {
          'cache-control': 'no-store'
        }
      },
      '/bible/search/': {
        headers: {
          'cache-control': 'no-store'
        }
      },
      '/_nuxt/**': {
        headers: {
          'cache-control': 'public, max-age=31536000, immutable'
        }
      },
      // Public, non-fingerprinted images can be reused without caching page data.
      ...Object.fromEntries([
        '/images/**', '/_ipx/**', '/icon-192x192.png', '/icon-512x512.png', '/youtube-icon.svg',
        '/iOS1.png', '/iOS2.png', '/iOS3.png', '/iOS4.png',
        '/Android1.png', '/Android2.png', '/Android3.png', '/Android4.png',
      ].map(path => [path, {
        headers: { 'cache-control': 'public, max-age=86400, stale-while-revalidate=604800' }
      }])),
      '/favicon.ico': {
        headers: {
          'cache-control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
        }
      },
      '/favicon-16x16.png': {
        headers: {
          'cache-control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
        }
      },
      '/favicon-32x32.png': {
        headers: {
          'cache-control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
        }
      },
      '/apple-touch-icon.png': {
        headers: {
          'cache-control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
        }
      },
      '/og-image.png': {
        headers: {
          'cache-control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
        }
      },
      '/manifest.json': {
        headers: {
          'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400'
        }
      },
      '/api/**': {
        headers: {
          'cache-control': 'no-store'
        }
      }
    }
  }
})
