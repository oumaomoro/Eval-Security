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
const GA_OR_GTM_ID = (import.meta as any).env?.VITE_GA_MEASUREMENT_ID || 'GTM-P4BCQLPK';

let tagScriptInjected = false;
let posthogInitialized = false;

export function initGoogleAnalytics() {
  if (typeof window === 'undefined') return;
  if (!GA_OR_GTM_ID || GA_OR_GTM_ID === 'G-CYBEROPT01') return;

  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: any[]) {
      window.dataLayer?.push(args);
    };
  }

  // index.html already loads GTM-P4BCQLPK statically; inject dynamically only if overridden with a G- ID
  if (GA_OR_GTM_ID.startsWith('G-') && !tagScriptInjected) {
    tagScriptInjected = true;
    window.gtag('js', new Date());
    window.gtag('config', GA_OR_GTM_ID, { send_page_view: false });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_OR_GTM_ID)}`;
    document.head.appendChild(script);
  }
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
    if (initialized && typeof window !== 'undefined') {
      if (posthogInitialized) {
        posthog.capture('$pageview', { path: location });
      }
      // Push standard SPA navigation event for GTM (GTM-P4BCQLPK)
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'page_view',
        page_path: location,
        page_location: window.location.href,
        page_title: document.title,
      });
      // Also notify gtag if a GA4 G- measurement ID is set
      if (window.gtag && GA_OR_GTM_ID.startsWith('G-')) {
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
    if (typeof window !== 'undefined') {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: eventName, ...(properties || {}) });
      if (window.gtag && GA_OR_GTM_ID.startsWith('G-')) {
        window.gtag('event', eventName, properties || {});
      }
    }
  };

  const identifyUser = (userId: string, properties?: Record<string, any>) => {
    if (posthogInitialized) {
      posthog.identify(userId, properties);
    }
    if (typeof window !== 'undefined') {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'identify_user', user_id: userId, ...(properties || {}) });
      if (window.gtag && GA_OR_GTM_ID.startsWith('G-')) {
        window.gtag('set', 'user_properties', {
          user_id: userId,
          ...(properties || {}),
        });
      }
    }
  };

  return { trackEvent, identifyUser };
}
