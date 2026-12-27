# Quant 市场情报网页

报告暂停更新。[报告怎么生成](https://runchengxie.com/quant-intel-pages/about/?locale=zh-CN)说明了日期口径和数据缺项。恢复发布时，先核对新报告，再修改 `src/lib/site-locale.ts` 里的 `publicationPaused` 和导航测试。

[打开网站](https://runchengxie.com/quant-intel-pages/?locale=zh-CN)，可以阅读美股早报、亚洲晚报和每周市场风格分析。

报告会注明数据日期，提供来源链接并说明缺失的数据。网站支持中英文切换，可以查看往期报告，也可以下载报告文件。本仓库负责这些网页。

[English](README.md)

## 在本地打开网站

按[本地预览说明](docs/technical-guide.md#本地构建)安装所需工具，即可在自己的电脑上构建和查看网站。

## 怎样修改项目

页面和图表在这里修改。`quant-intel-platform` 生成报告并审核依据，`quant-intel-deploy` 负责生产发布和报告更新监控。

[维护指南](docs/technical-guide.md)介绍页面结构和语言切换，也说明图片下载的处理方式。[日报交接说明](docs/daily-generation-options.zh-CN.md)解释报告文件怎样进入网站。参与开发前请阅读 [开发约定](AGENTS.zh-CN.md)。

同一检出中的 `npm test`、`npm run check`、网站构建和浏览器测试要依次运行。它们共用 Astro 构建缓存，同时运行可能导致构建失败。并行开发请使用独立工作树。

已验证的外部内容支持本地构建及显式启用的发布工作流，默认仍采用旧部署方式。详见[内容发布指南](docs/content-publication.zh-CN.md)。
