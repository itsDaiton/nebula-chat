# Changelog

## [0.3.6](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.3.5...nebula-chat-redis-v0.3.6) (2027-01-02)


### Bug Fixes

* group lib and CLI files into folders with short names ([#1557](https://github.com/itsDaiton/nebula-chat/issues/1557)) ([3310210](https://github.com/itsDaiton/nebula-chat/commit/3310210be55ffb0ec88d98aa1ba6f70fe1e3e636))

## [0.3.5](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.3.4...nebula-chat-redis-v0.3.5) (2027-01-01)


### Features

* **server,client:** NEB-1267 revoke Live sockets and cap them per User ([#1471](https://github.com/itsDaiton/nebula-chat/issues/1471)) ([446b50d](https://github.com/itsDaiton/nebula-chat/commit/446b50df6ecb1dac5835e6d8f5b5dad24602f279))

## [0.3.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.3.3...nebula-chat-redis-v0.3.4) (2026-12-30)


### Features

* **server,client:** NEB-1264 Live channel with session.changed ([#1458](https://github.com/itsDaiton/nebula-chat/issues/1458)) ([8950840](https://github.com/itsDaiton/nebula-chat/commit/89508408f24d5637164c870be611bd0f85a0b00a))

## [0.3.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.3.2...nebula-chat-redis-v0.3.3) (2026-12-28)


### Bug Fixes

* stop flaky test failures and drop tests that guard nothing ([#1446](https://github.com/itsDaiton/nebula-chat/issues/1446)) ([4db0ac0](https://github.com/itsDaiton/nebula-chat/commit/4db0ac0a5025730fbd101536fcee9b58b735c86e))

## [0.3.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.3.1...nebula-chat-redis-v0.3.2) (2026-12-26)


### Bug Fixes

* bundle the server and worker to cut their cold start ([#1402](https://github.com/itsDaiton/nebula-chat/issues/1402)) ([373b3af](https://github.com/itsDaiton/nebula-chat/commit/373b3af0e85f323ce5f38342f88a6a9c16132d80))

## [0.3.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.3.0...nebula-chat-redis-v0.3.1) (2026-12-25)


### Features

* **client,server:** NEB-1288 reasoning effort for Direct replies ([#1390](https://github.com/itsDaiton/nebula-chat/issues/1390)) ([15b13b8](https://github.com/itsDaiton/nebula-chat/commit/15b13b8cb4028a308b1d96e2149d09dc2d1181e4))

## [0.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.20...nebula-chat-redis-v0.3.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **app:** drop needless abstractions and runtime log levels ([#1325](https://github.com/itsDaiton/nebula-chat/issues/1325))

### Bug Fixes

* **app:** drop needless abstractions and runtime log levels ([#1325](https://github.com/itsDaiton/nebula-chat/issues/1325)) ([38fce40](https://github.com/itsDaiton/nebula-chat/commit/38fce40648fb7efa3b1f09d1406e56e46b328a6f))

## [0.2.20](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.19...nebula-chat-redis-v0.2.20) (2026-12-16)


### Bug Fixes

* NEB-1203 prune lib tests that guard no behavior ([#1301](https://github.com/itsDaiton/nebula-chat/issues/1301)) ([3b7921f](https://github.com/itsDaiton/nebula-chat/commit/3b7921f8316a713a05ca9a41b4275a26bca38f4d))

## [0.2.19](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.18...nebula-chat-redis-v0.2.19) (2026-12-15)


### Bug Fixes

* NEB-1012 remaining tests and tooling findings ([#1273](https://github.com/itsDaiton/nebula-chat/issues/1273)) ([6f20ccb](https://github.com/itsDaiton/nebula-chat/commit/6f20ccb1d1ad769ef5190b1e35a79a6b5c938a45))

## [0.2.18](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.17...nebula-chat-redis-v0.2.18) (2026-12-15)


### Bug Fixes

* NEB-1012 tests sweep (X3) ([#1271](https://github.com/itsDaiton/nebula-chat/issues/1271)) ([2d24296](https://github.com/itsDaiton/nebula-chat/commit/2d24296869ea830752ec65bdca64ffa1d75cb8d3))

## [0.2.17](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.16...nebula-chat-redis-v0.2.17) (2026-12-15)


### Bug Fixes

* NEB-1012 comments sweep (X2) ([#1269](https://github.com/itsDaiton/nebula-chat/issues/1269)) ([6c53452](https://github.com/itsDaiton/nebula-chat/commit/6c53452ed39b036b9299e7f443a5ad8798d1ab0d))

## [0.2.16](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.15...nebula-chat-redis-v0.2.16) (2026-12-15)


### Bug Fixes

* NEB-1012 tooling sweep (X1) ([#1259](https://github.com/itsDaiton/nebula-chat/issues/1259)) ([a18fba0](https://github.com/itsDaiton/nebula-chat/commit/a18fba041c4b677d19c62e89c51687bfe15796ef))

## [0.2.15](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.14...nebula-chat-redis-v0.2.15) (2026-12-15)


### Bug Fixes

* **deps:** bump the npm-dependencies group with 48 updates ([#1258](https://github.com/itsDaiton/nebula-chat/issues/1258)) ([c60ce4a](https://github.com/itsDaiton/nebula-chat/commit/c60ce4afb0d64db25739cac41383044499b9ef6c))

## [0.2.14](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.13...nebula-chat-redis-v0.2.14) (2026-12-05)


### Bug Fixes

* **redis:** NEB-1007 name every primitive's deps type Create*Deps ([#1104](https://github.com/itsDaiton/nebula-chat/issues/1104)) ([7e98c18](https://github.com/itsDaiton/nebula-chat/commit/7e98c18aa34b16b96b1d7f888895b0805e7682b6))

## [0.2.13](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.12...nebula-chat-redis-v0.2.13) (2026-12-04)


### Bug Fixes

* **otel:** NEB-1007 share logWithArgs, parse log level messages with zod, one capture helper ([#1096](https://github.com/itsDaiton/nebula-chat/issues/1096)) ([c7dca9d](https://github.com/itsDaiton/nebula-chat/commit/c7dca9d7943cbe5cea9fae94a482d59ef4f889ff))

## [0.2.12](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.11...nebula-chat-redis-v0.2.12) (2026-12-03)


### Bug Fixes

* **redis:** NEB-1007 own the reply-stream protocol in the lib ([#1092](https://github.com/itsDaiton/nebula-chat/issues/1092)) ([61950f5](https://github.com/itsDaiton/nebula-chat/commit/61950f5c17f59acfd8a2cf2e2f64f9a024cae681))

## [0.2.11](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.10...nebula-chat-redis-v0.2.11) (2026-12-03)


### Bug Fixes

* **deps:** bump the npm-dependencies group across 1 directory with 35 updates ([#1077](https://github.com/itsDaiton/nebula-chat/issues/1077)) ([5ccb866](https://github.com/itsDaiton/nebula-chat/commit/5ccb8668dc702eeae2643d2a65c84898d10ddaae))

## [0.2.10](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.9...nebula-chat-redis-v0.2.10) (2026-10-31)


### Features

* **worker:** NEB-585 let the Orchestrator ask one Clarifying question ([#716](https://github.com/itsDaiton/nebula-chat/issues/716)) ([df217d2](https://github.com/itsDaiton/nebula-chat/commit/df217d2bf7c13369d64bd93f0729f910c9f4e8b6)), closes [#585](https://github.com/itsDaiton/nebula-chat/issues/585)

## [0.2.9](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.8...nebula-chat-redis-v0.2.9) (2026-10-24)


### Bug Fixes

* **agents:** slim agent docs, drop home-grown skills, trim heavy comments ([#627](https://github.com/itsDaiton/nebula-chat/issues/627)) ([acf7b7c](https://github.com/itsDaiton/nebula-chat/commit/acf7b7cb6c96b0103eb27382a77043d4133a615c))

## [0.2.8](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.7...nebula-chat-redis-v0.2.8) (2026-10-24)


### Features

* **worker:** NEB-355 make reply streams resumable and cancellable ([#621](https://github.com/itsDaiton/nebula-chat/issues/621)) ([75c9975](https://github.com/itsDaiton/nebula-chat/commit/75c99750070d7806cd96ccf71731b501d0eb7e23))

## [0.2.7](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.6...nebula-chat-redis-v0.2.7) (2026-10-20)


### Features

* **worker:** NEB-354 produce Direct replies in a dedicated worker app via BullMQ and Redis Streams ([#601](https://github.com/itsDaiton/nebula-chat/issues/601)) ([69ac0b4](https://github.com/itsDaiton/nebula-chat/commit/69ac0b43aba769dcbfccbb61ef7fa66cd8d571d4))

## [0.2.6](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.5...nebula-chat-redis-v0.2.6) (2026-10-19)


### Features

* **cli:** add nebula log-level get, reading levels from every server instance ([#592](https://github.com/itsDaiton/nebula-chat/issues/592)) ([b64556e](https://github.com/itsDaiton/nebula-chat/commit/b64556eca2538515a32edd5b472151fe8e187835))

## [0.2.5](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.4...nebula-chat-redis-v0.2.5) (2026-10-19)


### Features

* **sessions:** NEB-352 rename Conversation to Session end to end ([#588](https://github.com/itsDaiton/nebula-chat/issues/588)) ([4d8e9c5](https://github.com/itsDaiton/nebula-chat/commit/4d8e9c58949d573ba641f476095f920645fdec74))

## [0.2.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.3...nebula-chat-redis-v0.2.4) (2026-10-02)


### Bug Fixes

* **redis:** open the connection before the first authStore command ([#410](https://github.com/itsDaiton/nebula-chat/issues/410)) ([c5366dc](https://github.com/itsDaiton/nebula-chat/commit/c5366dcc54ec62c84fe7d3813b25daa36340e704))

## [0.2.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.2...nebula-chat-redis-v0.2.3) (2026-10-02)


### Bug Fixes

* **redis:** log connection errors through the injected logger ([#412](https://github.com/itsDaiton/nebula-chat/issues/412)) ([54b4be2](https://github.com/itsDaiton/nebula-chat/commit/54b4be2744ca7ab5739050a632562b4fc537fd47))

## [0.2.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.1...nebula-chat-redis-v0.2.2) (2026-10-02)


### Features

* **otel:** NEB-370 change log levels at runtime without a restart ([#408](https://github.com/itsDaiton/nebula-chat/issues/408)) ([399cee0](https://github.com/itsDaiton/nebula-chat/commit/399cee03a0992cbd64bef6ace59fda931bd5f00b))

## [0.2.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.2.0...nebula-chat-redis-v0.2.1) (2026-09-28)


### Bug Fixes

* **deps:** NEB-398 migrate lib builds from tsup to tsdown ([#399](https://github.com/itsDaiton/nebula-chat/issues/399)) ([678284f](https://github.com/itsDaiton/nebula-chat/commit/678284fd43a580450dda1586802bd27eac1c06c0))

## [0.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.1.2...nebula-chat-redis-v0.2.0) (2026-09-25)


### ⚠ BREAKING CHANGES

* **otel:** NEB-369 structured logging conventions across server and libs ([#372](https://github.com/itsDaiton/nebula-chat/issues/372))

### Features

* **otel:** NEB-369 structured logging conventions across server and libs ([#372](https://github.com/itsDaiton/nebula-chat/issues/372)) ([d276ddf](https://github.com/itsDaiton/nebula-chat/commit/d276ddf6711db0ff715efe2c2f3afe67275a3a32))

## [0.1.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.1.1...nebula-chat-redis-v0.1.2) (2026-09-22)


### Features

* **auth:** add @nebula-chat/auth better-auth substrate (M-6) ([#322](https://github.com/itsDaiton/nebula-chat/issues/322)) ([a4ba239](https://github.com/itsDaiton/nebula-chat/commit/a4ba2392f879b97966a92978288cd64d1dc55b8d))

## [0.1.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-redis-v0.1.0...nebula-chat-redis-v0.1.1) (2026-09-18)


### Features

* **redis:** add @nebula-chat/redis lib ([#312](https://github.com/itsDaiton/nebula-chat/issues/312)) ([3c6f77f](https://github.com/itsDaiton/nebula-chat/commit/3c6f77ff7a197a879c794029407671ca45d475ae))


### Bug Fixes

* **frontend:** improve URL safety with URL API parser ([75e2e4d](https://github.com/itsDaiton/nebula-chat/commit/75e2e4d9e6dfe1170eaf9e0149896dd7e78b8c63))
