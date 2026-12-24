import { createApiApp } from '../server/app.ts';

const app = createApiApp({ mountRootAlias: true });

export default app;
