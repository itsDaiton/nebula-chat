# Changelog

## [2.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v2.2.2...nebula-chat-db-v2.3.0) (2027-01-02)


### Features

* **worker,server,db:** NEB-1493 Mock Sessions for Direct replies ([#1543](https://github.com/itsDaiton/nebula-chat/issues/1543)) ([65d6796](https://github.com/itsDaiton/nebula-chat/commit/65d6796c9b04fc9db273de4a5c26b983d77bff60))

## [2.2.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v2.2.1...nebula-chat-db-v2.2.2) (2026-12-26)


### Bug Fixes

* bundle the server and worker to cut their cold start ([#1402](https://github.com/itsDaiton/nebula-chat/issues/1402)) ([373b3af](https://github.com/itsDaiton/nebula-chat/commit/373b3af0e85f323ce5f38342f88a6a9c16132d80))

## [2.2.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v2.2.0...nebula-chat-db-v2.2.1) (2026-12-26)


### Bug Fixes

* **db,worker:** index the foreign keys the Purge cascades through ([#1397](https://github.com/itsDaiton/nebula-chat/issues/1397)) ([51982e4](https://github.com/itsDaiton/nebula-chat/commit/51982e455ac56e2fae072104c1edfb688c411d66))
* **server:** keep database connections open across pauses ([#1409](https://github.com/itsDaiton/nebula-chat/issues/1409)) ([b0daa50](https://github.com/itsDaiton/nebula-chat/commit/b0daa5047f5534374a6db0270a06a24bfac51f90))

## [2.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v2.1.0...nebula-chat-db-v2.2.0) (2026-12-25)


### Features

* **client,server:** NEB-1288 reasoning effort for Direct replies ([#1390](https://github.com/itsDaiton/nebula-chat/issues/1390)) ([15b13b8](https://github.com/itsDaiton/nebula-chat/commit/15b13b8cb4028a308b1d96e2149d09dc2d1181e4))

## [2.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v2.0.0...nebula-chat-db-v2.1.0) (2026-12-23)


### Features

* **worker:** NEB-1286 send effort via Responses API, record Parameters ([#1333](https://github.com/itsDaiton/nebula-chat/issues/1333)) ([2ebfd7b](https://github.com/itsDaiton/nebula-chat/commit/2ebfd7bd5ad16256efaabbc2ef62a05fdea07fb3))

## [2.0.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.15.6...nebula-chat-db-v2.0.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **app:** drop needless abstractions and runtime log levels ([#1325](https://github.com/itsDaiton/nebula-chat/issues/1325))

### Bug Fixes

* **app:** drop needless abstractions and runtime log levels ([#1325](https://github.com/itsDaiton/nebula-chat/issues/1325)) ([38fce40](https://github.com/itsDaiton/nebula-chat/commit/38fce40648fb7efa3b1f09d1406e56e46b328a6f))

## [1.15.6](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.15.5...nebula-chat-db-v1.15.6) (2026-12-16)


### Bug Fixes

* NEB-1203 prune lib tests that guard no behavior ([#1301](https://github.com/itsDaiton/nebula-chat/issues/1301)) ([3b7921f](https://github.com/itsDaiton/nebula-chat/commit/3b7921f8316a713a05ca9a41b4275a26bca38f4d))

## [1.15.5](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.15.4...nebula-chat-db-v1.15.5) (2026-12-16)


### Bug Fixes

* **db,server:** NEB-1282 drop the unread sessions.systemPrompt column ([#1300](https://github.com/itsDaiton/nebula-chat/issues/1300)) ([daaeb00](https://github.com/itsDaiton/nebula-chat/commit/daaeb00e47d6791ad38bb060e6687d167ccef916))

## [1.15.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.15.3...nebula-chat-db-v1.15.4) (2026-12-15)


### Bug Fixes

* NEB-1012 comments sweep (X2) ([#1269](https://github.com/itsDaiton/nebula-chat/issues/1269)) ([6c53452](https://github.com/itsDaiton/nebula-chat/commit/6c53452ed39b036b9299e7f443a5ad8798d1ab0d))

## [1.15.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.15.2...nebula-chat-db-v1.15.3) (2026-12-15)


### Bug Fixes

* NEB-1012 tooling sweep (X1) ([#1259](https://github.com/itsDaiton/nebula-chat/issues/1259)) ([a18fba0](https://github.com/itsDaiton/nebula-chat/commit/a18fba041c4b677d19c62e89c51687bfe15796ef))

## [1.15.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.15.1...nebula-chat-db-v1.15.2) (2026-12-05)


### Bug Fixes

* **contracts:** NEB-1007 share the reply job base, one script runner, one email link lifetime ([#1100](https://github.com/itsDaiton/nebula-chat/issues/1100)) ([7b21568](https://github.com/itsDaiton/nebula-chat/commit/7b21568e1bc64c4a408a92342ca6efb11dcb967d))

## [1.15.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.15.0...nebula-chat-db-v1.15.1) (2026-12-01)


### Bug Fixes

* **contracts:** NEB-1007 contracts owns cross-process values ([#1042](https://github.com/itsDaiton/nebula-chat/issues/1042)) ([5484d45](https://github.com/itsDaiton/nebula-chat/commit/5484d4552f4aee0022769e8453b36ef55e83b201))

## [1.15.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.14.1...nebula-chat-db-v1.15.0) (2026-11-27)


### Features

* **client,server:** NEB-902 admin log levels on an Operations page ([#986](https://github.com/itsDaiton/nebula-chat/issues/986)) ([7275bef](https://github.com/itsDaiton/nebula-chat/commit/7275bef573661a9da8903394bf242a10434fda23))

## [1.14.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.14.0...nebula-chat-db-v1.14.1) (2026-11-27)


### Bug Fixes

* **server,client:** NEB-895 split the ban reason from an internal note ([#974](https://github.com/itsDaiton/nebula-chat/issues/974)) ([3d74b28](https://github.com/itsDaiton/nebula-chat/commit/3d74b2858f452b6aa95854f86b48b678814d9846))

## [1.14.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.13.0...nebula-chat-db-v1.14.0) (2026-11-22)


### Features

* **worker,db,contracts:** NEB-822 worker runs on a stored Own key ([#940](https://github.com/itsDaiton/nebula-chat/issues/940)) ([6d4b10c](https://github.com/itsDaiton/nebula-chat/commit/6d4b10ca93fcf92d11f3fd4b5869d08397fdccc6))

## [1.13.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.12.0...nebula-chat-db-v1.13.0) (2026-11-22)


### Features

* **server,client:** NEB-832 fix Reply mode per Session ([#932](https://github.com/itsDaiton/nebula-chat/issues/932)) ([fa29897](https://github.com/itsDaiton/nebula-chat/commit/fa29897b8d002165460ec13917206559d3094425))

## [1.12.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.11.0...nebula-chat-db-v1.12.0) (2026-11-21)


### Features

* **server,client,db:** NEB-820 Spend allowance on the Operator key ([#919](https://github.com/itsDaiton/nebula-chat/issues/919)) ([57c2a10](https://github.com/itsDaiton/nebula-chat/commit/57c2a100b405ca8d84935e76fe76668c2320029a))

## [1.11.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.10.0...nebula-chat-db-v1.11.0) (2026-11-17)


### Features

* **server,client:** NEB-560 admin Overview with activity KPIs ([#862](https://github.com/itsDaiton/nebula-chat/issues/862)) ([2d73fe3](https://github.com/itsDaiton/nebula-chat/commit/2d73fe3dd5d52683041b5efc5743a3a56b7e1a7d))

## [1.10.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.9.0...nebula-chat-db-v1.10.0) (2026-11-14)


### Features

* **cli:** NEB-563 nebula login, whoami, logout and the /device page ([#796](https://github.com/itsDaiton/nebula-chat/issues/796)) ([891eaea](https://github.com/itsDaiton/nebula-chat/commit/891eaeaa1b6c084b76f0f4a4a486f118d273e1ca))

## [1.9.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.8.0...nebula-chat-db-v1.9.0) (2026-10-31)


### Features

* **worker:** NEB-585 let the Orchestrator ask one Clarifying question ([#716](https://github.com/itsDaiton/nebula-chat/issues/716)) ([df217d2](https://github.com/itsDaiton/nebula-chat/commit/df217d2bf7c13369d64bd93f0729f910c9f4e8b6)), closes [#585](https://github.com/itsDaiton/nebula-chat/issues/585)

## [1.8.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.7.0...nebula-chat-db-v1.8.0) (2026-10-31)


### Features

* **worker:** NEB-545 daily Purge of expired Pending deletion and inactive Guests ([#711](https://github.com/itsDaiton/nebula-chat/issues/711)) ([88e021f](https://github.com/itsDaiton/nebula-chat/commit/88e021f49f6e3eb0973feff918d7154af7231da0))

## [1.7.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.6.0...nebula-chat-db-v1.7.0) (2026-10-31)


### Features

* **server:** NEB-665 Messages carry their Model, estimated cost, Run and context usage ([#704](https://github.com/itsDaiton/nebula-chat/issues/704)) ([c9bf8b3](https://github.com/itsDaiton/nebula-chat/commit/c9bf8b33f1bac83076aed43f18b1e986c661b6ca))

## [1.6.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.5.0...nebula-chat-db-v1.6.0) (2026-10-31)


### Features

* **server:** NEB-540 Admin reads the User list and a User's details ([#697](https://github.com/itsDaiton/nebula-chat/issues/697)) ([838729a](https://github.com/itsDaiton/nebula-chat/commit/838729a572dcd8bde13cd94ee1f5949b1842e441))
* **server:** NEB-544 Account deletion starts a 30-day Pending deletion ([#699](https://github.com/itsDaiton/nebula-chat/issues/699)) ([cbf636b](https://github.com/itsDaiton/nebula-chat/commit/cbf636b24371eb59794459f1c20494898e4479d2))

## [1.5.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.4.0...nebula-chat-db-v1.5.0) (2026-10-31)


### Features

* **server:** NEB-539 admin gate, Audit log and Operator admin routes ([#695](https://github.com/itsDaiton/nebula-chat/issues/695)) ([e044c81](https://github.com/itsDaiton/nebula-chat/commit/e044c818fbaf52095e2b9bda952d77c48eafb918)), closes [#539](https://github.com/itsDaiton/nebula-chat/issues/539)

## [1.4.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.3.1...nebula-chat-db-v1.4.0) (2026-10-31)


### Features

* **auth:** NEB-538 enable the admin and two-factor plugins with the Audit log table ([#691](https://github.com/itsDaiton/nebula-chat/issues/691)) ([abff13c](https://github.com/itsDaiton/nebula-chat/commit/abff13c83f31d750867fd44082e7770af45059cf))

## [1.3.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.3.0...nebula-chat-db-v1.3.1) (2026-10-30)


### Bug Fixes

* Claude Code harness, skills update and GLOSSARY.md ([#688](https://github.com/itsDaiton/nebula-chat/issues/688)) ([17abd54](https://github.com/itsDaiton/nebula-chat/commit/17abd5450d4020b267c8e8b07579f23da90bb2e5))

## [1.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.2.0...nebula-chat-db-v1.3.0) (2026-10-27)


### Features

* **server:** NEB-543 Users archive and restore their Sessions ([#673](https://github.com/itsDaiton/nebula-chat/issues/673)) ([64e909a](https://github.com/itsDaiton/nebula-chat/commit/64e909a9a1a86167abb26766ccc69569ad771abe))

## [1.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.1.0...nebula-chat-db-v1.2.0) (2026-10-26)


### Features

* **worker:** NEB-359 Runs with Intake Agents, Brief and Output Agent ([#651](https://github.com/itsDaiton/nebula-chat/issues/651)) ([d74c64e](https://github.com/itsDaiton/nebula-chat/commit/d74c64edb494ba93bb6cb76236dafb268c83f905)), closes [#359](https://github.com/itsDaiton/nebula-chat/issues/359)

## [1.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.0.1...nebula-chat-db-v1.1.0) (2026-10-25)


### Features

* **worker:** NEB-567 Model call ledger for Direct replies ([#646](https://github.com/itsDaiton/nebula-chat/issues/646)) ([75f4522](https://github.com/itsDaiton/nebula-chat/commit/75f452203e59f60f7c75d3b5d007d5f296a8dd03))

## [1.0.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v1.0.0...nebula-chat-db-v1.0.1) (2026-10-24)


### Bug Fixes

* **agents:** slim agent docs, drop home-grown skills, trim heavy comments ([#627](https://github.com/itsDaiton/nebula-chat/issues/627)) ([acf7b7c](https://github.com/itsDaiton/nebula-chat/commit/acf7b7cb6c96b0103eb27382a77043d4133a615c))

## [1.0.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.7.0...nebula-chat-db-v1.0.0) (2026-10-19)


### ⚠ BREAKING CHANGES

* **messages:** NEB-353 remove the unused system role from Message ([#599](https://github.com/itsDaiton/nebula-chat/issues/599))

### Bug Fixes

* **messages:** NEB-353 remove the unused system role from Message ([#599](https://github.com/itsDaiton/nebula-chat/issues/599)) ([80ff6ac](https://github.com/itsDaiton/nebula-chat/commit/80ff6ac1869cd0237a4f0ba451c5e085244f17ff))

## [0.7.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.6.2...nebula-chat-db-v0.7.0) (2026-10-19)


### Features

* **sessions:** NEB-352 rename Conversation to Session end to end ([#588](https://github.com/itsDaiton/nebula-chat/issues/588)) ([4d8e9c5](https://github.com/itsDaiton/nebula-chat/commit/4d8e9c58949d573ba641f476095f920645fdec74))

## [0.6.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.6.1...nebula-chat-db-v0.6.2) (2026-10-18)


### Bug Fixes

* **repo:** NEB-526 rename apps to apps/client and apps/server as @nebula-chat/&lt;app&gt; ([#577](https://github.com/itsDaiton/nebula-chat/issues/577)) ([fe5ab0a](https://github.com/itsDaiton/nebula-chat/commit/fe5ab0aa5fedb1a769a22d7cf7433d2c4e45921d)), closes [#526](https://github.com/itsDaiton/nebula-chat/issues/526)

## [0.6.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.6.0...nebula-chat-db-v0.6.1) (2026-10-16)


### Bug Fixes

* **db:** log and survive idle Postgres connection errors ([#512](https://github.com/itsDaiton/nebula-chat/issues/512)) ([32e170f](https://github.com/itsDaiton/nebula-chat/commit/32e170f5c7a44cc3bb52a7dff3b4de3a4db5af3a))

## [0.6.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.5.2...nebula-chat-db-v0.6.0) (2026-10-11)


### Features

* **auth:** NEB-471 NEB-472 NEB-473 Profile images ([#502](https://github.com/itsDaiton/nebula-chat/issues/502)) ([f6c1da5](https://github.com/itsDaiton/nebula-chat/commit/f6c1da596344946fd4c3cb5f93db38ac3df23046))

## [0.5.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.5.1...nebula-chat-db-v0.5.2) (2026-09-29)


### Bug Fixes

* **server:** NEB-388 load env files with dotenvx in package scripts ([#403](https://github.com/itsDaiton/nebula-chat/issues/403)) ([23792d3](https://github.com/itsDaiton/nebula-chat/commit/23792d342af65a151c9e30d26462c3efe237ec5a))

## [0.5.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.5.0...nebula-chat-db-v0.5.1) (2026-09-28)


### Bug Fixes

* **deps:** NEB-398 migrate lib builds from tsup to tsdown ([#399](https://github.com/itsDaiton/nebula-chat/issues/399)) ([678284f](https://github.com/itsDaiton/nebula-chat/commit/678284fd43a580450dda1586802bd27eac1c06c0))

## [0.5.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.4.0...nebula-chat-db-v0.5.0) (2026-09-22)


### Features

* **auth:** add @nebula-chat/auth better-auth substrate (M-6) ([#322](https://github.com/itsDaiton/nebula-chat/issues/322)) ([a4ba239](https://github.com/itsDaiton/nebula-chat/commit/a4ba2392f879b97966a92978288cd64d1dc55b8d))

## [0.4.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.3.1...nebula-chat-db-v0.4.0) (2026-09-16)


### Features

* **test:** add Vitest unit testing across server, client and libs ([#305](https://github.com/itsDaiton/nebula-chat/issues/305)) ([e8c09ee](https://github.com/itsDaiton/nebula-chat/commit/e8c09eec1385c11ab1d6744ae7a75b79713b47fd))

## [0.3.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.3.0...nebula-chat-db-v0.3.1) (2026-09-12)


### Bug Fixes

* **db:** surface migration errors and add a journal baseline ([#293](https://github.com/itsDaiton/nebula-chat/issues/293)) ([26b60b8](https://github.com/itsDaiton/nebula-chat/commit/26b60b8160ea3ae03ae51f340d9b45449bb830ae))

## [0.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-db-v0.2.0...nebula-chat-db-v0.3.0) (2026-05-03)


### Features

* **db:** migrate from Prisma to Drizzle ORM ([#214](https://github.com/itsDaiton/nebula-chat/issues/214)) ([c6c543a](https://github.com/itsDaiton/nebula-chat/commit/c6c543a9ea85c7742083ff37e58739d5f391c715))


### Bug Fixes

* **ci:** migrate monorepo builds to Turborepo ([#239](https://github.com/itsDaiton/nebula-chat/issues/239)) ([1a03d6f](https://github.com/itsDaiton/nebula-chat/commit/1a03d6fdbdb4c003abffa502cb3abe15802173cb))
* **frontend:** improve URL safety with URL API parser ([75e2e4d](https://github.com/itsDaiton/nebula-chat/commit/75e2e4d9e6dfe1170eaf9e0149896dd7e78b8c63))

## [0.2.0](https://github.com/itsDaiton/nebula-chat/compare/db-v0.1.0...db-v0.2.0) (2026-05-01)


### Features

* **db:** migrate from Prisma to Drizzle ORM ([#214](https://github.com/itsDaiton/nebula-chat/issues/214)) ([c6c543a](https://github.com/itsDaiton/nebula-chat/commit/c6c543a9ea85c7742083ff37e58739d5f391c715))


### Bug Fixes

* **frontend:** improve URL safety with URL API parser ([75e2e4d](https://github.com/itsDaiton/nebula-chat/commit/75e2e4d9e6dfe1170eaf9e0149896dd7e78b8c63))
