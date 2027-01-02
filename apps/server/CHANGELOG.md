# Changelog

## [6.6.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.6.0...nebula-chat-server-v6.6.1) (2027-01-02)


### Bug Fixes

* **server:** name files by folder, in camelCase like the worker ([#1555](https://github.com/itsDaiton/nebula-chat/issues/1555)) ([5947403](https://github.com/itsDaiton/nebula-chat/commit/59474032343917b617b1f501f5d92c322154198d))

## [6.6.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.5.3...nebula-chat-server-v6.6.0) (2027-01-02)


### Features

* **worker,server,db:** NEB-1493 Mock Sessions for Direct replies ([#1543](https://github.com/itsDaiton/nebula-chat/issues/1543)) ([65d6796](https://github.com/itsDaiton/nebula-chat/commit/65d6796c9b04fc9db273de4a5c26b983d77bff60))

## [6.5.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.5.2...nebula-chat-server-v6.5.3) (2027-01-02)


### Bug Fixes

* **server:** group and shorten helper file names ([#1549](https://github.com/itsDaiton/nebula-chat/issues/1549)) ([8648295](https://github.com/itsDaiton/nebula-chat/commit/8648295cc5ec9ddac33bf9d6467e4c4b93aa9fb9))

## [6.5.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.5.1...nebula-chat-server-v6.5.2) (2027-01-01)


### Bug Fixes

* **deps:** bump 52 npm packages and regenerate the API client ([#1479](https://github.com/itsDaiton/nebula-chat/issues/1479)) ([5af1707](https://github.com/itsDaiton/nebula-chat/commit/5af170725fa61205c46cf6edd0d203a3c567b829))

## [6.5.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.5.0...nebula-chat-server-v6.5.1) (2027-01-01)


### Bug Fixes

* **server:** check auth fresh when a Live channel opens ([#1474](https://github.com/itsDaiton/nebula-chat/issues/1474)) ([5b2d381](https://github.com/itsDaiton/nebula-chat/commit/5b2d381d863aabec651d8a13f0a9ad95fcf118a8))

## [6.5.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.4.0...nebula-chat-server-v6.5.0) (2027-01-01)


### Features

* **server,client:** NEB-1267 revoke Live sockets and cap them per User ([#1471](https://github.com/itsDaiton/nebula-chat/issues/1471)) ([446b50d](https://github.com/itsDaiton/nebula-chat/commit/446b50df6ecb1dac5835e6d8f5b5dad24602f279))

## [6.4.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.3.0...nebula-chat-server-v6.4.0) (2027-01-01)


### Features

* **server,worker,client:** NEB-1266 join a reply from another tab ([#1468](https://github.com/itsDaiton/nebula-chat/issues/1468)) ([cc81343](https://github.com/itsDaiton/nebula-chat/commit/cc81343f6f5b77174457e7f46c957a9f0d4eb772))

## [6.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.2.2...nebula-chat-server-v6.3.0) (2026-12-30)


### Features

* **server,client:** NEB-1264 Live channel with session.changed ([#1458](https://github.com/itsDaiton/nebula-chat/issues/1458)) ([8950840](https://github.com/itsDaiton/nebula-chat/commit/89508408f24d5637164c870be611bd0f85a0b00a))

## [6.2.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.2.1...nebula-chat-server-v6.2.2) (2026-12-28)


### Bug Fixes

* stop flaky test failures and drop tests that guard nothing ([#1446](https://github.com/itsDaiton/nebula-chat/issues/1446)) ([4db0ac0](https://github.com/itsDaiton/nebula-chat/commit/4db0ac0a5025730fbd101536fcee9b58b735c86e))

## [6.2.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.2.0...nebula-chat-server-v6.2.1) (2026-12-27)


### Bug Fixes

* **server,client:** show failed Runs after a reload ([#1424](https://github.com/itsDaiton/nebula-chat/issues/1424)) ([fa9652b](https://github.com/itsDaiton/nebula-chat/commit/fa9652b275bd2a1223db6d28f1fb9b9e1de097e2))

## [6.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.1.5...nebula-chat-server-v6.2.0) (2026-12-26)


### Features

* **client,auth:** open-source readme, nebula icon and easy setup ([#1417](https://github.com/itsDaiton/nebula-chat/issues/1417)) ([52b431e](https://github.com/itsDaiton/nebula-chat/commit/52b431e47360b49ab03bb362d2dcd4bd877cd6a2))

## [6.1.5](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.1.4...nebula-chat-server-v6.1.5) (2026-12-26)


### Bug Fixes

* bundle the server and worker to cut their cold start ([#1402](https://github.com/itsDaiton/nebula-chat/issues/1402)) ([373b3af](https://github.com/itsDaiton/nebula-chat/commit/373b3af0e85f323ce5f38342f88a6a9c16132d80))

## [6.1.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.1.3...nebula-chat-server-v6.1.4) (2026-12-26)


### Bug Fixes

* **client:** resume a reply whose connection went silent ([#1404](https://github.com/itsDaiton/nebula-chat/issues/1404)) ([6946341](https://github.com/itsDaiton/nebula-chat/commit/694634190d252136686e1ded47cd509afaf9b872))
* **server,worker:** find a waiting Run's question in its own Session ([#1398](https://github.com/itsDaiton/nebula-chat/issues/1398)) ([2e5eef4](https://github.com/itsDaiton/nebula-chat/commit/2e5eef455a33ae5e040a9dfb975aecad7309b433))
* **server:** keep database connections open across pauses ([#1409](https://github.com/itsDaiton/nebula-chat/issues/1409)) ([b0daa50](https://github.com/itsDaiton/nebula-chat/commit/b0daa5047f5534374a6db0270a06a24bfac51f90))

## [6.1.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.1.2...nebula-chat-server-v6.1.3) (2026-12-26)


### Bug Fixes

* **server:** allow the rename request through CORS ([#1408](https://github.com/itsDaiton/nebula-chat/issues/1408)) ([3ab8866](https://github.com/itsDaiton/nebula-chat/commit/3ab88661e5be1a6a5fb15751ae7e4ebbd4739dee))
* **server:** open a Session of more than 1,000 Messages ([#1401](https://github.com/itsDaiton/nebula-chat/issues/1401)) ([f4972c7](https://github.com/itsDaiton/nebula-chat/commit/f4972c7b7e5bc22761bb2559e957d60beafbc66e))

## [6.1.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.1.1...nebula-chat-server-v6.1.2) (2026-12-26)


### Bug Fixes

* **server,worker:** check long Messages in bounded time ([#1411](https://github.com/itsDaiton/nebula-chat/issues/1411)) ([61cf613](https://github.com/itsDaiton/nebula-chat/commit/61cf613c43a1fb8357a054f48ed359bbc0b5c8fa))

## [6.1.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.1.0...nebula-chat-server-v6.1.1) (2026-12-26)


### Bug Fixes

* **server:** stop shedding requests for a stall from start-up ([#1407](https://github.com/itsDaiton/nebula-chat/issues/1407)) ([b65b167](https://github.com/itsDaiton/nebula-chat/commit/b65b167bf817be49d37fecee30d5cd2f821d8268))

## [6.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.0.4...nebula-chat-server-v6.1.0) (2026-12-25)


### Features

* **client,server:** NEB-1288 reasoning effort for Direct replies ([#1390](https://github.com/itsDaiton/nebula-chat/issues/1390)) ([15b13b8](https://github.com/itsDaiton/nebula-chat/commit/15b13b8cb4028a308b1d96e2149d09dc2d1181e4))

## [6.0.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.0.3...nebula-chat-server-v6.0.4) (2026-12-25)


### Bug Fixes

* **server,client:** keep a Run on screen after a reload ([#1382](https://github.com/itsDaiton/nebula-chat/issues/1382)) ([bad2765](https://github.com/itsDaiton/nebula-chat/commit/bad2765cfa42436c3c3fff6a716615a453455102))

## [6.0.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.0.2...nebula-chat-server-v6.0.3) (2026-12-24)


### Bug Fixes

* **worker:** NEB-1287 move Agents off Models shut down on 2027-01-14 ([#1356](https://github.com/itsDaiton/nebula-chat/issues/1356)) ([339f406](https://github.com/itsDaiton/nebula-chat/commit/339f40613b1b016ddd8ce3d7518d17ca6c72ad54))

## [6.0.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.0.1...nebula-chat-server-v6.0.2) (2026-12-23)


### Bug Fixes

* move agent rules into checks and prune the prose ([#1337](https://github.com/itsDaiton/nebula-chat/issues/1337)) ([ed53d88](https://github.com/itsDaiton/nebula-chat/commit/ed53d881067b70b21fe2ea11acf89ff01df733b0))

## [6.0.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v6.0.0...nebula-chat-server-v6.0.1) (2026-12-22)


### Bug Fixes

* bump pnpm to 12.10.0 ([#1334](https://github.com/itsDaiton/nebula-chat/issues/1334)) ([602d3cc](https://github.com/itsDaiton/nebula-chat/commit/602d3ccf19153449eaa9290ab6a524bd0fa6ebd7))

## [6.0.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.2.1...nebula-chat-server-v6.0.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **app:** drop needless abstractions and runtime log levels ([#1325](https://github.com/itsDaiton/nebula-chat/issues/1325))

### Bug Fixes

* **app:** drop needless abstractions and runtime log levels ([#1325](https://github.com/itsDaiton/nebula-chat/issues/1325)) ([38fce40](https://github.com/itsDaiton/nebula-chat/commit/38fce40648fb7efa3b1f09d1406e56e46b328a6f))

## [5.2.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.2.0...nebula-chat-server-v5.2.1) (2026-12-21)


### Bug Fixes

* **contracts,worker:** NEB-1285 Models declare their Parameters ([#1321](https://github.com/itsDaiton/nebula-chat/issues/1321)) ([9a44f26](https://github.com/itsDaiton/nebula-chat/commit/9a44f269c2596ca36692acc9aaa93be448c58452))

## [5.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.1.1...nebula-chat-server-v5.2.0) (2026-12-20)


### Features

* **server,client:** NEB-1284 Premium models closed to Metered users ([#1315](https://github.com/itsDaiton/nebula-chat/issues/1315)) ([630f2a6](https://github.com/itsDaiton/nebula-chat/commit/630f2a60bdcd31cb57990fd368e9262b6434b62e))

## [5.1.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.1.0...nebula-chat-server-v5.1.1) (2026-12-20)


### Bug Fixes

* **deps:** bump the npm-dependencies group across 1 directory with 34 updates ([#1312](https://github.com/itsDaiton/nebula-chat/issues/1312)) ([7b53956](https://github.com/itsDaiton/nebula-chat/commit/7b53956217c678cf0000a52ea995ad63d6f49061))

## [5.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.22...nebula-chat-server-v5.1.0) (2026-12-20)


### Features

* **contracts,errors,server,worker,client:** NEB-1283 Retired models ([#1310](https://github.com/itsDaiton/nebula-chat/issues/1310)) ([c626fae](https://github.com/itsDaiton/nebula-chat/commit/c626faee1f6c5074f75177c2611fe21fc0e21afc))

## [5.0.22](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.21...nebula-chat-server-v5.0.22) (2026-12-16)


### Bug Fixes

* **server:** NEB-1200 prune tests that guard no behavior ([#1298](https://github.com/itsDaiton/nebula-chat/issues/1298)) ([9e1bb84](https://github.com/itsDaiton/nebula-chat/commit/9e1bb847670aaf00134566b9141876a4dabdb103))

## [5.0.21](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.20...nebula-chat-server-v5.0.21) (2026-12-15)


### Bug Fixes

* NEB-1012 tests sweep (X3) ([#1271](https://github.com/itsDaiton/nebula-chat/issues/1271)) ([2d24296](https://github.com/itsDaiton/nebula-chat/commit/2d24296869ea830752ec65bdca64ffa1d75cb8d3))

## [5.0.20](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.19...nebula-chat-server-v5.0.20) (2026-12-15)


### Bug Fixes

* NEB-1012 comments sweep (X2) ([#1269](https://github.com/itsDaiton/nebula-chat/issues/1269)) ([6c53452](https://github.com/itsDaiton/nebula-chat/commit/6c53452ed39b036b9299e7f443a5ad8798d1ab0d))

## [5.0.19](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.18...nebula-chat-server-v5.0.19) (2026-12-15)


### Bug Fixes

* NEB-1012 tooling sweep (X1) ([#1259](https://github.com/itsDaiton/nebula-chat/issues/1259)) ([a18fba0](https://github.com/itsDaiton/nebula-chat/commit/a18fba041c4b677d19c62e89c51687bfe15796ef))

## [5.0.18](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.17...nebula-chat-server-v5.0.18) (2026-12-15)


### Bug Fixes

* **deps:** bump the npm-dependencies group with 48 updates ([#1258](https://github.com/itsDaiton/nebula-chat/issues/1258)) ([c60ce4a](https://github.com/itsDaiton/nebula-chat/commit/c60ce4afb0d64db25739cac41383044499b9ef6c))

## [5.0.17](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.16...nebula-chat-server-v5.0.17) (2026-12-12)


### Bug Fixes

* **worker,server,contracts:** NEB-981 per-question timeout job ([#1229](https://github.com/itsDaiton/nebula-chat/issues/1229)) ([aabdb45](https://github.com/itsDaiton/nebula-chat/commit/aabdb45eeecfc906942d3cc058a6e878ac07f1bb))

## [5.0.16](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.15...nebula-chat-server-v5.0.16) (2026-12-11)


### Bug Fixes

* **worker:** NEB-1010 name each Model tokenizer in the catalog ([#1175](https://github.com/itsDaiton/nebula-chat/issues/1175)) ([5aada10](https://github.com/itsDaiton/nebula-chat/commit/5aada10ede7b083fc83b11857d6be993fbfa2901))

## [5.0.15](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.14...nebula-chat-server-v5.0.15) (2026-12-05)


### Bug Fixes

* **contracts:** NEB-1007 share the reply job base, one script runner, one email link lifetime ([#1100](https://github.com/itsDaiton/nebula-chat/issues/1100)) ([7b21568](https://github.com/itsDaiton/nebula-chat/commit/7b21568e1bc64c4a408a92342ca6efb11dcb967d))

## [5.0.14](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.13...nebula-chat-server-v5.0.14) (2026-12-04)


### Bug Fixes

* **otel:** NEB-1007 one service logger bootstrap, env passed in, withJobSpan ([#1094](https://github.com/itsDaiton/nebula-chat/issues/1094)) ([30769ee](https://github.com/itsDaiton/nebula-chat/commit/30769eee91633dc3be1496cbd71596c174fdb5b3))

## [5.0.13](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.12...nebula-chat-server-v5.0.13) (2026-12-03)


### Bug Fixes

* **redis:** NEB-1007 own the reply-stream protocol in the lib ([#1092](https://github.com/itsDaiton/nebula-chat/issues/1092)) ([61950f5](https://github.com/itsDaiton/nebula-chat/commit/61950f5c17f59acfd8a2cf2e2f64f9a024cae681))

## [5.0.12](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.11...nebula-chat-server-v5.0.12) (2026-12-03)


### Bug Fixes

* **server:** NEB-1008 close the remaining server findings ([#1084](https://github.com/itsDaiton/nebula-chat/issues/1084)) ([f2fe8d7](https://github.com/itsDaiton/nebula-chat/commit/f2fe8d7b22abed96ee04d6ad592478c8768aff81))

## [5.0.11](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.10...nebula-chat-server-v5.0.11) (2026-12-03)


### Bug Fixes

* **server:** NEB-1008 settle the smaller server fixes ([#1076](https://github.com/itsDaiton/nebula-chat/issues/1076)) ([2b6aaa3](https://github.com/itsDaiton/nebula-chat/commit/2b6aaa300a7f7cd9a0d9692cb3806031f1e3e3ca))

## [5.0.10](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.9...nebula-chat-server-v5.0.10) (2026-12-03)


### Bug Fixes

* **deps:** bump the npm-dependencies group across 1 directory with 35 updates ([#1077](https://github.com/itsDaiton/nebula-chat/issues/1077)) ([5ccb866](https://github.com/itsDaiton/nebula-chat/commit/5ccb8668dc702eeae2643d2a65c84898d10ddaae))

## [5.0.9](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.8...nebula-chat-server-v5.0.9) (2026-12-03)


### Bug Fixes

* **server:** NEB-1008 keep each module repository private ([#1066](https://github.com/itsDaiton/nebula-chat/issues/1066)) ([504379d](https://github.com/itsDaiton/nebula-chat/commit/504379dbd1848aaed8804fb0389ea4160d5d5550))

## [5.0.8](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.7...nebula-chat-server-v5.0.8) (2026-12-03)


### Bug Fixes

* **server:** NEB-1008 tidy the module layers ([#1063](https://github.com/itsDaiton/nebula-chat/issues/1063)) ([6f4da9c](https://github.com/itsDaiton/nebula-chat/commit/6f4da9cce4ba60450e9cc6a137b104f3130ce074))

## [5.0.7](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.6...nebula-chat-server-v5.0.7) (2026-12-01)


### Bug Fixes

* **server,openapi:** NEB-1008 split the authGate plugin ([#1057](https://github.com/itsDaiton/nebula-chat/issues/1057)) ([5115479](https://github.com/itsDaiton/nebula-chat/commit/51154790ccf782bdfbb66cc3beb3d2990d45538f))

## [5.0.6](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.5...nebula-chat-server-v5.0.6) (2026-12-01)


### Bug Fixes

* **auth:** NEB-1007 split auth by feature ([#1054](https://github.com/itsDaiton/nebula-chat/issues/1054)) ([5eb0ea4](https://github.com/itsDaiton/nebula-chat/commit/5eb0ea4393f93ca20c439419cafb26be5f07acc5))

## [5.0.5](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.4...nebula-chat-server-v5.0.5) (2026-12-01)


### Bug Fixes

* **server:** NEB-1008 split queue.ts into src/queue ([#1047](https://github.com/itsDaiton/nebula-chat/issues/1047)) ([0239eb2](https://github.com/itsDaiton/nebula-chat/commit/0239eb2a27da8c06cec08c5fd2c47a25aa5843d4))

## [5.0.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.3...nebula-chat-server-v5.0.4) (2026-12-01)


### Bug Fixes

* **contracts:** NEB-1007 contracts owns cross-process values ([#1042](https://github.com/itsDaiton/nebula-chat/issues/1042)) ([5484d45](https://github.com/itsDaiton/nebula-chat/commit/5484d4552f4aee0022769e8453b36ef55e83b201))

## [5.0.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.2...nebula-chat-server-v5.0.3) (2026-11-29)


### Bug Fixes

* **server:** NEB-1008 env helpers in src/env, one placeholder list ([#1037](https://github.com/itsDaiton/nebula-chat/issues/1037)) ([ae7f9c4](https://github.com/itsDaiton/nebula-chat/commit/ae7f9c4838df843c7352b5dd80da40b8f377b133))
* **server:** NEB-1008 one Admin eligibility check, expired bans lift ([#1034](https://github.com/itsDaiton/nebula-chat/issues/1034)) ([c910d4a](https://github.com/itsDaiton/nebula-chat/commit/c910d4a3f19194112fd7069656b7a38c5f3286da))

## [5.0.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.1...nebula-chat-server-v5.0.2) (2026-11-29)


### Bug Fixes

* **server,openapi:** NEB-1008 app.ts is wiring only ([#1032](https://github.com/itsDaiton/nebula-chat/issues/1032)) ([f41757f](https://github.com/itsDaiton/nebula-chat/commit/f41757fc56a1895a2190bedd89fac93ce571ac9c))
* **server:** NEB-1008 one per-User limit hook factory ([#1033](https://github.com/itsDaiton/nebula-chat/issues/1033)) ([1e94d35](https://github.com/itsDaiton/nebula-chat/commit/1e94d3556e9e4f516852d0b224d13cac842a8c66))

## [5.0.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v5.0.0...nebula-chat-server-v5.0.1) (2026-11-29)


### Bug Fixes

* **server:** NEB-1008 define a Model call's cost once ([#1029](https://github.com/itsDaiton/nebula-chat/issues/1029)) ([d0af94b](https://github.com/itsDaiton/nebula-chat/commit/d0af94ba12ea07e031655e010b917fdcc185349d))

## [5.0.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.34.3...nebula-chat-server-v5.0.0) (2026-11-29)


### ⚠ BREAKING CHANGES

* **server,openapi:** NEB-1008 error responses follow Access level ([#1025](https://github.com/itsDaiton/nebula-chat/issues/1025))

### Bug Fixes

* **server,openapi:** NEB-1008 error responses follow Access level ([#1025](https://github.com/itsDaiton/nebula-chat/issues/1025)) ([2bd5d3f](https://github.com/itsDaiton/nebula-chat/commit/2bd5d3f974ec75b85912785708d72a253ffa9df7))

## [4.34.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.34.2...nebula-chat-server-v4.34.3) (2026-11-29)


### Bug Fixes

* **server:** NEB-1008 share UTC-day maths and stats in utils ([#1020](https://github.com/itsDaiton/nebula-chat/issues/1020)) ([ce6c9a9](https://github.com/itsDaiton/nebula-chat/commit/ce6c9a9cd8d042e18d04300f55605d0205db0ec9))

## [4.34.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.34.1...nebula-chat-server-v4.34.2) (2026-11-29)


### Bug Fixes

* **server:** NEB-1008 share pagination and query schemas in utils ([#1018](https://github.com/itsDaiton/nebula-chat/issues/1018)) ([17cea94](https://github.com/itsDaiton/nebula-chat/commit/17cea948051bf63456b6262d9ba81919aca7f867))

## [4.34.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.34.0...nebula-chat-server-v4.34.1) (2026-11-28)


### Bug Fixes

* **server:** NEB-1008 split modules/admin into feature folders ([#1013](https://github.com/itsDaiton/nebula-chat/issues/1013)) ([1c96ae9](https://github.com/itsDaiton/nebula-chat/commit/1c96ae934ab9f7df105781bcbe4727c7ebb6b528))

## [4.34.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.33.1...nebula-chat-server-v4.34.0) (2026-11-27)


### Features

* **server,client:** NEB-886 Runs tab on Model usage ([#997](https://github.com/itsDaiton/nebula-chat/issues/997)) ([c5fe1ad](https://github.com/itsDaiton/nebula-chat/commit/c5fe1ade89f556306aa6fa0c628178e3aa3de8d5))

## [4.33.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.33.0...nebula-chat-server-v4.33.1) (2026-11-27)


### Bug Fixes

* **worker:** NEB-831 skip Session summary on a first message ([#995](https://github.com/itsDaiton/nebula-chat/issues/995)) ([d1a8354](https://github.com/itsDaiton/nebula-chat/commit/d1a83540a43200a439f69e9c7351d8c466c8b2fe))

## [4.33.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.32.0...nebula-chat-server-v4.33.0) (2026-11-27)


### Features

* **client,server:** NEB-903 worker health and queues on Operations ([#993](https://github.com/itsDaiton/nebula-chat/issues/993)) ([795a41a](https://github.com/itsDaiton/nebula-chat/commit/795a41a92c82ef32793f888e2bdc4a65159a9fea))

## [4.32.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.31.1...nebula-chat-server-v4.32.0) (2026-11-27)


### Features

* **client,server:** NEB-902 admin log levels on an Operations page ([#986](https://github.com/itsDaiton/nebula-chat/issues/986)) ([7275bef](https://github.com/itsDaiton/nebula-chat/commit/7275bef573661a9da8903394bf242a10434fda23))

## [4.31.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.31.0...nebula-chat-server-v4.31.1) (2026-11-27)


### Bug Fixes

* **server:** NEB-818 Redis eviction policy, cold-start 503s, Knip ([#980](https://github.com/itsDaiton/nebula-chat/issues/980)) ([d15db8b](https://github.com/itsDaiton/nebula-chat/commit/d15db8b6573411069ff639d642f809df429a8c78))

## [4.31.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.30.5...nebula-chat-server-v4.31.0) (2026-11-27)


### Features

* **client,server:** NEB-901 admin Runs page with audited Run view ([#975](https://github.com/itsDaiton/nebula-chat/issues/975)) ([c1037bc](https://github.com/itsDaiton/nebula-chat/commit/c1037bc28de5953b794c3c5b88034f4c81d10f4b))

## [4.30.5](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.30.4...nebula-chat-server-v4.30.5) (2026-11-27)


### Bug Fixes

* **server,client:** NEB-895 split the ban reason from an internal note ([#974](https://github.com/itsDaiton/nebula-chat/issues/974)) ([3d74b28](https://github.com/itsDaiton/nebula-chat/commit/3d74b2858f452b6aa95854f86b48b678814d9846))

## [4.30.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.30.3...nebula-chat-server-v4.30.4) (2026-11-24)


### Bug Fixes

* **server:** NEB-894 typed responses and redacted logs ([#968](https://github.com/itsDaiton/nebula-chat/issues/968)) ([0f25190](https://github.com/itsDaiton/nebula-chat/commit/0f25190c4d80b6120f65c572dbf3f40061afeae9))

## [4.30.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.30.2...nebula-chat-server-v4.30.3) (2026-11-24)


### Bug Fixes

* **server:** NEB-892 privileged routes answer 404 to outsiders ([#969](https://github.com/itsDaiton/nebula-chat/issues/969)) ([1c2a725](https://github.com/itsDaiton/nebula-chat/commit/1c2a7254d868e3a39c7c31a23aba560f71fa4ad6))

## [4.30.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.30.1...nebula-chat-server-v4.30.2) (2026-11-24)


### Bug Fixes

* **deps:** bump the npm-dependencies group across 1 directory with 27 updates ([#966](https://github.com/itsDaiton/nebula-chat/issues/966)) ([8a087bf](https://github.com/itsDaiton/nebula-chat/commit/8a087bf34db3f6f985f267f11e0598a99de97961))

## [4.30.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.30.0...nebula-chat-server-v4.30.1) (2026-11-23)


### Bug Fixes

* **server:** NEB-893 another User's record is a 404 in the query ([#961](https://github.com/itsDaiton/nebula-chat/issues/961)) ([a69652e](https://github.com/itsDaiton/nebula-chat/commit/a69652e66e603938a2e5beacb4db5d43160d2de9))

## [4.30.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.29.2...nebula-chat-server-v4.30.0) (2026-11-23)


### Features

* **server,client:** NEB-823 let a User store and use an Own key ([#944](https://github.com/itsDaiton/nebula-chat/issues/944)) ([1bfea8a](https://github.com/itsDaiton/nebula-chat/commit/1bfea8ae6c47fcb27279c685246261c034262829))

## [4.29.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.29.1...nebula-chat-server-v4.29.2) (2026-11-22)


### Bug Fixes

* **server:** exempt Admins from the Spend allowance ([#939](https://github.com/itsDaiton/nebula-chat/issues/939)) ([c9054d2](https://github.com/itsDaiton/nebula-chat/commit/c9054d2e6ff84fec47ca786b0a79e2fc39ba433d))

## [4.29.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.29.0...nebula-chat-server-v4.29.1) (2026-11-22)


### Bug Fixes

* **server:** NEB-896 security headers and an Origin check on mutations ([#935](https://github.com/itsDaiton/nebula-chat/issues/935)) ([b249865](https://github.com/itsDaiton/nebula-chat/commit/b2498655b850e114d38f4ba97de1163ccd8aafa7))

## [4.29.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.28.3...nebula-chat-server-v4.29.0) (2026-11-22)


### Features

* **server,client:** NEB-832 fix Reply mode per Session ([#932](https://github.com/itsDaiton/nebula-chat/issues/932)) ([fa29897](https://github.com/itsDaiton/nebula-chat/commit/fa29897b8d002165460ec13917206559d3094425))

## [4.28.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.28.2...nebula-chat-server-v4.28.3) (2026-11-22)


### Bug Fixes

* **server:** NEB-897 rate limits keyed on the real client IP ([#931](https://github.com/itsDaiton/nebula-chat/issues/931)) ([b7e3bee](https://github.com/itsDaiton/nebula-chat/commit/b7e3bee2158974b6ba1e06c78447d1892d4be6a2))

## [4.28.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.28.1...nebula-chat-server-v4.28.2) (2026-11-21)


### Bug Fixes

* **server:** NEB-891 every route declares its Access level ([#924](https://github.com/itsDaiton/nebula-chat/issues/924)) ([e6cd22d](https://github.com/itsDaiton/nebula-chat/commit/e6cd22d6582084d272f5d2c9c48660ad764c8a22))

## [4.28.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.28.0...nebula-chat-server-v4.28.1) (2026-11-21)


### Bug Fixes

* **server:** NEB-898 env hardening and the API docs flag ([#923](https://github.com/itsDaiton/nebula-chat/issues/923)) ([848168f](https://github.com/itsDaiton/nebula-chat/commit/848168fc692616dfdc86a81748859564af24b221))

## [4.28.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.27.4...nebula-chat-server-v4.28.0) (2026-11-21)


### Features

* **server,client,db:** NEB-820 Spend allowance on the Operator key ([#919](https://github.com/itsDaiton/nebula-chat/issues/919)) ([57c2a10](https://github.com/itsDaiton/nebula-chat/commit/57c2a100b405ca8d84935e76fe76668c2320029a))

## [4.27.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.27.3...nebula-chat-server-v4.27.4) (2026-11-21)


### Bug Fixes

* **client,server:** NEB-841 count Pending-deletion Admins as peers ([#917](https://github.com/itsDaiton/nebula-chat/issues/917)) ([17cc489](https://github.com/itsDaiton/nebula-chat/commit/17cc489b070971a59b8f112f3a2450ae543da13a))

## [4.27.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.27.2...nebula-chat-server-v4.27.3) (2026-11-21)


### Bug Fixes

* **client,server:** NEB-841 expose admin User role for Admin revoke ([#915](https://github.com/itsDaiton/nebula-chat/issues/915)) ([ad168cd](https://github.com/itsDaiton/nebula-chat/commit/ad168cd74073b1c3164b15005e6cdcacaf8a62f3))

## [4.27.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.27.1...nebula-chat-server-v4.27.2) (2026-11-20)


### Bug Fixes

* bump the npm-dependencies group across 1 directory with 30 updates ([#913](https://github.com/itsDaiton/nebula-chat/issues/913)) ([c142658](https://github.com/itsDaiton/nebula-chat/commit/c142658580a58d3cfee4d3b83ba7bcf9826d6433))

## [4.27.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.27.0...nebula-chat-server-v4.27.1) (2026-11-20)


### Bug Fixes

* **server:** NEB-887 block better-auth admin endpoints at the source ([#906](https://github.com/itsDaiton/nebula-chat/issues/906)) ([fcd5ac5](https://github.com/itsDaiton/nebula-chat/commit/fcd5ac563f0b5e80d3dacf939d64a291e29bb1fe))

## [4.27.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.26.1...nebula-chat-server-v4.27.0) (2026-11-17)


### Features

* **client:** NEB-570 estimated spend on admin Overview ([#876](https://github.com/itsDaiton/nebula-chat/issues/876)) ([b9433ef](https://github.com/itsDaiton/nebula-chat/commit/b9433ef2cd86167224b521027e7b75544afd4e0d))

## [4.26.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.26.0...nebula-chat-server-v4.26.1) (2026-11-17)


### Bug Fixes

* **server:** stop leaking schema and framework error text to the client ([#874](https://github.com/itsDaiton/nebula-chat/issues/874)) ([bca61b1](https://github.com/itsDaiton/nebula-chat/commit/bca61b11aa420a559c3906b25c955990e2b14312))

## [4.26.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.25.1...nebula-chat-server-v4.26.0) (2026-11-17)


### Features

* **client:** NEB-569 admin Model usage page ([#871](https://github.com/itsDaiton/nebula-chat/issues/871)) ([f935960](https://github.com/itsDaiton/nebula-chat/commit/f9359608e5ef335a74593ab9150f8a0c44fa3d25))

## [4.25.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.25.0...nebula-chat-server-v4.25.1) (2026-11-17)


### Bug Fixes

* **server,client:** NEB-560 show daily active Users to one decimal ([#870](https://github.com/itsDaiton/nebula-chat/issues/870)) ([06c9825](https://github.com/itsDaiton/nebula-chat/commit/06c98254516746d95a5e4c482476d2d64d19bbc7))

## [4.25.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.24.1...nebula-chat-server-v4.25.0) (2026-11-17)


### Features

* **server,client:** NEB-560 admin Overview with activity KPIs ([#862](https://github.com/itsDaiton/nebula-chat/issues/862)) ([2d73fe3](https://github.com/itsDaiton/nebula-chat/commit/2d73fe3dd5d52683041b5efc5743a3a56b7e1a7d))

## [4.24.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.24.0...nebula-chat-server-v4.24.1) (2026-11-17)


### Bug Fixes

* **server:** drop unused session validation exports ([#851](https://github.com/itsDaiton/nebula-chat/issues/851)) ([f8202ec](https://github.com/itsDaiton/nebula-chat/commit/f8202ec2c014dff2e7bf8b9c74c1d131fa0b0324))

## [4.24.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.23.0...nebula-chat-server-v4.24.0) (2026-11-17)


### Features

* **server:** NEB-782 Audit log order, total and labels, wired to the client ([#846](https://github.com/itsDaiton/nebula-chat/issues/846)) ([58dc75e](https://github.com/itsDaiton/nebula-chat/commit/58dc75e4b570501dc595731b49a2ea7318528ebd))

## [4.23.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.22.2...nebula-chat-server-v4.23.0) (2026-11-16)


### Features

* **client:** NEB-559 admin Sessions page with a read-only, audited transcript ([#839](https://github.com/itsDaiton/nebula-chat/issues/839)) ([fdbe406](https://github.com/itsDaiton/nebula-chat/commit/fdbe4062e7e7ec0bf5a30276d9e0792643821f07))

## [4.22.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.22.1...nebula-chat-server-v4.22.2) (2026-11-16)


### Bug Fixes

* **server:** qualify columns in admin user list subqueries ([#811](https://github.com/itsDaiton/nebula-chat/issues/811)) ([74606df](https://github.com/itsDaiton/nebula-chat/commit/74606df09ab07cda7e32a5602f6d603d10391496))

## [4.22.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.22.0...nebula-chat-server-v4.22.1) (2026-11-15)


### Bug Fixes

* **server:** adhoc retry the worker wake ping and log who answered ([#803](https://github.com/itsDaiton/nebula-chat/issues/803)) ([8a5cd8e](https://github.com/itsDaiton/nebula-chat/commit/8a5cd8e0e2f5f481d6afe697e49006c8afdda9d0))

## [4.22.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.21.0...nebula-chat-server-v4.22.0) (2026-11-15)


### Features

* **client:** NEB-557 admin Users page with search, filters and a detail panel ([#800](https://github.com/itsDaiton/nebula-chat/issues/800)) ([1dd5b11](https://github.com/itsDaiton/nebula-chat/commit/1dd5b11feb7c1f7e39e70850a0409937af7faf7c))

## [4.21.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.20.1...nebula-chat-server-v4.21.0) (2026-11-14)


### Features

* **cli:** NEB-563 nebula login, whoami, logout and the /device page ([#796](https://github.com/itsDaiton/nebula-chat/issues/796)) ([891eaea](https://github.com/itsDaiton/nebula-chat/commit/891eaeaa1b6c084b76f0f4a4a486f118d273e1ca))

## [4.20.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.20.0...nebula-chat-server-v4.20.1) (2026-11-10)


### Bug Fixes

* **server:** NEB-743 bound the shutdown drain so a reload frees the port ([#776](https://github.com/itsDaiton/nebula-chat/issues/776)) ([b40e26f](https://github.com/itsDaiton/nebula-chat/commit/b40e26ffff23efb7451ad1eb8455d5a7c88d93e7))

## [4.20.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.19.0...nebula-chat-server-v4.20.0) (2026-11-10)


### Features

* **client:** NEB-362 Run inspection view ([#768](https://github.com/itsDaiton/nebula-chat/issues/768)) ([19959ed](https://github.com/itsDaiton/nebula-chat/commit/19959ed2847210d703ab1e5b71b78a158111ca38))

## [4.19.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.18.0...nebula-chat-server-v4.19.0) (2026-11-08)


### Features

* **client:** NEB-677 rename a Session from the header title ([#761](https://github.com/itsDaiton/nebula-chat/issues/761)) ([04f915d](https://github.com/itsDaiton/nebula-chat/commit/04f915d747289da16c70b8b766adb9bb2b19f6f9))

## [4.18.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.17.0...nebula-chat-server-v4.18.0) (2026-11-08)


### Features

* **server,client:** NEB-729 show archive time and message count on archived Sessions ([#757](https://github.com/itsDaiton/nebula-chat/issues/757)) ([a95fbff](https://github.com/itsDaiton/nebula-chat/commit/a95fbffb350ca12acc7d40ea8a4c2e3437d78120))

## [4.17.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.16.0...nebula-chat-server-v4.17.0) (2026-11-08)


### Features

* **server:** NEB-607 let operators change and read the worker's log levels ([#755](https://github.com/itsDaiton/nebula-chat/issues/755)) ([1d36f1d](https://github.com/itsDaiton/nebula-chat/commit/1d36f1da0018bef5b8b11738051edf88aa3eedc9))

## [4.16.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.15.1...nebula-chat-server-v4.16.0) (2026-11-08)


### Features

* **client:** NEB-566 the model picker reads GET /api/models ([#753](https://github.com/itsDaiton/nebula-chat/issues/753)) ([72ed45a](https://github.com/itsDaiton/nebula-chat/commit/72ed45abfc0919bf422c062a5a17f0e5c1e833b6))

## [4.15.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.15.0...nebula-chat-server-v4.15.1) (2026-11-01)


### Bug Fixes

* **server:** qualify the Run cost column in the Message listing ([#726](https://github.com/itsDaiton/nebula-chat/issues/726)) ([0d7bba0](https://github.com/itsDaiton/nebula-chat/commit/0d7bba0938c40b6da314ac916d316d7a47dc7655))

## [4.15.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.14.0...nebula-chat-server-v4.15.0) (2026-10-31)


### Features

* **worker:** NEB-585 let the Orchestrator ask one Clarifying question ([#716](https://github.com/itsDaiton/nebula-chat/issues/716)) ([df217d2](https://github.com/itsDaiton/nebula-chat/commit/df217d2bf7c13369d64bd93f0729f910c9f4e8b6)), closes [#585](https://github.com/itsDaiton/nebula-chat/issues/585)

## [4.14.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.13.0...nebula-chat-server-v4.14.0) (2026-10-31)


### Features

* **worker:** NEB-545 daily Purge of expired Pending deletion and inactive Guests ([#711](https://github.com/itsDaiton/nebula-chat/issues/711)) ([88e021f](https://github.com/itsDaiton/nebula-chat/commit/88e021f49f6e3eb0973feff918d7154af7231da0))

## [4.13.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.12.0...nebula-chat-server-v4.13.0) (2026-10-31)


### Features

* **server:** NEB-541 Admin reads any User's Sessions and Messages, each read audited ([#707](https://github.com/itsDaiton/nebula-chat/issues/707)) ([ae9e5e3](https://github.com/itsDaiton/nebula-chat/commit/ae9e5e37a514323d5e57a5c91a004e45f12aeee3))

## [4.12.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.11.0...nebula-chat-server-v4.12.0) (2026-10-31)


### Features

* **server:** NEB-665 Messages carry their Model, estimated cost, Run and context usage ([#704](https://github.com/itsDaiton/nebula-chat/issues/704)) ([c9bf8b3](https://github.com/itsDaiton/nebula-chat/commit/c9bf8b33f1bac83076aed43f18b1e986c661b6ca))

## [4.11.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.10.0...nebula-chat-server-v4.11.0) (2026-10-31)


### Features

* **server:** NEB-542 Admin grants and revokes the Admin role and bans and unbans Users ([#702](https://github.com/itsDaiton/nebula-chat/issues/702)) ([29abb1a](https://github.com/itsDaiton/nebula-chat/commit/29abb1a3f14e0c3077ef640470070811b5d6eb19))

## [4.10.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.9.1...nebula-chat-server-v4.10.0) (2026-10-31)


### Features

* **server:** NEB-540 Admin reads the User list and a User's details ([#697](https://github.com/itsDaiton/nebula-chat/issues/697)) ([838729a](https://github.com/itsDaiton/nebula-chat/commit/838729a572dcd8bde13cd94ee1f5949b1842e441))
* **server:** NEB-544 Account deletion starts a 30-day Pending deletion ([#699](https://github.com/itsDaiton/nebula-chat/issues/699)) ([cbf636b](https://github.com/itsDaiton/nebula-chat/commit/cbf636b24371eb59794459f1c20494898e4479d2))

## [4.9.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.9.0...nebula-chat-server-v4.9.1) (2026-10-31)


### Bug Fixes

* **agents:** NEB-689 split server and client AGENTS.md into path-scoped rules ([#698](https://github.com/itsDaiton/nebula-chat/issues/698)) ([7281fc5](https://github.com/itsDaiton/nebula-chat/commit/7281fc540d88afb2a3dc81a3995d2742b7fb038e))

## [4.9.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.8.0...nebula-chat-server-v4.9.0) (2026-10-31)


### Features

* **server:** NEB-539 admin gate, Audit log and Operator admin routes ([#695](https://github.com/itsDaiton/nebula-chat/issues/695)) ([e044c81](https://github.com/itsDaiton/nebula-chat/commit/e044c818fbaf52095e2b9bda952d77c48eafb918)), closes [#539](https://github.com/itsDaiton/nebula-chat/issues/539)

## [4.8.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.7.2...nebula-chat-server-v4.8.0) (2026-10-31)


### Features

* **auth:** NEB-538 enable the admin and two-factor plugins with the Audit log table ([#691](https://github.com/itsDaiton/nebula-chat/issues/691)) ([abff13c](https://github.com/itsDaiton/nebula-chat/commit/abff13c83f31d750867fd44082e7770af45059cf))

## [4.7.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.7.1...nebula-chat-server-v4.7.2) (2026-10-30)


### Bug Fixes

* Claude Code harness, skills update and GLOSSARY.md ([#688](https://github.com/itsDaiton/nebula-chat/issues/688)) ([17abd54](https://github.com/itsDaiton/nebula-chat/commit/17abd5450d4020b267c8e8b07579f23da90bb2e5))

## [4.7.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.7.0...nebula-chat-server-v4.7.1) (2026-10-29)


### Bug Fixes

* **worker:** NEB-671 omit unsupported sampling parameters per Model ([#684](https://github.com/itsDaiton/nebula-chat/issues/684)) ([ab86f47](https://github.com/itsDaiton/nebula-chat/commit/ab86f477b348d02040601e0227918db399ee8475))

## [4.7.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.6.0...nebula-chat-server-v4.7.0) (2026-10-28)


### Features

* **server:** Session search matches Message content and returns a snippet ([#680](https://github.com/itsDaiton/nebula-chat/issues/680)) ([367cf88](https://github.com/itsDaiton/nebula-chat/commit/367cf8835471ce9b00ac8d79e9fc28fd3f1753ac))

## [4.6.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.5.0...nebula-chat-server-v4.6.0) (2026-10-27)


### Features

* **server:** NEB-543 Users archive and restore their Sessions ([#673](https://github.com/itsDaiton/nebula-chat/issues/673)) ([64e909a](https://github.com/itsDaiton/nebula-chat/commit/64e909a9a1a86167abb26766ccc69569ad771abe))

## [4.5.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.4.0...nebula-chat-server-v4.5.0) (2026-10-26)


### Features

* **worker:** NEB-361 resume Runs from their checkpoint and enforce failure end states ([#663](https://github.com/itsDaiton/nebula-chat/issues/663)) ([7b89c2f](https://github.com/itsDaiton/nebula-chat/commit/7b89c2fa48d978b4badc2bf7210fbc9c91b0d829))

## [4.4.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.3.0...nebula-chat-server-v4.4.0) (2026-10-26)


### Features

* **worker:** NEB-359 Runs with Intake Agents, Brief and Output Agent ([#651](https://github.com/itsDaiton/nebula-chat/issues/651)) ([d74c64e](https://github.com/itsDaiton/nebula-chat/commit/d74c64edb494ba93bb6cb76236dafb268c83f905)), closes [#359](https://github.com/itsDaiton/nebula-chat/issues/359)

## [4.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.2.0...nebula-chat-server-v4.3.0) (2026-10-25)


### Features

* **contracts:** NEB-565 model catalog, GET /api/models and prices ([#643](https://github.com/itsDaiton/nebula-chat/issues/643)) ([60856ed](https://github.com/itsDaiton/nebula-chat/commit/60856ed5f08c2fb8b93726617128a1a3f69c0458))

## [4.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.1.1...nebula-chat-server-v4.2.0) (2026-10-25)


### Features

* **worker:** NEB-357 propagate one OTel trace across server, queue and worker ([#637](https://github.com/itsDaiton/nebula-chat/issues/637)) ([7046d62](https://github.com/itsDaiton/nebula-chat/commit/7046d624d9e9c7440e469e2c89b00eca9201ad99))

## [4.1.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.1.0...nebula-chat-server-v4.1.1) (2026-10-24)


### Bug Fixes

* **agents:** slim agent docs, drop home-grown skills, trim heavy comments ([#627](https://github.com/itsDaiton/nebula-chat/issues/627)) ([acf7b7c](https://github.com/itsDaiton/nebula-chat/commit/acf7b7cb6c96b0103eb27382a77043d4133a615c))

## [4.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.0.3...nebula-chat-server-v4.1.0) (2026-10-24)


### Features

* **worker:** NEB-355 make reply streams resumable and cancellable ([#621](https://github.com/itsDaiton/nebula-chat/issues/621)) ([75c9975](https://github.com/itsDaiton/nebula-chat/commit/75c99750070d7806cd96ccf71731b501d0eb7e23))

## [4.0.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.0.2...nebula-chat-server-v4.0.3) (2026-10-24)


### Bug Fixes

* **server:** NEB-618 rename the [@backend](https://github.com/backend) path alias to [@server](https://github.com/server) ([#619](https://github.com/itsDaiton/nebula-chat/issues/619)) ([7c26a6c](https://github.com/itsDaiton/nebula-chat/commit/7c26a6c502683720c7e3d923d9b65ac86317752c))

## [4.0.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.0.1...nebula-chat-server-v4.0.2) (2026-10-23)


### Bug Fixes

* **server:** NEB-609 delete the stored Profile image when an account is deleted ([#616](https://github.com/itsDaiton/nebula-chat/issues/616)) ([cd1eeda](https://github.com/itsDaiton/nebula-chat/commit/cd1eeda0d084c7463f96cfab4ebc9062a99863c2))

## [4.0.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v4.0.0...nebula-chat-server-v4.0.1) (2026-10-23)


### Bug Fixes

* **deps:** patch the Node.js October 2026 security release and vulnerable deps ([#610](https://github.com/itsDaiton/nebula-chat/issues/610)) ([c86fd52](https://github.com/itsDaiton/nebula-chat/commit/c86fd52eb8fd982c81135b3d81ed1df5efb7fdab))

## [4.0.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v3.0.0...nebula-chat-server-v4.0.0) (2026-10-20)


### ⚠ BREAKING CHANGES

* NEB-354 release the worker split as breaking for server and openapi ([#603](https://github.com/itsDaiton/nebula-chat/issues/603))

### Features

* NEB-354 release the worker split as breaking for server and openapi ([#603](https://github.com/itsDaiton/nebula-chat/issues/603)) ([fd6d395](https://github.com/itsDaiton/nebula-chat/commit/fd6d39590a6e17ff62bc3a47366ae93b88120050))
* **worker:** NEB-354 produce Direct replies in a dedicated worker app via BullMQ and Redis Streams ([#601](https://github.com/itsDaiton/nebula-chat/issues/601)) ([69ac0b4](https://github.com/itsDaiton/nebula-chat/commit/69ac0b43aba769dcbfccbb61ef7fa66cd8d571d4))

## [3.0.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.10.0...nebula-chat-server-v3.0.0) (2026-10-19)


### ⚠ BREAKING CHANGES

* **messages:** NEB-353 remove the unused system role from Message ([#599](https://github.com/itsDaiton/nebula-chat/issues/599))

### Bug Fixes

* **messages:** NEB-353 remove the unused system role from Message ([#599](https://github.com/itsDaiton/nebula-chat/issues/599)) ([80ff6ac](https://github.com/itsDaiton/nebula-chat/commit/80ff6ac1869cd0237a4f0ba451c5e085244f17ff))

## [2.10.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.9.0...nebula-chat-server-v2.10.0) (2026-10-19)


### Features

* **cli:** add nebula log-level get, reading levels from every server instance ([#592](https://github.com/itsDaiton/nebula-chat/issues/592)) ([b64556e](https://github.com/itsDaiton/nebula-chat/commit/b64556eca2538515a32edd5b472151fe8e187835))

## [2.9.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.8.1...nebula-chat-server-v2.9.0) (2026-10-19)


### Features

* **sessions:** NEB-352 rename Conversation to Session end to end ([#588](https://github.com/itsDaiton/nebula-chat/issues/588)) ([4d8e9c5](https://github.com/itsDaiton/nebula-chat/commit/4d8e9c58949d573ba641f476095f920645fdec74))

## [2.8.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.8.0...nebula-chat-server-v2.8.1) (2026-10-18)


### Bug Fixes

* **repo:** NEB-526 rename apps to apps/client and apps/server as @nebula-chat/&lt;app&gt; ([#577](https://github.com/itsDaiton/nebula-chat/issues/577)) ([fe5ab0a](https://github.com/itsDaiton/nebula-chat/commit/fe5ab0aa5fedb1a769a22d7cf7433d2c4e45921d)), closes [#526](https://github.com/itsDaiton/nebula-chat/issues/526)

## [2.8.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.7.1...nebula-chat-server-v2.8.0) (2026-10-17)


### Features

* **otel:** NEB-371 export logs over OTLP to Grafana Loki ([#513](https://github.com/itsDaiton/nebula-chat/issues/513)) ([aa17553](https://github.com/itsDaiton/nebula-chat/commit/aa17553081239abfd33b9bb9bc82a4bd379ca7e8))

## [2.7.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.7.0...nebula-chat-server-v2.7.1) (2026-10-16)


### Bug Fixes

* **db:** log and survive idle Postgres connection errors ([#512](https://github.com/itsDaiton/nebula-chat/issues/512)) ([32e170f](https://github.com/itsDaiton/nebula-chat/commit/32e170f5c7a44cc3bb52a7dff3b4de3a4db5af3a))

## [2.7.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.6.0...nebula-chat-server-v2.7.0) (2026-10-11)


### Features

* **server:** NEB-462 expose the message allowance as a read endpoint ([#509](https://github.com/itsDaiton/nebula-chat/issues/509)) ([3177464](https://github.com/itsDaiton/nebula-chat/commit/3177464f5f8abd7f61382e6d2d87a3ea6cb581b9))

## [2.6.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.5.3...nebula-chat-server-v2.6.0) (2026-10-11)


### Features

* **auth:** NEB-471 NEB-472 NEB-473 Profile images ([#502](https://github.com/itsDaiton/nebula-chat/issues/502)) ([f6c1da5](https://github.com/itsDaiton/nebula-chat/commit/f6c1da596344946fd4c3cb5f93db38ac3df23046))

## [2.5.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.5.2...nebula-chat-server-v2.5.3) (2026-10-10)


### Bug Fixes

* **server:** restart dev server on .env changes via nodemon ([#493](https://github.com/itsDaiton/nebula-chat/issues/493)) ([2b90ee8](https://github.com/itsDaiton/nebula-chat/commit/2b90ee82358628eafa51882ad70bafceb929cb6b))

## [2.5.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.5.1...nebula-chat-server-v2.5.2) (2026-10-09)


### Bug Fixes

* **server:** NEB-447 redact the password-reset token from request logs ([#483](https://github.com/itsDaiton/nebula-chat/issues/483)) ([fd85730](https://github.com/itsDaiton/nebula-chat/commit/fd85730290bee58b8ee512aedf23c1b78a5bcaa1))

## [2.5.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.5.0...nebula-chat-server-v2.5.1) (2026-10-06)


### Bug Fixes

* **server:** exit promptly on shutdown so dev reloads are not stalled ([#478](https://github.com/itsDaiton/nebula-chat/issues/478)) ([520c0a7](https://github.com/itsDaiton/nebula-chat/commit/520c0a7d6954e934e4cfc5532ce03c25fbe5344b))

## [2.5.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.4.4...nebula-chat-server-v2.5.0) (2026-10-06)


### Features

* **auth:** NEB-342 add Google and GitHub social sign-in ([#475](https://github.com/itsDaiton/nebula-chat/issues/475)) ([de3bdd8](https://github.com/itsDaiton/nebula-chat/commit/de3bdd8d2a01730b76ad51ab3e4a874439af9c36))

## [2.4.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.4.3...nebula-chat-server-v2.4.4) (2026-10-05)


### Bug Fixes

* **docs:** add Metered user to the glossary and tighten Message allowance ([#456](https://github.com/itsDaiton/nebula-chat/issues/456)) ([7356d75](https://github.com/itsDaiton/nebula-chat/commit/7356d75e10f34e0a135ac2091d8b7408aa9b4848))

## [2.4.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.4.2...nebula-chat-server-v2.4.3) (2026-10-05)


### Bug Fixes

* **dev:** drop password segment from example DB URLs for secretlint ([#457](https://github.com/itsDaiton/nebula-chat/issues/457)) ([2c398f4](https://github.com/itsDaiton/nebula-chat/commit/2c398f457a7001566418326fccb54b56be3d245b))

## [2.4.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.4.1...nebula-chat-server-v2.4.2) (2026-10-05)


### Bug Fixes

* **dev:** move docker-compose.yml to the repo root ([#451](https://github.com/itsDaiton/nebula-chat/issues/451)) ([e50a462](https://github.com/itsDaiton/nebula-chat/commit/e50a46230f9795908782ae59c6d31bc43d0b90e6))

## [2.4.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.4.0...nebula-chat-server-v2.4.1) (2026-10-04)


### Bug Fixes

* point the API at api.nebula-chat.cz and document the same-site cookie rule ([#449](https://github.com/itsDaiton/nebula-chat/issues/449)) ([17af975](https://github.com/itsDaiton/nebula-chat/commit/17af975c468e6c85bf4ccf173f413b2d6bd0edbc))

## [2.4.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.3.7...nebula-chat-server-v2.4.0) (2026-10-04)


### Features

* **auth:** NEB-341 add email verification and password reset via Resend ([#445](https://github.com/itsDaiton/nebula-chat/issues/445)) ([2314bb8](https://github.com/itsDaiton/nebula-chat/commit/2314bb881fd672457e65a7ebf56e780d6a91e7e8))

## [2.3.7](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.3.6...nebula-chat-server-v2.3.7) (2026-10-04)


### Bug Fixes

* **server:** grant redis DAC_OVERRIDE so the entrypoint can traverse appendonlydir ([#442](https://github.com/itsDaiton/nebula-chat/issues/442)) ([df5d437](https://github.com/itsDaiton/nebula-chat/commit/df5d43703b3ed5dcfa01531a19d3595e6871d7d1))

## [2.3.6](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.3.5...nebula-chat-server-v2.3.6) (2026-10-03)


### Bug Fixes

* move zod to the pnpm catalog ([#439](https://github.com/itsDaiton/nebula-chat/issues/439)) ([7ce238d](https://github.com/itsDaiton/nebula-chat/commit/7ce238d413bd2097adff9af911dbb997de87f9eb))

## [2.3.5](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.3.4...nebula-chat-server-v2.3.5) (2026-10-03)


### Bug Fixes

* **server:** validate CLIENT_URL and SERVER_URL as http(s) origins ([#436](https://github.com/itsDaiton/nebula-chat/issues/436)) ([c81a461](https://github.com/itsDaiton/nebula-chat/commit/c81a4617ec2cb44ae84f725c5bd7c6a9a8de0eaa))

## [2.3.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.3.3...nebula-chat-server-v2.3.4) (2026-10-03)


### Bug Fixes

* **server:** keep the capabilities postgres and redis need to start ([#433](https://github.com/itsDaiton/nebula-chat/issues/433)) ([e7974e8](https://github.com/itsDaiton/nebula-chat/commit/e7974e89a4cb7c367a24a450fb5d81e04b6c1ee2))
* **server:** treat an empty OPERATOR_TOKEN as unset ([#432](https://github.com/itsDaiton/nebula-chat/issues/432)) ([6d480d4](https://github.com/itsDaiton/nebula-chat/commit/6d480d4eb0767bb1a99a629fa1a14024933ed2bc))

## [2.3.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.3.2...nebula-chat-server-v2.3.3) (2026-10-02)


### Bug Fixes

* **server:** NEB-415 add CORS headers to /api/auth/* responses ([#424](https://github.com/itsDaiton/nebula-chat/issues/424)) ([3a6aef8](https://github.com/itsDaiton/nebula-chat/commit/3a6aef868d8f4adff6ee0f8a7ed1a60619916bb8))
* **server:** NEB-423 forward @fastify/cors headers onto the chat stream ([#425](https://github.com/itsDaiton/nebula-chat/issues/425)) ([fe75351](https://github.com/itsDaiton/nebula-chat/commit/fe753515f13b242238c0d8d67a29aeb415ae1275))

## [2.3.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.3.1...nebula-chat-server-v2.3.2) (2026-10-02)


### Bug Fixes

* **redis:** open the connection before the first authStore command ([#410](https://github.com/itsDaiton/nebula-chat/issues/410)) ([c5366dc](https://github.com/itsDaiton/nebula-chat/commit/c5366dcc54ec62c84fe7d3813b25daa36340e704))
* **server:** tighten the auth catch-all failure comments and status ([#418](https://github.com/itsDaiton/nebula-chat/issues/418)) ([b7d15bd](https://github.com/itsDaiton/nebula-chat/commit/b7d15bd8a8a53c94776e1da1d874869a9d887c7d))

## [2.3.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.3.0...nebula-chat-server-v2.3.1) (2026-10-02)


### Bug Fixes

* **server:** answer the auth catch-all with a 500 when better-auth throws ([#414](https://github.com/itsDaiton/nebula-chat/issues/414)) ([e34721a](https://github.com/itsDaiton/nebula-chat/commit/e34721af33f67ae21f594e824e506e77f4f46367))

## [2.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.2.3...nebula-chat-server-v2.3.0) (2026-10-02)


### Features

* **otel:** NEB-370 change log levels at runtime without a restart ([#408](https://github.com/itsDaiton/nebula-chat/issues/408)) ([399cee0](https://github.com/itsDaiton/nebula-chat/commit/399cee03a0992cbd64bef6ace59fda931bd5f00b))

## [2.2.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.2.2...nebula-chat-server-v2.2.3) (2026-10-02)


### Bug Fixes

* **deps:** bump fastify, grpc-js, brace-expansion, fast-uri for CVEs ([#409](https://github.com/itsDaiton/nebula-chat/issues/409)) ([ef619c0](https://github.com/itsDaiton/nebula-chat/commit/ef619c03ee268b16b04d0c884ffe363e4991db03))

## [2.2.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.2.1...nebula-chat-server-v2.2.2) (2026-09-29)


### Bug Fixes

* **ci:** NEB-404 make pnpm knip pass and keep it green ([#406](https://github.com/itsDaiton/nebula-chat/issues/406)) ([052f360](https://github.com/itsDaiton/nebula-chat/commit/052f360423092be0e66bd108739bf1484de47edd))

## [2.2.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.2.0...nebula-chat-server-v2.2.1) (2026-09-29)


### Bug Fixes

* **server:** NEB-388 load env files with dotenvx in package scripts ([#403](https://github.com/itsDaiton/nebula-chat/issues/403)) ([23792d3](https://github.com/itsDaiton/nebula-chat/commit/23792d342af65a151c9e30d26462c3efe237ec5a))

## [2.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.1.2...nebula-chat-server-v2.2.0) (2026-09-29)


### Features

* **server:** NEB-385 switch OpenAPI generation to fastify-zod-openapi with named response schemas ([#401](https://github.com/itsDaiton/nebula-chat/issues/401)) ([f63d4fa](https://github.com/itsDaiton/nebula-chat/commit/f63d4fa7506af733c1cc6c138e13f538f6d40e53))

## [2.1.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.1.1...nebula-chat-server-v2.1.2) (2026-09-28)


### Bug Fixes

* **server:** NEB-391 drop TS 6 deprecated tsconfig options ([#396](https://github.com/itsDaiton/nebula-chat/issues/396)) ([01f9b9c](https://github.com/itsDaiton/nebula-chat/commit/01f9b9c145c248ba9f6b677a835b0ca971a8b7a2))

## [2.1.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.1.0...nebula-chat-server-v2.1.1) (2026-09-27)


### Bug Fixes

* **server:** honour OPENAPI_* env stand-ins in generate:openapi ([#383](https://github.com/itsDaiton/nebula-chat/issues/383)) ([d5ffcae](https://github.com/itsDaiton/nebula-chat/commit/d5ffcae27d796655529207fe01a8e5c4a0984876))

## [2.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v2.0.0...nebula-chat-server-v2.1.0) (2026-09-27)


### Features

* **server:** NEB-377 list one conversation's messages via GET /api/messages?conversationId ([#381](https://github.com/itsDaiton/nebula-chat/issues/381)) ([189091b](https://github.com/itsDaiton/nebula-chat/commit/189091b6cb513a23fafd99c70ac92114b6b1a305))

## [2.0.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.13.2...nebula-chat-server-v2.0.0) (2026-09-25)


### ⚠ BREAKING CHANGES

* **otel:** NEB-369 structured logging conventions across server and libs ([#372](https://github.com/itsDaiton/nebula-chat/issues/372))

### Features

* **otel:** NEB-369 structured logging conventions across server and libs ([#372](https://github.com/itsDaiton/nebula-chat/issues/372)) ([d276ddf](https://github.com/itsDaiton/nebula-chat/commit/d276ddf6711db0ff715efe2c2f3afe67275a3a32))

## [1.13.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.13.1...nebula-chat-server-v1.13.2) (2026-09-24)


### Bug Fixes

* **errors:** NEB-323 shared error library and unified error envelope across both apps ([#364](https://github.com/itsDaiton/nebula-chat/issues/364)) ([dcca70b](https://github.com/itsDaiton/nebula-chat/commit/dcca70b450381c2918708937aa24557dfd393a88))

## [1.13.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.13.0...nebula-chat-server-v1.13.1) (2026-09-22)


### Bug Fixes

* **workspace:** retire new-backend migration and custom agents; adopt GitHub Issues tickets ([#329](https://github.com/itsDaiton/nebula-chat/issues/329)) ([96cb556](https://github.com/itsDaiton/nebula-chat/commit/96cb5563ee2675dbe33e10d4f97d0d00bec5569c))

## [1.13.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.12.1...nebula-chat-server-v1.13.0) (2026-09-22)


### Features

* **auth:** add @nebula-chat/auth better-auth substrate (M-6) ([#322](https://github.com/itsDaiton/nebula-chat/issues/322)) ([a4ba239](https://github.com/itsDaiton/nebula-chat/commit/a4ba2392f879b97966a92978288cd64d1dc55b8d))

## [1.12.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.12.0...nebula-chat-server-v1.12.1) (2026-09-19)


### Bug Fixes

* **openapi:** resolve Checkov CKV_OPENAPI_4/5/21 failures ([#319](https://github.com/itsDaiton/nebula-chat/issues/319)) ([6de7935](https://github.com/itsDaiton/nebula-chat/commit/6de79358062a5c22135a8586a9b6349b3d7003fa))

## [1.12.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.11.0...nebula-chat-server-v1.12.0) (2026-09-18)


### Features

* **redis:** add @nebula-chat/redis lib ([#312](https://github.com/itsDaiton/nebula-chat/issues/312)) ([3c6f77f](https://github.com/itsDaiton/nebula-chat/commit/3c6f77ff7a197a879c794029407671ca45d475ae))

## [1.11.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.10.0...nebula-chat-server-v1.11.0) (2026-09-16)


### Features

* **test:** add Vitest unit testing across server, client and libs ([#305](https://github.com/itsDaiton/nebula-chat/issues/305)) ([e8c09ee](https://github.com/itsDaiton/nebula-chat/commit/e8c09eec1385c11ab1d6744ae7a75b79713b47fd))

## [1.10.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.9.2...nebula-chat-server-v1.10.0) (2026-09-14)


### Features

* **otel:** add @nebula-chat/otel logger factory and OTel tracing ([#299](https://github.com/itsDaiton/nebula-chat/issues/299)) ([357fec3](https://github.com/itsDaiton/nebula-chat/commit/357fec3de84a2f1328af647268e83c58fe2d26c9))

## [1.9.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.9.1...nebula-chat-server-v1.9.2) (2026-09-13)


### Bug Fixes

* **server:** clear four dependency security advisories ([#300](https://github.com/itsDaiton/nebula-chat/issues/300)) ([4600a63](https://github.com/itsDaiton/nebula-chat/commit/4600a63a62cb3abfc4546004a58b2e3afa37b408))

## [1.9.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.9.0...nebula-chat-server-v1.9.1) (2026-09-12)


### Bug Fixes

* **server,client:** correct stale README docs in both apps ([#291](https://github.com/itsDaiton/nebula-chat/issues/291)) ([f3423d6](https://github.com/itsDaiton/nebula-chat/commit/f3423d63f6e89c43b44b6ae02fc0e42d823bb668))

## [1.9.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.8.2...nebula-chat-server-v1.9.0) (2026-09-12)


### Features

* **agents:** overhaul the agentic workspace ([#284](https://github.com/itsDaiton/nebula-chat/issues/284)) ([c3c95c8](https://github.com/itsDaiton/nebula-chat/commit/c3c95c8bee4e936d43732ffc34b9a6c836661334))

## [1.8.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.8.1...nebula-chat-server-v1.8.2) (2026-05-03)


### Bug Fixes

* **ci:** migrate monorepo builds to Turborepo ([#239](https://github.com/itsDaiton/nebula-chat/issues/239)) ([1a03d6f](https://github.com/itsDaiton/nebula-chat/commit/1a03d6fdbdb4c003abffa502cb3abe15802173cb))

## [1.8.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.8.0...nebula-chat-server-v1.8.1) (2026-05-03)


### Bug Fixes

* bump deps ([#236](https://github.com/itsDaiton/nebula-chat/issues/236)) ([7a3c49d](https://github.com/itsDaiton/nebula-chat/commit/7a3c49d9af36556bd1f427ec68df07c48573cfee))

## [1.8.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.7.1...nebula-chat-server-v1.8.0) (2026-05-03)


### Features

* **langchain:** implement @nebula-chat/langchain lib and wire into server ([#229](https://github.com/itsDaiton/nebula-chat/issues/229)) ([c883085](https://github.com/itsDaiton/nebula-chat/commit/c883085c3fcf21cbcbe7e42feef1a03c9347e002))

## [1.7.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.7.0...nebula-chat-server-v1.7.1) (2026-05-01)


### Bug Fixes

* update build script to include database ([#219](https://github.com/itsDaiton/nebula-chat/issues/219)) ([fd25b51](https://github.com/itsDaiton/nebula-chat/commit/fd25b51cd568e8653c37eb751d9b59f2394e5814))

## [1.7.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.6.1...nebula-chat-server-v1.7.0) (2026-05-01)


### Features

* **db:** migrate from Prisma to Drizzle ORM ([#214](https://github.com/itsDaiton/nebula-chat/issues/214)) ([c6c543a](https://github.com/itsDaiton/nebula-chat/commit/c6c543a9ea85c7742083ff37e58739d5f391c715))

## [1.6.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.6.0...nebula-chat-server-v1.6.1) (2026-04-26)


### Bug Fixes

* **render:** add configuration for render deploy ([#210](https://github.com/itsDaiton/nebula-chat/issues/210)) ([f239885](https://github.com/itsDaiton/nebula-chat/commit/f239885417fb8cbd6487e463667d3dae5abeee2a))

## [1.6.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.5.0...nebula-chat-server-v1.6.0) (2026-04-25)


### Features

* **server:** migrate to fastify from express ([#196](https://github.com/itsDaiton/nebula-chat/issues/196)) ([9790324](https://github.com/itsDaiton/nebula-chat/commit/97903247f0c8c093cb2dc470ebb566a955182529))

## [1.5.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.4.3...nebula-chat-server-v1.5.0) (2026-03-29)


### Features

* **backend:** add generate:openapi script ([#151](https://github.com/itsDaiton/nebula-chat/issues/151)) ([d525167](https://github.com/itsDaiton/nebula-chat/commit/d52516785ce575328616ad8fdf266c26dca13d99))

## [1.4.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.4.2...nebula-chat-server-v1.4.3) (2026-03-22)


### Bug Fixes

* knip code cleanup ([#129](https://github.com/itsDaiton/nebula-chat/issues/129)) ([e8f3a8a](https://github.com/itsDaiton/nebula-chat/commit/e8f3a8a5fecb69242ce107eea4cdfa9ba765fd55))

## [1.4.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.4.1...nebula-chat-server-v1.4.2) (2026-03-22)


### Bug Fixes

* **server:** backend code cleanup ([#123](https://github.com/itsDaiton/nebula-chat/issues/123)) ([f4a47fc](https://github.com/itsDaiton/nebula-chat/commit/f4a47fce73e7be496cd51f37cfb79851faf07b70))

## [1.4.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.4.0...nebula-chat-server-v1.4.1) (2026-03-21)


### Bug Fixes

* **backend:** harden Express trust proxy config for IP rate limiting ([#112](https://github.com/itsDaiton/nebula-chat/issues/112)) ([fc9f015](https://github.com/itsDaiton/nebula-chat/commit/fc9f01510ab33c45636448a55f0e0e422c630dce))

## [1.4.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.3.2...nebula-chat-server-v1.4.0) (2026-03-21)


### Features

* **client:** add zustand state management ([#110](https://github.com/itsDaiton/nebula-chat/issues/110)) ([5e708bc](https://github.com/itsDaiton/nebula-chat/commit/5e708bc3e50d97791808b2f1b8325e6fb0e17597))

## [1.3.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.3.1...nebula-chat-server-v1.3.2) (2026-03-15)


### Bug Fixes

* **server:** enable trust proxy setting for express app ([#107](https://github.com/itsDaiton/nebula-chat/issues/107)) ([0ce6bce](https://github.com/itsDaiton/nebula-chat/commit/0ce6bce7002bb9e06830477b9cc54e48efc367bf))

## [1.3.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.3.0...nebula-chat-server-v1.3.1) (2026-03-15)


### Bug Fixes

* **frontend:** improve URL safety with URL API parser ([75e2e4d](https://github.com/itsDaiton/nebula-chat/commit/75e2e4d9e6dfe1170eaf9e0149896dd7e78b8c63))

## [1.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.2.1...nebula-chat-server-v1.3.0) (2026-03-14)


### Features

* **ci:** add sonar and fix issues ([#101](https://github.com/itsDaiton/nebula-chat/issues/101)) ([5e138b4](https://github.com/itsDaiton/nebula-chat/commit/5e138b4bf06b16681e6caf163e02e0a0c1fcf7b3))

## [1.2.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.2.0...nebula-chat-server-v1.2.1) (2026-03-14)


### Bug Fixes

* prisma config pipeline error ([#90](https://github.com/itsDaiton/nebula-chat/issues/90)) ([c2895a7](https://github.com/itsDaiton/nebula-chat/commit/c2895a712a2fd2255b8e63df33da015441faa473))

## [1.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.1.0...nebula-chat-server-v1.2.0) (2026-03-14)


### Features

* add MegaLinter ([#84](https://github.com/itsDaiton/nebula-chat/issues/84)) ([8d51698](https://github.com/itsDaiton/nebula-chat/commit/8d51698dca699812068b05ee1e915c74edd8bfed))

## [1.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-server-v1.0.0...nebula-chat-server-v1.1.0) (2026-03-14)


### Features

* add release please pipeline ([#78](https://github.com/itsDaiton/nebula-chat/issues/78)) ([dff2b7d](https://github.com/itsDaiton/nebula-chat/commit/dff2b7d43384c4f8659d0a4c98bd0fe4c9fb9121))
* add sample server folder ([e685d83](https://github.com/itsDaiton/nebula-chat/commit/e685d834a5ca4503bd1a6673a98dbbc045b8c419))
* **cache:** add prompt caching and rate limiting ([#19](https://github.com/itsDaiton/nebula-chat/issues/19)) ([5fcd9ae](https://github.com/itsDaiton/nebula-chat/commit/5fcd9aeac7955154ba0a9a91b0e26a4b224c2523))
* **chat:** add OpenAI model endpoint ([#2](https://github.com/itsDaiton/nebula-chat/issues/2)) ([019ba7a](https://github.com/itsDaiton/nebula-chat/commit/019ba7a2233d21a5329e91278d74edc711a1990f))
* **chat:** add streaming and chat history ([#3](https://github.com/itsDaiton/nebula-chat/issues/3)) ([81c812a](https://github.com/itsDaiton/nebula-chat/commit/81c812a103ca803070c85ed218f70f7d5aa02e25))
* **chat:** add token usage info ([#4](https://github.com/itsDaiton/nebula-chat/issues/4)) ([cc922fe](https://github.com/itsDaiton/nebula-chat/commit/cc922fe537652e5ea0f9c6579714a71ec1d518ea))
* **chat:** implement cursor-based pagination for conversations ([#35](https://github.com/itsDaiton/nebula-chat/issues/35)) ([287c3ae](https://github.com/itsDaiton/nebula-chat/commit/287c3ae05f656644bfcdfbcd4407e680d0b82cdb))
* **chat:** update chat backend capabilities ([#30](https://github.com/itsDaiton/nebula-chat/issues/30)) ([b45688a](https://github.com/itsDaiton/nebula-chat/commit/b45688a841eed26e0684f2a0522a7ddd63bc83f5))
* **ci:** add prisma validation to workflow ([#9](https://github.com/itsDaiton/nebula-chat/issues/9)) ([c8c1980](https://github.com/itsDaiton/nebula-chat/commit/c8c19802cdb6fe3d844bae48b52ab8a206195fed))
* **conversation:** add pagination config for api fetch ([#39](https://github.com/itsDaiton/nebula-chat/issues/39)) ([d810408](https://github.com/itsDaiton/nebula-chat/commit/d8104082db58dc4addb5e8fc13a74683768d88fc))
* **database:** add database layer for conversations ([#7](https://github.com/itsDaiton/nebula-chat/issues/7)) ([a475640](https://github.com/itsDaiton/nebula-chat/commit/a4756401959e8d4c86d7622fddff02b0863fa598))
* **docker:** add local redis service ([#27](https://github.com/itsDaiton/nebula-chat/issues/27)) ([34e1536](https://github.com/itsDaiton/nebula-chat/commit/34e1536164297490d0f99b1814b3994286e7dd8d))
* **errors:** implement custom error class ([#26](https://github.com/itsDaiton/nebula-chat/issues/26)) ([c1b312d](https://github.com/itsDaiton/nebula-chat/commit/c1b312d7ddc8537fffcd1143ff30fb916fe6e284))
* **openapi:** add openAPI docs ([#29](https://github.com/itsDaiton/nebula-chat/issues/29)) ([eb78b6a](https://github.com/itsDaiton/nebula-chat/commit/eb78b6a51ad93db45bb13c6c5935992848cd8485))


### Bug Fixes

* add node types ([2f5bd43](https://github.com/itsDaiton/nebula-chat/commit/2f5bd43241c497652c6d3f494e90bdf1b466bf90))
* adjust Prisma config for environment variable handling ([#79](https://github.com/itsDaiton/nebula-chat/issues/79)) ([a722611](https://github.com/itsDaiton/nebula-chat/commit/a72261142159d3caf96cacccc17068d81ed28ee3))
* **backend:** correct path to server file in start script ([#24](https://github.com/itsDaiton/nebula-chat/issues/24)) ([637c800](https://github.com/itsDaiton/nebula-chat/commit/637c800c17de12f8cc4dbdc59f5812a589baac2e))
* **backend:** edit production scripts ([#23](https://github.com/itsDaiton/nebula-chat/issues/23)) ([823d88b](https://github.com/itsDaiton/nebula-chat/commit/823d88b715fcad54d4821537f994552f776e7dad))
* **build:** update build script to resolve production backend issue ([#6](https://github.com/itsDaiton/nebula-chat/issues/6)) ([4a1b49f](https://github.com/itsDaiton/nebula-chat/commit/4a1b49f75861d5ba8e6a4dcd61fedfca58f607bc))
* **chat:** stream chat bugfixing cleanup ([#33](https://github.com/itsDaiton/nebula-chat/issues/33)) ([94edbc8](https://github.com/itsDaiton/nebula-chat/commit/94edbc85ad3d18e75eb171a6632d080fc601419f))
* correct server setup ([14fd52c](https://github.com/itsDaiton/nebula-chat/commit/14fd52c50a6420f6407c53afa23d9fd97c218154))
* **cors:** resolve CORS issues ([#31](https://github.com/itsDaiton/nebula-chat/issues/31)) ([00d6702](https://github.com/itsDaiton/nebula-chat/commit/00d6702848ecd6625a7e6d88ed3e919f7d5f6022))
* **database:** resolve broken ts-config and prisma errors ([#8](https://github.com/itsDaiton/nebula-chat/issues/8)) ([7d6f280](https://github.com/itsDaiton/nebula-chat/commit/7d6f280bbc58a6899aa07322e568ee8eaf20f02b))
* **frontend:** FE bugfixing + rate limiting ([#45](https://github.com/itsDaiton/nebula-chat/issues/45)) ([469a1a9](https://github.com/itsDaiton/nebula-chat/commit/469a1a98b98aadceee4af4e33e473189daa1b351))
* **migrations:** update migration scripts and schema ([#11](https://github.com/itsDaiton/nebula-chat/issues/11)) ([b86e090](https://github.com/itsDaiton/nebula-chat/commit/b86e090f2cec740797af7b8d5b9907b29cdd6fd2))
* **prisma:** update client provider to use prisma-client-js ([#10](https://github.com/itsDaiton/nebula-chat/issues/10)) ([773096c](https://github.com/itsDaiton/nebula-chat/commit/773096c29ebf81c6799534a51bcfde33dad98998))
* **prompt:** move system prompt to TS file ([#32](https://github.com/itsDaiton/nebula-chat/issues/32)) ([9996d21](https://github.com/itsDaiton/nebula-chat/commit/9996d211c9db829079a4cc49638299e107015d8b))
* **services:** update object destructuring in api ([#12](https://github.com/itsDaiton/nebula-chat/issues/12)) ([7ec6773](https://github.com/itsDaiton/nebula-chat/commit/7ec677384bfc59161a822325ea6e523d29dbf852))
* update start script to use server.ts and set PORT from environment variable ([f4aae96](https://github.com/itsDaiton/nebula-chat/commit/f4aae96df479616caf87b048f40359e2ea213239))
