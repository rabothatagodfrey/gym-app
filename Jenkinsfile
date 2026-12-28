@Library('jenkins-shared-library') _

// No vercelProjectId yet, so Jenkins checks the code but doesn't deploy.
nodeVercelPipeline(
    apps: [
        [
            dir: '.',
            install: 'npx -y pnpm@12.30.1 install --frozen-lockfile',
            checks: ['npm run lint'],
            test: 'npm run test:ci',
            build: 'npm run build'
        ]
    ]
)
