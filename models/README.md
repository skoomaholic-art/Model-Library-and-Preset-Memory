# models/
Код конкретной модели (`models/<категория>/<id>.js`) — только если общий генератор студии не подходит. Файл регистрирует генератор
`P3D.defineGenerator({id:'model.<id>', version, params, build})`, пресет ссылается на него как на обычный генератор. Пилот собран генераторами студии. Свои генераторы:
- `people/dnd.figure.js` — `dnd.figure`: фигурка D&D 5e (14 рас, 14 комплектов одежды и оружия, риг двуногого, анимации `P3D.animateDndFigure`).
- `props/dnd.tavern.js` — `dnd.crate`, `dnd.barrel`, `dnd.table`, `dnd.bar`, `dnd.cart`, `dnd.door`, `dnd.wine`, `dnd.hatch`, `dnd.lantern`.
- `props/dnd.d20.js` — `dnd.d20`: кубик с гранями под атлас чисел.

Эти файлы выгружаются из игры (репозиторий D-D, `dnd/tools/export-library.mjs`): правки — в игре, потом выгрузка и новая версия пресета.
Студия должна подгружать `models/**/*.js` библиотеки после своих генераторов (в Node — `index.node.js`, в браузере — `scripts/bundle.js`); пока этого нет в студии, сборка шла локальной копией с этой подгрузкой.
