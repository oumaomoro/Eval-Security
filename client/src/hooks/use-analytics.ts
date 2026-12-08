import posthog from 'posthog-js';
import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}

const POSTHOG_KEY = (import.meta as any).env?.VITE_POSTHOG_KEY || '';
const GA_MEASUREMENT_ID = (import.meta as any).env?.VITE_GA_MEASUREMENT_ID || '';

let gaScriptInjected = false;
let posthogInitialized = false;

export function initGoogleAnalytics() {
  if (typeof window === 'undefined') return;
  if (!GA_MEASUREMENT_ID || GA_MEASUREMENT_ID === 'G-CYBEROPT01' || !GA_MEASUREMENT_ID.startsWith('G-')) {
    return;
  }
  if (gaScriptInjected) return;
  gaScriptInjected = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: any[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
  document.head.appendChild(script);
}

export function initPostHog() {
  if (typeof window !== 'undefined' && POSTHOG_KEY && !POSTHOG_KEY.includes('dummy') && !posthogInitialized) {
    posthog.init(POSTHOG_KEY, {
      api_host: 'https://us.i.posthog.com',
      person_profiles: 'identified_only',
      autocapture: false,
    });
    posthogInitialized = true;
  }
}

export function useAnalytics() {
  const [location] = useLocation();
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    initGoogleAnalytics();
    initPostHog();
    setInitialized(true);
  }, []);

  useEffect(() => {
    if (initialized) {
      if (posthogInitialized) {
        posthog.capture('$pageview', { path: location });
      }
      if (typeof window !== 'undefined' && window.gtag && GA_MEASUREMENT_ID && GA_MEASUREMENT_ID !== 'G-CYBEROPT01') {
        window.gtag('event', 'page_view', {
          page_path: location,
          page_location: window.location.href,
          page_title: document.title,
        });
      }
    }
  }, [location, initialized]);

  const trackEvent = (eventName: string, properties?: Record<string, any>) => {
    if (posthogInitialized) {
      posthog.capture(eventName, properties);
    }
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', eventName, properties || {});
    }
  };

  const identifyUser = (userId: string, properties?: Record<string, any>) => {
    if (posthogInitialized) {
      posthog.identify(userId, properties);
    }
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('set', 'user_properties', {
        user_id: userId,
        ...(properties || {}),
      });
    }
  };

  return { trackEvent, identifyUser };
}
