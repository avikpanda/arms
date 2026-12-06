// Global type declarations

declare namespace NodeJS {
  interface ProcessEnv {
    DATABASE_URL: string;
    AUTH_SECRET: string;
    NEXT_PUBLIC_APP_URL: string;
    
    GITHUB_ID?: string;
    GITHUB_SECRET?: string;
    GOOGLE_ID?: string;
    GOOGLE_SECRET?: string;
    
    JIRA_BASE_URL?: string;
    JIRA_EMAIL?: string;
    JIRA_API_TOKEN?: string;
    
    ZOHO_CLIENT_ID?: string;
    ZOHO_CLIENT_SECRET?: string;
    ZOHO_REFRESH_TOKEN?: string;
    ZOHO_ORG_ID?: string;
    
    FIGMA_ACCESS_TOKEN?: string;
    
    SMTP_HOST?: string;
    SMTP_PORT?: string;
    SMTP_USER?: string;
    SMTP_PASSWORD?: string;
    EMAIL_FROM?: string;
    
    NEXT_PUBLIC_ENABLE_JIRA_SYNC?: string;
    NEXT_PUBLIC_ENABLE_ZOHO_SYNC?: string;
    NEXT_PUBLIC_ENABLE_FIGMA?: string;
  }
}

// Module declarations for assets
declare module '*.svg' {
  import React from 'react';
  export const ReactComponent: React.FC<React.SVGProps<SVGSVGElement>>;
  const src: string;
  export default src;
}

declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.jpg' {
  const src: string;
  export default src;
}

declare module '*.jpeg' {
  const src: string;
  export default src;
}

declare module '*.gif' {
  const src: string;
  export default src;
}

declare module '*.webp' {
  const src: string;
  export default src;
}

declare module '*.avif' {
  const src: string;
  export default src;
}

declare module '*.css' {
  const content: string;
  export default content;
}