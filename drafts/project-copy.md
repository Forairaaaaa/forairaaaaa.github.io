# Hello 项目正文草稿

前 14 篇按[项目目录](../src/projects.json)排序。[Godot 练习和 M.2](movement-m2/) 是待看的独立草稿。所有草稿均未同步到网站。

以中文原稿为准，保留原句和语气。直接修正明显错误，规范专名、大小写、空格和标点。游戏名不用书名号。有歧义的地方先确认。调整语气前先征得作者同意。英文按中文直译。

## 01　Chappie-Core

**中文原稿**

Chappie-Core 是一个小电视外形的 ESP32-S3 开发板，正面是 1.69 英寸的 LCD 触摸屏，里面用了一个小小的 AXP173 邮票孔电源管理模块，背面有两组排母可以用作背板拓展，比如直接用空板子作为背壳。我还做了一个双电机的拓展板，尝试做成超小的平衡小车，不过我的 61 分高数并不足以支撑 PID 算法，光速放弃了。

**English**

Chappie-Core is an ESP32-S3 development board shaped like a tiny TV. It has a 1.69-inch LCD touchscreen on the front. Inside is a tiny AXP173 power management module with castellated holes. Two female headers on the back let you plug in an expansion board. You can even use a bare PCB as the back cover. I also made a dual-motor expansion board and tried to turn the whole thing into a tiny self-balancing car. Turns out my 61 in calculus didn’t quite cut it for PID control, so I gave up at the speed of light.

