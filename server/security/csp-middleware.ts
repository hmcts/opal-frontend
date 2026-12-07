import { Router, type Express, type RequestHandler } from 'express';

/** Select one complete policy per response so its nonce stays consistent with SSR. */
export async function createCspMiddleware(
  developmentMode: boolean,
  enabled: boolean,
  isStrictCspEnabled: () => boolean | Promise<boolean>,
): Promise<RequestHandler> {
  if (!enabled) {
    return (_req, _res, next) => next();
  }

  const { Helmet } = await import('@hmcts/opal-frontend-common-node/helmet');
  const legacyPolicy = Router();
  const strictPolicy = Router();
  const helmet = new Helmet(developmentMode);
  // Helmet registers handlers through use(), which both Express applications and routers support.
  helmet.enableFor(legacyPolicy as unknown as Express, true, false);
  helmet.enableFor(strictPolicy as unknown as Express, true, true);

  return async (req, res, next) => {
    try {
      const strict = await isStrictCspEnabled();
      (strict ? strictPolicy : legacyPolicy)(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}
