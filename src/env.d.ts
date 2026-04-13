/// <reference types="vite/client" />

// Project global types for TypeScript + Vite
// Add custom module declarations here if needed (e.g. images, json imports, etc.)

declare module '*.json' {
  const value: any;
  export default value;
}