[核心板](https://github.com/Forairaaaaa/Chappie-Core/tree/main/1.PCB) · [两轮小车底板和示例程序](https://github.com/Forairaaaaa/Chappie-Core/tree/main/6.Extend/1.TwoWheeled) · [小车实拍（1:53）](https://www.bilibili.com/video/BV1dS4y1p7am/?t=113)

## 02　Monica

**中文原稿**

Monica——在 Chappie-II 的时候，有个朋友说屏幕方向打竖来会很好看，便有了认真做一个手表的想法。后来找到了一块 1.8 英寸的 AMOLED 触摸屏，好贵一块，但是显示效果很好。为了做小做精致，PCB 和结构都设计得非常薄和紧凑，最后只能用胶条来把屏幕合上。表扣从苹果改成了华为那种弹针式表带的小孔，结果是各有各的烂。

**English**

Monica came about while I was working on Chappie-II. A friend of mine said the screen would look great in portrait, and that got me thinking about making a proper watch. I eventually found a 1.8-inch AMOLED touchscreen. That thing was expensive, but it looked great. To keep the watch small and sleek, I made both the PCB and the case really thin and compact. In the end, the only way to close it up was to stick the screen down with adhesive strips. I switched from an Apple-style band mount to little holes for the spring bars on Huawei-style bands. Turns out they each suck in their own way.

[项目说明](https://github.com/Forairaaaaa/Monica) · [PCB](https://github.com/Forairaaaaa/Monica/tree/main/Hardware) · [表壳模型](https://github.com/Forairaaaaa/Monica/tree/main/Model) · [手表实拍](https://www.bilibili.com/video/BV1AP411Q7dk)

## 03　Rachel

**中文原稿**

Rachel 是一个小巧可爱的游戏机，抛开玩游戏不谈，手感非常好。外形上很明显是参考了 GBA，第一次在 Fusion 上尝试这种比较复杂的斜切面组合设计。没有加喇叭确实是一大遗憾，但是我当时已经画板子画烦了，连主控也是用的现成的 ESP32-S3 核心板。后来有想法做一个全志 F1C100s 的 Linux 的升级版，但是博德之门 3 真的很好玩——豁免检定失败！（读到这句话的人立马下载博德之门 3）

**English**

Rachel is a cute little handheld game console. The whole “playing games” thing aside, it feels great in your hands. The shape was pretty obviously inspired by the GBA. This was my first time trying to model such a complex combination of angled surfaces in Fusion. I really wish I’d put in a speaker, but by then I was so sick of laying out PCBs that I even used an off-the-shelf ESP32-S3 board as the main controller. I later thought about building an upgraded version running Linux on an Allwinner F1C100s, but Baldur’s Gate 3 is just too much fun—Saving Throw Failed! (If you’re reading this, download Baldur’s Gate 3 right now.)

[硬件](https://oshwhub.com/eda_rgprdhwej/mason) · [项目源码](https://github.com/Forairaaaaa/Rachel) · [实机演示](https://www.bilibili.com/video/BV1Ga4y1f7d3)

## 04　Phoebe

**中文原稿**

Phoebe 是一块基于 ESP32-C6 的手表，使用了夏普的 1.26 英寸黑白 MLCD 屏幕。这个屏幕只在特定的角度好看，不对的角度怎么看都别扭，不好玩。我还尝试了线性马达、磁吸 USB 和 JS 脚本化表盘抽象等，不过整体还是有很多和之前项目重复的东西，最终没有继续完善专门做视频。根据动态记录，我当时好像在玩前端的动画，怪不得脚本语言选了 JS。

**English**

Phoebe is an ESP32-C6 watch with a 1.26-inch monochrome Sharp Memory LCD. The screen only looks good from certain angles. Get the angle wrong and it just looks off no matter how you look at it. No fun. I also experimented with a linear vibration motor, a magnetic USB connector and an abstraction for scripting watch faces in JavaScript. But overall, there was still a lot of overlap with my earlier projects, so I never got around to polishing up Phoebe and making a video just for it. Judging by my old posts, I was probably playing around with front-end animations back then. No wonder I picked JS as the scripting language.

[硬件](https://oshwhub.com/eda_rgprdhwej/phoebe-4-real) · [屏幕规格](https://www.sharpsde.com/fileadmin/products/Displays/Specs/LS013B7DH05_25Jan24_Spec_LD-2023X06.pdf#page=15) · [项目源码](https://github.com/Forairaaaaa/Phoebe) · [默认表盘](https://github.com/Forairaaaaa/Phoebe/blob/main/app/apps/utils/watch_face_ability/default.js) · [JavaScript 硬件接口](https://github.com/Forairaaaaa/Phoebe/blob/main/app/apps/utils/js_runtime/binding/duk_hal.cpp#L78-L208) · [表盘脚本的加载与运行](https://github.com/Forairaaaaa/Phoebe/blob/main/app/apps/utils/watch_face_ability/watch_face_ability.cpp#L28-L71)

## 05　Rebecca

**中文原稿**

Rebecca 是一台基于树莓派 5 的小电脑，有三块屏幕。主屏是 3.92 英寸的 AMOLED 触摸屏，分辨率 1080 × 1240，左右两侧各有一块 1.69 英寸的 LCD 副屏，造型上参考了 Xbox Series X 和侧透明机箱。这是我第一次写内核驱动来调屏幕，莫名其妙就成功点亮了。触摸驱动倒是非常折磨，不过后面 @IcingTomato 帮我调好了，刚好可以专心玩丝之歌了。

**English**

Rebecca is a little computer built around a Raspberry Pi 5. It has three screens. The main one is a 3.92-inch AMOLED touchscreen with a resolution of 1080 × 1240, and there’s a 1.69-inch LCD on each side. I took design cues from the Xbox Series X and PC cases with clear side panels. This was my first time writing a kernel driver for a display, and somehow I got the screen to light up. The touch driver was a real pain, but @IcingTomato helped me get it working later on, just in time for me to focus on playing Silksong.

[硬件](https://oshwhub.com/eda_rgprdhwej/rebecca) · [装配模型](https://github.com/Forairaaaaa/Rebecca/releases/tag/V1.0) · [主屏规格](https://github.com/Forairaaaaa/rebecca_drivers/blob/main/drivers/disp_panel/panel-visionox-rm692c9.c#L254-L256) · [主屏分辨率](https://github.com/Forairaaaaa/rebecca_drivers/blob/main/drivers/disp_panel/panel-visionox-rm692c9.c#L91-L96) · [触摸驱动](https://github.com/Forairaaaaa/rebecca_drivers/blob/main/drivers/touchscreen/sw42000_touchscreen.c) · [驱动致谢](https://github.com/Forairaaaaa/Rebecca/blob/main/README.md#L37-L43) · [@IcingTomato](https://github.com/IcingTomato) · [实机演示](https://www.bilibili.com/video/BV1dNp4zVE2r)

## 06　Regina

**中文原稿**

Regina 是基于 ESP32-C6 的 BB 机造型的 Y2K 复古小设备，刻意选用了类似古早液晶屏的低分辨率 OLED 屏幕和富士相机上的大小拨轮设计。我用 Three.js 做了个很炫酷的网站来和 Regina 联调，其中大量使用了像素字体、火星文等元素来和设备风格相呼应。也是我第一次尝试用 Blender 来做设备结构渲染，做了一小段很好看的结构爆炸图动画。

**English**

Regina is a pager-shaped retro Y2K gadget built around the ESP32-C6. I picked a low-res OLED specifically because it looks like an old LCD. I borrowed the idea of two thumbwheels, one big and one small, from Fujifilm cameras. I built a pretty cool website with Three.js to test and debug Regina. To match the look of the device, I used lots of pixel fonts and “Martian script,” a playful way of writing Chinese online. This was also my first time using Blender to render a device’s internal structure. I made a short exploded-view animation of Regina, and it looked really good.

[硬件](https://oshwhub.com/eda_rgprdhwej/phalange) · [Regina Phalange 联调网站](https://phalange.vercel.app/) · [蓝牙联调](https://github.com/Forairaaaaa/Phalange/blob/main/app/page.tsx#L24-L55) · [Three.js 场景](https://github.com/Forairaaaaa/Phalange/blob/main/app/components/background/regina-apart.jsx#L61-L117) · [像素字体](https://github.com/Forairaaaaa/Phalange/blob/main/app/fonts.tsx#L1-L15) · [火星文按钮](https://github.com/Forairaaaaa/Phalange/blob/main/app/components/infos-card/infos-card.tsx#L561-L571) · [实机演示](https://www.bilibili.com/video/BV1tx4y1b7KE)

## 07　E-pico

**中文原稿**

E-pico 是我刚尝试学 AD 时用来练手的小板子项目，没有太多好说的，就是常规的单片机最小系统设计。我只记得画到一半的时候已经想放弃，用回 KiCad 了。另外，这个板子出现在这里主要是因为图片小小的，排版会比较好看，嗯。

**English**

E-pico is a little board I made for practice when I first tried to learn Altium Designer. There’s not much to say about it. It’s just your typical bare-bones microcontroller circuit. All I remember is that halfway through laying out the board, I already wanted to give up and go back to KiCad. Also, this board is mostly here because the tiny picture makes the page look nicer. Yep.

[项目说明](https://github.com/Forairaaaaa/E-pico) · [原版 ESP32-PicoDK](https://github.com/peng-zhihui/ESP32-PicoDK) · [原理图](https://github.com/Forairaaaaa/E-pico/blob/master/Docs/Sch.pdf) · [AD 工程与制板文件](https://github.com/Forairaaaaa/E-pico/tree/master/Hardware) · [屏幕例程](https://github.com/Forairaaaaa/E-pico/blob/master/Sample/PlatformIO/E-pico/src/main.cpp)

## 08　Chappie-II

**中文原稿**

Chappie-II 是当时做完 Chappie 之后想做的升级版，就把之前没有的东西都一股脑塞进去，并尝试做得更小更薄。然后突然发现造型像个手表，就学了下在 Fusion 上做这种带曲面的结构设计，兼容了苹果的表带，最终打印的透明的外壳也非常好看。

**English**

Chappie-II is the upgrade I wanted to make after finishing Chappie. I crammed in everything the first one was missing and tried to make it smaller and thinner at the same time. Then I suddenly realized it looked like a watch, so I learned how to model that kind of curved case in Fusion and made it compatible with Apple Watch bands. The clear 3D-printed case looked great, too.

[硬件](https://oshwhub.com/eda_rgprdhwej/chappie2) · [两款后壳](https://github.com/Forairaaaaa/Chappie-II/tree/main/Modles) · [喇叭和振动马达](https://github.com/Forairaaaaa/Chappie-II/blob/main/Firmware/src/ChappieBsp/EmmaConfig.h#L75-L93) · [姿态传感器](https://github.com/Forairaaaaa/Chappie-II/blob/main/Firmware/src/ChappieBsp/IMU/ChappieIMU.hpp) · [贪吃蛇转向](https://github.com/Forairaaaaa/Chappie-II/blob/main/Firmware/src/ChappieUI/Apps/App_StupidSnake/StupidSnake.cpp#L141-L155) · [实机演示](https://www.bilibili.com/video/BV1QL411S7jo)

## 09　A-Pocket

**中文原稿**

A-Pocket 是一台基于全志 A133 的厚厚的小电脑。当时在淘宝上找到了一个很合适的 A133 邮票孔核心板，就想做成一个类似树莓派 CM 的 BTB 开发板。但是当时正值老头环发布，专业课当然是能逃必逃，完全没有 Linux 驱动的开发概念，就找了块特别垃圾的 LVDS 屏幕将就用了。最终成品是个看起来不错的小砖头。

**English**

A-Pocket is a chunky little computer built around an Allwinner A133. I found just the right castellated A133 module on Taobao and wanted to turn it into a dev board with board-to-board connectors like the ones on a Raspberry Pi Compute Module. But Elden Ring had just come out, so naturally, if I could skip a class in my major, I did. I had no clue how to write a Linux driver, so I made do with a really crappy LVDS screen. I ended up with a pretty good-looking little brick.

[项目说明](https://github.com/Forairaaaaa/A-Pocket) · [核心板](https://github.com/Forairaaaaa/A-Pocket/tree/main/Hardware/Kicad/A133CoreDK) · [屏幕扩展板](https://github.com/Forairaaaaa/A-Pocket/tree/main/Hardware/Kicad/A133CoreDK-LCDdeck) · [外壳](https://github.com/Forairaaaaa/A-Pocket/tree/main/Models) · [实机演示](https://www.bilibili.com/video/BV11t4y1W7DJ)

## 10　Peak-T2

**中文原稿**

Peak-T2 是我参考稚晖君的 Peak 并改成了 2 英寸触屏的小码表项目，当时试着移植 FASTSHIFT 的 X-TRACK 的固件，当然是失败告终。我只记得 GPS 模块很烂，信号特别差，一进饭堂就掉信号。

**English**

Peak-T2 is a little bike computer I based on Peng Zhihui’s Peak. I swapped the original display for a 2-inch touchscreen. I tried porting FASTSHIFT’s X-TRACK firmware to it. That failed, of course. All I remember is how crappy the GPS module was. Reception was so bad it would lose the signal the second I walked into the cafeteria.

[项目说明](https://github.com/Forairaaaaa/Peak-T2) · [硬件](https://oshwhub.com/eda_rgprdhwej/fed36bbc19da4527b237982f9cd09f99) · [X-TRACK 移植尝试](https://github.com/Forairaaaaa/Peak-T2/tree/master/2.Firmware/PlatformIO/Peak_ESP32_X-Track_fw_T2.0) · [旋钮供电](https://github.com/Forairaaaaa/Peak-T2/blob/master/1.Hardware/README.md#L26-L29) · [骑行数据和计时](https://github.com/Forairaaaaa/Peak-T2/blob/master/2.Firmware/PlatformIO/Peak-T2.0_Arduino-fw/src/PeakTrack/Pages/Main/MainModel.cpp#L128-L171) · [实机演示](https://www.bilibili.com/video/BV1934y1e74z)

## 11　E-LCD2

**中文原稿**

E-LCD2 其实就是个带屏幕的核心板，至于为什么要做核心板，是因为这是毕业设计用的，电路上多了两个排针和排母，论文就多了好几百行。其实本来连屏幕都不需要，但是多了屏幕我又能编多好几个章节。就像现在这句话一样，其实什么都没说，但是在网站的造型上起到了非常大的作用。

**English**

E-LCD2 is really just a core board with a screen. Why make a core board? Well, it was for my final-year project. Adding two pin headers and their matching sockets to the circuit bought me a few hundred extra lines in my thesis. I didn’t really need the screen in the first place, but adding it meant I could squeeze in another few chapters. It’s like this very sentence, which doesn’t really say anything but does wonders for the layout of this website.

[项目说明](https://github.com/Forairaaaaa/E-LCD2) · [PCB 布局](https://github.com/Forairaaaaa/E-LCD2/blob/master/1.Hardware/Kicad/E-LCD2/E-LCD2.kicad_pcb) · [原理图](https://github.com/Forairaaaaa/E-LCD2/blob/master/2.Docs/E-LCD2_Sch.pdf) · [LVGL 例程](https://github.com/Forairaaaaa/E-LCD2/blob/master/3.Software/PlatformIO/E-LCD2/src/main.cpp) · [实机演示](https://www.bilibili.com/video/BV13i4y197NZ)

## 12　Lucy

**中文原稿**

Lucy——有段时间我特别沉迷 CS 上的各种 design patterns，以及像 C#、Rust、JavaScript 等不同语言的设计，就尝试开发个原生 WinUI 3 的简单串口监视器。发现写起来非常无聊枯燥后就摆烂了，改成以界面好看为重点。VS 一定是最难用的 IDE。

**English**

Lucy came out of a phase when I was obsessed with all sorts of design patterns and how languages like C#, Rust and JavaScript were designed. So I tried building a simple native serial monitor with WinUI 3. Once I realized how mind-numbingly boring it was to write, I stopped trying and just focused on making the UI look good. Visual Studio has got to be the most painful IDE to use.

[界面截图](https://github.com/Forairaaaaa/Lucy) · [主界面](https://github.com/Forairaaaaa/Lucy/blob/master/Lucy/Views/MainPage.xaml) · [串口开关](https://github.com/Forairaaaaa/Lucy/blob/master/Lucy/ViewModels/MainControlPanelViewModel.cs#L243-L281) · [两种颜文字](https://github.com/Forairaaaaa/Lucy/blob/master/Lucy/Strings/en-us/Resources.resw#L170-L175) · [头像按钮](https://github.com/Forairaaaaa/Lucy/blob/master/Lucy/Views/MainPageAvatar.xaml#L15-L28) · [更换头像](https://github.com/Forairaaaaa/Lucy/blob/master/Lucy/Views/SettingsPage.xaml#L84-L125)

## 13　Ruby

**中文原稿**

Ruby 是一只十二自由度的舵机机器狗，那时候我天天在 B 站上面刷波士顿动力的仿生机器人视频，就特别想做一个小小的机器狗。我不会设计那种特别复杂的机构，所以选择了相对简单直接的并联臂，并使用了大量的平面件来组合，就像小时候玩的雪花片积木和木制拼插玩具。运动算法上只用到了 8 个自由度，因为我只找到了单腿逆解并且我能看懂的论文。让我放弃巫师 3 DLC 去学习线性代数是不可能的。

**English**

Ruby is a servo-driven robot dog with twelve degrees of freedom. Back then I’d binge-watch videos of Boston Dynamics’ biomimetic robots on Bilibili every day, and I really wanted to build a tiny robot dog of my own. I didn’t know how to design anything too complicated, so I went with a simple parallel linkage and put the whole thing together out of flat pieces, like the interlocking snowflake blocks and slot-together wooden toys I played with as a kid. My gait algorithm only uses eight of those degrees of freedom because the only papers I could find and actually understand were about inverse kinematics for a single leg. There was no way I was giving up The Witcher 3 DLC to study linear algebra.

[硬件](https://oshwhub.com/eda_rgprdhwej/bakery-zhu-kong-long-gu-zhai-jia) · [结构与步态笔记《宏电子的激发与控制》](https://github.com/Forairaaaaa/Ruby-Robot-Dog/blob/master/%E5%AE%8F%E7%94%B5%E5%AD%90%E7%9A%84%E6%BF%80%E5%8F%91%E4%B8%8E%E6%8E%A7%E5%88%B6.pdf) · [单腿逆解和侧摆中位](https://github.com/Forairaaaaa/Ruby-Robot-Dog/blob/master/%E7%A8%8B%E5%BA%8F/ESP32s/Ruby/lib/Ruby/Legs.cpp#L126-L149) · [对角小跑](https://github.com/Forairaaaaa/Ruby-Robot-Dog/blob/master/%E7%A8%8B%E5%BA%8F/ESP32s/Ruby/lib/Ruby/Body.cpp#L70-L113) · [手柄脚本](https://github.com/Forairaaaaa/Ruby-Robot-Dog/blob/master/%E7%A8%8B%E5%BA%8F/8DOF_XBOX%E6%89%8B%E6%9F%84%E8%84%9A%E6%9C%AC.py) · [实机演示](https://www.bilibili.com/video/BV1Ka411A7wU)

## 14　RidgeDash

**中文原稿**

RidgeDash 是一个类登山赛车的像素风横版驾驶小游戏。没有什么特别的，倒是贴图素材都是用 Figma 画的，可能是用鼠标反复拉矩形有一种特别的禅意。最后细化打磨的时候确实很好玩，融合了很多游戏的机制和反馈，能看到动物井、小丑牌、地铁跑酷、滑雪大冒险等各种游戏的影子……

**English**

RidgeDash is a little side-scrolling driving game with pixel art, a bit like Hill Climb Racing. Nothing particularly special about it. I did draw all the sprites in Figma, though. Maybe there’s something oddly zen about dragging out rectangle after rectangle with a mouse. Tweaking and polishing all the little details at the end was actually a lot of fun. I mixed in mechanics and feedback from a bunch of games, so you can see bits of Animal Well, Balatro, Subway Surfers, Ski Safari…

[在线试玩](https://forairaaaaa.github.io/RidgeDash/) · [项目说明](https://github.com/Forairaaaaa/RidgeDash) · [空中控制](https://github.com/Forairaaaaa/RidgeDash/blob/main/src/game/vehicle/vehicle.cpp#L301-L332) · [空翻计分](https://github.com/Forairaaaaa/RidgeDash/blob/main/src/game/run/trick_tracker.cpp#L74-L100) · [Figma 源文件](https://github.com/Forairaaaaa/RidgeDash/blob/main/art.fig) · [CRT 着色器](https://github.com/Forairaaaaa/RidgeDash/blob/main/assets/shaders/crt.fs) · [实机演示](https://www.bilibili.com/video/BV1tcNZ6xEhe)

## 15　Hollow Knight Movement

**中文原稿**

Hollow Knight Movement——没有人会在通关空洞骑士后不爱上下劈（暴论）。我尝试在 Godot 上复刻了空洞骑士的各种 movement、attack 和技能。手感打磨和数值设计确实是大学问。

**English**

Hollow Knight Movement—Nobody beats Hollow Knight without falling in love with pogoing (hot take). I tried to recreate the game’s movement, attacks and abilities in Godot. There’s a whole science to getting the feel right and tuning all those numbers.

[视频](https://www.bilibili.com/video/BV1U2PmeDE12) · [GitHub](https://github.com/Forairaaaaa/make-my-own-hollow-knight) · [视频时期的场景](https://github.com/Forairaaaaa/make-my-own-hollow-knight/blob/ec268716fe6fd366379ebdc27a7b9c223f1f429b/levels/play_ground/play_ground.tscn) · [后续场景](https://github.com/Forairaaaaa/make-my-own-hollow-knight/blob/deeff03534b54fa58fe3bc0bd9c539c9af66ba4f/levels/play_ground/play_ground.tscn#L56-L73) · [下劈反弹](https://github.com/Forairaaaaa/make-my-own-hollow-knight/blob/deeff03534b54fa58fe3bc0bd9c539c9af66ba4f/player/player_slash.gd#L136-L149) · [法术](https://github.com/Forairaaaaa/make-my-own-hollow-knight/blob/deeff03534b54fa58fe3bc0bd9c539c9af66ba4f/player/states/player_state.gd#L57-L83) · [Crawlid](https://github.com/Forairaaaaa/make-my-own-hollow-knight/blob/deeff03534b54fa58fe3bc0bd9c539c9af66ba4f/enemies/mobs/crawlid/crawlid.gd#L55-L69) · [Vengefly](https://github.com/Forairaaaaa/make-my-own-hollow-knight/blob/deeff03534b54fa58fe3bc0bd9c539c9af66ba4f/enemies/mobs/vengefly/vengefly.gd#L58-L73)

## 16　M.2 Core

**中文原稿**

M.2 Core 是基于 M.2 接口的 STM32F103C8T6 核心板，灵感来自赛博朋克 2077 里的 Relic 概念。看了之后就很想做一些带金手指、非常有 chip 感的小板子。除了 STM32 外，还做了 OLED 屏幕和 USB-C 转串口的同概念小板子。说“不好焊接”当然只是随便编的借口，帅就完事了。

**English**

M.2 Core is an STM32F103C8T6 module that plugs into an M.2 slot. I got the idea from the Relic in Cyberpunk 2077. As soon as I saw it, I wanted to make some tiny boards with gold edge contacts and that same “chip” vibe. I also made an OLED display module and a USB-C to serial adapter in the same style. Of course, “it’s too hard to solder” was just an excuse I made up. Looking cool was the whole point.

[视频](https://www.bilibili.com/video/BV1UD4y1U7db) · [M.2 M-KEY 原理图和 PCB](https://gitee.com/forairaaaaa/M.2-M-KEY) · [OLED 扩展板](https://oshwhub.com/eda_rgprdhwej/pjm-2-oled0-96)
