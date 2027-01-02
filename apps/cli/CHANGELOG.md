# Changelog

## [3.1.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v3.1.2...nebula-chat-cli-v3.1.3) (2027-01-02)


### Bug Fixes

* group lib and CLI files into folders with short names ([#1557](https://github.com/itsDaiton/nebula-chat/issues/1557)) ([3310210](https://github.com/itsDaiton/nebula-chat/commit/3310210be55ffb0ec88d98aa1ba6f70fe1e3e636))

## [3.1.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v3.1.1...nebula-chat-cli-v3.1.2) (2027-01-01)


### Bug Fixes

* **deps:** bump 52 npm packages and regenerate the API client ([#1479](https://github.com/itsDaiton/nebula-chat/issues/1479)) ([5af1707](https://github.com/itsDaiton/nebula-chat/commit/5af170725fa61205c46cf6edd0d203a3c567b829))

## [3.1.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v3.1.0...nebula-chat-cli-v3.1.1) (2026-12-28)


### Bug Fixes

* stop flaky test failures and drop tests that guard nothing ([#1446](https://github.com/itsDaiton/nebula-chat/issues/1446)) ([4db0ac0](https://github.com/itsDaiton/nebula-chat/commit/4db0ac0a5025730fbd101536fcee9b58b735c86e))

## [3.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v3.0.1...nebula-chat-cli-v3.1.0) (2026-12-25)


### Features

* **client,server:** NEB-1288 reasoning effort for Direct replies ([#1390](https://github.com/itsDaiton/nebula-chat/issues/1390)) ([15b13b8](https://github.com/itsDaiton/nebula-chat/commit/15b13b8cb4028a308b1d96e2149d09dc2d1181e4))

## [3.0.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v3.0.0...nebula-chat-cli-v3.0.1) (2026-12-23)


### Bug Fixes

* move agent rules into checks and prune the prose ([#1337](https://github.com/itsDaiton/nebula-chat/issues/1337)) ([ed53d88](https://github.com/itsDaiton/nebula-chat/commit/ed53d881067b70b21fe2ea11acf89ff01df733b0))

## [3.0.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.2.0...nebula-chat-cli-v3.0.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **app:** drop needless abstractions and runtime log levels ([#1325](https://github.com/itsDaiton/nebula-chat/issues/1325))

### Bug Fixes

* **app:** drop needless abstractions and runtime log levels ([#1325](https://github.com/itsDaiton/nebula-chat/issues/1325)) ([38fce40](https://github.com/itsDaiton/nebula-chat/commit/38fce40648fb7efa3b1f09d1406e56e46b328a6f))

## [2.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.1.0...nebula-chat-cli-v2.2.0) (2026-12-20)


### Features

* **server,client:** NEB-1284 Premium models closed to Metered users ([#1315](https://github.com/itsDaiton/nebula-chat/issues/1315)) ([630f2a6](https://github.com/itsDaiton/nebula-chat/commit/630f2a60bdcd31cb57990fd368e9262b6434b62e))

## [2.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.0.8...nebula-chat-cli-v2.1.0) (2026-12-20)


### Features

* **contracts,errors,server,worker,client:** NEB-1283 Retired models ([#1310](https://github.com/itsDaiton/nebula-chat/issues/1310)) ([c626fae](https://github.com/itsDaiton/nebula-chat/commit/c626faee1f6c5074f75177c2611fe21fc0e21afc))

## [2.0.8](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.0.7...nebula-chat-cli-v2.0.8) (2026-12-16)


### Bug Fixes

* **cli:** NEB-1202 prune tests that guard no behavior ([#1292](https://github.com/itsDaiton/nebula-chat/issues/1292)) ([d2fd24b](https://github.com/itsDaiton/nebula-chat/commit/d2fd24b38ca4089e5caab697d3355fa865cf090d))

## [2.0.7](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.0.6...nebula-chat-cli-v2.0.7) (2026-12-15)


### Bug Fixes

* NEB-1012 tests sweep (X3) ([#1271](https://github.com/itsDaiton/nebula-chat/issues/1271)) ([2d24296](https://github.com/itsDaiton/nebula-chat/commit/2d24296869ea830752ec65bdca64ffa1d75cb8d3))

## [2.0.6](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.0.5...nebula-chat-cli-v2.0.6) (2026-12-15)


### Bug Fixes

* NEB-1012 comments sweep (X2) ([#1269](https://github.com/itsDaiton/nebula-chat/issues/1269)) ([6c53452](https://github.com/itsDaiton/nebula-chat/commit/6c53452ed39b036b9299e7f443a5ad8798d1ab0d))

## [2.0.5](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.0.4...nebula-chat-cli-v2.0.5) (2026-12-15)


### Bug Fixes

* NEB-1012 tooling sweep (X1) ([#1259](https://github.com/itsDaiton/nebula-chat/issues/1259)) ([a18fba0](https://github.com/itsDaiton/nebula-chat/commit/a18fba041c4b677d19c62e89c51687bfe15796ef))

## [2.0.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.0.3...nebula-chat-cli-v2.0.4) (2026-12-05)


### Bug Fixes

* **cli,contracts,auth:** NEB-1011 set the device user code length once, leave --limit's bound to the server ([#1127](https://github.com/itsDaiton/nebula-chat/issues/1127)) ([f88930c](https://github.com/itsDaiton/nebula-chat/commit/f88930c5b480dc683c71268a8c5e0a7486bb9ffe))

## [2.0.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.0.2...nebula-chat-cli-v2.0.3) (2026-12-05)


### Bug Fixes

* **cli:** NEB-1011 share one target, error and private-file layer across commands ([#1124](https://github.com/itsDaiton/nebula-chat/issues/1124)) ([7110637](https://github.com/itsDaiton/nebula-chat/commit/71106375ed0c08f673dc31150f75a5cf9d45e0fd))

## [2.0.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.0.1...nebula-chat-cli-v2.0.2) (2026-12-03)


### Bug Fixes

* **errors:** NEB-1007 derive every error code from one ERROR_CODES table ([#1086](https://github.com/itsDaiton/nebula-chat/issues/1086)) ([5ab3622](https://github.com/itsDaiton/nebula-chat/commit/5ab3622120fe978ab11b3d6bfd9f22809b0deff9))

## [2.0.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v2.0.0...nebula-chat-cli-v2.0.1) (2026-12-01)


### Bug Fixes

* **contracts:** NEB-1007 contracts owns cross-process values ([#1042](https://github.com/itsDaiton/nebula-chat/issues/1042)) ([5484d45](https://github.com/itsDaiton/nebula-chat/commit/5484d4552f4aee0022769e8453b36ef55e83b201))

## [2.0.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.21.1...nebula-chat-cli-v2.0.0) (2026-11-29)


### ⚠ BREAKING CHANGES

* **server,openapi:** NEB-1008 error responses follow Access level ([#1025](https://github.com/itsDaiton/nebula-chat/issues/1025))

### Bug Fixes

* **server,openapi:** NEB-1008 error responses follow Access level ([#1025](https://github.com/itsDaiton/nebula-chat/issues/1025)) ([2bd5d3f](https://github.com/itsDaiton/nebula-chat/commit/2bd5d3f974ec75b85912785708d72a253ffa9df7))

## [1.21.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.21.0...nebula-chat-cli-v1.21.1) (2026-11-28)


### Bug Fixes

* **server:** NEB-1008 split modules/admin into feature folders ([#1013](https://github.com/itsDaiton/nebula-chat/issues/1013)) ([1c96ae9](https://github.com/itsDaiton/nebula-chat/commit/1c96ae934ab9f7df105781bcbe4727c7ebb6b528))

## [1.21.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.20.0...nebula-chat-cli-v1.21.0) (2026-11-27)


### Features

* **server,client:** NEB-886 Runs tab on Model usage ([#997](https://github.com/itsDaiton/nebula-chat/issues/997)) ([c5fe1ad](https://github.com/itsDaiton/nebula-chat/commit/c5fe1ade89f556306aa6fa0c628178e3aa3de8d5))

## [1.20.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.19.0...nebula-chat-cli-v1.20.0) (2026-11-27)


### Features

* **client,server:** NEB-903 worker health and queues on Operations ([#993](https://github.com/itsDaiton/nebula-chat/issues/993)) ([795a41a](https://github.com/itsDaiton/nebula-chat/commit/795a41a92c82ef32793f888e2bdc4a65159a9fea))

## [1.19.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.18.0...nebula-chat-cli-v1.19.0) (2026-11-27)


### Features

* **client,server:** NEB-902 admin log levels on an Operations page ([#986](https://github.com/itsDaiton/nebula-chat/issues/986)) ([7275bef](https://github.com/itsDaiton/nebula-chat/commit/7275bef573661a9da8903394bf242a10434fda23))

## [1.18.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.17.4...nebula-chat-cli-v1.18.0) (2026-11-27)


### Features

* **client,server:** NEB-901 admin Runs page with audited Run view ([#975](https://github.com/itsDaiton/nebula-chat/issues/975)) ([c1037bc](https://github.com/itsDaiton/nebula-chat/commit/c1037bc28de5953b794c3c5b88034f4c81d10f4b))

## [1.17.4](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.17.3...nebula-chat-cli-v1.17.4) (2026-11-27)


### Bug Fixes

* **server,client:** NEB-895 split the ban reason from an internal note ([#974](https://github.com/itsDaiton/nebula-chat/issues/974)) ([3d74b28](https://github.com/itsDaiton/nebula-chat/commit/3d74b2858f452b6aa95854f86b48b678814d9846))

## [1.17.3](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.17.2...nebula-chat-cli-v1.17.3) (2026-11-24)


### Bug Fixes

* **server:** NEB-894 typed responses and redacted logs ([#968](https://github.com/itsDaiton/nebula-chat/issues/968)) ([0f25190](https://github.com/itsDaiton/nebula-chat/commit/0f25190c4d80b6120f65c572dbf3f40061afeae9))

## [1.17.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.17.1...nebula-chat-cli-v1.17.2) (2026-11-24)


### Bug Fixes

* **cli:** collapse generated API files in PR diffs ([#971](https://github.com/itsDaiton/nebula-chat/issues/971)) ([c11fef0](https://github.com/itsDaiton/nebula-chat/commit/c11fef017bef06db3a94e0e48cf2e863c89410ca))

## [1.17.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.17.0...nebula-chat-cli-v1.17.1) (2026-11-24)


### Bug Fixes

* **server:** NEB-892 privileged routes answer 404 to outsiders ([#969](https://github.com/itsDaiton/nebula-chat/issues/969)) ([1c2a725](https://github.com/itsDaiton/nebula-chat/commit/1c2a7254d868e3a39c7c31a23aba560f71fa4ad6))

## [1.17.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.16.1...nebula-chat-cli-v1.17.0) (2026-11-22)


### Features

* **worker,db,contracts:** NEB-822 worker runs on a stored Own key ([#940](https://github.com/itsDaiton/nebula-chat/issues/940)) ([6d4b10c](https://github.com/itsDaiton/nebula-chat/commit/6d4b10ca93fcf92d11f3fd4b5869d08397fdccc6))

## [1.16.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.16.0...nebula-chat-cli-v1.16.1) (2026-11-21)


### Bug Fixes

* **server:** NEB-891 every route declares its Access level ([#924](https://github.com/itsDaiton/nebula-chat/issues/924)) ([e6cd22d](https://github.com/itsDaiton/nebula-chat/commit/e6cd22d6582084d272f5d2c9c48660ad764c8a22))

## [1.16.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.15.2...nebula-chat-cli-v1.16.0) (2026-11-21)


### Features

* **server,client,db:** NEB-820 Spend allowance on the Operator key ([#919](https://github.com/itsDaiton/nebula-chat/issues/919)) ([57c2a10](https://github.com/itsDaiton/nebula-chat/commit/57c2a100b405ca8d84935e76fe76668c2320029a))

## [1.15.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.15.1...nebula-chat-cli-v1.15.2) (2026-11-21)


### Bug Fixes

* **client,server:** NEB-841 count Pending-deletion Admins as peers ([#917](https://github.com/itsDaiton/nebula-chat/issues/917)) ([17cc489](https://github.com/itsDaiton/nebula-chat/commit/17cc489b070971a59b8f112f3a2450ae543da13a))

## [1.15.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.15.0...nebula-chat-cli-v1.15.1) (2026-11-21)


### Bug Fixes

* **client,server:** NEB-841 expose admin User role for Admin revoke ([#915](https://github.com/itsDaiton/nebula-chat/issues/915)) ([ad168cd](https://github.com/itsDaiton/nebula-chat/commit/ad168cd74073b1c3164b15005e6cdcacaf8a62f3))

## [1.15.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.14.0...nebula-chat-cli-v1.15.0) (2026-11-17)


### Features

* **client:** NEB-570 estimated spend on admin Overview ([#876](https://github.com/itsDaiton/nebula-chat/issues/876)) ([b9433ef](https://github.com/itsDaiton/nebula-chat/commit/b9433ef2cd86167224b521027e7b75544afd4e0d))

## [1.14.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.13.1...nebula-chat-cli-v1.14.0) (2026-11-17)


### Features

* **client:** NEB-569 admin Model usage page ([#871](https://github.com/itsDaiton/nebula-chat/issues/871)) ([f935960](https://github.com/itsDaiton/nebula-chat/commit/f9359608e5ef335a74593ab9150f8a0c44fa3d25))

## [1.13.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.13.0...nebula-chat-cli-v1.13.1) (2026-11-17)


### Bug Fixes

* **server,client:** NEB-560 show daily active Users to one decimal ([#870](https://github.com/itsDaiton/nebula-chat/issues/870)) ([06c9825](https://github.com/itsDaiton/nebula-chat/commit/06c98254516746d95a5e4c482476d2d64d19bbc7))

## [1.13.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.12.1...nebula-chat-cli-v1.13.0) (2026-11-17)


### Features

* **server,client:** NEB-560 admin Overview with activity KPIs ([#862](https://github.com/itsDaiton/nebula-chat/issues/862)) ([2d73fe3](https://github.com/itsDaiton/nebula-chat/commit/2d73fe3dd5d52683041b5efc5743a3a56b7e1a7d))

## [1.12.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.12.0...nebula-chat-cli-v1.12.1) (2026-11-17)


### Bug Fixes

* **cli:** move Deps into context to break the run/context cycle ([#855](https://github.com/itsDaiton/nebula-chat/issues/855)) ([0adcf63](https://github.com/itsDaiton/nebula-chat/commit/0adcf63c138d00dc2543a15f35f1b460a7585afc))

## [1.12.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.11.0...nebula-chat-cli-v1.12.0) (2026-11-17)


### Features

* **server:** NEB-782 Audit log order, total and labels, wired to the client ([#846](https://github.com/itsDaiton/nebula-chat/issues/846)) ([58dc75e](https://github.com/itsDaiton/nebula-chat/commit/58dc75e4b570501dc595731b49a2ea7318528ebd))

## [1.11.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.10.0...nebula-chat-cli-v1.11.0) (2026-11-15)


### Features

* **cli:** NEB-564 nebula users list and show ([#802](https://github.com/itsDaiton/nebula-chat/issues/802)) ([e0393ae](https://github.com/itsDaiton/nebula-chat/commit/e0393aee40f80613ca69a8abc626d3f5f61e2788))

## [1.10.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.9.0...nebula-chat-cli-v1.10.0) (2026-11-15)


### Features

* **client:** NEB-557 admin Users page with search, filters and a detail panel ([#800](https://github.com/itsDaiton/nebula-chat/issues/800)) ([1dd5b11](https://github.com/itsDaiton/nebula-chat/commit/1dd5b11feb7c1f7e39e70850a0409937af7faf7c))

## [1.9.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.8.0...nebula-chat-cli-v1.9.0) (2026-11-14)


### Features

* **cli:** NEB-563 nebula login, whoami, logout and the /device page ([#796](https://github.com/itsDaiton/nebula-chat/issues/796)) ([891eaea](https://github.com/itsDaiton/nebula-chat/commit/891eaeaa1b6c084b76f0f4a4a486f118d273e1ca))

## [1.8.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.7.0...nebula-chat-cli-v1.8.0) (2026-11-08)


### Features

* **server:** NEB-607 let operators change and read the worker's log levels ([#755](https://github.com/itsDaiton/nebula-chat/issues/755)) ([1d36f1d](https://github.com/itsDaiton/nebula-chat/commit/1d36f1da0018bef5b8b11738051edf88aa3eedc9))

## [1.7.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.6.0...nebula-chat-cli-v1.7.0) (2026-11-03)


### Features

* **cli:** NEB-562 nebula admins grant, revoke and list ([#740](https://github.com/itsDaiton/nebula-chat/issues/740)) ([ab06c1c](https://github.com/itsDaiton/nebula-chat/commit/ab06c1c04458119af1068d6eb1513c9a8bf8bb3a))

## [1.6.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.5.0...nebula-chat-cli-v1.6.0) (2026-10-31)


### Features

* **worker:** NEB-545 daily Purge of expired Pending deletion and inactive Guests ([#711](https://github.com/itsDaiton/nebula-chat/issues/711)) ([88e021f](https://github.com/itsDaiton/nebula-chat/commit/88e021f49f6e3eb0973feff918d7154af7231da0))

## [1.5.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.4.0...nebula-chat-cli-v1.5.0) (2026-10-31)


### Features

* **server:** NEB-541 Admin reads any User's Sessions and Messages, each read audited ([#707](https://github.com/itsDaiton/nebula-chat/issues/707)) ([ae9e5e3](https://github.com/itsDaiton/nebula-chat/commit/ae9e5e37a514323d5e57a5c91a004e45f12aeee3))

## [1.4.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.3.0...nebula-chat-cli-v1.4.0) (2026-10-31)


### Features

* **server:** NEB-542 Admin grants and revokes the Admin role and bans and unbans Users ([#702](https://github.com/itsDaiton/nebula-chat/issues/702)) ([29abb1a](https://github.com/itsDaiton/nebula-chat/commit/29abb1a3f14e0c3077ef640470070811b5d6eb19))

## [1.3.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.2.2...nebula-chat-cli-v1.3.0) (2026-10-31)


### Features

* **server:** NEB-539 admin gate, Audit log and Operator admin routes ([#695](https://github.com/itsDaiton/nebula-chat/issues/695)) ([e044c81](https://github.com/itsDaiton/nebula-chat/commit/e044c818fbaf52095e2b9bda952d77c48eafb918)), closes [#539](https://github.com/itsDaiton/nebula-chat/issues/539)

## [1.2.2](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.2.1...nebula-chat-cli-v1.2.2) (2026-10-30)


### Bug Fixes

* Claude Code harness, skills update and GLOSSARY.md ([#688](https://github.com/itsDaiton/nebula-chat/issues/688)) ([17abd54](https://github.com/itsDaiton/nebula-chat/commit/17abd5450d4020b267c8e8b07579f23da90bb2e5))

## [1.2.1](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.2.0...nebula-chat-cli-v1.2.1) (2026-10-24)


### Bug Fixes

* **agents:** slim agent docs, drop home-grown skills, trim heavy comments ([#627](https://github.com/itsDaiton/nebula-chat/issues/627)) ([acf7b7c](https://github.com/itsDaiton/nebula-chat/commit/acf7b7cb6c96b0103eb27382a77043d4133a615c))

## [1.2.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.1.0...nebula-chat-cli-v1.2.0) (2026-10-20)


### Features

* **worker:** NEB-354 produce Direct replies in a dedicated worker app via BullMQ and Redis Streams ([#601](https://github.com/itsDaiton/nebula-chat/issues/601)) ([69ac0b4](https://github.com/itsDaiton/nebula-chat/commit/69ac0b43aba769dcbfccbb61ef7fa66cd8d571d4))

## [1.1.0](https://github.com/itsDaiton/nebula-chat/compare/nebula-chat-cli-v1.0.0...nebula-chat-cli-v1.1.0) (2026-10-19)


### Features

* **cli:** add nebula log-level get, reading levels from every server instance ([#592](https://github.com/itsDaiton/nebula-chat/issues/592)) ([b64556e](https://github.com/itsDaiton/nebula-chat/commit/b64556eca2538515a32edd5b472151fe8e187835))

## 1.0.0 (2026-10-19)


### Features

* **cli:** NEB-561 scaffold apps/cli with profiles, JSON output and log-level commands ([#587](https://github.com/itsDaiton/nebula-chat/issues/587)) ([a7202ae](https://github.com/itsDaiton/nebula-chat/commit/a7202ae008f75e1860912901d77ee90f85984d16))


### Bug Fixes

* **frontend:** improve URL safety with URL API parser ([75e2e4d](https://github.com/itsDaiton/nebula-chat/commit/75e2e4d9e6dfe1170eaf9e0149896dd7e78b8c63))
