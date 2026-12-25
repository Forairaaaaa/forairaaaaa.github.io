# Hello 项目正文草稿

按[项目目录](../src/projects.json)的顺序逐个写，下一篇是 [Phoebe](https://github.com/Forairaaaaa/Phoebe)。草稿尚未同步到网站。

以中文原稿为准，保留原句，只改明显错误。有歧义的地方先确认。英文按中文直译。

## 01　Chappie-Core

**中文原稿**

Chappie-Core 是小电视外形的 ESP32-S3 开发板，正面是 1.69 英寸 LCD 触摸屏，内置电池和 AXP173 电源管理，还有蜂鸣器、TF 卡槽等外设，背面有两组排母可以用作背板拓展，比如直接直板作为背壳，也可以拓展电机做成小车。

**English**

Chappie-Core is a TV-shaped ESP32-S3 development board with a 1.69-inch LCD touchscreen on the front. It has a built-in battery, AXP173 power management, a buzzer, a microSD card slot and other peripherals. Two female headers on the back let you plug in an expansion board. For example, you can use a flat board directly as the back cover or add motors to build a small car.

[核心板](https://github.com/Forairaaaaa/Chappie-Core/tree/main/1.PCB) · [两轮小车底板和示例程序](https://github.com/Forairaaaaa/Chappie-Core/tree/main/6.Extend/1.TwoWheeled) · [小车实拍（1:53）](https://www.bilibili.com/video/BV1dS4y1p7am/?t=113)

## 02　Monica

**中文原稿**

Monica 是一块 1.8 英寸 AMOLED 触摸屏的 ESP32-S3 手表，分辨率 368 × 448，有 IMU、地磁计和 TF 卡槽，实现了抬手亮屏、计步以及资源驱动表盘等功能。PCB 和结构设计得比较薄和紧凑，整体非常小巧，表带使用了苹果同款的卡扣设计，可以直接兼容苹果表带。

**English**

Monica is an ESP32-S3 watch with a 1.8-inch AMOLED touchscreen and a resolution of 368 × 448. It has an IMU, a magnetometer and a microSD card slot. It supports raise-to-wake, step counting and asset-driven watch faces. The PCB and case are both thin and compact, so the watch is very small. The band locks into place the same way it does on an Apple Watch, so Apple Watch bands fit directly.

[项目说明](https://github.com/Forairaaaaa/Monica) · [PCB](https://github.com/Forairaaaaa/Monica/tree/main/Hardware) · [表壳模型](https://github.com/Forairaaaaa/Monica/tree/main/Model) · [手表实拍](https://www.bilibili.com/video/BV1AP411Q7dk)

## 03　Rachel

**中文原稿**

Rachel 是基于 1.3 寸方屏的迷你游戏机，宽度不到 6 厘米，非常小巧可爱，手感很好，适合卖萌。采用了类似 GBA 的形状和按键布局，十字键换成了五向摇杆，主控采用了 ESP32-S3，可以加载 TF 卡里的游戏游玩。

**English**

Rachel is a mini game console built around a 1.3-inch square screen. It’s less than 6 cm wide, tiny and adorable, and feels great in your hands. Perfect for looking cute. Its shape and button layout are similar to the GBA’s, with a five-way joystick in place of the D-pad. It runs on an ESP32-S3. You can load and play games from a microSD card.

[硬件](https://oshwhub.com/eda_rgprdhwej/mason) · [项目源码](https://github.com/Forairaaaaa/Rachel) · [实机演示](https://www.bilibili.com/video/BV1Ga4y1f7d3)
