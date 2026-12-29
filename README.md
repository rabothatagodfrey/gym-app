# Gym App

Answer seven questions and get a Monday to Friday gym routine: today's exercises, sets, a rest timer,
and an animated demo for each exercise. It picks the weight for every set and raises it as you get stronger.

## Run it on your computer

You need Node 22 and Postgres running.

```bash
npx pnpm@12.30.1 install
npm run setup     # writes .env, creates the database and its tables
npm run dev
```

Then open http://localhost:3000

## Where things are

| Change this | In this file |
|---|---|
| Exercises and their tips | `src/lib/exercises.ts` |
| Which exercises go on which day, sets and reps | `src/lib/plan.ts` |
| Starting weights (`start`) | `src/lib/exercises.ts` |
| When the weight goes up or down | `src/lib/coach.ts` |
| How the demo figures move | `src/lib/figures.ts` |
| Colours | `src/app/globals.css` |
| Buttons, inputs, drawers | `src/components/ui`, from [shadcn/ui](https://ui.shadcn.com) |
| Database tables | `src/db/schema.ts`, then `npm run db:generate` and `npm run db:migrate` |

The demos are drawn by the app's own code, so there are no photo or GIF licences to worry about.

## Pipeline

Jenkins runs the `Jenkinsfile`, using the shared pipeline in
[jenkins-shared-library](https://github.com/rabothatagodfrey/jenkins-shared-library):
install, lint, test, build. Deploying to Vercel is not switched on yet.
Git pushes don't deploy by themselves (see `vercel.json`).

When it is deployed, Vercel needs `DATABASE_URL` and `BETTER_AUTH_SECRET`. Tables are updated during the build.
