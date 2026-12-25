import handler from '../../lib/auth.mjs';
export default handler;
export const config = { path: "/owner-admin/login", rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip","domain"] } };