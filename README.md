# Gym App

A weekly gym routine app: today's workout, sets, rest timer and exercise demos.

## Run it

```bash
npx pnpm@12.30.1 install
npm run dev
```

Then open http://localhost:3000

## Pipeline

Jenkins runs the `Jenkinsfile`, using the shared pipeline in
[jenkins-shared-library](https://github.com/rabothatagodfrey/jenkins-shared-library):
install, lint, test, build. Deploying to Vercel is not switched on yet.
Git pushes don't deploy by themselves (see `vercel.json`).
