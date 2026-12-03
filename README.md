# Model-Library-and-Preset-Memory

Постоянная память [Procedural 3D Studio](https://github.com/skoomaholic-art/Procedural-3D-Studio): проверенные пресеты моделей, их паспорта, превью, отчёты проверки и история. Claude не «помнит» модели текстом — он берёт их отсюда и воспроизводит точно (тот же генератор, версия и seed → та же геометрия, `engine.geometryHash`).

## Структура
```
index.json                         # каталог: id, version, category, status, tags, triangles, path
presets/<категория>/<id>/<версия>.json   # паспорт = пресет (схема: studio/schemas/preset.schema.json)
previews/<id>/<версия>.png         # лист 6 ракурсов
reports/<id>/<версия>.json         # отчёт проверки (геометрия, масштаб, детерминизм, бюджет, слоты, риг, визуал)
models/                            # код конкретных моделей, если общий генератор не подходит
parts/                             # повторно используемые части (колесо, окно, сустав, ветка, глаз)
styles/                            # палитры и правила детализации
failures/log.json                  # ошибки, причины, исправления, регрессионные тесты
CHANGELOG.md
```
Общие алгоритмы живут в студии; здесь — параметры, seed, код конкретных моделей, превью, лицензии и отчёты.

## Модели файлами GLB
Модели, написанные прямо в коде игр, хранятся готовыми файлами: `assets/glb/<id>/<версия>.glb` (геометрия, цвета, имена слотов; без картинок-фактур), паспорт с `generator: "import.glb@1.0.0"`, превью и отчёт. Загрузка: `new THREE.GLTFLoader().load(<файл>)`. Изменять и дорабатывать — по названию: найти (`catalog.js search --q лошадь`), открыть GLB, сохранить новой версией.

## Статусы
| Статус | Правило |
|---|---|
| draft | не использовать как утверждённый эталон |
| review | технические тесты пройдены, нужна визуальная приёмка владельцем |
| approved | проверено, версия и превью зафиксированы; не перезаписывается |
| deprecated | есть версия лучше; старую не удалять |
| rejected | причина сохранена; по умолчанию не ищется |

## Работа (из папки студии)
```bash
node scripts/catalog.js sync
node scripts/catalog.js search --category animals --tag horse
node scripts/catalog.js build horse.chestnut.young --shots
node scripts/catalog.js save-draft --id horse.grey.old --extends horse.base@1.0.0 --overrides '{"coatColor":"#b8b4ac","age":18}' --seed 12
node scripts/catalog.js set-status horse.base@1.0.0 approved      # только владелец
node scripts/catalog.js pin horse.chestnut.young                 # закрепление для игры
```
Публикация — отдельная ветка и PR; утверждённые версии не перезаписываются, правка = новая версия.

## Лицензия
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) © 2026 skoomaholic-art — см. `LICENSE`. Можно использовать и изменять с указанием автора, но не в коммерческих целях; коммерческое использование — по договорённости с правообладателем. Паспорта моделей: `source.license: "CC-BY-NC-4.0"`. Чужие ресурсы без права распространения сюда не кладутся.
