# Changelog

## [2.7.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.7.0...nebula-chat-contracts-v2.7.1) (2027-01-02)


### Bug Fixes

* group lib and CLI files into folders with short names ([#1557](https://github.com/itsDaiton/nebula-chat/issues/1557)) ([3310210](https://github.com/itsDaiton/nebula-chat/commit/3310210be55ffb0ec88d98aa1ba6f70fe1e3e636))

## [2.7.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.6.1...nebula-chat-contracts-v2.7.0) (2027-01-02)


### Features

* **worker,server,db:** NEB-1493 Mock Sessions for Direct replies ([#1543](https://github.com/itsDaiton/nebula-chat/issues/1543)) ([65d6796](https://github.com/itsDaiton/nebula-chat/commit/65d6796c9b04fc9db273de4a5c26b983d77bff60))

## [2.6.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.6.0...nebula-chat-contracts-v2.6.1) (2027-01-02)


### Bug Fixes

* group and shorten auth and contracts file names ([#1551](https://github.com/itsDaiton/nebula-chat/issues/1551)) ([b58fe46](https://github.com/itsDaiton/nebula-chat/commit/b58fe4612e66e6d5dff1f900cfdf9272cfb2e64c))

## [2.6.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.5.0...nebula-chat-contracts-v2.6.0) (2027-01-01)


### Features

* **server,client:** NEB-1267 revoke Live sockets and cap them per User ([#1471](https://github.com/itsDaiton/nebula-chat/issues/1471)) ([446b50d](https://github.com/itsDaiton/nebula-chat/commit/446b50df6ecb1dac5835e6d8f5b5dad24602f279))

## [2.5.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.4.0...nebula-chat-contracts-v2.5.0) (2027-01-01)


### Features

* **server,worker,client:** NEB-1266 join a reply from another tab ([#1468](https://github.com/itsDaiton/nebula-chat/issues/1468)) ([cc81343](https://github.com/itsDaiton/nebula-chat/commit/cc81343f6f5b77174457e7f46c957a9f0d4eb772))

## [2.4.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.3.0...nebula-chat-contracts-v2.4.0) (2026-12-31)


### Features

* **worker,client:** NEB-1265 ownKey.changed replaces Own key polling ([#1462](https://github.com/itsDaiton/nebula-chat/issues/1462)) ([ab0ac54](https://github.com/itsDaiton/nebula-chat/commit/ab0ac542f3bce7392d4e2e3787eae06c735a6c0b))

## [2.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.2.4...nebula-chat-contracts-v2.3.0) (2026-12-30)


### Features

* **server,client:** NEB-1264 Live channel with session.changed ([#1458](https://github.com/itsDaiton/nebula-chat/issues/1458)) ([8950840](https://github.com/itsDaiton/nebula-chat/commit/89508408f24d5637164c870be611bd0f85a0b00a))

## [2.2.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.2.3...nebula-chat-contracts-v2.2.4) (2026-12-28)


### Bug Fixes

* **worker:** stop the Purge from polling Redis every 10 seconds ([#1453](https://github.com/itsDaiton/nebula-chat/issues/1453)) ([e89469a](https://github.com/itsDaiton/nebula-chat/commit/e89469a4719a93b5c935742b20db69377126474b))

## [2.2.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.2.2...nebula-chat-contracts-v2.2.3) (2026-12-28)


### Bug Fixes

* stop flaky test failures and drop tests that guard nothing ([#1446](https://github.com/itsDaiton/nebula-chat/issues/1446)) ([4db0ac0](https://github.com/itsDaiton/nebula-chat/commit/4db0ac0a5025730fbd101536fcee9b58b735c86e))

## [2.2.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.2.1...nebula-chat-contracts-v2.2.2) (2026-12-27)


### Bug Fixes

* **client:** stop the interface popping and flickering ([#1444](https://github.com/itsDaiton/nebula-chat/issues/1444)) ([dac821c](https://github.com/itsDaiton/nebula-chat/commit/dac821c7e7d1977a7e4a51b84a5724b22c829cdd))

## [2.2.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.2.0...nebula-chat-contracts-v2.2.1) (2026-12-26)


### Bug Fixes

* **client:** resume a reply whose connection went silent ([#1404](https://github.com/itsDaiton/nebula-chat/issues/1404)) ([6946341](https://github.com/itsDaiton/nebula-chat/commit/694634190d252136686e1ded47cd509afaf9b872))

## [2.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.1.1...nebula-chat-contracts-v2.2.0) (2026-12-25)


### Features

* **client,server:** NEB-1288 reasoning effort for Direct replies ([#1390](https://github.com/itsDaiton/nebula-chat/issues/1390)) ([15b13b8](https://github.com/itsDaiton/nebula-chat/commit/15b13b8cb4028a308b1d96e2149d09dc2d1181e4))

## [2.1.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.1.0...nebula-chat-contracts-v2.1.1) (2026-12-24)


### Bug Fixes

* **worker:** NEB-1287 move Agents off Models shut down on 2027-01-14 ([#1356](https://github.com/itsDaiton/nebula-chat/issues/1356)) ([339f406](https://github.com/itsDaiton/nebula-chat/commit/339f40613b1b016ddd8ce3d7518d17ca6c72ad54))

## [2.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v2.0.0...nebula-chat-contracts-v2.1.0) (2026-12-23)


### Features

* **worker:** NEB-1286 send effort via Responses API, record Parameters ([#1333](https://github.com/itsDaiton/nebula-chat/issues/1333)) ([2ebfd7b](https://github.com/itsDaiton/nebula-chat/commit/2ebfd7bd5ad16256efaabbc2ef62a05fdea07fb3))

## [2.0.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.15.1...nebula-chat-contracts-v2.0.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **app:** drop needless abstractions and runtime log levels ([#1325](https://github.com/itsDaiton/nebula-chat/issues/1325))

### Bug Fixes

* **app:** drop needless abstractions and runtime log levels ([#1325](https://github.com/itsDaiton/nebula-chat/issues/1325)) ([38fce40](https://github.com/itsDaiton/nebula-chat/commit/38fce40648fb7efa3b1f09d1406e56e46b328a6f))

## [1.15.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.15.0...nebula-chat-contracts-v1.15.1) (2026-12-21)


### Bug Fixes

* **contracts,worker:** NEB-1285 Models declare their Parameters ([#1321](https://github.com/itsDaiton/nebula-chat/issues/1321)) ([9a44f26](https://github.com/itsDaiton/nebula-chat/commit/9a44f269c2596ca36692acc9aaa93be448c58452))

## [1.15.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.14.0...nebula-chat-contracts-v1.15.0) (2026-12-21)


### Features

* **contracts:** add Claude Opus 5.6 and Sonnet 5.6 ([#1319](https://github.com/itsDaiton/nebula-chat/issues/1319)) ([6d486a7](https://github.com/itsDaiton/nebula-chat/commit/6d486a73f13186cb4240c07738bb17f1d25cb596))

## [1.14.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.13.0...nebula-chat-contracts-v1.14.0) (2026-12-20)


### Features

* **server,client:** NEB-1284 Premium models closed to Metered users ([#1315](https://github.com/itsDaiton/nebula-chat/issues/1315)) ([630f2a6](https://github.com/itsDaiton/nebula-chat/commit/630f2a60bdcd31cb57990fd368e9262b6434b62e))

## [1.13.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.12.0...nebula-chat-contracts-v1.13.0) (2026-12-20)


### Features

* **contracts,errors,server,worker,client:** NEB-1283 Retired models ([#1310](https://github.com/itsDaiton/nebula-chat/issues/1310)) ([c626fae](https://github.com/itsDaiton/nebula-chat/commit/c626faee1f6c5074f75177c2611fe21fc0e21afc))

## [1.12.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.10...nebula-chat-contracts-v1.12.0) (2026-12-20)


### Features

* **contracts:** NEB-1281 add current OpenAI and Anthropic Models ([#1307](https://github.com/itsDaiton/nebula-chat/issues/1307)) ([e2661a4](https://github.com/itsDaiton/nebula-chat/commit/e2661a480046891d15737c5895a77f55dcec1580))

## [1.11.10](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.9...nebula-chat-contracts-v1.11.10) (2026-12-16)


### Bug Fixes

* NEB-1203 prune lib tests that guard no behavior ([#1301](https://github.com/itsDaiton/nebula-chat/issues/1301)) ([3b7921f](https://github.com/itsDaiton/nebula-chat/commit/3b7921f8316a713a05ca9a41b4275a26bca38f4d))

## [1.11.9](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.8...nebula-chat-contracts-v1.11.9) (2026-12-15)


### Bug Fixes

* NEB-1012 comments sweep (X2) ([#1269](https://github.com/itsDaiton/nebula-chat/issues/1269)) ([6c53452](https://github.com/itsDaiton/nebula-chat/commit/6c53452ed39b036b9299e7f443a5ad8798d1ab0d))

## [1.11.8](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.7...nebula-chat-contracts-v1.11.8) (2026-12-15)


### Bug Fixes

* NEB-1012 tooling sweep (X1) ([#1259](https://github.com/itsDaiton/nebula-chat/issues/1259)) ([a18fba0](https://github.com/itsDaiton/nebula-chat/commit/a18fba041c4b677d19c62e89c51687bfe15796ef))

## [1.11.7](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.6...nebula-chat-contracts-v1.11.7) (2026-12-15)


### Bug Fixes

* **contracts,worker:** NEB-983 require questionMessageId on timeouts ([#1254](https://github.com/itsDaiton/nebula-chat/issues/1254)) ([0b04735](https://github.com/itsDaiton/nebula-chat/commit/0b04735013e1964d9e74bfc994561ee4518b9afe))

## [1.11.6](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.5...nebula-chat-contracts-v1.11.6) (2026-12-12)


### Bug Fixes

* **worker,server,contracts:** NEB-981 per-question timeout job ([#1229](https://github.com/itsDaiton/nebula-chat/issues/1229)) ([aabdb45](https://github.com/itsDaiton/nebula-chat/commit/aabdb45eeecfc906942d3cc058a6e878ac07f1bb))

## [1.11.5](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.4...nebula-chat-contracts-v1.11.5) (2026-12-11)


### Bug Fixes

* **worker:** NEB-1010 name each Model tokenizer in the catalog ([#1175](https://github.com/itsDaiton/nebula-chat/issues/1175)) ([5aada10](https://github.com/itsDaiton/nebula-chat/commit/5aada10ede7b083fc83b11857d6be993fbfa2901))

## [1.11.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.3...nebula-chat-contracts-v1.11.4) (2026-12-05)


### Bug Fixes

* **cli,contracts,auth:** NEB-1011 set the device user code length once, leave --limit's bound to the server ([#1127](https://github.com/itsDaiton/nebula-chat/issues/1127)) ([f88930c](https://github.com/itsDaiton/nebula-chat/commit/f88930c5b480dc683c71268a8c5e0a7486bb9ffe))

## [1.11.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.2...nebula-chat-contracts-v1.11.3) (2026-12-05)


### Bug Fixes

* **contracts:** NEB-1007 share the reply job base, one script runner, one email link lifetime ([#1100](https://github.com/itsDaiton/nebula-chat/issues/1100)) ([7b21568](https://github.com/itsDaiton/nebula-chat/commit/7b21568e1bc64c4a408a92342ca6efb11dcb967d))

## [1.11.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.1...nebula-chat-contracts-v1.11.2) (2026-12-03)


### Bug Fixes

* **server:** NEB-1008 close the remaining server findings ([#1084](https://github.com/itsDaiton/nebula-chat/issues/1084)) ([f2fe8d7](https://github.com/itsDaiton/nebula-chat/commit/f2fe8d7b22abed96ee04d6ad592478c8768aff81))

## [1.11.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.11.0...nebula-chat-contracts-v1.11.1) (2026-12-01)


### Bug Fixes

* **contracts:** NEB-1007 contracts owns cross-process values ([#1042](https://github.com/itsDaiton/nebula-chat/issues/1042)) ([5484d45](https://github.com/itsDaiton/nebula-chat/commit/5484d4552f4aee0022769e8453b36ef55e83b201))

## [1.11.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.10.0...nebula-chat-contracts-v1.11.0) (2026-11-23)


### Features

* **server,client:** NEB-823 let a User store and use an Own key ([#944](https://github.com/itsDaiton/nebula-chat/issues/944)) ([1bfea8a](https://github.com/itsDaiton/nebula-chat/commit/1bfea8ae6c47fcb27279c685246261c034262829))

## [1.10.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.9.0...nebula-chat-contracts-v1.10.0) (2026-11-22)


### Features

* **worker,db,contracts:** NEB-822 worker runs on a stored Own key ([#940](https://github.com/itsDaiton/nebula-chat/issues/940)) ([6d4b10c](https://github.com/itsDaiton/nebula-chat/commit/6d4b10ca93fcf92d11f3fd4b5869d08397fdccc6))

## [1.9.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.8.0...nebula-chat-contracts-v1.9.0) (2026-10-31)


### Features

* **worker:** NEB-585 let the Orchestrator ask one Clarifying question ([#716](https://github.com/itsDaiton/nebula-chat/issues/716)) ([df217d2](https://github.com/itsDaiton/nebula-chat/commit/df217d2bf7c13369d64bd93f0729f910c9f4e8b6)), closes [#585](https://github.com/itsDaiton/nebula-chat/issues/585)

## [1.8.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.7.1...nebula-chat-contracts-v1.8.0) (2026-10-31)


### Features

* **worker:** NEB-545 daily Purge of expired Pending deletion and inactive Guests ([#711](https://github.com/itsDaiton/nebula-chat/issues/711)) ([88e021f](https://github.com/itsDaiton/nebula-chat/commit/88e021f49f6e3eb0973feff918d7154af7231da0))

## [1.7.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.7.0...nebula-chat-contracts-v1.7.1) (2026-10-29)


### Bug Fixes

* **worker:** NEB-671 omit unsupported sampling parameters per Model ([#684](https://github.com/itsDaiton/nebula-chat/issues/684)) ([ab86f47](https://github.com/itsDaiton/nebula-chat/commit/ab86f477b348d02040601e0227918db399ee8475))

## [1.7.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.6.0...nebula-chat-contracts-v1.7.0) (2026-10-26)


### Features

* **worker:** NEB-361 resume Runs from their checkpoint and enforce failure end states ([#663](https://github.com/itsDaiton/nebula-chat/issues/663)) ([7b89c2f](https://github.com/itsDaiton/nebula-chat/commit/7b89c2fa48d978b4badc2bf7210fbc9c91b0d829))

## [1.6.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.5.0...nebula-chat-contracts-v1.6.0) (2026-10-26)


### Features

* **worker:** NEB-360 Orchestrator tool-calling loop with delegate Agents and Run budget ([#656](https://github.com/itsDaiton/nebula-chat/issues/656)) ([273a3ba](https://github.com/itsDaiton/nebula-chat/commit/273a3bac5dd566f996862e0d0f4075bcc5c9cbf5))

## [1.5.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.4.0...nebula-chat-contracts-v1.5.0) (2026-10-26)


### Features

* **worker:** NEB-359 Runs with Intake Agents, Brief and Output Agent ([#651](https://github.com/itsDaiton/nebula-chat/issues/651)) ([d74c64e](https://github.com/itsDaiton/nebula-chat/commit/d74c64edb494ba93bb6cb76236dafb268c83f905)), closes [#359](https://github.com/itsDaiton/nebula-chat/issues/359)

## [1.4.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.3.0...nebula-chat-contracts-v1.4.0) (2026-10-25)


### Features

* **contracts:** NEB-565 model catalog, GET /api/models and prices ([#643](https://github.com/itsDaiton/nebula-chat/issues/643)) ([60856ed](https://github.com/itsDaiton/nebula-chat/commit/60856ed5f08c2fb8b93726617128a1a3f69c0458))

## [1.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.2.0...nebula-chat-contracts-v1.3.0) (2026-10-25)


### Features

* **worker:** NEB-357 propagate one OTel trace across server, queue and worker ([#637](https://github.com/itsDaiton/nebula-chat/issues/637)) ([7046d62](https://github.com/itsDaiton/nebula-chat/commit/7046d624d9e9c7440e469e2c89b00eca9201ad99))

## [1.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.1.0...nebula-chat-contracts-v1.2.0) (2026-10-25)


### Features

* **worker:** NEB-356 cache Direct replies in the worker ([#635](https://github.com/itsDaiton/nebula-chat/issues/635)) ([0eed2a0](https://github.com/itsDaiton/nebula-chat/commit/0eed2a04199e74d979b818cc2299b25814d56109))

## [1.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-contracts-v1.0.0...nebula-chat-contracts-v1.1.0) (2026-10-24)


### Features

* **worker:** NEB-355 make reply streams resumable and cancellable ([#621](https://github.com/itsDaiton/nebula-chat/issues/621)) ([75c9975](https://github.com/itsDaiton/nebula-chat/commit/75c99750070d7806cd96ccf71731b501d0eb7e23))

## 1.0.0 (2026-10-20)


### Features

* **worker:** NEB-354 produce Direct replies in a dedicated worker app via BullMQ and Redis Streams ([#601](https://github.com/itsDaiton/nebula-chat/issues/601)) ([69ac0b4](https://github.com/itsDaiton/nebula-chat/commit/69ac0b43aba769dcbfccbb61ef7fa66cd8d571d4))


### Bug Fixes

* **frontend:** improve URL safety with URL API parser ([75e2e4d](https://github.com/itsDaiton/nebula-chat/commit/75e2e4d9e6dfe1170eaf9e0149896dd7e78b8c63))
