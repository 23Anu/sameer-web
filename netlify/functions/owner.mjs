import handler from '../../lib/auth.mjs';
export default handler;
export const config = { path: ["/owner-admin","/owner-admin/","/owner-admin/logout","/owner-admin/session","/owner-admin/sample.js"], rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip","domain"] } };