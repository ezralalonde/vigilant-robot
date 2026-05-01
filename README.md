# Dotnet + React => Todos

A .NET 10 REST API with SQLite, and React.

## Prerequisites

- [VS Code](https://code.visualstudio.com)
- [Dev Containers extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers)
- [Docker Desktop](https://www.docker.com/products/docker-desktop) or [Podman](https://podman.io)

## Quickstart

I have the project with a devcontainer, 

1. Build and run frontend
   ```
   > $ /client
   npm install
   npm run build # <- preferred
   npm run test
   npm run dev # run dev server on http://localhost:5173
   ```
2. Build and run backend
   ```
   > $ /
   dotnet restore
   dotnet build
   dotnet test
   dotnet watch # run dev server on http://localhost:5000
   ```

Note: `npm run build` will build a static file served by `dotnet run` or `dotnet watch`, also at
http://localhost:5000, so you don't have to bother running both. 

The frontend will not function properly without the backend.

## Slow Start

1. Clone the repo:
   ```bash
   git clone https://github.com/ezralalonde/vigilant-robot.git
   cd function_health
   ```

2. Open in VS Code:
   ```bash
   code .
   ```

3. Reopen in Dev Container:

   When prompted click **Reopen in Container**, or run:
   `Cmd+Shift+P` → `Dev Containers: Reopen in Container`

   Wait for the container to build, the first time could be a while.

4. Run the front or backends with `npm run dev` or `dotnet run` as in the Quickstart.

## Overview

The only interesting files in this repo are:

1. [README.md](README.md): This file
2. [todo.http](todo.http): HTTP request file
2. [Program.cs](Program.cs): The API implementation in its entirety
3. [client/src/pages/Todos/index.tsx](client/src/pages/Todos/index.tsx): The main app page
4. [client/src/pages/RegisterLogin.tsx](client/src/pages/RegisterLogin.tsx): The Login page
5. [client/src/pages/Todos/useTodos.ts](client/src/pages/Todos/useTodos.ts): React hook

There are also a few tests around.

## Process Notes

The goal was to implement things basically as simply and "normally" as possible. There are some starters
and other things available, but I feel like they weren't worth the added complexity for this project.

I bootstrapped the backend part with `dotnet new webapi` and the frontend `npm create vite@latest`.

I didn't put a tonne of work into the appearance of the frontend, it's mostly functional but ~~not~~ not beautiful.

I tried to keep the imports and dependencies to a reasonable minimum, and use the latest versions.

## Principles

1. Time is of the essence. Do whatever is right, but also can be done _right now_.
2. Make a small, sane RESTful API in dotnet. 
3. Follow standards, don't do anything too weird (you're writing this for strangers)
4. Don't spend time on fidgety things like CSS and low-frequency UX, etc.
5. It's a MMMMMVP more than an MVP. I don't recommend using this for any reason.
6. We are doing the _minimum_.

## Future Work

1. The UI could use some love. Probably not that much work with a real component library. 
   Highest priority if you plan on earning $1B this year with this project.
2. Adding Due Dates and other functional niceties.
3. I'm sure you could get things more clear and direct and legible with moderate effort.
4. Using a service might be better than built-in auth. Maybe not.
5. Probably want a real dockerfile for production deploment. Hopefully it's easy to "deploy" to localhost today.
6. Pagination might be nice, I imagine having 10B on one page would have perf implications.
7. Proper tags would be nice, you can kind of do it with search and long titles, if you hate yourself.
8. Logging and observability.
9. More robust user profiles, and implementing password reset and email confirmation flows.
10. Better date display. MVP: I'd rather do it not at all than poorly?
11. Move the frontend to using token-based auth rather than cheating with Cookies?
12. A seedeer with Faker or something so you can generate test data at scale easily.
13. Exposing the `DELETE` path in the UI, or at least having some archive functionality would go a long way.
14. Fuzzing or some kind of stress testing. I bet you can make the server crash with a request if you're reall committed to it.
15. On that note, rate limiting and banning and whatever else security goodies could be important.
16. A license.
17. Devcontainer seemed flaky using `podman` instead of `docker`. Didn't have time to fix, interested in why.
18. Ads and spying.
19. AI.

## Features

Features required for a "Production" MVP:

1. Persistence. Used SQLite as durable data store.
2. Auth. Used `using Microsoft.AspNetCore.Identity`
3. Ownership. No peeking or changing or deleting other people's stuff. No being weird guessing `int` IDs either.
4. Tests. When I break something, I want to know _before_ launch.
5. Search and Filtering. However long this took, it saved in testing time.
6. Optimistic Updates. Not a big fan of latency, even on localhost.
7. Basic keyboard use: cancelling edits with ESC, typing and pressing ENTER to create new todos.
7. Inline editing of the titles.
8. Okay-to-Good error handling, validation, response codes, etc.
9. Static build of frontend, served from backend, means no CORS needed in prod?
10. Dark mode.
11. Sortable columns, for Status, Title, and Date. Ascending and descending.

One anti-feature that I left in was leaving a default username and password populated on the frontend. 
This is probably bad IRL, but if it were a sandboxed demo account or something, that would be pretty cool too.

I feel like this sped up my testing and use of multiple accounts on this project to leave it in, and save you the same.

## Testing strategy

For the backend, I tested the API somewhat in depth, and the part of the auth flow (signup, login) that I used.
There are other flows that are unused and unsupported and untested.
The backend testing uses its own SQLite instance in the test runner, so there shouldn't be (many) flakes or trash left over.

For the frontend, I mocked the API and responses entirely, so that they would run fast. THe API had good coverage already, so the focus was just on UI logic.