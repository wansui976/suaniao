# 蒜鸟出动

浏览器里就能玩的 3D 动作游戏。你是武汉一所大学的学生「小算」，可以在校园里走走逛逛、上课、骑电动车；也可以随时变成一只站立的蒜头巨鸟，把楼一层层拆塌。

![蒜鸟站在图书馆前的广场上](docs/bird.jpg)

| 黄昏散步 | 夜里开车 | 食堂里起了争执 |
|---|---|---|
| ![](docs/walk.jpg) | ![](docs/drive.jpg) | ![](docs/canteen.jpg) |

## 怎么玩

- **剧情版**：六回故事，两种结局。
- **自由版**：楼都能进，车都能开，能打架、打劫、找彩蛋捡蒜头玩具枪。闹大了，从保安、警察一路来到军队。

| | 按键 |
|---|---|
| 学生 | WASD 走，Shift 跑，E 互动（说话、开车、坐下、买东西），左键打或开火，右键踢或瞄准，F / 1–8 换家伙，Q 巨大化 |
| 蒜鸟 | 左键扇，右键啄，空格踩，按住 E 喷蒜气，F 蒜雷，G 抓车，R 吼，Q 变回去 |
| 通用 | V 换视角，M 地图 |

手机和平板可以触屏玩。

## 在自己电脑上运行

不用编译，起一个静态服务器就行（直接双击 `index.html` 打不开，浏览器不允许）：

```bash
git clone https://github.com/wansui976/suaniao.git
cd suaniao
python3 -m http.server 8000 --directory site
```

然后打开 http://localhost:8000 。

## 目录

| 位置 | 内容 |
|---|---|
| `site/` | 游戏本体：`index.html`、`js/`（代码）、`data/`（校园、楼、蒜鸟、人物的模型和地面贴图） |
| `test/` | 自动测试，用 Playwright 打开真的游戏去跑：`npm install && npx playwright install chromium && npm test` |
| `tools/pack.py` | 改了中文文字后，重新裁剪字体 |
| `licenses/` | 用到的别人的东西和它们的协议 |

## 协议：个人免费，商用付费

- **不赚钱的用途免费**：自己玩、学习、研究、改着玩、非营利地分享，都可以。条款是 [PolyForm Noncommercial 1.0.0](LICENSE.md)，转发时要保留协议和版权声明。
- **商用要先付费拿授权**：见 [COMMERCIAL.md](COMMERCIAL.md)。
- 代码是公开的，但因为限制了商用，它不属于 OSI 定义的“开源软件”。
- 地图数据、字体、three.js 是别人的，各按各的协议：见 [licenses/README.md](licenses/README.md)。

欢迎提 Issue 和 PR。提交 PR 即表示你同意作者把这部分内容按上面的协议公开，也可以用在付费的商业授权里。

Required Notice: Copyright 2026 wansui976 (https://github.com/wansui976)

---

这是个人作品，与武汉理工大学及任何现实中的学校、企业、机构无关，没有得到它们的授权或认可。故事、人物和“清新科技”都是虚构的。
