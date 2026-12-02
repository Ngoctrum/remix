// Node/Workers stand-in for the Deno.env API used by code ported from edge functions.
export const Deno = {
  env: {
    get: (key: string): string | undefined => process.env[key],
  },
};
