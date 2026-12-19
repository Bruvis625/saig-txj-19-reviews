# 陶仙居 外卖评价回复助手 · SAIG 19

## 独立交付入口

[GitHub 仓库](https://github.com/Bruvis625/saig-txj-19-reviews) · [本题公网地址](https://txj.resgaokao.com/saig/19/) · [视频](演示视频.mp4) · [一页说明 PDF](docs/一页说明.pdf) · [交付核对与项目管理](docs/交付核对.md) · [真实 LOG](logs/)

录制旁白使用 Windows 的 [Microsoft 系统语音合成](https://learn.microsoft.com/dotnet/api/system.speech.synthesis.speechsynthesizer)，字幕随片提供。

[在线演示](https://txj.resgaokao.com/saig/19/)　[一页说明](docs/一页说明.md)　[五张实测截图](screenshots/)　[技术与部署](docs/技术与部署.md)　[验收与红线](docs/验收与红线.md)

## 本机运行

安装 [Node.js 24](https://nodejs.org/en/download)，双击“启动.cmd”或在此目录执行 `node start.cjs`，打开[本机页面](http://127.0.0.1:33919/)。数据库自带模拟样本，网页服务无需 npm 安装或点单系统。使用右上角按钮切换明暗主题。

粘贴已脱敏评价，每行一条，点“读入并分类”。打开差评提醒，修改分类或草稿，核对内容后模拟发送并标记解决。仅处理演示数据，所有操作均不连接外卖平台。

等待右上方显示“已保存”后再刷新。每个浏览器有独立演示账户，清除 Cookie 后无法从网页找回。仅使用虚构信息。

## 来源与算法

网页和业务逻辑基于用户提供的陶仙居独立应用第 19 项重构。服务端使用 [Node.js 内置 SQLite](https://nodejs.org/docs/latest-v24.x/api/sqlite.html)，前端使用系统字体和原生 JavaScript。

沿用原项目的场景、文案和分类规则。50 条模拟评价由五种就餐情境组合十种场景，预设标签独立于前端分类函数。正负关键词、星级、否定词和风险词用于分类，场景文案用于草拟回复。没有外部模型或推送服务。

## 复现验收

1. 执行 `node tests/api.cjs`。验证接口、数据库重启恢复、版本冲突、非法请求与独立账户隔离。
2. 浏览器测试需本机 Chrome 与 Python 3，先运行 `python -m pip install playwright`，再执行 `python tests/browser.py`。测试启动临时端口和数据库，并更新 screenshots 下的五张截图。
