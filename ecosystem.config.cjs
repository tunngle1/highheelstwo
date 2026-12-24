module.exports = {
  apps: [
    {
      name: 'high-heels-club',
      script: 'node_modules/tsx/dist/cli.mjs',
      args: 'server.ts',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        HHC_DATA_DIR: './data',
      },
    },
  ],
};
