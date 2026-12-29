# 清华大学统计推断复习

[进入互动网站](https://jjsoga.github.io/thu-statistical-inference/) · [逐块读速查表](https://jjsoga.github.io/thu-statistical-inference/study.html#read/tails) · [资料下载](https://jjsoga.github.io/thu-statistical-inference/#downloads) · [整站离线包](https://github.com/JJsoga/thu-statistical-inference/archive/refs/heads/main.zip)

这是一份个人整理的中文复习笔记，面向正在复习清华大学统计推断课程的同学。重点是如何从题目条件选方法、解释统计量的分布，并在双面 A4 上找到需要的公式。笔记以区间估计、假设检验及其应用为主，补充抽样分布、点估计等基础，未纳入贝叶斯推断。

**非官方资料。** 练习和模拟卷均用于自测，具体教学范围与考试要求请以当学期课程通知为准。

## 可以从这里开始

| 当前问题 | 建议入口 |
| --- | --- |
| 先把知识串起来 | [九条知识主线](https://jjsoga.github.io/thu-statistical-inference/#route)涵盖抽样分布、区间、功效、两组比较、似然比、最强检验、回归、方差分析和非参数方法。每节有条件变化自测。 |
| 速查表上某个式子看不懂 | [逐块读表](https://jjsoga.github.io/thu-statistical-inference/study.html#read/norm)包含 52 块、173 段讲解。可以点整面、局部原式或段落编号来定位。 |
| 公式相似，题目改了条件 | [12 张方法对照表](https://jjsoga.github.io/thu-statistical-inference/#methods)提供 68 种情形的判别依据、推导和对应公式。 |
| 想确认自己能否独立起笔 | 先做 [34 道专项题](https://jjsoga.github.io/thu-statistical-inference/study.html#work/7.1)，再做 [6 道综合题](https://jjsoga.github.io/thu-statistical-inference/study.html#sample/S1)。提示和解答可以分步展开。 |
| 有具体概念想查 | 在[首页](https://jjsoga.github.io/thu-statistical-inference/)搜索速查表、116 条概念问答、方法和练习。例如输入“韦尔奇”“移动支撑”或“功效”。 |

例如，先看[同一观测值如何随备择方向改变 p 值](https://jjsoga.github.io/thu-statistical-inference/)，再读[拒绝域与功效](https://jjsoga.github.io/thu-statistical-inference/study.html#learn/2)，最后用[两组均值差的方向](https://jjsoga.github.io/thu-statistical-inference/study.html#work/9.1)检验理解。

## 可打印资料

| PDF | 页数 | 用法 |
| --- | ---: | --- |
| [双面 A4 速查表](downloads/cheatsheet.pdf) | 2 | 未标记版，适合自己做笔记 |
| [双面 A4 划重点版](downloads/cheatsheet-marked.pdf) | 2 | 区分题目特征、核心结论和推导 |
| [九页知识提纲](downloads/outline.pdf) | 9 | 每条主线一页，含自测答案和练习索引 |
| [自编模拟卷](downloads/mock-exam.pdf) | 6 | 按 150 分钟、100 分设计，适合限时手算 |
| [模拟卷详细解答](downloads/mock-solutions.pdf) | 6 | 每题附推导、评分参考、站内主线及练习索引 |

两版速查表任选其一，建议用 A4 横向、双面短边翻转打印。专项练习和综合题编号只用于站内索引。网页里的分位数记号按速查表约定使用上尾概率。

## 离线使用与隐私

1. 下载[整站压缩包](https://github.com/JJsoga/thu-statistical-inference/archive/refs/heads/main.zip)，解压并保留目录结构。
2. 使用现代浏览器打开 `index.html`。无需安装依赖、运行服务器或登录账号。互动功能需要启用 JavaScript。
3. 搜索和公式排版在浏览器内完成。学习进度由当前浏览器保存，可在互动页底部清除。若浏览器禁用本地存储，刷新页面后进度可能丢失。

本站无自建统计脚本或数据收集接口。访问在线版时，网页和文件由 GitHub Pages 提供。公开版不包含个人手写稿、原始作业数据、课程讲义原件或历年试卷。站内问答和练习已重新编写。

## 勘误与维护

发现问题时，欢迎[提交勘误](https://github.com/JJsoga/thu-statistical-inference/issues)，请提供页面链接、所用条件和建议的修正。请勿上传包含个人信息的截图或未公开的课程材料。

- `index.html` 和 `study.html` 分别为首页和互动讲解页。
- `content/` 存放主线、原式定位、对照表、概念问答与练习数据。
- `assets/` 存放界面代码与速查表预览。修改表格版式后，需要一起核对定位区域。
- `downloads/` 存放五份可打印资料。
- 公式使用本地 KaTeX 0.16.47 排版，第三方代码和字体随附[原许可声明](vendor/katex/LICENSE.txt)。该许可适用于对应的第三方资源。
