/* eslint-env node */
// Quick type declaration for Cloudflare Worker configuration

declare module "cloudflare" {
  interface Config {
    compatibility_date: string;
    compatibility_flags: string[];
    workers_dev: {
      service: string;
    };
  }
}
